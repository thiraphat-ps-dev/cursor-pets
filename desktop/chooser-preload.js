'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('host',{on:f=>ipcRenderer.on('conf',(_,c)=>f(c)),tell:o=>ipcRenderer.send('choose',o)});
