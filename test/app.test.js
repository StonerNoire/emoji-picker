// Drives the real app. On Linux run it under xvfb-run.
const {_electron}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os');const EPD=path.join(os.tmpdir(),'emoji-picker-test');let failed=0;
(async()=>{fs.rmSync(EPD,{recursive:true,force:true});
const go=()=>_electron.launch({executablePath:require('electron'),args:['--no-sandbox',require('path').join(__dirname,'..')],env:{...process.env,EP_DATA:EPD,EP_TEST:'1'}});
let a=await go(),p=await a.firstWindow();p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('CON',m.text()));a.process().stderr.on('data',d=>/Error|main.js/.test(d)&&console.log('MAIN',String(d).slice(0,300)));
await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(1200);const T=(n,x)=>{console.log(x?'PASS':'FAIL',n);if(!x)failed++};
const clip=()=>a.evaluate(({clipboard})=>clipboard.readText()),vis=()=>a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible()),show=async()=>{await a.evaluate(({app})=>app.emit('second-instance'));await p.waitForTimeout(250)};
T('opens',await vis());T('first tab lit',await p.locator('#tabs button').first().evaluate(b=>b.className.includes('on')));for(const n of [7,3,5]){await p.locator('#tabs button').nth(n).click();await p.waitForTimeout(150);T('tab '+n,await p.locator('#tabs button').nth(n).evaluate(b=>b.className.includes('on'))&&await p.evaluate(n=>Math.abs(document.getElementById('c'+n).getBoundingClientRect().top-list.getBoundingClientRect().top)<4,n))}await p.locator('#tabs button').first().click();await p.waitForTimeout(150);T('all emoji',await p.locator('.g button').count()>1900);
for(const[w,e]of[['tired','🫩'],['shaking','🫨'],['orca','🫍'],['phoenix','🐦‍🔥'],['pink heart','🩷'],['heart','❤️'],['joy','😂'],['pizza','🍕'],['egypt','🇪🇬'],['قلب','❤️'],['متعب','🫩'],['بيتزا','🍕'],['fire','🔥']]){await p.fill('#q',w);const r=await p.locator('.g button').allTextContents();if(e)T('search '+w,r.slice(0,3).includes(e))}
await p.fill('#q','tired');await p.keyboard.press('Enter');await p.waitForTimeout(100);T('enter copies',(await clip())===(await p.locator('.g button').first().textContent()));await p.waitForTimeout(900);T('hides after pick',!(await vis()));
await show();T('reopens',await vis());T('query cleared',await p.inputValue('#q')==='');T('recents',(await p.locator('h2').first().textContent())==='Recently used');
await p.fill('#q','zzzz');T('empty state',await p.locator('#none').count()===1);await p.keyboard.press('Escape');T('esc clears',await p.inputValue('#q')==='');
await p.fill('#q','waving hand');await p.locator('.g button').first().click({button:'right'});T('tone popup',await p.locator('#pop button').count()===6);await p.locator('#pop button').nth(3).click();await p.waitForTimeout(100);T('tone copied',(await clip())==='👋🏽');await p.waitForTimeout(900);
await show();await p.click('#tone');await p.locator('#pop button').nth(5).click();await p.fill('#q','thumbs up');T('default tone',(await p.locator('.g button').first().textContent())==='👍🏿');
await p.fill('#q','');for(let i=0;i<4;i++)await p.keyboard.press('ArrowDown');T('arrows',await p.locator('.g button.on').count()===1);
await p.locator('#tabs button').nth(8).click();await p.waitForTimeout(200);T('new tab',await p.locator('#tabs button').nth(8).evaluate(b=>b.className.includes('on')));
await p.fill('#q','fire');await p.locator('.g button').first().click({modifiers:['Shift']});await p.waitForTimeout(900);T('shift keeps open',await vis());
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(100);T('esc hides',!(await vis()));
await a.evaluate(({app})=>app.quit()).catch(()=>{});await new Promise(r=>setTimeout(r,800));
a=await go();p=await a.firstWindow();await p.waitForTimeout(1000);const r=await p.locator('.g button').allTextContents();T('persisted',r[0]==='🔥');T('tone persisted',(await p.locator('#tone').textContent())==='✋🏿');await a.evaluate(({app})=>app.quit()).catch(()=>{});
process.exit(failed?1:0)})().catch(e=>{console.error(e);process.exit(1)})
