'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('host',{on:f=>ipcRenderer.on('cat',(_,...a)=>f(...a)),home:o=>ipcRenderer.send('home',o),ready:(...a)=>ipcRenderer.send('ready',...a)});
