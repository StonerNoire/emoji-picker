const {contextBridge,ipcRenderer:r}=require('electron');
contextBridge.exposeInMainWorld('api',{pick:o=>r.invoke('pick',o),tone:t=>r.send('tone',t),hide:()=>r.send('hide'),font:()=>r.send('font'),onStatus:f=>r.on('status',(_,s)=>f(s)),trust:()=>r.send('trust'),onOpen:f=>r.on('open',(_,s)=>f(s))});
