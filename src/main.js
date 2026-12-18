// ABTER Todo — main process
// 데이터는 로컬 JSON 한 파일(기본: 문서\ABTER Todo\tasks.json).
// 앱 밖(Claude, GE 에이전트, 사람)이 이 파일을 고치면 감지해서 화면에 반영한다.
const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, shell, dialog, Notification, nativeImage, nativeTheme, safeStorage } = require('electron');
const { createGcal } = require('./gcal');
const { createSlack } = require('./slack');
const { dueReminders, keyOf } = require('./remind');
const path = require('path');
const fs = require('fs');
const os = require('os');
// Windows 11(빌드 22000+)이면 아크릴 유리 배경
const ACRYLIC = process.platform === 'win32' && Number((os.release().split('.')[2]) || 0) >= 22000;

const isDev = !app.isPackaged;
const HOTKEY = 'Control+Alt+T';
let win = null, tray = null, quitting = false;
let lastWritten = '';
let settings = {};
let gcal = null, slack = null;

/* ---------- settings ---------- */
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  const def = { dataDir: path.join(app.getPath('documents'), 'ABTER Todo'), alwaysOnTop: false, notifyHour: 9, lastNotified: '' };
  try { settings = { ...def, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch { settings = def; }
}
function saveSettings() {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (e) { console.error(e); }
}

/* ---------- data file ---------- */
const dataFile = () => path.join(settings.dataDir, 'tasks.json');
const EMPTY = { version: 1, tasks: [] };

function readData() {
  try {
    const raw = fs.readFileSync(dataFile(), 'utf8');
    const d = JSON.parse(raw);
    if (Array.isArray(d)) return { version: 1, tasks: d };
    if (!d || !Array.isArray(d.tasks)) throw new Error('tasks 배열이 없음');
    return d;
  } catch (e) {
    if (e.code === 'ENOENT') { writeData(EMPTY); return EMPTY; }
    return { ...EMPTY, error: String(e.message || e) };
  }
}

function backup() {
  try {
    const dir = path.join(settings.dataDir, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const d = new Date();
    const name = `tasks-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const target = path.join(dir, name);
    if (!fs.existsSync(target) && fs.existsSync(dataFile())) fs.copyFileSync(dataFile(), target);
    const files = fs.readdirSync(dir).filter(f => /^tasks-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    files.slice(0, Math.max(0, files.length - 30)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  } catch (e) { console.error('backup', e); }
}

function writeData(d) {
  fs.mkdirSync(settings.dataDir, { recursive: true });
  backup();
  const body = JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), tasks: d.tasks || [] }, null, 1);
  const tmp = dataFile() + '.tmp';
  fs.writeFileSync(tmp, body, 'utf8');
  fs.renameSync(tmp, dataFile());
  lastWritten = body;
}

let watcher = null, watchTimer = null;
function watchData() {
  if (watcher) watcher.close();
  try {
    fs.mkdirSync(settings.dataDir, { recursive: true });
    watcher = fs.watch(settings.dataDir, (ev, file) => {
      if (file && file !== 'tasks.json') return;
      clearTimeout(watchTimer);
      watchTimer = setTimeout(() => {
        let raw = '';
        try { raw = fs.readFileSync(dataFile(), 'utf8'); } catch { return; }
        if (raw === lastWritten) return;
        lastWritten = raw;
        win && win.webContents.send('data:external', readData());
        gcal && gcal.schedule();
      }, 300);
    });
  } catch (e) { console.error('watch', e); }
}

/* ---------- window ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1080, height: 760, minWidth: 380, minHeight: 480,
    backgroundColor: ACRYLIC ? '#00000000' : (nativeTheme.shouldUseDarkColors ? '#0c0f17' : '#eef2f8'),
    ...(ACRYLIC ? { backgroundMaterial: 'acrylic' } : {}), title: 'ABTER Todo',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    autoHideMenuBar: true, alwaysOnTop: !!settings.alwaysOnTop, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
}
function toggleWindow() {
  if (!win) return;
  if (win.isVisible() && win.isFocused()) win.hide(); else { win.show(); win.focus(); }
}

/* ---------- tray ---------- */
function buildTrayMenu() {
  const login = app.getLoginItemSettings().openAtLogin;
  return Menu.buildFromTemplate([
    { label: '열기', click: () => { win.show(); win.focus(); } },
    { type: 'separator' },
    { label: '항상 위에 표시', type: 'checkbox', checked: !!settings.alwaysOnTop, click: m => { settings.alwaysOnTop = m.checked; win.setAlwaysOnTop(m.checked); saveSettings(); } },
    { label: '윈도우 시작 시 실행', type: 'checkbox', checked: login, click: m => app.setLoginItemSettings({ openAtLogin: m.checked, args: ['--hidden'] }) },
    { type: 'separator' },
    { label: '데이터 폴더 열기', click: () => shell.openPath(settings.dataDir) },
    { label: '데이터 폴더 바꾸기…', click: changeDataDir },
    { label: '업데이트 확인', click: () => checkUpdates(true) },
    { type: 'separator' },
    { label: `버전 ${app.getVersion()}`, enabled: false },
    { label: '종료', click: () => { quitting = true; app.quit(); } }
  ]);
}
function createTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', process.platform === 'win32' ? 'tray16.png' : 'tray.png'));
  tray = new Tray(img);
  tray.setToolTip(`ABTER Todo (${HOTKEY.replace('Control', 'Ctrl')})`);
  tray.setContextMenu(buildTrayMenu());
  tray.on('click', toggleWindow);
}
async function changeDataDir() {
  const r = await dialog.showOpenDialog(win, { title: '데이터 폴더 선택', defaultPath: settings.dataDir, properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return;
  const old = readData();
  settings.dataDir = r.filePaths[0]; saveSettings();
  if (!fs.existsSync(dataFile())) writeData(old);
  watchData();
  win.webContents.send('data:external', readData());
  tray.setContextMenu(buildTrayMenu());
}

/* ---------- daily notification ---------- */
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function notifyToday() {
  const now = new Date(), today = ymd(now);
  if (settings.lastNotified === today || now.getHours() < (settings.notifyHour ?? 9)) return;
  const tasks = readData().tasks.filter(t => t.status !== 'done');
  const due = tasks.filter(t => t.due === today || t.myDay === today).length;
  const over = tasks.filter(t => t.due && t.due < today).length;
  settings.lastNotified = today; saveSettings();
  if (!due && !over) return;
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: 'ABTER Todo', body: `오늘 할 일 ${due}개` + (over ? ` · 지난 일정 ${over}개` : '') });
  n.on('click', () => { win.show(); win.focus(); });
  n.show();
}

/* ---------- 알림 시간 ---------- */
function notifyReminders() {
  const now = new Date(), today = ymd(now);
  if (!settings.reminded || settings.reminded.date !== today) settings.reminded = { date: today, keys: [] };
  const d = readData();
  if (d.error) return;
  const list = dueReminders(d.tasks, now, settings.reminded.keys);
  if (!list.length) return;
  settings.reminded.keys.push(...list.map(keyOf)); saveSettings();
  if (!Notification.isSupported()) return;
  const show = (title, body, id) => {
    const n = new Notification({ title, body });
    n.on('click', () => { win.show(); win.focus(); if (id) win.webContents.send('task:open', id); });
    n.show();
  };
  if (list.length > 3) show('ABTER Todo', `알림 ${list.length}개 · ${list.slice(0, 3).map(t => t.title).join(', ')} 외`);
  else list.forEach(t => show(t.title, `${t.remindAt} 알림`, t.id));
}

/* ---------- auto update (GitHub Releases) ---------- */
let updater = null;
function setupUpdater() {
  if (isDev) return;
  try { updater = require('electron-updater').autoUpdater; } catch (e) { console.error(e); return; }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.on('update-available', i => win && win.webContents.send('update', { state: 'downloading', version: i.version }));
  updater.on('update-downloaded', i => win && win.webContents.send('update', { state: 'ready', version: i.version }));
  // 오류(예: 새 릴리스 설치파일이 아직 업로드 중) 나면 5분 뒤 다시 확인
  updater.on('error', e => { console.error('updater', e); clearTimeout(retryTimer); retryTimer = setTimeout(() => checkUpdates(false), 5 * 60 * 1000); });
  checkUpdates(false);
  setInterval(() => checkUpdates(false), 30 * 60 * 1000); // 30분마다
  // 창을 열 때도 확인(10분에 한 번까지)
  win && win.on('show', () => { if (Date.now() - lastCheck > 10 * 60 * 1000) checkUpdates(false); });
}
let retryTimer = null, lastCheck = 0;
async function checkUpdates(manual) {
  if (!updater) { if (manual) dialog.showMessageBox(win, { message: '개발 모드에서는 업데이트를 확인하지 않아요.' }); return; }
  lastCheck = Date.now();
  try {
    const r = await updater.checkForUpdates();
    if (manual && (!r || !r.isUpdateAvailable)) dialog.showMessageBox(win, { message: `최신 버전이에요 (${app.getVersion()}).` });
  } catch (e) { if (manual) dialog.showMessageBox(win, { type: 'warning', message: '업데이트를 확인하지 못했어요.', detail: String(e.message || e) }); }
}

/* ---------- IPC ---------- */
ipcMain.handle('data:load', () => readData());
ipcMain.handle('data:save', (_e, tasks) => {
  if (!Array.isArray(tasks)) throw new Error('tasks must be array');
  // 화면이 들고 있던 목록이 동기화 직전 것이면 캘린더 연결 정보가 빠질 수 있어 파일 쪽 값을 보존
  const cur = readData();
  if (!cur.error) {
    const g = new Map(cur.tasks.filter(t => t.gcalId).map(t => [t.id, t]));
    for (const t of tasks) {
      const c = g.get(t.id);
      if (c && (!t.gcalId || (c.gcalSyncedAt || '') > (t.gcalSyncedAt || ''))) { t.gcalId = c.gcalId; t.gcalUpdated = c.gcalUpdated; t.gcalSyncedAt = c.gcalSyncedAt; }
    }
  }
  writeData({ tasks }); gcal && gcal.schedule(); return true;
});
ipcMain.handle('gcal:status', () => gcal.status());
ipcMain.handle('gcal:setClient', (_e, id, secret) => gcal.setClient(id, secret));
ipcMain.handle('gcal:connect', () => gcal.connect());
ipcMain.handle('gcal:sync', () => gcal.sync());
ipcMain.handle('gcal:disconnect', () => gcal.disconnect());
ipcMain.handle('gcal:open', () => { if (gcal.status().calendarId) shell.openExternal('https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(gcal.status().calendarId)); });
ipcMain.handle('slack:status', () => slack.status());
ipcMain.handle('slack:connect', (_e, token) => slack.connect(token));
ipcMain.handle('slack:disconnect', () => slack.disconnect());
ipcMain.handle('slack:inbox', () => slack.inbox());
ipcMain.handle('slack:skip', (_e, url) => slack.skip(url));
ipcMain.handle('app:info', () => ({ version: app.getVersion(), dataFile: dataFile(), hotkey: HOTKEY, acrylic: ACRYLIC }));
ipcMain.handle('app:openDataDir', () => shell.openPath(settings.dataDir));
// 할 일에 붙인 파일·폴더 경로 열기. 폴더와 문서 파일만 바로 열고, 그 밖의 파일은 탐색기에서 위치만 보여준다.
const OPEN_EXT = new Set(['.xlsx', '.xls', '.csv', '.docx', '.doc', '.pptx', '.ppt', '.pdf', '.hwp', '.hwpx', '.txt', '.md', '.png', '.jpg', '.jpeg']);
ipcMain.handle('app:openPath', async (_e, p) => {
  if (typeof p !== 'string' || !path.isAbsolute(p)) throw new Error('전체 경로가 아니에요');
  let st;
  try { st = await fs.promises.stat(p); } catch { throw new Error('경로를 찾지 못했어요'); }
  if (st.isDirectory() || OPEN_EXT.has(path.extname(p).toLowerCase())) { const err = await shell.openPath(p); if (err) throw new Error(err); }
  else shell.showItemInFolder(p);
  return true;
});
ipcMain.handle('app:importFile', async () => {
  const r = await dialog.showOpenDialog(win, { title: '가져올 JSON 선택', filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  return fs.readFileSync(r.filePaths[0], 'utf8');
});
ipcMain.handle('update:check', () => checkUpdates(true));
ipcMain.handle('update:install', () => { if (updater) { quitting = true; updater.quitAndInstall(); } });

/* ---------- lifecycle ---------- */
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
  app.setAppUserModelId('com.abt.abtertodo');
  app.whenReady().then(() => {
    loadSettings();
    slack = createSlack({ userDataDir: app.getPath('userData'), safeStorage });
    readData();
    try { lastWritten = fs.readFileSync(dataFile(), 'utf8'); } catch {}
    createWindow();
    createTray();
    watchData();
    globalShortcut.register(HOTKEY, toggleWindow);
    gcal = createGcal({
      userDataDir: app.getPath('userData'), readData, writeData, safeStorage,
      onData: () => { try { lastWritten = fs.readFileSync(dataFile(), 'utf8'); } catch {} win && win.webContents.send('data:external', readData()); },
      openExternal: url => shell.openExternal(url)
    });
    gcal.onStatus(s => win && win.webContents.send('gcal:status', s));
    gcal.start();
    setupUpdater();
    setTimeout(notifyToday, 5000);
    setInterval(notifyToday, 15 * 60 * 1000);
    setTimeout(notifyReminders, 8000);
    setInterval(notifyReminders, 30 * 1000);
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', e => e.preventDefault());
}
