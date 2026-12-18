// 렌더러 로직 스모크 테스트: preload API를 흉내 내고 실제 index.html + app.js를 jsdom에서 돌린다.
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..', 'src', 'renderer');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  .replace('<script src="app.js"></script>', '<script>' + fs.readFileSync(path.join(dir, 'app.js'), 'utf8') + '</script>')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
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
      onExternal: cb => { ext = cb; }, onUpdate: () => {}
    };
    w.navigator.clipboard = { writeText: async () => {} };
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
  for (const v of ['today', 'up', 'month', 'all', 'year', 'done']) { w.document.querySelector(`.nv[data-v="${v}"]`).click(); assert.ok($('list').innerHTML.length > 0, v); }
  // 월간: 날짜 칸 클릭 → 입력창에 날짜
  w.document.querySelector('.nv[data-v="month"]').click();
  assert.strictEqual(w.document.querySelectorAll('.cd').length, 42, '월간 42칸');
  w.document.querySelector('.cd.td').click();
  assert.ok(/^\d{4}-\d{2}-\d{2} $/.test($('q').value), '날짜 입력');
  $('q').value='';
  // 구글 캘린더 화면
  w.document.querySelector('.nv[data-v="gcal"]').click();
  assert.ok($('gcform') && $('gcid'), '캘린더 설정 화면');
  // 상세 패널
  w.document.querySelector('.nv[data-v="all"]').click();
  w.document.querySelector('.row .bd').click();
  assert.ok($('dp').classList.contains('on'), '상세 패널');
  assert.deepStrictEqual(errors, [], '스크립트 오류 없음');
  console.log(`OK · 저장 ${saves}회 · 항목 ${file.tasks.length}개`);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message, errors); process.exit(1); });
