const $=i=>document.getElementById(i),q=$('q'),list=$('list'),pop=$('pop'),COLS=9;
var busy='';let st={recents:[],tone:0},btns=[],cur=-1,flash=0;
const by=new Map(); for(const t of EMOJI)for(const i of t.items){by.set(i.e,i);for(const[v]of i.s)by.set(v,{e:v,n:i.n,k:i.k,s:[],w:i.w})}
const toned=i=>{const v=st.tone&&i.s.find(x=>x[1]===st.tone);return v?v[0]:i.e};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g,'').replace(/[أإآ]/g,'ا');
for(const t of EMOJI)for(const i of t.items){i.nn=norm(i.n);i.kk=norm(i.k)}
function sect(name,items){
  const s=document.createElement('section'),h=document.createElement('h2'),g=document.createElement('div');h.textContent=name;g.className='g em';
  for(const i of items){const b=document.createElement('button');b.textContent=toned(i);b.title=i.n;b.setAttribute('aria-label',i.n);b.tabIndex=-1;b._i=i;g.append(b)}
  s.style.containIntrinsicHeight=(Math.ceil(items.length/COLS)*40+30)+'px';s.append(h,g);list.append(s);return s}
const TOP={tired:'🫩',exhausted:'🫩',heart:'❤️',love:'❤️',laugh:'😂',lol:'😂',cry:'😭',sad:'😢',skull:'💀',dead:'💀',yes:'🙂‍↕️',no:'🙂‍↔️',ok:'👌',kiss:'😘',sleep:'😴',happy:'😄',angry:'😡',party:'🎉','قلب':'❤️','متعب':'🫩','تعبان':'🫩','ضحك':'😂','بكاء':'😭'};
function score(i,w){let n=0;for(const x of w){const a=i.nn.split(/[ :,-]+/),b=i.kk.split(/[ :,-]+/);
  if(i.nn===x)n+=10;else if(a.includes(x))n+=6;else if(b.includes(x))n+=5;else if(a.some(y=>y.startsWith(x)))n+=4;else if(b.some(y=>y.startsWith(x)))n+=2;else if(x.length>2&&(i.nn.includes(x)||i.kk.includes(x)))n+=1;else return 0}return n}
function render(){
  list.replaceChildren();pop.style.display='none';const w=norm(q.value).split(/\s+/).filter(Boolean);
  if(w.length){
    const r=[];for(const t of EMOJI)for(const i of t.items){const n=score(i,w)+(st.recents.includes(i.e)?.5:0)+(TOP[w.join(' ')]===i.e?50:0);if(n>=1)r.push([n,i])}
    r.sort((a,b)=>b[0]-a[0]);
    if(r.length)sect(r.length===1?'1 result':r.length+' results',r.map(x=>x[1]));else{const d=document.createElement('div');d.id='none';d.textContent='No emoji found';list.append(d)}
  }else{
    const rec=st.recents.map(e=>by.get(e)).filter(Boolean);if(rec.length)sect('Recently used',rec.slice(0,18));
    EMOJI.forEach((t,n)=>sect(t.name,t.items).id='c'+n);
    sect('New (added after Monterey)',EMOJI.flatMap(t=>t.items).filter(i=>i.w)).id='c8';
  }
  btns=[...list.querySelectorAll('.g button')];cur=-1;list.scrollTop=0;if(w.length)sel(0);else info();tabs()}
function info(t){$('name').textContent=t||busy||(btns[cur]?btns[cur]._i.n:'Right-click for skin tones')}
function sel(n,scroll=true){btns[cur]?.classList.remove('on');cur=Math.max(-1,Math.min(btns.length-1,n));const b=btns[cur];if(b){b.classList.add('on');if(scroll)b.scrollIntoView({block:'nearest'})}if(Date.now()>flash)info()}
async function pick(e,base,keep){const r=await api.pick({emoji:e,base,keep});if(r?.copied){flash=Date.now()+1500;info('Copied '+e+'  Paste with ⌘V')}}
function variants(b,i,cb){
  if(!i.s.length)return;pop.replaceChildren();for(const e of[i.e,...i.s.map(x=>x[0])]){const o=document.createElement('button');o.textContent=e;o.onclick=()=>{pop.style.display='none';cb(e)};pop.append(o)}
  pop.style.display='grid';const r=b.getBoundingClientRect(),h=pop.offsetHeight,w=pop.offsetWidth;
  pop.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';pop.style.top=(r.top-h-4>6?r.top-h-4:Math.min(innerHeight-h-6,r.bottom+4))+'px'}
list.onclick=e=>{const b=e.target.closest('.g button');if(b)pick(b.textContent,b._i.e,e.shiftKey)};
list.oncontextmenu=e=>{e.preventDefault();const b=e.target.closest('.g button');if(b)variants(b,b._i,v=>pick(v,v))};
list.onmousemove=e=>{const b=e.target.closest('.g button');if(b&&btns[cur]!==b)sel(btns.indexOf(b),false)};
document.addEventListener('mousedown',e=>{if(!pop.contains(e.target))pop.style.display='none'});
const hand=by.get('✋'); function tone(){$('tone').textContent=toned(hand)}
$('tone').onclick=()=>variants($('tone'),hand,e=>{st.tone=hand.s.find(x=>x[0]===e)?.[1]||0;api.tone(st.tone);tone();render();q.focus()});
const icons=['😀','🐻','🍔','⚽','✈️','💡','❤️','🏳️','🆕'];
icons.forEach((x,n)=>{const b=document.createElement('button');b.className='em';b.textContent=x;b.title=n<8?EMOJI[n].name:'New emoji';b.setAttribute('aria-label',b.title);b.tabIndex=-1;b.onclick=()=>{if(q.value){q.value='';render()}const s=$('c'+n);s.scrollIntoView();tabs();q.focus()};$('tabs').append(b)});
function tabs(){let k=-1;for(let n=0;n<9;n++){const s=$('c'+n);if(s&&s.offsetTop<=list.scrollTop+20)k=n}[...$('tabs').children].forEach((b,n)=>b.classList.toggle('on',n===(k<0&&!q.value?0:k)))}
list.onscroll=tabs;q.oninput=render;
function vert(d){const b=btns[cur];if(!b)return sel(0);const r=b.getBoundingClientRect(),x=r.left;let best=-1,bd=1e9,row=null;
  for(let n=cur+d;n>=0&&n<btns.length;n+=d){const o=btns[n].getBoundingClientRect();if(Math.abs(o.top-r.top)<4)continue;if(row===null)row=o.top;if(Math.abs(o.top-row)>4)break;const z=Math.abs(o.left-x);if(z<bd){bd=z;best=n}}
  if(best>=0)sel(best)}
addEventListener('keydown',e=>{
  if(e.isComposing)return;const k=e.key;
  if(k==='Escape'){e.preventDefault();if(pop.style.display==='grid')pop.style.display='none';else if(q.value){q.value='';render()}else api.hide()}
  else if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();vert(k==='ArrowDown'?1:-1)}
  else if((k==='ArrowRight'||k==='ArrowLeft')&&cur>=0){e.preventDefault();sel(Math.max(0,cur+(k==='ArrowRight'?1:-1)))}
  else if(k==='Enter'){e.preventDefault();const b=btns[cur];if(b)pick(b.textContent,b._i.e,e.shiftKey)}
  else if(!e.metaKey&&!e.ctrlKey&&k.length===1)q.focus()});
$('font').onclick=()=>api.font();api.onStatus(s=>{busy=s;info()});
$('trust').onclick=()=>api.trust();
api.onOpen(s=>{st=s;$('trust').hidden=s.trusted;$('font').hidden=!s.offerFont;q.value='';tone();render();q.focus()});tone();render();
