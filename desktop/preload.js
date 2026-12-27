'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('host',{on:f=>ipcRenderer.on('cat',(_,...a)=>f(...a)),ready:(...a)=>ipcRenderer.send('ready',...a)});
