const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('data:load'),
  save: tasks => ipcRenderer.invoke('data:save', tasks),
  info: () => ipcRenderer.invoke('app:info'),
  openDataDir: () => ipcRenderer.invoke('app:openDataDir'),
  importFile: () => ipcRenderer.invoke('app:importFile'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  onExternal: cb => ipcRenderer.on('data:external', (_e, d) => cb(d)),
  onUpdate: cb => ipcRenderer.on('update', (_e, d) => cb(d)),
  gcal: {
    status: () => ipcRenderer.invoke('gcal:status'),
    setClient: (id, secret) => ipcRenderer.invoke('gcal:setClient', id, secret),
    connect: () => ipcRenderer.invoke('gcal:connect'),
    sync: () => ipcRenderer.invoke('gcal:sync'),
    disconnect: () => ipcRenderer.invoke('gcal:disconnect'),
    open: () => ipcRenderer.invoke('gcal:open'),
    onStatus: cb => ipcRenderer.on('gcal:status', (_e, d) => cb(d))
  }
});
