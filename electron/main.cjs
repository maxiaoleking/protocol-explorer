const { app, BrowserWindow, Menu, Tray, nativeImage, shell } = require('electron');
const path = require('node:path');

const isDev = process.env.ELECTRON_DEV === '1';

let mainWindow = null;
let tray = null;
let isQuitting = false;

const QUICK_PROTOCOLS = [
  { id: 'tcp', label: 'TCP 传输控制协议' },
  { id: 'udp', label: 'UDP 用户数据报协议' },
  { id: 'arp', label: 'ARP 地址解析协议' },
  { id: 'vlan-stp', label: 'VLAN / STP 防环' },
  { id: 'lacp', label: 'LACP 链路聚合' },
  { id: 'icmp', label: 'ICMPv4 诊断与差错' },
  { id: 'ipv6-ndp', label: 'IPv6 & NDP 邻居发现' },
  { id: 'nat', label: 'NAT / PAT 地址转换' },
  { id: 'dns', label: 'DNS 域名解析' },
  { id: 'dhcp', label: 'DHCP 动态配置' },
  { id: 'http-tls', label: 'TLS 1.3 & HTTPS' },
  { id: 'ipsec', label: 'IPsec VPN (IKEv2+ESP)' },
  { id: 'ospf', label: 'OSPF 路由协议' },
  { id: 'bgp', label: 'BGP-4 边界网关' },
  { id: 'vrrp', label: 'VRRP 网关冗余' },
];

function showWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function toggleWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide();
  } else {
    showWindow();
  }
}

function jumpToProtocol(protocolId) {
  showWindow();
  if (mainWindow && mainWindow.webContents) {
    mainWindow.webContents.send('pe:jump-protocol', protocolId);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#090c12',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Closing the window hides it to the macOS menu bar instead of quitting.
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

function buildTrayMenu() {
  const loginSettings = app.getLoginItemSettings ? app.getLoginItemSettings() : { openAtLogin: false };
  return Menu.buildFromTemplate([
    { label: '显示主窗口', click: () => showWindow() },
    { label: '隐藏到菜单栏', click: () => mainWindow && mainWindow.hide() },
    { type: 'separator' },
    {
      label: '快速跳转核心协议',
      submenu: QUICK_PROTOCOLS.map((p) => ({
        label: p.label,
        click: () => jumpToProtocol(p.id),
      })),
    },
    { type: 'separator' },
    {
      label: '登录时自动启动',
      type: 'checkbox',
      checked: Boolean(loginSettings.openAtLogin),
      click: (item) => {
        if (app.setLoginItemSettings) {
          app.setLoginItemSettings({ openAtLogin: item.checked });
        }
      },
    },
    { type: 'separator' },
    {
      label: '退出 Protocol Explorer',
      accelerator: 'CmdOrCtrl+Q',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function createTray() {
  const iconPath = path.join(__dirname, 'trayTemplate.png');
  const image = nativeImage.createFromPath(iconPath);
  if (process.platform === 'darwin') {
    image.setTemplateImage(true);
  }
  tray = new Tray(image);
  tray.setToolTip('Protocol Explorer · 网络协议交互与排错实验室');
  tray.setContextMenu(buildTrayMenu());
  tray.on('click', () => toggleWindow());
  tray.on('right-click', () => {
    if (tray) tray.popUpContextMenu(buildTrayMenu());
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showWindow();
  });

  app.whenReady().then(() => {
    createWindow();
    createTray();

    app.on('activate', () => {
      showWindow();
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && isQuitting) app.quit();
  });
}
