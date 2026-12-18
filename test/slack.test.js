// 슬랙 가져오기 테스트: 가짜 Slack API로 연결·조회·제외·저장을 확인한다.
const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
const { createSlack, plain } = require('../src/slack');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slack-'));
const safeStorage = { isEncryptionAvailable: () => true, encryptString: s => Buffer.from([...s].reverse().join('')), decryptString: b => [...b.toString()].reverse().join('') };
const L = n => 'https://example.slack.com/archives/D1/p' + n;
const msg = (n, o = {}) => ({ user: 'U2', username: 'lee', text: '메시지 ' + n, permalink: L(n), ts: String(1797570000 + n), ...o });
let fail = '';
global.fetch = async (url, opt) => {
  const ok = b => ({ status: 200, json: async () => b });
  if (fail) return ok({ ok: false, error: fail });
  assert.strictEqual(opt.headers.Authorization, 'Bearer xoxp-test');
  if (url.endsWith('auth.test')) return ok({ ok: true, user_id: 'U1', user: 'me', team: 'T' });
  const q = opt.body.get('query');
  if (q.startsWith('to:me')) return ok({ ok: true, messages: { matches: [msg(1), msg(2, { user: 'U1' }), msg(3, { bot_id: 'B1' }), msg(4, { permalink: 'javascript:alert(1)' })] } });
  return ok({ ok: true, messages: { matches: [msg(1), msg(5)] } });
};
(async () => {
  const make = ss => createSlack({ userDataDir: dir, safeStorage: ss });
  await assert.rejects(make(safeStorage).connect('xoxb-bot'), /xoxp-/);
  await assert.rejects(make(null).connect('xoxp-test'), /암호화/);
  fail = 'missing_scope'; await assert.rejects(make(safeStorage).connect('xoxp-test'), /search:read/); fail = '';
  assert.ok(!fs.existsSync(path.join(dir, 'slack.json')), '실패하면 저장하지 않음');

  let s = make(safeStorage);
  assert.strictEqual((await s.connect('xoxp-test')).connected, true);
  assert.ok(!fs.readFileSync(path.join(dir, 'slack.json'), 'utf8').includes('xoxp-test'), '토큰 평문 저장 안 함');
  assert.ok(!JSON.stringify(s.status()).includes('xoxp'), '상태에 토큰 없음');
  assert.deepStrictEqual((await s.inbox()).map(m => m.url), [L(5), L(1)], '내 글·봇·잘못된 링크·중복 제외, 최신순');

  s.skip(L(5)); assert.throws(() => s.skip('https://evil.example/'), /슬랙 링크/);
  s = make(safeStorage); // 앱 재시작
  assert.deepStrictEqual((await s.inbox()).map(m => m.url), [L(1)], '재시작해도 연결·제외 유지');
  assert.strictEqual(s.disconnect().connected, false);
  await assert.rejects(s.inbox(), /연결되지/); assert.strictEqual(make(safeStorage).status().connected, false);
  assert.strictEqual(plain('<@U1|자레드> <https://a.b|문서> &lt;확인&gt;\n부탁'), '@자레드 문서 <확인> 부탁');
  console.log('OK · 슬랙 가져오기');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
