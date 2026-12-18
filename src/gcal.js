// 구글 캘린더 양방향 동기화
// - 권한: calendar.app.created (앱이 만든 캘린더만 읽고 씀. 개인 일정은 못 봄)
// - 앱 전용 캘린더 "ABTER 총무"에 기한 있는 할 일을 종일 일정(반복 포함)으로 올린다.
// - 양쪽 변경은 updated 시각으로 비교해 나중 것이 이긴다.
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const API = 'https://www.googleapis.com/calendar/v3';
const CAL_NAME = 'ABTER 총무';
const REQ_TIMEOUT = 20000;      // 요청 하나당 최대 대기
const SYNC_TIMEOUT = 5 * 60000; // 동기화 한 번의 최대 시간(넘으면 멈춘 것으로 보고 풀어줌)
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 요청이 응답 없이 멈추는 경우를 막기 위해 시간 제한 + 재시도(네트워크 오류·429·5xx·사용량 초과)
async function fetchRetry(url, opt = {}, tries = 4) {
  for (let i = 0; ; i++) {
    let r;
    try {
      const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(REQ_TIMEOUT) : undefined;
      r = await fetch(url, { ...opt, signal });
    } catch (e) {
      if (i >= tries - 1) throw new Error(e && e.name === 'TimeoutError' ? '구글 응답이 없어요(시간 초과)' : '네트워크 오류: ' + (e && e.message || e));
      await sleep(1000 * 2 ** i); continue;
    }
    if (r.status === 429 || r.status >= 500 || r.status === 403) {
      if (r.status === 403) {
        const j = await r.clone().json().catch(() => ({}));
        const why = ((j.error && j.error.errors) || []).map(x => x.reason).join(',');
        if (!/rateLimit|userRateLimit|quotaExceeded/i.test(why)) return r;
      }
      if (i < tries - 1) { await sleep(1500 * 2 ** i); continue; }
    }
    return r;
  }
}

function createGcal({ userDataDir, readData, writeData, onData, openExternal, safeStorage, log = console }) {
  const stateFile = path.join(userDataDir, 'gcal.json');
  let st = load();
  let syncing = null, timer = null, statusCb = () => {};

  function load() {
    try {
      const s = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      if (s.tokenEnc && safeStorage && safeStorage.isEncryptionAvailable()) {
        try { s.refreshToken = safeStorage.decryptString(Buffer.from(s.tokenEnc, 'base64')); } catch { s.refreshToken = ''; }
      }
      return s;
    } catch { return { clientId: '', clientSecret: '', refreshToken: '', calendarId: '', syncToken: '', known: {}, lastSync: '', lastError: '', email: '' }; }
  }
  function save() {
    const s = { ...st, accessToken: undefined, accessExp: undefined };
    if (st.refreshToken && safeStorage && safeStorage.isEncryptionAvailable()) { s.tokenEnc = safeStorage.encryptString(st.refreshToken).toString('base64'); delete s.refreshToken; }
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    fs.writeFileSync(stateFile, JSON.stringify(s, null, 1));
  }
  const status = () => ({
    hasClient: !!(st.clientId && st.clientSecret), connected: !!st.refreshToken, calendarId: st.calendarId,
    lastSync: st.lastSync, lastError: syncing ? '' : st.lastError, syncing: !!syncing, progress: st.progress || '', email: st.email || ''
  });
  const emit = () => statusCb(status());

  /* ---------- OAuth (loopback + PKCE) ---------- */
  function setClient(id, secret) {
    st.clientId = String(id || '').trim(); st.clientSecret = String(secret || '').trim();
    save(); emit(); return status();
  }
  function connect() {
    if (!st.clientId || !st.clientSecret) throw new Error('클라이언트 ID와 보안 비밀번호를 먼저 저장해 주세요');
    const verifier = crypto.randomBytes(48).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const state = crypto.randomBytes(16).toString('hex');
    return new Promise((resolve, reject) => {
      const srv = http.createServer(async (req, res) => {
        const u = new URL(req.url, 'http://127.0.0.1');
        if (u.pathname !== '/') { res.writeHead(404); res.end(); return; }
        const done = (ok, msg) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<meta charset="utf-8"><body style="font:16px system-ui;padding:40px">${ok ? '연결됐어요. 이 창을 닫고 ABTER Todo로 돌아가세요.' : '연결하지 못했어요: ' + msg}</body>`);
          clearTimeout(to); srv.close();
        };
        if (u.searchParams.get('state') !== state) { done(false, 'state 불일치'); return reject(new Error('state 불일치')); }
        const code = u.searchParams.get('code');
        if (!code) { done(false, u.searchParams.get('error') || '취소됨'); return reject(new Error(u.searchParams.get('error') || '취소됨')); }
        try {
          const port = srv.address().port;
          const t = await tokenReq({ code, client_id: st.clientId, client_secret: st.clientSecret, redirect_uri: `http://127.0.0.1:${port}`, grant_type: 'authorization_code', code_verifier: verifier });
          if (!t.refresh_token) throw new Error('refresh_token을 받지 못했어요');
          st.refreshToken = t.refresh_token; st.accessToken = t.access_token; st.accessExp = Date.now() + (t.expires_in - 60) * 1000;
          st.email = ''; st.lastError = ''; save(); done(true); emit(); resolve(status());
          schedule(500);
        } catch (e) { done(false, e.message); reject(e); }
      });
      const to = setTimeout(() => { srv.close(); reject(new Error('5분 안에 로그인하지 않아 취소했어요')); }, 5 * 60 * 1000);
      srv.listen(0, '127.0.0.1', () => {
        const port = srv.address().port;
        const q = new URLSearchParams({ client_id: st.clientId, redirect_uri: `http://127.0.0.1:${port}`, response_type: 'code', scope: SCOPE, code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent', state });
        openExternal('https://accounts.google.com/o/oauth2/v2/auth?' + q);
      });
    });
  }
  async function tokenReq(body) {
    const r = await fetchRetry('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.error || `토큰 오류 ${r.status}`);
    return j;
  }
  async function access() {
    if (st.accessToken && Date.now() < st.accessExp) return st.accessToken;
    if (!st.refreshToken) throw new Error('구글 계정이 연결되지 않았어요');
    try {
      const t = await tokenReq({ refresh_token: st.refreshToken, client_id: st.clientId, client_secret: st.clientSecret, grant_type: 'refresh_token' });
      st.accessToken = t.access_token; st.accessExp = Date.now() + (t.expires_in - 60) * 1000;
      return st.accessToken;
    } catch (e) {
      if (/invalid_grant/i.test(e.message)) { st.refreshToken = ''; save(); }
      throw e;
    }
  }
  async function api(method, url, body) {
    const tok = await access();
    const r = await fetchRetry(API + url, { method, headers: { Authorization: 'Bearer ' + tok, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || `캘린더 API 오류 ${r.status}`); e.status = r.status; throw e; }
    return j;
  }
  function disconnect() {
    st.refreshToken = ''; st.accessToken = ''; st.calendarId = ''; st.syncToken = ''; st.known = {}; st.email = '';
    const d = readData();
    if (!d.error) { d.tasks.forEach(t => { delete t.gcalId; delete t.gcalUpdated; delete t.gcalSyncedAt; }); writeData(d); onData(); }
    save(); emit(); return status();
  }

  /* ---------- mapping ---------- */
  const addDay = s => { const [y, m, d] = s.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + 1)); return x.toISOString().slice(0, 10); };
  const DONE = '✔ ';
  const COLOR = { 1: '11', 2: '6' };
  function toEvent(t) {
    const done = t.status === 'done' && !t.rrule;
    return {
      summary: (done ? DONE : '') + t.title,
      description: t.notes || '',
      start: { date: t.due }, end: { date: addDay(t.due) },
      recurrence: t.rrule ? ['RRULE:' + t.rrule] : [],
      transparency: 'transparent',
      colorId: done ? '8' : (COLOR[t.priority] || null),
      extendedProperties: { private: { abterId: t.id } }
    };
  }
  function fromRecurrence(rec) {
    const line = (rec || []).find(x => /^RRULE:/i.test(x));
    if (!line) return '';
    const o = {}; line.slice(6).split(';').forEach(p => { const [k, v] = p.split('='); o[k.toUpperCase()] = v; });
    if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(o.FREQ)) return '';
    return `FREQ=${o.FREQ};INTERVAL=${+o.INTERVAL || 1}` + (o.BYMONTHDAY && /^-?\d+$/.test(o.BYMONTHDAY) ? `;BYMONTHDAY=${o.BYMONTHDAY}` : '');
  }
  const evDate = ev => (ev.start && (ev.start.date || (ev.start.dateTime || '').slice(0, 10))) || null;
  const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- sync ---------- */
  async function ensureCalendar() {
    if (st.calendarId) {
      try { await api('GET', `/calendars/${encodeURIComponent(st.calendarId)}`); return; }
      catch (e) { if (e.status !== 404) throw e; st.calendarId = ''; st.syncToken = ''; st.known = {}; }
    }
    const c = await api('POST', '/calendars', { summary: CAL_NAME, timeZone: 'Asia/Seoul', description: 'ABTER Todo 앱과 동기화되는 캘린더' });
    st.calendarId = c.id; st.syncToken = ''; st.known = {};
    const d = readData(); if (!d.error) { d.tasks.forEach(t => { delete t.gcalId; delete t.gcalUpdated; delete t.gcalSyncedAt; }); writeData(d); }
    save();
  }
  async function listChanges() {
    const cal = encodeURIComponent(st.calendarId);
    let items = [], page = '', token = st.syncToken;
    for (;;) {
      const q = new URLSearchParams({ maxResults: '250', showDeleted: 'true' });
      if (token) q.set('syncToken', token);
      if (page) q.set('pageToken', page);
      let r;
      try { r = await api('GET', `/calendars/${cal}/events?${q}`); }
      catch (e) { if (e.status === 410 && token) { token = ''; st.syncToken = ''; items = []; page = ''; continue; } throw e; }
      items = items.concat(r.items || []);
      if (r.nextPageToken) { page = r.nextPageToken; continue; }
      return { items, next: r.nextSyncToken || '' };
    }
  }

  async function runSync() {
    if (!st.refreshToken) return status();
    await ensureCalendar();
    const d = readData();
    if (d.error) throw new Error('tasks.json을 읽지 못해 동기화를 멈췄어요');
    const tasks = d.tasks, byId = new Map(tasks.map(t => [t.id, t])), byEv = new Map(tasks.filter(t => t.gcalId).map(t => [t.gcalId, t]));
    const nowIso = () => new Date().toISOString();
    let changed = false;

    // 1) 캘린더 → 앱
    const { items, next } = await listChanges();
    const link = [];
    for (const ev of items) {
      if (ev.recurringEventId) continue; // 반복 일정의 개별 회차 수정은 무시
      const aid = ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.abterId;
      const t = (aid && byId.get(aid)) || byEv.get(ev.id);
      if (ev.status === 'cancelled') {
        if (t && t.gcalId === ev.id) {
          const localChanged = t.updatedAt && t.gcalSyncedAt && t.updatedAt > t.gcalSyncedAt;
          if (localChanged) { delete t.gcalId; delete t.gcalUpdated; delete t.gcalSyncedAt; }
          else { tasks.splice(tasks.indexOf(t), 1); byId.delete(t.id); }
          delete st.known[t.id]; changed = true;
        }
        continue;
      }
      const date = evDate(ev);
      if (!t) {
        if (aid) continue; // 앱에서 지운 할 일의 일정 → 아래 3)에서 정리
        if (!date) continue;
        const sum = (ev.summary || '(제목 없음)');
        const nt = { id: newId(), title: sum.replace(/^✔\s*/, ''), notes: ev.description || '', due: date, rrule: fromRecurrence(ev.recurrence), status: sum.startsWith('✔') ? 'done' : 'todo', priority: 4, labels: [], assignee: '', myDay: null, project: '총무', history: [], source: 'google', externalId: '', createdAt: nowIso(), updatedAt: nowIso(), gcalId: ev.id, gcalUpdated: ev.updated, gcalSyncedAt: nowIso() };
        if (nt.status === 'done') nt.doneAt = date;
        tasks.push(nt); byId.set(nt.id, nt); byEv.set(ev.id, nt); st.known[nt.id] = ev.id; link.push(nt); changed = true;
        continue;
      }
      if (ev.updated === t.gcalUpdated) continue; // 우리가 올린 변경
      const localChanged = t.updatedAt && (!t.gcalSyncedAt || t.updatedAt > t.gcalSyncedAt);
      if (localChanged && t.updatedAt > ev.updated) continue; // 앱 쪽이 더 최신 → 2)에서 덮어씀
      const sum = ev.summary || t.title;
      t.title = sum.replace(/^✔\s*/, '');
      t.notes = ev.description || '';
      if (date) t.due = date;
      t.rrule = fromRecurrence(ev.recurrence);
      if (!t.rrule) {
        if (sum.startsWith('✔') && t.status !== 'done') { t.status = 'done'; t.doneAt = t.due; }
        else if (!sum.startsWith('✔') && t.status === 'done') { t.status = 'todo'; t.doneAt = null; }
      }
      t.gcalId = ev.id; t.gcalUpdated = ev.updated; t.gcalSyncedAt = nowIso(); t.updatedAt = t.gcalSyncedAt;
      st.known[t.id] = ev.id; changed = true;
    }
    st.syncToken = next || st.syncToken;

    // 2) 앱 → 캘린더
    const cal = encodeURIComponent(st.calendarId);
    let fails = 0, done = 0; const total = tasks.length;
    for (const t of tasks) {
      try {
        if (!t.due) {
          if (t.gcalId) { await api('DELETE', `/calendars/${cal}/events/${encodeURIComponent(t.gcalId)}`).catch(e => { if (e.status !== 404 && e.status !== 410) throw e; }); delete t.gcalId; delete t.gcalUpdated; t.gcalSyncedAt = nowIso(); delete st.known[t.id]; changed = true; }
          continue;
        }
        if (!t.gcalId) {
          const ev = await api('POST', `/calendars/${cal}/events`, toEvent(t));
          t.gcalId = ev.id; t.gcalUpdated = ev.updated; t.gcalSyncedAt = nowIso(); st.known[t.id] = ev.id; changed = true;
        } else if (link.includes(t) || !t.gcalSyncedAt || (t.updatedAt && t.updatedAt > t.gcalSyncedAt)) {
          let ev;
          try { ev = await api('PATCH', `/calendars/${cal}/events/${encodeURIComponent(t.gcalId)}`, toEvent(t)); }
          catch (e) { if (e.status === 404 || e.status === 410) { ev = await api('POST', `/calendars/${cal}/events`, toEvent(t)); } else throw e; }
          t.gcalId = ev.id; t.gcalUpdated = ev.updated; t.gcalSyncedAt = nowIso(); st.known[t.id] = ev.id; changed = true;
        }
      } catch (e) { log.error('gcal push', t.id, e.message); st.lastError = `${t.title}: ${e.message}`; fails++; if (fails >= 5) throw new Error(`여러 건이 실패해 멈췄어요 (${st.lastError})`); }
      done++; if (done % 10 === 0) { st.progress = `${done}/${total}`; emit(); }
    }

    // 3) 앱에서 지운 할 일 → 캘린더에서도 삭제
    for (const [tid, eid] of Object.entries(st.known)) {
      if (byId.has(tid)) continue;
      await api('DELETE', `/calendars/${cal}/events/${encodeURIComponent(eid)}`).catch(e => { if (e.status !== 404 && e.status !== 410) throw e; });
      delete st.known[tid];
    }

    if (changed) { writeData({ tasks }); onData(); }
    st.progress = '';
    st.lastSync = nowIso(); if (!/: /.test(st.lastError)) st.lastError = '';
    save();
    return status();
  }

  async function sync() {
    if (syncing) return syncing;
    clearTimeout(timer);
    st.lastError = '';
    let to;
    const guard = new Promise((_, rej) => { to = setTimeout(() => rej(new Error('동기화가 너무 오래 걸려 멈췄어요. 다시 시도해 주세요')), SYNC_TIMEOUT); });
    syncing = Promise.race([runSync(), guard]).catch(e => { st.lastError = e.message; st.progress = ''; save(); log.error('gcal', e); })
      .finally(() => { clearTimeout(to); syncing = null; emit(); })
      .then(() => status());
    emit();
    return syncing;
  }
  function schedule(ms = 8000) { if (!st.refreshToken) return; clearTimeout(timer); timer = setTimeout(sync, ms); }
  function start() { setInterval(() => schedule(0), 5 * 60 * 1000); schedule(5000); }

  return { status, setClient, connect, disconnect, sync, schedule, start, onStatus: cb => { statusCb = cb; }, _test: { toEvent, fromRecurrence, runSync, st: () => st } };
}

module.exports = { createGcal, SCOPE };
