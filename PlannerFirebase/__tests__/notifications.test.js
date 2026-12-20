import * as Notifications from 'expo-notifications';
import { reminderEntries, syncNotifications } from '../src/utils/notifications';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 4 },
}));

test('task reminders are removed for closed tasks and retain only future times', () => {
  const now = new Date(2026, 11, 20, 9).getTime();
  const task = { date: '2026-12-20', title: 'Ôn bài', startTime: '09:30', endTime: '10:00' };
  const entries = reminderEntries('u_test', [
    { ...task, id: 'active' }, { ...task, id: 'done', done: true },
    { ...task, id: 'deleted', deletedAt: 1 }, { ...task, id: 'archived', archived: true },
    { ...task, id: 'past', startTime: '07:00', endTime: '08:00' },
  ], { end: now + 1000 }, { remindStart: true, remindDeadline: true, remindPomodoro: true, reminderMinutes: 15 }, now);
  expect(entries.map(({ key }) => key)).toEqual(['u_test:active:start', 'u_test:active:deadline', 'u_test:pomodoro']);
  expect(entries[1].date).toBe(new Date(2026, 11, 20, 9, 45).getTime());
});

test('reconciliation keeps unchanged reminders, cancels stale ones and schedules edits', async () => {
  const date = Date.now() + 60000;
  const same = { key: 'same', date, title: 'Đã có', body: 'A' };
  const edit = { key: 'edit', date, title: 'Đã sửa', body: 'B' };
  const existing = (id, entry, source = 'planner-local') => ({
    identifier: id, content: { title: entry.title, body: entry.body, data: { source, date: entry.date, key: entry.key } },
  });
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([
    existing('keep', same), existing('old', { ...edit, date: date - 1000 }),
    existing('deleted', { ...same, key: 'removed' }), existing('other', same, 'external'),
  ]);
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
  await syncNotifications([same, edit]);
  expect(Notifications.cancelScheduledNotificationAsync.mock.calls).toEqual([['old'], ['deleted']]);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
    content: expect.objectContaining({ title: 'Đã sửa' }),
    trigger: expect.objectContaining({ date: new Date(date) }),
  }));
});
