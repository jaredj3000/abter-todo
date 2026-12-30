// 렌더러 로직 스모크 테스트: preload API를 흉내 내고 실제 index.html + app.js를 jsdom에서 돌린다.
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..', 'src', 'renderer');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  .replace('<script src="app.js"></script>', '<script>' + fs.readFileSync(path.join(dir, 'app.js'), 'utf8') + '</script>')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
const SL = 'https://example.slack.com/archives/D1/p', box = [1, 2].map(n => ({ text: n === 1 ? '자리세팅 <b>부탁</b>' : '광고 메시지', from: 'lee', url: SL + n, at: new Date().toISOString() }));
let copied = '', skipped = [];
let file = { version: 1, tasks: [] }, ext, saves = 0;
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.api = {
      load: async () => JSON.parse(JSON.stringify(file)),
      save: async t => { file = { version: 1, tasks: t }; saves++; return true; },
      info: async () => ({ version: '0.0.0-test', dataFile: '/tmp/tasks.json', hotkey: 'Control+Alt+T' }),
      openDataDir: async () => {}, importFile: async () => null, installUpdate: async () => {},
      onExternal: cb => { ext = cb; }, onUpdate: () => {},
      slack: { status: async () => ({ connected: false }), connect: async t => { if (t !== 'xoxp-1') throw new Error('토큰 오류'); return { connected: true }; }, disconnect: async () => ({ connected: false }), inbox: async () => box, skip: async u => { skipped.push(u); } }
    };
    w.navigator.clipboard = { writeText: async s => { copied = s; } };
    w.addEventListener('error', e => errors.push(e.message));
  }
});
const w = dom.window, $ = i => w.document.getElementById(i), sleep = ms => new Promise(r => setTimeout(r, ms));
const add = async s => { $('q').value = s; $('qa').dispatchEvent(new w.Event('submit', { cancelable: true })); await sleep(20); };
(async () => {
  await sleep(50);
  await add('소방점검 매년 3/10 #총무 !1');
  await add('급여대장 매월 25일');
  await add('비품 점검');
  assert.strictEqual(file.tasks.length, 3, '3개 저장');
  const fire = file.tasks.find(t => t.title === '소방점검');
  assert.ok(/FREQ=YEARLY/.test(fire.rrule) && fire.labels[0] === '총무' && fire.priority === 1, '빠른 입력 파싱');
  assert.ok($('list').textContent.includes('비품 점검'), '오늘 목록에 표시');
  // 체크
  w.document.querySelector('.row .ck').click(); await sleep(500);
  assert.strictEqual(file.tasks.find(t => t.title === '비품 점검').status, 'done', '완료 처리');
  // 반복 완료 → 다음 회차
  const before = file.tasks.find(t => t.title === '급여대장').due;
  w.document.querySelector('.nv[data-v="all"]').click();
  const row = [...w.document.querySelectorAll('.row')].find(r => r.textContent.includes('급여대장'));
  row.querySelector('.ck').click(); await sleep(500);
  const after = file.tasks.find(t => t.title === '급여대장');
  assert.ok(after.due > before && after.history.length === 1, '반복 다음 회차');
  // 외부 변경 반영
  ext({ version: 1, tasks: [...file.tasks, { id: 'x1', title: '에이전트가 넣은 일', due: null, status: 'todo', labels: [] }] }); await sleep(20);
  w.document.querySelector('.nv[data-v="all"]').click();
  assert.ok($('list').textContent.includes('에이전트가 넣은 일'), '외부 변경 반영');
  // 가져오기
  $('ij').value = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : '[{"title":"가져오기 테스트","due":null}]';
  $('imp').click(); await sleep(20);
  for (const v of ['today', 'clear', 'all', 'year', 'done']) { w.document.querySelector(`.nv[data-v="${v}"]`).click(); assert.ok($('list').innerHTML.length > 0, v); }
  // 월별 클리어(월간 통합): 42칸, 진행률, 날짜 칸 클릭 → 입력창에 날짜
  assert.ok(!w.document.querySelector('#nm .nv[data-v="month"]'), '월간은 월별 클리어로 통합');
  w.document.querySelector('.nv[data-v="clear"]').click();
  assert.strictEqual(w.document.querySelectorAll('.clrcal .cd').length, 42, '클리어 42칸');
  assert.ok($('list').querySelector('.clr-bar') && /클리어|일정 없음/.test($('list').querySelector('.clr-t').textContent), '클리어 진행률');
  w.document.querySelector('.cd.td').click();
  assert.ok(/^\d{4}-\d{2}-\d{2} $/.test($('q').value), '날짜 입력');
  $('q').value='';
  // 라벨 접기/펴기
  assert.ok($('nl').hidden, '라벨 기본 접힘'); $('lt').click(); assert.ok(!$('nl').hidden, '라벨 펼침'); $('lt').click();
  // 구글 캘린더 화면
  w.document.querySelector('.nv[data-v="gcal"]').click();
  assert.ok($('gcform') && $('gcid'), '캘린더 설정 화면');
  // 슬랙: 연결 → 추가/제외
  const sl = s => w.document.querySelector(`[data-sl="${s}"]`);
  w.document.querySelector('.nv[data-v="slack"]').click();
  $('sltok').value = 'bad'; sl('connect').click(); await sleep(20);
  assert.ok($('slform') && $('tm').textContent.includes('토큰 오류'), '연결 실패 안내');
  $('sltok').value = 'xoxp-1'; sl('connect').click(); await sleep(20);
  assert.ok($('list').textContent.includes('<b>부탁</b>') && !$('list').querySelector('.tt b'), '메시지 표시·이스케이프');
  sl('add').click(); await sleep(20);
  const st = file.tasks.find(t => t.sourceUrl === SL + 1);
  assert.ok(st && st.source === 'slack' && st.due, '슬랙 메시지 → 할 일');
  assert.ok(!$('list').textContent.includes('자리세팅'), '추가한 메시지는 목록에서 빠짐');
  sl('skip').click(); await sleep(20);
  assert.deepStrictEqual(skipped, [SL + 2]);
  // 알림 시간 입력
  w.document.querySelector('.nv[data-v="all"]').click();
  await add('급여이체 오후 2시 30분'); await add('회의 2시간 준비 14:05'); await add('출근체크 매일 9시');
  const F = t => file.tasks.find(x => x.title === t);
  assert.strictEqual(F('급여이체').remindAt, '14:30'); assert.ok(F('급여이체').due, '시간만 쓰면 오늘');
  assert.strictEqual(F('회의 2시간 준비').remindAt, '14:05', '"2시간"은 시각이 아님');
  assert.ok(F('출근체크').remindAt === '09:00' && /DAILY/.test(F('출근체크').rrule));
  assert.ok(!('remindAt' in F('소방점검')), '시간 없으면 필드 없음');
  // 하위 항목·링크·상태 (상세 패널)
  const key = (el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const openRow = t => [...w.document.querySelectorAll('.row')].find(r => r.textContent.includes(t)).querySelector('.bd').click();
  openRow('출근체크');
  for (const v of ['세콤 확인', '지문 등록']) { $('esn').value = v; key($('esn'), 'Enter'); await sleep(10); }
  $('esl').querySelector('.ck').click(); await sleep(10);
  assert.strictEqual(F('출근체크').subtasks.map(s => s.done).join(), 'true,false', '하위 항목 바로 저장');
  $('eln').value = '위하고 https://www.wehago.com/'; key($('eln'), 'Enter'); await sleep(10);
  $('eln').value = '"Z:\\04_HR실\\급여 대장.xlsx"'; key($('eln'), 'Enter'); await sleep(10);
  $('eln').value = 'javascript:alert(1)'; key($('eln'), 'Enter'); await sleep(10);
  assert.strictEqual(JSON.stringify(F('출근체크').links), JSON.stringify([{ title: '위하고', url: 'https://www.wehago.com/' }, { title: '', url: 'Z:\\04_HR실\\급여 대장.xlsx' }]), '링크 저장·검증');
  assert.ok($('ell').textContent.includes('급여 대장.xlsx') && $('ell').querySelector('[data-open]'), '경로는 파일 이름으로 표시');
  $('est').value = 'waiting'; $('dp').dispatchEvent(new w.Event('submit', { cancelable: true })); await sleep(20);
  assert.ok(F('출근체크').stage === 'waiting' && F('출근체크').stageAt && F('출근체크').subtasks.length === 2, '상태 저장, 하위 항목 유지');
  // 보드
  // 할 일 = 오늘+다가오는+보드: 목록/보드 전환
  assert.ok(!w.document.querySelector('#nm .nv[data-v="up"]') && !w.document.querySelector('#nm .nv[data-v="board"]'), '다가오는·보드는 할 일로 통합');
  w.document.querySelector('.nv[data-v="today"]').click();
  w.document.querySelector('.vm [data-m="board"]').click();
  const col = c => w.document.querySelector(`.kcol[data-col="${c}"]`);
  assert.ok(col('waiting').textContent.includes('출근체크') && col('todo').textContent.includes('급여이체'), '보드 칸');
  const drag = async (title, c) => { const r = [...w.document.querySelectorAll('.row[draggable]')].find(x => x.textContent.includes(title)); const dt = { setData() {}, effectAllowed: '' };
    for (const [el, ty] of [[r, 'dragstart'], [col(c), 'dragover'], [col(c), 'drop']]) { const ev = new w.Event(ty, { bubbles: true, cancelable: true }); ev.dataTransfer = dt; el.dispatchEvent(ev); } await sleep(20); };
  await drag('급여이체', 'doing'); assert.strictEqual(F('급여이체').stage, 'doing', '끌어서 진행 중');
  await drag('급여이체', 'done'); assert.ok(F('급여이체').status === 'done' && !F('급여이체').stage, '끌어서 완료');
  await drag('급여이체', 'todo'); assert.ok(F('급여이체').status === 'todo' && F('급여이체').history.length === 0, '완료에서 되돌리기');
  const d0 = F('출근체크').due; await drag('출근체크', 'done');
  assert.ok(F('출근체크').due > d0 && !F('출근체크').stage && F('출근체크').subtasks.every(s => !s.done), '반복 완료: 다음 회차·상태와 하위 항목 초기화');
  assert.ok(!JSON.stringify(file).includes('"stage":null'), '빈 필드를 남기지 않음');
  // 상세 패널
  w.document.querySelector('.nv[data-v="all"]').click();
  w.document.querySelector('.row .bd').click();
  assert.ok($('dp').classList.contains('on'), '상세 패널');
  assert.deepStrictEqual(errors, [], '스크립트 오류 없음');
  console.log(`OK · 저장 ${saves}회 · 항목 ${file.tasks.length}개`);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message, errors); process.exit(1); });
