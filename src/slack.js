// 슬랙에서 할 일 가져오기
// - 권한: 사용자 토큰(xoxp-)의 search:read. 읽기만 하고 슬랙에는 아무것도 보내지 않는다.
// - 나에게 온 DM과 나를 멘션한 메시지를 찾아 보여주고, 고른 것만 할 일이 된다.
// - 토큰은 OS 암호화(safeStorage)로만 저장하고 화면 쪽에는 넘기지 않는다.
const fs = require('fs');
const path = require('path');

const API = 'https://slack.com/api/';
const REQ_TIMEOUT = 20000;
const DAYS = 3;
const MAX_SKIPPED = 500;
const ERR = {
  invalid_auth: '토큰이 올바르지 않아요', token_revoked: '토큰이 취소됐어요. 다시 연결해 주세요', token_expired: '토큰이 만료됐어요. 다시 연결해 주세요',
  account_inactive: '사용할 수 없는 계정의 토큰이에요', missing_scope: '토큰에 search:read 권한이 없어요', not_allowed_token_type: '봇 토큰이 아니라 사용자 토큰(xoxp-)이 필요해요'
};
const LINK = /^https:\/\/[a-z0-9-]+\.slack\.com\/archives\/[^\s"'<>]+$/;

function plain(s) {
  return String(s || '')
    .replace(/<[@#!][^|>]*\|([^>]+)>/g, '@$1').replace(/<[@#!][^>]*>/g, '')
    .replace(/<[^|>]+\|([^>]+)>/g, '$1').replace(/<([^>]+)>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

function createSlack({ userDataDir, safeStorage }) {
  const stateFile = path.join(userDataDir, 'slack.json');
  let token = '', st = { tokenEnc: '', userId: '', user: '', team: '', skipped: [] };
  try { st = { ...st, ...JSON.parse(fs.readFileSync(stateFile, 'utf8')) }; } catch {}
  const canEncrypt = () => !!(safeStorage && safeStorage.isEncryptionAvailable());
  if (st.tokenEnc && canEncrypt()) { try { token = safeStorage.decryptString(Buffer.from(st.tokenEnc, 'base64')); } catch {} }

  function save() {
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    fs.writeFileSync(stateFile, JSON.stringify(st, null, 1));
  }
  const status = () => ({ connected: !!token, user: st.user, team: st.team });

  async function api(method, params, tok = token) {
    let r;
    try {
      r = await fetch(API + method, { method: 'POST', headers: { Authorization: 'Bearer ' + tok }, body: new URLSearchParams(params), signal: AbortSignal.timeout(REQ_TIMEOUT) });
    } catch (e) { throw new Error(e && e.name === 'TimeoutError' ? '슬랙 응답이 없어요(시간 초과)' : '슬랙에 연결하지 못했어요'); }
    if (r.status === 429) throw new Error('슬랙 요청이 많아요. 잠시 후 다시 시도해 주세요');
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(ERR[j.error] || `슬랙 오류: ${j.error || r.status}`);
    return j;
  }

  async function connect(raw) {
    const tok = String(raw || '').trim();
    if (!/^xoxp-/.test(tok)) throw new Error('xoxp-로 시작하는 사용자 토큰을 넣어 주세요');
    if (!canEncrypt()) throw new Error('이 PC에서 토큰을 암호화할 수 없어 저장하지 않았어요');
    const me = await api('auth.test', {}, tok);
    await api('search.messages', { query: 'to:me', count: '1' }, tok); // 검색 권한까지 확인한 뒤 저장
    token = tok;
    Object.assign(st, { tokenEnc: safeStorage.encryptString(tok).toString('base64'), userId: me.user_id, user: me.user, team: me.team });
    save();
    return status();
  }
  function disconnect() {
    token = ''; st = { tokenEnc: '', userId: '', user: '', team: '', skipped: st.skipped };
    save();
    return status();
  }

  async function inbox() {
    if (!token) throw new Error('슬랙이 연결되지 않았어요');
    const d = new Date(); d.setDate(d.getDate() - DAYS - 1); // after:는 그 날짜를 포함하지 않음
    const after = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const seen = new Set(st.skipped), out = [];
    for (const q of ['to:me', `<@${st.userId}>`]) {
      const j = await api('search.messages', { query: `${q} after:${after}`, sort: 'timestamp', count: '50' });
      for (const m of (j.messages && j.messages.matches) || []) {
        const text = plain(m.text);
        if (m.user === st.userId || m.bot_id || !text || !LINK.test(m.permalink) || seen.has(m.permalink)) continue;
        seen.add(m.permalink);
        out.push({ text: text.slice(0, 300), from: m.username || '', url: m.permalink, at: new Date(Number(m.ts) * 1000).toISOString() });
      }
    }
    return out.sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  function skip(url) {
    if (!LINK.test(url)) throw new Error('슬랙 링크가 아니에요');
    if (!st.skipped.includes(url)) { st.skipped = [...st.skipped, url].slice(-MAX_SKIPPED); save(); }
    return true;
  }

  return { status, connect, disconnect, inbox, skip };
}

module.exports = { createSlack, plain };
