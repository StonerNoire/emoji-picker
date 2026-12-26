const {app,BrowserWindow,Tray,Menu,globalShortcut,clipboard,ipcMain,screen,systemPreferences,nativeImage,shell,dialog}=require('electron');
const {execFile,fork}=require('child_process'),fs=require('fs'),path=require('path');
const mac=process.platform==='darwin';
if(process.env.EP_DATA) app.setPath('userData',process.env.EP_DATA);
if(!app.requestSingleInstanceLock()) app.quit();
let win,tray,quitting=false,combo=null,hiddenAt=0;
const file=()=>path.join(app.getPath('userData'),'state.json');
let state={recents:[],tone:0,counts:{}};
const load=()=>{try{const s=JSON.parse(fs.readFileSync(file(),'utf8'));state={recents:Array.isArray(s.recents)?s.recents:[],tone:+s.tone||0}}catch{}};
const save=()=>{try{fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(file(),JSON.stringify(state))}catch(e){console.error(e)}};
const trusted=()=>mac&&systemPreferences.isTrustedAccessibilityClient(false);
const SHORTCUTS=['Control+Command+Space','Control+Alt+Space','Command+Shift+E'];
const pretty=c=>c?c.replace('Control','⌃').replace('Command','⌘').replace('Alt','⌥').replace('Shift','⇧').replace(/\+/g,' '):'menu bar icon';

const fontPath=()=>process.env.EP_FONT||path.join(app.getPath('home'),'Library','Fonts','Apple Color Emoji.ttc');
const hasFont=()=>fs.existsSync(fontPath());
// macOS 26.4 and later already include Emoji 17
const needsFont=()=>{const[a,b]=process.getSystemVersion().split('.').map(Number);return mac&&(a<26||a===26&&b<4)};
let job=null;
const status=t=>{tray?.setTitle(t?' '+t:'');win?.webContents.send('status',t||'')};
const ask=o=>{app.focus({steal:true});return dialog.showMessageBox({title:'Emoji Picker',...o})};
async function installFont(){
  if(job)return;
  const r=await ask({type:'question',buttons:['Download','Cancel'],defaultId:0,cancelId:1,message:'Get the newer Apple emoji?',
    detail:'This downloads about 190 MB from Apple and adds a newer Apple Color Emoji font to your user account only. macOS itself is not changed, and you can remove it at any time.\n\nThe font belongs to Apple. Check that your macOS licence allows this use.'});
  if(r.response!==0||job)return;
  job=fork(path.join(__dirname,'font.js'),[fontPath()]);let end=null;
  job.on('message',m=>{if(m.stage)status(`${m.stage} ${m.pct}%`);else end=m});
  job.on('error',e=>{end={error:e.message}});
  job.on('close',()=>{job=null;status('');
    if(end?.done)ask({message:'The new emoji are installed',detail:'Restart your Mac so every app picks them up.'});
    else if(!quitting)ask({type:'error',message:'The emoji could not be installed',detail:end?.error||'The installer stopped unexpectedly.'})});
}
async function removeFont(){
  const r=await ask({type:'question',buttons:['Remove','Cancel'],defaultId:1,cancelId:1,message:'Go back to the original emoji?',detail:'This moves the newer font to the Trash. Restart your Mac afterwards.'});
  if(r.response!==0)return;
  try{await shell.trashItem(fontPath());const old=fontPath()+'.previous';if(fs.existsSync(old))fs.renameSync(old,fontPath())}catch(e){ask({type:'error',message:'The font could not be removed',detail:e.message})}
}

function create(){
  win=new BrowserWindow({width:400,height:460,show:false,frame:false,resizable:false,minimizable:false,maximizable:false,fullscreenable:false,
    skipTaskbar:true,alwaysOnTop:true,...(mac?{type:'panel',vibrancy:'popover',visualEffectState:'active'}:{backgroundColor:'#2b2b2d'}),
    webPreferences:{preload:path.join(__dirname,'preload.js'),backgroundThrottling:false,spellcheck:false}});
  if(mac){win.setAlwaysOnTop(true,'pop-up-menu');win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true})}
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.on('blur',()=>{if(!process.env.EP_TEST)hide()});
  win.on('close',e=>{if(!quitting){e.preventDefault();hide()}});
  win.loadFile(path.join(__dirname,'index.html'));
}
function hide(){if(win&&win.isVisible()){win.hide();hiddenAt=Date.now()}}
function show(){
  const p=screen.getCursorScreenPoint(),a=screen.getDisplayNearestPoint(p).workArea,[w,h]=win.getSize();
  const x=Math.min(Math.max(p.x-w/2,a.x+8),a.x+a.width-w-8);
  let y=p.y+16; if(y+h>a.y+a.height-8) y=p.y-h-16; y=Math.min(Math.max(y,a.y+8),a.y+a.height-h-8);
  win.setPosition(Math.round(x),Math.round(y)); win.show(); win.focus();
  win.webContents.send('open',{...state,trusted:trusted(),shortcut:pretty(combo),offerFont:needsFont()&&!hasFont()&&!job});
}
// The click that opens from the menu bar first blurs (hides) the window, so ignore a re-open right after.
const toggle=()=>win.isVisible()?hide():Date.now()-hiddenAt>250&&show();
function menu(){
  const m=Menu.buildFromTemplate([
    {label:`Open Emoji Picker   (${pretty(combo)})`,click:()=>setTimeout(show,120)},{type:'separator'},
    {label:'Insert emoji automatically',type:'checkbox',checked:trusted(),click:()=>askTrust()},
    {label:'Open at login',type:'checkbox',checked:app.getLoginItemSettings().openAtLogin,click:i=>app.setLoginItemSettings({openAtLogin:i.checked})},
    ...(needsFont()||hasFont()?[{type:'separator'},job?{label:'Installing the new emoji…',enabled:false}:hasFont()?{label:'Remove the newer Apple emoji…',click:removeFont}:{label:'Get the newer Apple emoji…',click:installFont}]:[]),
    {type:'separator'},{label:'Quit Emoji Picker',click:()=>{quitting=true;app.quit()}}]);
  tray.popUpContextMenu(m);
}
function askTrust(){if(!mac)return; if(trusted())shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility'); else systemPreferences.isTrustedAccessibilityClient(true)}
ipcMain.handle('pick',(_,{emoji,base,keep})=>{
  if(typeof emoji!=='string'||!emoji)return;
  clipboard.writeText(emoji);
  state.recents=[base||emoji,...state.recents.filter(x=>x!==(base||emoji))].slice(0,36); save();
  if(keep)return {copied:true};
  const auto=trusted(); 
  if(auto){hide(); setTimeout(()=>execFile('/usr/bin/osascript',['-e','tell application "System Events" to key code 9 using command down'],e=>e&&console.error('paste failed',e.message)),130)}
  else setTimeout(hide,650);
  return {copied:!auto};
});
ipcMain.on('tone',(_,t)=>{state.tone=Math.max(0,Math.min(5,t|0));save()});
ipcMain.on('hide',hide); ipcMain.on('font',()=>{hide();installFont()}); ipcMain.on('trust',()=>{hide();askTrust()});
app.on('second-instance',()=>win&&show()); app.on('activate',()=>win&&show());
app.on('window-all-closed',()=>{}); app.on('before-quit',()=>{quitting=true;job?.kill()}); app.on('will-quit',()=>globalShortcut.unregisterAll());
app.whenReady().then(()=>{
  if(mac&&app.dock)app.dock.hide();
  load(); create();
  for(const c of SHORTCUTS){try{if(globalShortcut.register(c,toggle)){combo=c;break}}catch{}}
  try{
    const img=nativeImage.createFromPath(path.join(__dirname,'trayTemplate.png')); img.setTemplateImage(true);
    tray=new Tray(img); tray.setToolTip('Emoji Picker'); tray.on('click',toggle); tray.on('right-click',menu);
  }catch(e){console.error('tray',e.message)}
  win.webContents.once('did-finish-load',()=>{ if(!app.getLoginItemSettings().wasOpenedAtLogin)show() });
});
