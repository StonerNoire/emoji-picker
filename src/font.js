// Fetches Apple Color Emoji from Apple's public macOS installer and installs it for this user.
// Runs as a child process: node font.js <destination.ttc>
// Only the ~188 MB byte range that holds the font is downloaded. Nothing from Apple ships with this app.
const https=require('https'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const SOURCE={
  url:'https://swcdn.apple.com/content/downloads/56/25/142-76409-A_12GDBACTIY/h1z8je5npxmtjlll9qr3pnc4gsm5b6dnmf/InstallAssistant.pkg', // macOS 26.7.5
  offset:5135463297,length:188268485,          // payload.004 (raw deflate > pbzx > yaa)
  entry:'System/Library/Fonts/Apple Color Emoji.ttc',size:192123488,
  sha256:'435ee0b75b26d671e089ddad38640473cc31febc4dbdfae27843a0a000d7ff62'};
const report=(stage,pct)=>process.send?process.send({stage,pct}):process.stderr.write(`\r${stage} ${pct}%   `);

function open(){return new Promise((ok,no)=>{
  const r=https.get(SOURCE.url,{headers:{Range:`bytes=${SOURCE.offset}-${SOURCE.offset+SOURCE.length-1}`}},res=>{
    if(res.statusCode!==206){res.resume();return no(new Error(res.statusCode===404||res.statusCode===403?'Apple no longer hosts this macOS installer. Check for an app update.':`Apple's server answered ${res.statusCode}.`))}
    ok(res)});
  r.setTimeout(60000,()=>r.destroy(new Error('The connection to Apple timed out.')));r.on('error',no)})}

// Pull-style reader over an async iterable of buffers
function reader(src){const it=src[Symbol.asyncIterator]();let q=[],n=0;return async want=>{
  while(n<want){const{value,done}=await it.next();if(done)throw new Error('The download ended early. Try again.');q.push(value);n+=value.length}
  const b=q.length===1?q[0]:Buffer.concat(q);q=[b.subarray(want)];n=b.length-want;return b.subarray(0,want)}}

async function unxz(buf){const{XzReadableStream}=require('xz-decompress');
  const s=new XzReadableStream(new ReadableStream({start(c){c.enqueue(new Uint8Array(buf));c.close()}}));
  const out=[];for await(const c of s)out.push(Buffer.from(c));return Buffer.concat(out)}

async function* pbzx(read){
  if((await read(4)).toString('latin1')!=='pbzx')throw new Error('Unexpected data from Apple.');await read(8);
  for(;;){const h=await read(16),c=Number(h.readBigUInt64BE(8));if(c>1<<27)throw new Error('Unexpected data from Apple.');
    const d=await read(c);yield d.subarray(0,6).equals(Buffer.from([0xfd,0x37,0x7a,0x58,0x5a,0]))?await unxz(d):Buffer.from(d)}}

async function extract(){
  const res=await open();let got=0,last=-1;const inflate=zlib.createInflateRaw();
  res.on('data',d=>{got+=d.length;const p=Math.floor(got/SOURCE.length*100);if(p!==last)report('Downloading from Apple',last=p)});
  res.on('error',e=>inflate.destroy(e));res.on('aborted',()=>inflate.destroy(new Error('The download was interrupted. Try again.')));res.pipe(inflate);
  const read=reader(pbzx(reader(inflate)));
  try{const h=await read(6),head=await read(h.readUInt16LE(4)-6);
    if(h.toString('latin1',0,4)!=='YAA1'||!head.includes(SOURCE.entry))throw new Error('Unexpected data from Apple.');
    const font=Buffer.from(await read(SOURCE.size));
    if(crypto.createHash('sha256').update(font).digest('hex')!==SOURCE.sha256)throw new Error('The downloaded font failed its check. Try again.');
    return font}finally{res.destroy();inflate.destroy()}}

// --- PNG: mirror horizontally without touching colour data or metadata ---
const crcT=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});
const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^c>>>8;return~c>>>0};
function flipPng(png){
  const out=[png.subarray(0,8)],idat=[];let p=8,w,h,bits,ch,at=-1;
  while(p<png.length){const l=png.readUInt32BE(p),t=png.toString('latin1',p+4,p+8),d=png.subarray(p+8,p+8+l);
    if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ch={0:1,2:3,3:1,4:2,6:4}[d[9]];bits=d[8]*ch;if(d[12])throw new Error('interlaced PNG')}
    if(t==='IDAT'){if(at<0){at=out.length;out.push(null)}idat.push(d)}else out.push(png.subarray(p,p+12+l));p+=12+l}
  const raw=zlib.inflateSync(Buffer.concat(idat)),stride=Math.ceil(w*bits/8),bpp=Math.max(1,bits>>3),img=Buffer.alloc((stride+1)*h);let prev=Buffer.alloc(stride);
  for(let y=0;y<h;y++){const s=y*(stride+1),f=raw[s],row=Buffer.from(raw.subarray(s+1,s+1+stride));
    for(let i=0;i<stride;i++){const a=i>=bpp?row[i-bpp]:0,b=prev[i],c=i>=bpp?prev[i-bpp]:0;let v=0;
      if(f===1)v=a;else if(f===2)v=b;else if(f===3)v=a+b>>1;else if(f===4){const q=a+b-c,x=Math.abs(q-a),z=Math.abs(q-b),k=Math.abs(q-c);v=x<=z&&x<=k?a:z<=k?b:c}
      row[i]=row[i]+v&255}
    const o=Buffer.alloc(stride);
    if(bits>=8)for(let x=0;x<w;x++)row.copy(o,(w-1-x)*bpp,x*bpp,x*bpp+bpp);
    else for(let x=0;x<w;x++){const m=(1<<bits)-1,g=n=>8-bits-n*bits%8,v=row[x*bits>>3]>>g(x)&m,t=w-1-x;o[t*bits>>3]|=v<<g(t)}
    o.copy(img,s+1);prev=row}
  const z=zlib.deflateSync(img,{level:9}),c=Buffer.alloc(z.length+12);c.writeUInt32BE(z.length,0);c.write('IDAT',4,'latin1');z.copy(c,8);c.writeUInt32BE(crc(c.subarray(4,8+z.length)),8+z.length);
  out[at]=c;return Buffer.concat(out)}

// --- Font: turn "flip" glyph references (unknown to older macOS) into real images ---
function bake(D){
  const nf=D.readUInt32BE(8),fonts=[];
  for(let i=0;i<nf;i++){const o=D.readUInt32BE(12+4*i),n=D.readUInt16BE(o+4),t=[];
    for(let k=0;k<n;k++){const e=o+12+16*k;t.push({tag:D.toString('latin1',e,e+4),off:D.readUInt32BE(e+8),len:D.readUInt32BE(e+12)})}fonts.push({head:D.subarray(o,o+12),t})}
  const get=t=>fonts[0].t.find(x=>x.tag===t),sb=get('sbix'),X=D.subarray(sb.off,sb.off+sb.len),ng=D.readUInt16BE(get('maxp').off+4),ns=X.readUInt32BE(4),strikes=[];
  for(let k=0;k<ns;k++){
    const o=X.readUInt32BE(8+4*k),G=[];for(let g=0;g<ng;g++)G.push(X.subarray(o+X.readUInt32BE(o+4+4*g),o+X.readUInt32BE(o+8+4*g)));
    const src=G.slice();src.forEach((g,i)=>{if(g.length&&g.toString('latin1',4,8)==='flip')G[i]=Buffer.concat([g.subarray(0,4),Buffer.from('png '),flipPng(src[g.readUInt16BE(8)].subarray(8))])});
    const h=Buffer.alloc(4+4*(ng+1));X.copy(h,0,o,o+4);let q=h.length;G.forEach((g,i)=>{h.writeUInt32BE(q,4+4*i);q+=g.length});h.writeUInt32BE(q,4+4*ng);
    strikes.push(Buffer.concat([h,...G,Buffer.alloc(-q&3)]));report('Preparing the font',Math.round((k+1)/ns*100))}
  const sh=Buffer.alloc(8+4*ns);X.copy(sh,0,0,8);let q=sh.length;strikes.forEach((s,i)=>{sh.writeUInt32BE(q,8+4*i);q+=s.length});
  const N=Buffer.concat([sh,...strikes]);
  let pos=12+4*nf;const hd=[Buffer.alloc(pos)],blobs=[],seen=new Map();D.copy(hd[0],0,0,4);hd[0].writeUInt32BE(0x10000,4);hd[0].writeUInt32BE(nf,8);
  fonts.forEach((f,i)=>{hd[0].writeUInt32BE(pos,12+4*i);pos+=12+16*f.t.length});
  for(const f of fonts){hd.push(f.head);for(const t of f.t){const key=t.off+':'+t.len;
    if(!seen.has(key)){let b=t.tag==='sbix'?N:D.subarray(t.off,t.off+t.len);const len=b.length;if(len&3)b=Buffer.concat([b,Buffer.alloc(-len&3)]);let s=0;for(let i=0;i<b.length;i+=4)s=s+b.readUInt32BE(i)>>>0;seen.set(key,[s,pos,len]);blobs.push(b);pos+=b.length}
    const e=Buffer.alloc(16);e.write(t.tag,0,'latin1');seen.get(key).forEach((v,i)=>e.writeUInt32BE(v,4+4*i));hd.push(e)}}
  return Buffer.concat([...hd,...blobs])}

async function install(dest){
  const font=bake(await extract());report('Installing',100);
  fs.mkdirSync(path.dirname(dest),{recursive:true});const tmp=dest+'.part';fs.writeFileSync(tmp,font);
  if(fs.existsSync(dest)&&!fs.existsSync(dest+'.previous'))fs.renameSync(dest,dest+'.previous');
  fs.renameSync(tmp,dest)}
module.exports={extract,bake,flipPng,install};
if(require.main===module)install(process.argv[2]).then(()=>{process.send?.({done:true});process.exit(0)},e=>{process.send?process.send({error:e.message}):console.error(e);process.exitCode=1;process.disconnect?.()});
