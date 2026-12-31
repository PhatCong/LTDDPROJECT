import { dateKey, lastDayOfMonth, parseDate } from './dates';

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export function timeAt(date, time) {
  if (!date || !CLOCK.test(time || '')) return null;
  const day = parseDate(date);
  const [hour, minute] = time.split(':').map(Number);
  day.setHours(hour, minute, 0, 0);
  return day.getTime();
}

export function validateSchedule(start, end) {
  if (!start && !end) return;
  if (!CLOCK.test(start || '') || !CLOCK.test(end || ''))
    throw new Error('Vui lòng chọn cả giờ bắt đầu và giờ kết thúc');
  if (start >= end) throw new Error('Giờ kết thúc phải sau giờ bắt đầu');
}

export function deadlineAt(task) {
  if (task.monthlyTask) return timeAt(lastDayOfMonth(task.monthKey || task.date.slice(0, 7)), task.endTime);
  return timeAt(task.date, task.endTime);
}

export function overdueSince(task, now = Date.now()) {
  if (task.done || task.deletedAt || !task.date) return null;
  const dueDate = task.monthlyTask ? lastDayOfMonth(task.monthKey || task.date.slice(0, 7)) : task.date;
  let deadline = deadlineAt(task);
  if (deadline == null && dueDate < dateKey(new Date(now))) {
    const nextDay = parseDate(dueDate);
    nextDay.setHours(24, 0, 0, 0);
    deadline = nextDay.getTime();
  }
  return deadline != null && deadline < now ? deadline : null;
}

export function overdueLabel(since, now = Date.now()) {
  const minutes = Math.max(1, Math.floor((now - since) / 60000));
  if (minutes >= 1440) return Math.floor(minutes / 1440) + ' ngày';
  if (minutes >= 60) return Math.floor(minutes / 60) + ' giờ';
  return minutes + ' phút';
}

export function subtaskProgress(subtasks = []) {
  const done = subtasks.filter((subtask) => subtask.done).length;
  return { done, total: subtasks.length, percent: subtasks.length ? Math.round(100 * done / subtasks.length) : 0 };
}
