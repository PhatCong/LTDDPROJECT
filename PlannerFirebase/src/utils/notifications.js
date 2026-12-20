import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { deadlineAt, timeAt } from './scheduling';

const CHANNEL = 'planner-reminders';
const SOURCE = 'planner-local';
let queue = Promise.resolve();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

let channelSetup;

function configureChannel() {
  if (Platform.OS !== 'android') return Promise.resolve(undefined);
  if (!channelSetup) {
    channelSetup = Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Nhắc việc và tập trung', importance: Notifications.AndroidImportance.HIGH, sound: 'default',
    }).then(() => CHANNEL).catch(() => {
      // Một số bản Expo Go lỗi khi đọc lại kênh vừa tạo. Dùng kênh mặc định của Expo.
      return undefined;
    });
  }
  return channelSetup;
}

export async function enableNotifications() {
  await configureChannel();
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Hãy cho phép thông báo trong phần cài đặt của Android.');
}

export function reminderEntries(uid, tasks, pomodoro, settings, now = Date.now(), includeElapsed = false) {
  const result = [];
  const add = (key, date, title, body) => {
    if (date > 0 && (includeElapsed || date > now)) result.push({
      key: uid + ':' + key, date, title, body,
    });
  };
  for (const task of tasks) {
    if (task.done || task.deletedAt || task.archived) continue;
    if (settings.remindStart) add(task.id + ':start', timeAt(task.date, task.startTime), 'Đến giờ bắt đầu', task.title);
    const deadline = deadlineAt(task);
    if (settings.remindDeadline && deadline != null)
      add(task.id + ':deadline', deadline - settings.reminderMinutes * 60000, 'Sắp hết hạn', task.title);
  }
  if (settings.remindPomodoro) add('pomodoro', pomodoro?.end || pomodoro?.lastFinishedEnd, 'Pomodoro đã hết giờ', 'Mở Planner để tiếp tục.');
  return result;
}

export function syncNotifications(entries) {
  const sync = async () => {
    const wanted = new Map(entries.map((entry) => [entry.key, entry]));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const data = item.content.data;
      if (data?.source !== SOURCE) continue;
      const match = wanted.get(data.key);
      if (match && data.date === match.date && item.content.title === match.title && item.content.body === match.body) {
        wanted.delete(data.key);
      } else {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    if (!wanted.size || !(await Notifications.getPermissionsAsync()).granted) return;
    const channelId = await configureChannel();
    for (const entry of wanted.values()) {
      if (entry.date <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: entry.title, body: entry.body, data: { source: SOURCE, key: entry.key, date: entry.date } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(entry.date), ...(channelId ? { channelId } : {}) },
      });
    }
  };
  const pending = queue.then(sync);
  queue = pending.catch(() => {});
  return pending;
}

export async function notifyGoal(message) {
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  const channelId = await configureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Đã đạt mục tiêu hôm nay', body: message },
    trigger: channelId ? { channelId } : null,
  });
}
