const fs=require('fs');
const d=require('emojibase-data/en/data.json'), sc=require('emojibase-data/en/shortcodes/emojibase.json');
const ann=l=>({...require(`cldr-annotations-full/annotations/${l}/annotations.json`).annotations.annotations});
const ar=ann('ar'); let ard={}; try{ard=require('cldr-annotations-derived-full/annotationsDerived/ar/annotations.json').annotationsDerived.annotations}catch{}
const strip=s=>s.replace(/\uFE0F/g,'');
const extra={'1FAE9':'exhausted sleepy done dead','1F602':'lol lmao','1F62D':'sob crying','1F480':'dead im dead','1FAE8':'shook','1F642-200D-2194-FE0F':'no nope','1F642-200D-2195-FE0F':'yes yep nod'};
const tabs=[['Smileys & People',[0,1]],['Animals & Nature',[3]],['Food & Drink',[4]],['Activities',[6]],['Travel & Places',[5]],['Objects',[7]],['Symbols',[8]],['Flags',[9]]];
const out=tabs.map(([name,gs])=>({name,items:d.filter(e=>gs.includes(e.group)&&e.version<18).sort((a,b)=>a.order-b.order).map(e=>{
  const a=ar[strip(e.emoji)]||ar[e.emoji]||ard[strip(e.emoji)]||{}; const s=[].concat(sc[e.hexcode]||[]);
  return {e:e.emoji,n:e.label,k:[...(e.tags||[]),...s.map(x=>x.replace(/_/g,' ')),extra[e.hexcode]||'',...(a.tts||[]),...(a.default||[])].join(' ').toLowerCase(),
    // single-tone variants in light->dark order, then mixed-tone pairs
    s:(e.skins||[]).filter(x=>x.version<18).sort((x,y)=>Array.isArray(x.tone)-Array.isArray(y.tone)||(Array.isArray(x.tone)?0:x.tone-y.tone)).map(x=>[x.emoji,Array.isArray(x.tone)?0:x.tone]),
    w:e.version>=15?1:0}})}));
fs.writeFileSync('src/emoji.js','window.EMOJI='+JSON.stringify(out));

