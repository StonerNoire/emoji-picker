// Usage: node scripts/package.js [x64|arm64]   (run on a Mac so the app gets signed)
const {packager}=require('@electron/packager'),{execFileSync:run}=require('child_process'),path=require('path');
const arch=process.argv[2]||process.arch;
run(process.execPath,[require.resolve('electron/install.js')],{stdio:'inherit'}); // npm no longer downloads Electron by itself; its licence file is needed below
packager({dir:path.join(__dirname,'..'),out:'out',platform:'darwin',arch,overwrite:true,name:'Emoji Picker',appBundleId:'local.emoji.picker',appCategoryType:'public.app-category.utilities',icon:'build/icon.icns',asar:true,
  extraResource:['THIRD_PARTY.md','node_modules/electron/dist/LICENSES.chromium.html'],
  ignore:[/^\/(out|test|scripts|build|\.github|\.gitignore|package-lock\.json)($|\/)/],
  extendInfo:{LSUIElement:true,NSAppleEventsUsageDescription:'Emoji Picker uses this to insert the emoji you choose into the app you are typing in.'}}).then(([dir])=>{
  if(process.platform!=='darwin')return console.log('Built without a signature (not on a Mac):',dir);
  const name=arch==='x64'?'Intel':'Apple-Silicon';
  run('bash',[path.join(__dirname,'dmg.sh'),path.join(dir,'Emoji Picker.app'),`Emoji-Picker-${name}.dmg`],{stdio:'inherit'})}).catch(e=>{console.error(e);process.exit(1)});
