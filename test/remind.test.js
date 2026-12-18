const assert = require('assert');
const { dueReminders, keyOf } = require('../src/remind');
const now = new Date(2026, 11, 18, 14, 0), T = '2026-12-18';
const t = (id, o) => ({ id, title: id, status: 'todo', due: T, remindAt: '14:00', ...o });
const ids = (tasks, sent) => dueReminders(tasks, now, sent).map(x => x.id);
assert.deepStrictEqual(ids([
  t('a'), t('later', { remindAt: '14:01' }), t('missed', { remindAt: '09:00' }), t('done', { status: 'done' }),
  t('tomorrow', { due: '2026-12-19' }), t('overdue', { due: '2026-12-17' }), t('myday', { due: null, myDay: T }),
  t('none', { remindAt: undefined }), t('bad', { remindAt: '25:00' }), null
]), ['a', 'missed', 'myday'], '오늘·시각 지난 것만');
assert.deepStrictEqual(ids([t('a')], [keyOf(t('a'))]), [], '한 번 알린 것은 제외');
assert.deepStrictEqual(ids([t('a', { remindAt: '13:30' })], [keyOf(t('a'))]), ['a'], '시각을 바꾸면 다시 알림');
console.log('OK · 알림 시간');
