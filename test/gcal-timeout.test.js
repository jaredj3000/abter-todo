// 0.2.1: 응답 없는 요청은 시간 제한 후 오류로 끝나고, 동기화가 멈춘 채 남지 않는다
const assert = require('assert');
const os = require('os'), fs = require('fs'), path = require('path');
;(async () => {
  const { createGcal: cg } = require('../src/gcal');
  const realFetch = global.fetch;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-'));
  let calls = 0;
  global.fetch = (url, opt = {}) => { calls++; if (String(url).includes('oauth2')) return Promise.resolve({ ok: true, status: 200, json: async () => ({ access_token: 'AT', expires_in: 3600 }) }); return new Promise((_, rej) => { const fail = () => { const e = new Error('t'); e.name = 'TimeoutError'; rej(e); }; if (!opt.signal) return; if (opt.signal.aborted) return fail(); opt.signal.addEventListener('abort', fail); }); };
  const origTimeout = AbortSignal.timeout; AbortSignal.timeout = () => AbortSignal.abort(Object.assign(new Error('t'), { name: 'TimeoutError' }));
  fs.writeFileSync(path.join(dir, 'gcal.json'), JSON.stringify({ clientId: 'c', clientSecret: 's', refreshToken: 'r', known: {} }));
  const g = cg({ userDataDir: dir, readData: () => ({ tasks: [] }), writeData: () => {}, onData: () => {}, openExternal: () => {}, log: { error() {} } });
  const s = await g.sync();
  AbortSignal.timeout = origTimeout; global.fetch = realFetch;
  assert.ok(!g.status().syncing, '동기화 상태가 풀려야 함');
  assert.ok(/시간 초과/.test(s.lastError), '시간 초과 오류가 보여야 함: ' + s.lastError);
  console.log('ok - 응답 없는 요청 시간 제한 (' + calls + '회 시도)');
})().catch(e => { console.error(e); process.exit(1); });
