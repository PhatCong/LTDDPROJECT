import { dayStats, heatLevel, listBreakdown, monthStats, tally, tasksOfDay } from '../src/utils/stats';
import { matchesList, pendingCount } from '../src/utils/taskUtils';

const lists = [{ id: 'inbox', name: 'Hộp thư đến' }, { id: 'study', name: 'Học tập' }, { id: 'sport', name: 'Thể thao' }];
const TODAY = '2026-12-17';
const tasks = [
  { id: '1', date: '2026-12-05', listId: 'study', done: true, archived: true },   // đã lưu trữ vẫn được tính
  { id: '2', date: '2026-12-05', listId: 'study', done: true },
  { id: '3', date: '2026-12-05', listId: 'sport', done: false },
  { id: '4', date: '2026-12-10', listId: 'sport', done: true },
  { id: '5', date: '2026-12-17', listId: 'inbox', done: false },
  { id: '6', date: '2026-12-25', listId: 'study', done: false },                  // tương lai
  { id: '7', date: '2026-11-30', listId: 'study', done: true },                   // tháng khác
  { id: '8', date: '2026-12-10', listId: 'deleted-list', done: false },           // danh sách đã bị xóa
];

describe('thống kê ngày', () => {
  test('tổng, đã xong, phần trăm (làm tròn)', () => {
    expect(dayStats(tasks, '2026-12-05')).toEqual({ total: 3, done: 2, percent: 67 });
  });
  test('ngày không có việc => 0%, không chia cho 0', () => {
    expect(dayStats(tasks, '2026-12-01')).toEqual({ total: 0, done: 0, percent: 0 });
    expect(tally([])).toEqual({ total: 0, done: 0, percent: 0 });
  });
  test('tasksOfDay: việc chưa xong lên trước, gồm cả việc đã lưu trữ', () => {
    expect(tasksOfDay(tasks, '2026-12-05').map((t) => t.id)).toEqual(['3', '1', '2']);
  });
});

describe('thống kê tháng', () => {
  const m = monthStats(tasks, 2026, 11, TODAY);
  test('chỉ tính trong tháng và đến hôm nay', () => {
    // tháng 12 đến 17/12: các việc 1,2,3,4,5,8 (bỏ việc 25/12 và việc tháng 11)
    expect(m.total).toBe(6);
    expect(m.done).toBe(3);
    expect(m.percent).toBe(50);
    expect(m.activeDays).toBe(3);
  });
  test('chi tiết từng ngày', () => {
    expect(m.days['2026-12-05']).toEqual({ total: 3, done: 2, percent: 67 });
    expect(m.days['2026-12-25']).toBeUndefined();
  });
  test('không truyền until => tính cả việc tương lai trong tháng', () => {
    expect(monthStats(tasks, 2026, 11).total).toBe(7);
  });
  test('tháng 1 (month0 = 0) dùng đúng tiền tố 01', () => {
    expect(monthStats([{ id: 'a', date: '2027-01-02', done: true }], 2027, 0).done).toBe(1);
  });
});

describe('chia theo chủ đề (danh sách)', () => {
  test('gom theo danh sách, việc của danh sách đã xóa gộp vào Hộp thư đến', () => {
    const rows = listBreakdown(monthStats(tasks, 2026, 11, TODAY).tasks, lists);
    const by = Object.fromEntries(rows.map((r) => [r.listId, r]));
    expect(by.study).toMatchObject({ name: 'Học tập', total: 2, done: 2, percent: 100 });
    expect(by.sport).toMatchObject({ name: 'Thể thao', total: 2, done: 1, percent: 50 });
    expect(by.inbox).toMatchObject({ total: 2, done: 0, percent: 0 });
    expect(by['deleted-list']).toBeUndefined();
  });
});

describe('heatmap', () => {
  test('mức màu theo phần trăm', () => {
    expect(heatLevel(undefined)).toBe(0);
    expect(heatLevel({ total: 0, done: 0, percent: 0 })).toBe(0);
    expect(heatLevel({ total: 4, done: 0, percent: 0 })).toBe(1);
    expect(heatLevel({ total: 3, done: 1, percent: 33 })).toBe(2);
    expect(heatLevel({ total: 3, done: 2, percent: 67 })).toBe(3);
    expect(heatLevel({ total: 3, done: 3, percent: 100 })).toBe(4);
  });
});

describe('lưu trữ', () => {
  test('việc đã lưu trữ không xuất hiện ở bất kỳ bộ lọc nào', () => {
    const t = { id: 'x', date: TODAY, listId: 'study', done: true, archived: true };
    ['all', 'today', 'tomorrow', 'upcoming', 'alerts', 'study'].forEach((id) => expect(matchesList(t, id, TODAY)).toBe(false));
    expect(matchesList({ ...t, archived: false }, 'today', TODAY)).toBe(true);
  });
  test('việc đã lưu trữ vẫn được tính ở thống kê ngày', () => {
    expect(dayStats([{ date: TODAY, done: true, archived: true }], TODAY).done).toBe(1);
  });
  test('đếm việc chưa xong không bị ảnh hưởng', () => {
    expect(pendingCount([{ date: TODAY, listId: 'a', done: true, archived: true }], 'today', TODAY)).toBe(0);
  });
});
