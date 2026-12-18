// 알림 시간: 기한(또는 오늘 할 일)이 오늘이고 remindAt 시각이 지난 할 일을 고른다.
// 같은 할 일·같은 시각은 하루에 한 번만 알린다(sent에 기록된 키는 건너뜀).
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const keyOf = t => `${t.id}|${t.remindAt}`;

function dueReminders(tasks, now, sent = []) {
  const today = ymd(now), hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return (tasks || []).filter(t => t && t.status !== 'done' && TIME.test(t.remindAt || '')
    && (t.due === today || t.myDay === today) && t.remindAt <= hm && !sent.includes(keyOf(t)));
}

module.exports = { dueReminders, keyOf, ymd, TIME };
