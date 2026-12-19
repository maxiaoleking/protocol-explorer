const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopEnv', {
  isElectron: true,
  platform: process.platform,
  onJumpProtocol: (handler) => {
    const listener = (_event, protocolId) => {
      if (typeof handler === 'function') handler(protocolId);
    };
    ipcRenderer.on('pe:jump-protocol', listener);
    return () => ipcRenderer.removeListener('pe:jump-protocol', listener);
  },
});
