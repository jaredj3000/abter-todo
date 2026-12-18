const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('data:load'),
  save: tasks => ipcRenderer.invoke('data:save', tasks),
  info: () => ipcRenderer.invoke('app:info'),
  openDataDir: () => ipcRenderer.invoke('app:openDataDir'),
  importFile: () => ipcRenderer.invoke('app:importFile'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onExternal: cb => ipcRenderer.on('data:external', (_e, d) => cb(d)),
  onUpdate: cb => ipcRenderer.on('update', (_e, d) => cb(d))
});
