import { goalProgress, periodRange, previousRange, summarizePeriod } from '../src/utils/reporting';
import { deadlineAt, overdueSince, subtaskProgress, validateSchedule } from '../src/utils/scheduling';
import { filterAndSortTasks, matchesList } from '../src/utils/taskUtils';

const localTime = (day, hour = 12) => new Date(2026, 11, day, hour).getTime();

test('periods cross year boundaries and custom comparisons have the same number of days', () => {
  expect(periodRange('week', '2026-12-31')).toEqual({ start: '2026-12-28', end: '2027-01-03' });
  expect(periodRange('month', '2026-01-31', -1)).toEqual({ start: '2025-12-01', end: '2025-12-31' });
  expect(periodRange('year', '2026-12-31', -1)).toEqual({ start: '2025-01-01', end: '2025-12-31' });
  expect(previousRange({ start: '2026-12-01', end: '2026-12-03' }))
    .toEqual({ start: '2026-11-28', end: '2026-11-30' });
});

test('reports separate creation, completion and schedule dates while retaining archived tasks', () => {
  const tasks = [
    { date: '2026-12-20', createdAt: localTime(18), completedAt: localTime(20), completedDeadlineAt: localTime(20), done: true, archived: true },
    { date: '2026-12-20', createdAt: localTime(20), completedAt: localTime(20, 14), completedDeadlineAt: localTime(20), done: true },
    { date: '2026-12-20', createdAt: localTime(20), completedAt: localTime(20), completedDeadlineAt: null, done: true },
    { date: '2026-12-20', createdAt: localTime(20), done: false },
    { date: '2026-12-20', createdAt: localTime(20), completedAt: localTime(20), endTime: '09:00', done: true },
    { date: '2026-12-20', createdAt: localTime(20), done: false, deletedAt: localTime(20) },
  ];
  const sessions = [
    { endedAt: localTime(20), durationMillis: 600000, status: 'completed', taskId: '1', taskTitle: 'Ôn bài' },
    { endedAt: localTime(20), durationMillis: 180000, status: 'cancelled', taskId: '1', taskTitle: 'Ôn bài' },
    { endedAt: localTime(19), durationMillis: 600000, status: 'completed' },
  ];
  const report = summarizePeriod(tasks, sessions, { start: '2026-12-20', end: '2026-12-20' }, '2026-12-20');
  expect(report).toMatchObject({
    created: 4, completed: 4, pending: 1, onTime: 1, late: 1, punctuality: 50,
    progress: { total: 5, done: 4, percent: 80 },
    focusCompleted: 1, focusCancelled: 1, focusMillis: 600000,
    focusTasks: [{ id: '1', title: 'Ôn bài', duration: 600000 }],
  });
});

test('task deadlines validate clock order and old all-day tasks become overdue at midnight', () => {
  expect(() => validateSchedule('10:00', '10:00')).toThrow();
  expect(() => validateSchedule('9:00', '')).toThrow();
  expect(() => validateSchedule('09:00', '10:00')).not.toThrow();
  const old = { date: '2026-12-19' };
  const timed = { date: '2026-12-20', startTime: '10:00', endTime: '12:00' };
  expect(deadlineAt(old)).toBeNull();
  expect(overdueSince(old, localTime(20))).toBe(localTime(20, 0));
  expect(overdueSince(timed, localTime(20))).toBeNull();
  expect(overdueSince(timed, localTime(20, 13))).toBe(localTime(20));
  expect(overdueSince({ ...timed, done: true }, localTime(20, 13))).toBeNull();
  expect(matchesList({ ...timed, deletedAt: localTime(20) }, 'overdue', timed.date, localTime(20, 13))).toBe(false);
});

test('filters combine status, keyword, date, list and priority and order by start time', () => {
  const task = { title: 'Học Toán', listId: 'work', date: '2026-12-20', priority: 2, done: false };
  const tasks = [
    { ...task, id: 'later', startTime: '14:00' },
    { ...task, id: 'earliest', startTime: '09:00' },
    { ...task, id: 'in-trash', deletedAt: 1 },
    { ...task, id: 'done', done: true },
    { ...task, id: 'wrong-list', listId: 'inbox' },
  ];
  expect(filterAndSortTasks(tasks, { text: 'TOÁN', status: 'open', date: task.date, priority: 2, list: 'work', order: 'time' })
    .map((item) => item.id)).toEqual(['earliest', 'later']);
});

test('goal and subtask percentages have sensible empty and completed values', () => {
  expect(goalProgress(9, 3)).toBe(100);
  expect(goalProgress(5, 0)).toBe(0);
  expect(subtaskProgress()).toEqual({ done: 0, total: 0, percent: 0 });
  expect(subtaskProgress([{ done: true }, { done: false }])).toEqual({ done: 1, total: 2, percent: 50 });
});
