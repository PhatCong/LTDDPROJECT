import { shiftDate } from './dates';

export const REPEAT_NONE = 0, REPEAT_DAILY = 1, REPEAT_WEEKLY = 2;
export const REPEAT_LABELS = ['Không lặp', 'Lặp hằng ngày', 'Lặp hằng tuần'];
export const PRIORITY_LABELS = ['Không ưu tiên', 'Vừa', 'Cao'];

export const SMART_LISTS = {
  all: 'Tất cả',
  today: 'Hôm nay',
  tomorrow: 'Ngày mai',
  upcoming: '7 ngày tới',
  alerts: 'Việc đến hạn',
};

/**
 * Một việc có thuộc trang/bộ lọc `id` không (id thông minh hoặc id danh sách).
 * Việc đã lưu trữ không xuất hiện ở bất kỳ trang nào (chỉ còn trong Thống kê / Tìm kiếm).
 */
export function matchesList(task, id, date) {
  if (task.archived) return false;
  const tomorrow = shiftDate(date, 1);
  const weekEnd = shiftDate(date, 7);
  switch (id) {
    case 'all': return true;
    case 'today': return task.date === date;
    case 'tomorrow': return task.date === tomorrow;
    case 'upcoming': return task.date > date && task.date <= weekEnd;
    case 'alerts': return !task.done && task.date <= date;
    default: return task.listId === id;
  }
}

/** Mặc định: chưa xong trước, ưu tiên giảm dần, mới hơn trước. */
export function sortTasks(tasks, { sortByTitle = false, byDate = false } = {}) {
  const list = [...tasks];
  if (sortByTitle) return list.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  list.sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (b.priority || 0) - (a.priority || 0) ||
      (b.createdAt || 0) - (a.createdAt || 0)
  );
  if (byDate) list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return list;
}

export function pendingCount(tasks, id, date) {
  return tasks.filter((t) => !t.done && matchesList(t, id, date)).length;
}

export function searchTasks(tasks, text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  return tasks.filter((t) => t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q));
}
