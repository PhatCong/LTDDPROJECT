import { taskMatchesDate, taskMonth } from './taskUtils';

/**
 * Thống kê tiến độ nhiệm vụ theo ngày / tháng / danh sách (chủ đề).
 * Toàn bộ là hàm thuần (không đụng tới Firebase) nên dễ kiểm thử.
 *
 * Quy ước:
 * - Việc thường được tính vào `task.date`; nhiệm vụ tháng có mặt trong từng ngày của `monthKey`.
 * - Việc đã LƯU TRỮ (archived) vẫn được tính; việc đã XÓA thì không còn dữ liệu nên không được tính.
 * - Ngày chưa tới (sau `until`) không bị tính là "chưa hoàn thành" trong thống kê tháng.
 */

const pad = (n) => String(n).padStart(2, '0');
const percentOf = (done, total) => (total ? Math.round((done / total) * 100) : 0);
/** Tiền tố 'yyyy-MM' của tháng (month0: 0-11). */
export const monthPrefix = (year, month0) => `${year}-${pad(month0 + 1)}`;

/** { total, done, percent } của một nhóm việc. */
export function tally(tasks) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return { total, done, percent: percentOf(done, total) };
}

/** Thống kê một ngày: { total, done, percent }. */
export function dayStats(tasks, date) {
  return tally(tasks.filter((t) => taskMatchesDate(t, date)));
}

/** Các việc của một ngày (kể cả đã lưu trữ), việc đã xong xếp sau. */
export function tasksOfDay(tasks, date) {
  return tasks
    .filter((t) => taskMatchesDate(t, date))
    .sort((a, b) => Number(!!b.monthlyTask) - Number(!!a.monthlyTask) ||
      Number(a.done) - Number(b.done) || (b.priority || 0) - (a.priority || 0) || (a.createdAt || 0) - (b.createdAt || 0));
}

/**
 * Thống kê một tháng.
 * @param until  'yyyy-MM-dd' - bỏ qua các việc sau ngày này (thường là hôm nay, vì việc tương lai chưa đến hạn).
 * @returns { total, done, percent, activeDays, days: { [date]: {total, done, percent} }, tasks }
 */
export function monthStats(tasks, year, month0, until) {
  const month = monthPrefix(year, month0);
  const prefix = `${month}-`;
  const inMonth = tasks.filter((t) => (t.monthlyTask
    ? taskMonth(t) === month && (!until || month <= until.slice(0, 7))
    : (t.date || '').startsWith(prefix) && (!until || t.date <= until)));
  const days = {};
  inMonth.forEach((t) => {
    const d = days[t.date] || (days[t.date] = { total: 0, done: 0 });
    d.total += 1;
    if (t.done) d.done += 1;
  });
  Object.values(days).forEach((d) => { d.percent = percentOf(d.done, d.total); });
  return { ...tally(inMonth), activeDays: Object.keys(days).length, days, tasks: inMonth };
}

/**
 * Chia theo danh sách (chủ đề: Học tập, Làm việc, Thể thao...).
 * Việc thuộc danh sách đã bị xóa được gộp vào Hộp thư đến. Sắp xếp: nhiều việc nhất trước.
 * @returns [{ listId, name, total, done, percent }]
 */
export function listBreakdown(tasks, lists) {
  const known = new Set(lists.map((l) => l.id));
  const nameOf = (id) => ((lists.find((l) => l.id === id)) || { name: 'Hộp thư đến' }).name;
  const groups = {};
  tasks.forEach((t) => {
    const id = known.has(t.listId) ? t.listId : 'inbox';
    const g = groups[id] || (groups[id] = { total: 0, done: 0 });
    g.total += 1;
    if (t.done) g.done += 1;
  });
  return Object.keys(groups)
    .map((id) => ({ listId: id, name: nameOf(id), ...groups[id], percent: percentOf(groups[id].done, groups[id].total) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

/** Mức tô màu heatmap: 0 = không có việc, 1 = chưa xong gì ... 4 = xong hết. */
export function heatLevel(day) {
  if (!day || !day.total) return 0;
  if (day.percent >= 100) return 4;
  if (day.percent >= 60) return 3;
  if (day.percent >= 30) return 2;
  return 1;
}
