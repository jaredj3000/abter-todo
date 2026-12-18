// 구글 캘린더 동기화 로직 테스트: 가짜 Calendar API로 양방향 시나리오를 돌린다.
const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
const { createGcal } = require('../src/gcal');

/* ---- fake Google Calendar ---- */
let clock = Date.now();
const tick = () => new Date(clock += 1000).toISOString();
const cals = {}; let seq = 0;
function changeLog(cal) { return cal.log; }
global.fetch = async (url, opt = {}) => {
  const u = new URL(url), m = opt.method || 'GET';
  const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
  if (u.host === 'oauth2.googleapis.com') return res(200, { access_token: 'AT', expires_in: 3600 });
  const p = u.pathname.replace('/calendar/v3', '');
  let mm;
  if (m === 'POST' && p === '/calendars') { const id = 'cal' + (++seq); cals[id] = { events: {}, log: [] }; return res(200, { id }); }
  if ((mm = p.match(/^\/calendars\/([^/]+)$/))) return cals[decodeURIComponent(mm[1])] ? res(200, {}) : res(404, { error: { message: 'nf' } });
  if ((mm = p.match(/^\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/))) {
    const cal = cals[decodeURIComponent(mm[1])], eid = mm[2] && decodeURIComponent(mm[2]);
    if (m === 'GET') {
      const tok = u.searchParams.get('syncToken');
      const from = tok ? +tok : 0;
      const ids = [...new Set(cal.log.slice(from))];
      return res(200, { items: ids.map(i => cal.events[i]), nextSyncToken: String(cal.log.length) });
    }
    if (m === 'POST') { const id = 'ev' + (++seq); cal.events[id] = { ...JSON.parse(opt.body), id, status: 'confirmed', updated: tick() }; cal.log.push(id); return res(200, cal.events[id]); }
    if (!cal.events[eid] || cal.events[eid].status === 'cancelled') return res(404, { error: { message: 'gone' } });
    if (m === 'PATCH') { Object.assign(cal.events[eid], JSON.parse(opt.body), { updated: tick() }); cal.log.push(eid); return res(200, cal.events[eid]); }
    if (m === 'DELETE') { cal.events[eid] = { id: eid, status: 'cancelled', updated: tick() }; cal.log.push(eid); return { ok: true, status: 204, json: async () => ({}) }; }
  }
  return res(400, { error: { message: 'unhandled ' + m + ' ' + p } });
};
// "구글 캘린더에서 사람이 고침"
const remote = {
  cal: () => cals[Object.keys(cals)[0]],
  add(ev) { const c = this.cal(), id = 'ev' + (++seq); c.events[id] = { ...ev, id, status: 'confirmed', updated: tick() }; c.log.push(id); return id; },
  edit(id, patch) { const c = this.cal(); Object.assign(c.events[id], patch, { updated: tick() }); c.log.push(id); },
  del(id) { const c = this.cal(); c.events[id] = { id, status: 'cancelled', updated: tick() }; c.log.push(id); }
};

/* ---- app side ---- */
let data = { version: 1, tasks: [] };
const now = () => new Date(clock).toISOString();
const mk = (id, title, due, rrule = '') => ({ id, title, due, rrule, status: 'todo', priority: 4, labels: [], notes: '', history: [], createdAt: now(), updatedAt: now() });
data.tasks = [mk('a', '소방점검', '2027-03-10', 'FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=10'), mk('b', '급여대장', '2026-12-25', 'FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=25'), mk('c', '수시 업무', null)];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gcal-'));
const g = createGcal({
  userDataDir: dir, readData: () => JSON.parse(JSON.stringify(data)), writeData: d => { data = { version: 1, tasks: JSON.parse(JSON.stringify(d.tasks)) }; },
  onData: () => {}, openExternal: () => {}, safeStorage: null, log: { error: () => {} }
});
g.setClient('id', 'secret');
g._test.st().refreshToken = 'RT'; // 연결된 상태로 가정
const T = id => data.tasks.find(t => t.id === id);
const evOf = id => remote.cal().events[T(id).gcalId];

(async () => {
  // 1) 첫 동기화: 기한 있는 2건만 올라감
  let s = await g.sync(); assert.ok(!s.lastError, s.lastError);
  assert.ok(T('a').gcalId && T('b').gcalId && !T('c').gcalId, '기한 있는 것만 업로드');
  assert.deepStrictEqual(evOf('a').recurrence, ['RRULE:FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=10']);
  assert.strictEqual(evOf('a').start.date, '2027-03-10'); assert.strictEqual(evOf('a').end.date, '2027-03-11');
  const evCount = () => Object.values(remote.cal().events).filter(e => e.status !== 'cancelled').length;
  assert.strictEqual(evCount(), 2);

  // 2) 아무 변화 없이 다시 동기화 → 중복 없음
  await g.sync(); assert.strictEqual(evCount(), 2, '중복 생성 없음');

  // 3) 캘린더에서 제목·날짜 수정 → 앱 반영
  remote.edit(T('b').gcalId, { summary: '급여대장 마감', start: { date: '2026-12-24' }, end: { date: '2026-12-25' } });
  await g.sync();
  assert.strictEqual(T('b').title, '급여대장 마감'); assert.strictEqual(T('b').due, '2026-12-24');

  // 4) 앱에서 수정 → 캘린더 반영
  clock += 5000; Object.assign(T('a'), { title: '소방점검(상반기)', updatedAt: now() });
  await g.sync(); assert.strictEqual(evOf('a').summary, '소방점검(상반기)');

  // 5) 캘린더에서 새 일정 → 앱에 할 일로
  const nid = remote.add({ summary: '차량보험 갱신', start: { date: '2027-06-26' }, end: { date: '2027-06-27' }, recurrence: ['RRULE:FREQ=YEARLY'] });
  await g.sync();
  const nt = data.tasks.find(t => t.gcalId === nid);
  assert.ok(nt && nt.title === '차량보험 갱신' && nt.rrule === 'FREQ=YEARLY;INTERVAL=1' && nt.source === 'google', '새 일정 가져오기');
  assert.strictEqual(remote.cal().events[nid].extendedProperties.private.abterId, nt.id, '가져온 일정에 앱 id 연결');

  // 6) 앱에서 반복 아닌 일 완료 → 캘린더 ✔ 표시
  clock += 5000; data.tasks.push({ ...mk('d', '비품 점검', '2026-12-19'), updatedAt: now() });
  await g.sync();
  clock += 5000; Object.assign(T('d'), { status: 'done', doneAt: '2026-12-19', updatedAt: now() });
  await g.sync(); assert.ok(evOf('d').summary.startsWith('✔'), '완료 표시');

  // 7) 앱에서 삭제 → 캘린더에서도 삭제
  const dEv = T('d').gcalId; data.tasks = data.tasks.filter(t => t.id !== 'd');
  await g.sync(); assert.strictEqual(remote.cal().events[dEv].status, 'cancelled', '앱 삭제 → 캘린더 삭제');

  // 8) 캘린더에서 삭제 → 앱에서도 삭제
  remote.del(T('b').gcalId); await g.sync();
  assert.ok(!T('b'), '캘린더 삭제 → 앱 삭제');

  // 9) 앱에서 기한 지움 → 캘린더 일정 삭제
  const aEv = T('a').gcalId; clock += 5000; Object.assign(T('a'), { due: null, updatedAt: now() });
  await g.sync(); assert.strictEqual(remote.cal().events[aEv].status, 'cancelled'); assert.ok(!T('a').gcalId);

  // 10) 연결 해제 → 앱 쪽 연결 정보 정리
  g.disconnect(); assert.ok(data.tasks.every(t => !t.gcalId));
  console.log('OK · gcal 시나리오 10개 통과');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
