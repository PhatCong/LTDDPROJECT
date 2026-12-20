import { shiftDate } from './dates';
import { overdueSince } from './scheduling';

export const REPEAT_NONE = 0, REPEAT_DAILY = 1, REPEAT_WEEKLY = 2;
export const REPEAT_LABELS = ['Không lặp', 'Lặp hằng ngày', 'Lặp hằng tuần'];
export const PRIORITY_LABELS = ['Không ưu tiên', 'Vừa', 'Cao'];

export const SMART_LISTS = {
  all: 'Tất cả',
  today: 'Hôm nay',
  tomorrow: 'Ngày mai',
  upcoming: '7 ngày tới',
  alerts: 'Việc đến hạn',
  overdue: 'Quá hạn',
  important: 'Quan trọng',
};

/**
 * Một việc có thuộc trang/bộ lọc `id` không (id thông minh hoặc id danh sách).
 * Việc đã lưu trữ không xuất hiện ở bất kỳ trang nào (chỉ còn trong Thống kê / Tìm kiếm).
 */
export function matchesList(task, id, date, now) {
  if (task.archived || task.deletedAt) return false;
  const tomorrow = shiftDate(date, 1);
  const weekEnd = shiftDate(date, 7);
  switch (id) {
    case 'overdue': return overdueSince(task, now) != null;
    case 'important': return !!task.important;
    case 'all': return true;
    case 'today': return task.date === date;
    case 'tomorrow': return task.date === tomorrow;
    case 'upcoming': return task.date > date && task.date <= weekEnd;
    case 'alerts': return !task.done && task.date <= date;
    default: return task.listId === id;
  }
}

/** Mặc định: chưa xong trước, ưu tiên giảm dần, mới hơn trước. */
export function sortTasks(tasks, { sortByTitle = false, byDate = false, order } = {}) {
  const list = [...tasks];
  if (order === 'time') return list.sort((a, b) => scheduleKey(a).localeCompare(scheduleKey(b)));
  if (order === 'title' || (!order && sortByTitle)) return list.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  list.sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (b.priority || 0) - (a.priority || 0) ||
      (b.createdAt || 0) - (a.createdAt || 0)
  );
  if (byDate) list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return list;
}

function scheduleKey(task) {
  return (task.date || '9999-12-31') + (task.startTime || '99:99');
}

export function pendingCount(tasks, id, date, now) {
  return tasks.filter((t) => !t.done && matchesList(t, id, date, now)).length;
}

export function searchTasks(tasks, text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  return tasks.filter((t) => !t.deletedAt && (t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q)));
}

export function filterAndSortTasks(tasks, { text, status, date, priority, list, order }) {
  const candidates = text.trim() ? searchTasks(tasks, text) : tasks.filter((task) => !task.deletedAt);
  const matches = candidates.filter((task) => {
    if (status === 'done' && !task.done) return false;
    if (status === 'open' && task.done) return false;
    if (status === 'important' && !task.important) return false;
    if (date && task.date !== date) return false;
    if (priority !== 'all' && (task.priority || 0) !== priority) return false;
    return list === 'all' || task.listId === list;
  });
  return sortTasks(matches, { order });
}
