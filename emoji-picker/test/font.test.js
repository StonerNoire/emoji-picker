// Fast offline checks for the PNG mirroring used on older macOS.
const {flipPng}=require('../src/font.js'),zlib=require('zlib'),assert=require('assert');
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c&1?0xedb88320^c>>>1:c>>>1}return~c>>>0};
const chunk=(t,d)=>{const b=Buffer.alloc(d.length+12);b.writeUInt32BE(d.length);b.write(t,4,'latin1');d.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+d.length)),8+d.length);return b};
function png(w,h,depth,type,rows){const i=Buffer.alloc(13);i.writeUInt32BE(w);i.writeUInt32BE(h,4);i[8]=depth;i[9]=type;return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n','latin1'),chunk('IHDR',i),chunk('IDAT',zlib.deflateSync(Buffer.concat(rows.map(r=>Buffer.from([0,...r]))))),chunk('IEND',Buffer.alloc(0))])}
for(const a of [png(3,2,8,6,[[...Array(12).keys()],[...Array(12).keys()].map(x=>x*9)]),png(5,1,4,3,[[0x12,0x34,0x50]]),png(9,1,1,3,[[0b10110000,0b10000000]])]){const px=p=>zlib.inflateSync(p.subarray(41,41+p.readUInt32BE(33))).toString('hex'),b=flipPng(a);assert.notStrictEqual(px(b),px(a));assert.strictEqual(px(flipPng(b)),px(a),'mirroring twice must give the original')}
console.log('PASS font');
