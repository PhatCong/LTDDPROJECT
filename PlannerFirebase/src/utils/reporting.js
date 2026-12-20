import { dateKey, parseDate, shiftDate } from './dates';
import { tally } from './stats';

export const PERIODS = [
  { value: 'day', label: 'Ngày' }, { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' }, { value: 'year', label: 'Năm' },
  { value: 'custom', label: 'Tùy chọn' },
];

export function periodRange(period, anchor, offset = 0) {
  const day = parseDate(anchor);
  const year = day.getFullYear();
  const month = day.getMonth();
  if (period === 'year') return {
    start: dateKey(new Date(year + offset, 0, 1)), end: dateKey(new Date(year + offset, 11, 31)),
  };
  if (period === 'month') return {
    start: dateKey(new Date(year, month + offset, 1)), end: dateKey(new Date(year, month + offset + 1, 0)),
  };
  if (period === 'week') {
    const start = shiftDate(anchor, offset * 7 - (day.getDay() + 6) % 7);
    return { start, end: shiftDate(start, 6) };
  }
  const start = shiftDate(anchor, offset);
  return { start, end: start };
}

export function previousRange({ start, end }) {
  const first = Date.parse(start + 'T00:00:00Z');
  const last = Date.parse(end + 'T00:00:00Z');
  const days = (last - first) / 86400000 + 1;
  return { start: shiftDate(start, -days), end: shiftDate(start, -1) };
}

function millis(value) {
  return typeof value?.toMillis === 'function' ? value.toMillis() : value;
}

export function summarizePeriod(tasks, sessions, range, today) {
  const inRange = (date) => !!date && date >= range.start && date <= range.end;
  const eventInRange = (value) => {
    const time = millis(value);
    return Number.isFinite(time) && inRange(dateKey(new Date(time)));
  };
  const active = tasks.filter((task) => !task.deletedAt);
  const created = active.filter((task) => eventInRange(task.createdAt));
  const completed = active.filter((task) => task.done && eventInRange(task.completedAt));
  const planned = active.filter((task) => inRange(task.date) && (!today || task.date <= today));
  let onTime = 0;
  let late = 0;
  for (const task of completed) {
    const deadline = millis(task.completedDeadlineAt);
    if (!Number.isFinite(deadline)) continue;
    if (millis(task.completedAt) <= deadline) onTime++;
    else late++;
  }

  const focusTasks = new Map();
  let focusMillis = 0;
  let focusCompleted = 0;
  let focusCancelled = 0;
  for (const session of sessions) {
    if (!eventInRange(session.endedAt)) continue;
    if (session.status === 'cancelled') focusCancelled++;
    if (session.status !== 'completed') continue;
    focusCompleted++;
    const duration = session.durationMillis || 0;
    focusMillis += duration;
    const key = session.taskId || '';
    const item = focusTasks.get(key) || { id: key, title: session.taskTitle || 'Không gắn nhiệm vụ', duration: 0 };
    item.duration += duration;
    focusTasks.set(key, item);
  }
  return {
    created: created.length, completed: completed.length,
    pending: created.length - created.filter((task) => task.done).length,
    planned, progress: tally(planned), onTime, late,
    punctuality: onTime + late ? Math.round(100 * onTime / (onTime + late)) : 0,
    focusCompleted, focusCancelled, focusMillis,
    focusTasks: [...focusTasks.values()].sort((a, b) => b.duration - a.duration),
  };
}

export function goalProgress(value, target) {
  if (!target) return 0;
  return Math.min(100, Math.round(100 * value / target));
}
