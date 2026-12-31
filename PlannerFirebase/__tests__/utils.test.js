import { buildCalendar, daysOfMonth, displayDate, nextRepeatDate, shiftDate } from '../src/utils/dates';
import { matchesList, pendingCount, searchTasks, sortTasks, taskMatchesDate, unfinishedMonthlyTasks } from '../src/utils/taskUtils';
import { dayStats, monthStats, tasksOfDay } from '../src/utils/stats';
import { validateProfile } from '../src/utils/validators';
import { nameKey, userIdFor } from '../src/firebase/accountService';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }), { virtual: true });

describe('ngày', () => {
  test('shiftDate qua tháng/năm', () => {
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('displayDate', () => expect(displayDate('2026-12-05')).toBe('05/12/2026'));
  test('lặp hằng ngày/tuần chưa quá hạn', () => {
    expect(nextRepeatDate({ repeat: 1, date: '2026-12-14' }, '2026-12-14')).toBe('2026-12-15');
    expect(nextRepeatDate({ repeat: 2, date: '2026-12-14' }, '2026-12-14')).toBe('2026-12-21');
  });
  test('lặp hằng tháng giữ ngày gốc và giới hạn cuối tháng ngắn', () => {
    expect(nextRepeatDate({ repeat: 3, date: '2027-01-31' }, '2027-01-31')).toBe('2027-02-28');
    expect(nextRepeatDate({ repeat: 3, date: '2027-02-28', repeatDay: 31 }, '2027-02-28')).toBe('2027-03-31');
    expect(daysOfMonth('2027-02')).toHaveLength(28);
  });
  test('lặp quá hạn: ngày -> ngày mai; tuần -> đúng thứ gần nhất sau hôm nay', () => {
    expect(nextRepeatDate({ repeat: 1, date: '2026-12-01' }, '2026-12-14')).toBe('2026-12-15');
    // 2026-12-07 là Thứ Hai; hôm nay 2026-12-14 (Thứ Hai) -> Thứ Hai kế tiếp 2026-12-21
    expect(nextRepeatDate({ repeat: 2, date: '2026-12-07' }, '2026-12-14')).toBe('2026-12-21');
    // 2026-12-09 (Thứ Tư), hôm nay Thứ Hai 14/12 -> Thứ Tư 16/12
    expect(nextRepeatDate({ repeat: 2, date: '2026-12-09' }, '2026-12-14')).toBe('2026-12-16');
  });
  test('lịch tháng 6 hàng bắt đầu Thứ Hai; tuần 1 hàng', () => {
    const rows = buildCalendar(new Date(2026, 11, 1, 12), '2026-12-14', false);
    expect(rows).toHaveLength(6);
    expect(rows[0][0].key).toBe('2026-11-30'); // 1/12/2026 là Thứ Ba
    expect(rows[0][0].inMonth).toBe(false);
    const week = buildCalendar(new Date(2026, 11, 1, 12), '2026-12-16', true);
    expect(week).toHaveLength(1);
    expect(week[0][0].key).toBe('2026-12-14');
    expect(week[0][6].key).toBe('2026-12-20');
  });
});

describe('lọc và sắp xếp', () => {
  const T = '2026-12-14';
  const tasks = [
    { id: 'a', title: 'Banana', date: T, done: false, priority: 0, createdAt: 1, listId: 'inbox', notes: 'mua sữa' },
    { id: 'b', title: 'apple', date: '2026-12-15', done: false, priority: 2, createdAt: 2, listId: 'work', notes: '' },
    { id: 'c', title: 'Cherry', date: '2026-12-10', done: false, priority: 1, createdAt: 3, listId: 'work', notes: '' },
    { id: 'd', title: 'Date', date: T, done: true, priority: 2, createdAt: 4, listId: 'inbox', notes: '' },
    { id: 'e', title: 'Far', date: '2026-12-30', done: false, priority: 0, createdAt: 5, listId: 'inbox', notes: '' },
  ];
  test('bộ lọc thông minh', () => {
    const ids = (f) => tasks.filter((t) => matchesList(t, f, T)).map((t) => t.id);
    expect(ids('today')).toEqual(['a', 'd']);
    expect(ids('tomorrow')).toEqual(['b']);
    expect(ids('upcoming')).toEqual(['b']);
    expect(ids('alerts')).toEqual(['a', 'c']); // chưa xong và đến hạn/quá hạn
    expect(ids('work')).toEqual(['b', 'c']);
    expect(ids('all')).toHaveLength(5);
  });
  test('số việc chưa xong', () => expect(pendingCount(tasks, 'today', T)).toBe(1));
  test('sắp xếp mặc định: chưa xong -> ưu tiên giảm -> mới hơn', () => {
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(['b', 'c', 'e', 'a', 'd']);
  });
  test('sắp xếp theo tên không phân biệt hoa thường', () => {
    expect(sortTasks(tasks, { sortByTitle: true }).map((t) => t.title)).toEqual(['apple', 'Banana', 'Cherry', 'Date', 'Far']);
  });
  test('nhiệm vụ tháng xuất hiện xuyên suốt tháng và luôn được ghim trên cùng', () => {
    const goal = { id: 'goal', title: 'Mục tiêu tháng', date: '2026-12-20', monthKey: '2026-12', monthlyTask: true, done: true };
    expect(taskMatchesDate(goal, '2026-12-01')).toBe(true);
    expect(taskMatchesDate(goal, '2027-01-01')).toBe(false);
    expect(matchesList(goal, 'today', '2026-12-01')).toBe(true);
    expect(sortTasks([tasks[1], goal], { order: 'title' })[0]).toBe(goal);
    expect(unfinishedMonthlyTasks([goal, { ...goal, done: false, monthKey: '2026-11' }], '2026-12')).toHaveLength(1);
    expect(daysOfMonth('2026-12')).toHaveLength(31);
  });
  test('tìm kiếm theo tên hoặc ghi chú', () => {
    expect(searchTasks(tasks, 'APP').map((t) => t.id)).toEqual(['b']);
    expect(searchTasks(tasks, 'sữa').map((t) => t.id)).toEqual(['a']);
    expect(searchTasks(tasks, '  ')).toEqual([]);
  });
});

describe('thống kê nhiệm vụ tháng', () => {
  const goal = { id: 'goal', title: 'Mục tiêu tháng', date: '2026-12-20', monthKey: '2026-12', monthlyTask: true, done: false };
  test('mục tiêu tháng hiển thị trong từng ngày nhưng chỉ tính một lần trong thống kê tháng', () => {
    expect(tasksOfDay([goal], '2026-12-01')).toEqual([goal]);
    expect(dayStats([goal], '2026-12-31').total).toBe(1);
    expect(monthStats([goal], 2026, 11, '2026-12-23').total).toBe(1);
  });
});

describe('hồ sơ', () => {
  const ok = { fullName: 'An', age: '20', gender: 'Nam', phone: '', email: '' };
  test('hợp lệ', () => expect(validateProfile(ok)).toBeNull());
  test('thiếu họ tên / tuổi sai / chưa chọn giới tính', () => {
    expect(validateProfile({ ...ok, fullName: ' ' }).field).toBe('fullName');
    expect(validateProfile({ ...ok, age: '0' }).field).toBe('age');
    expect(validateProfile({ ...ok, age: '121' }).field).toBe('age');
    expect(validateProfile({ ...ok, age: 'abc' }).field).toBe('age');
    expect(validateProfile({ ...ok, gender: '' }).field).toBe('gender');
  });
  test('điện thoại và email', () => {
    expect(validateProfile({ ...ok, phone: '+84 (90) 123-4567' })).toBeNull();
    expect(validateProfile({ ...ok, phone: '12345' }).field).toBe('phone');
    expect(validateProfile({ ...ok, email: 'a@b' }).field).toBe('email');
    expect(validateProfile({ ...ok, email: 'a@b.vn' })).toBeNull();
  });
});

describe('nhận diện theo tên', () => {
  test('An và an dùng chung dữ liệu', () => {
    expect(nameKey('  An ')).toBe('an');
    expect(userIdFor('An')).toBe(userIdFor(' an'));
  });
  test('id an toàn với ký tự đặc biệt / tiếng Việt', () => {
    expect(userIdFor('Nguyễn Văn A/B')).not.toMatch(/\//);
    expect(userIdFor('Nguyễn')).toBe(userIdFor('Nguyễn'.normalize('NFD')));
  });
});
