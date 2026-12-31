import { PomodoroTimer, taskFocusDuration } from '../src/utils/pomodoro';

const MIN = 60000;

test('nhiệm vụ dùng thời lượng từ giờ bắt đầu đến giờ kết thúc', () => {
  expect(taskFocusDuration({ startTime: '09:15', endTime: '10:45' })).toBe(90 * MIN);
  expect(taskFocusDuration({ startTime: '09:15' })).toBeNull();
  expect(taskFocusDuration({ startTime: '10:00', endTime: '09:00' })).toBeNull();
});

test('mặc định 25/5/15 phút', () => {
  const t = new PomodoroTimer();
  expect(t.minutesFor('FOCUS')).toBe(25);
  expect(t.minutesFor('SHORT_BREAK')).toBe(5);
  expect(t.minutesFor('LONG_BREAK')).toBe(15);
  expect(t.remainingMillis).toBe(25 * MIN);
});

test('bắt đầu, tạm dừng giữ thời gian còn lại, tiếp tục', () => {
  const t = new PomodoroTimer();
  t.start(1000);
  expect(t.remainingAt(1000 + 10 * MIN)).toBe(15 * MIN);
  t.pause(1000 + 10 * MIN);
  expect(t.isRunning()).toBe(false);
  expect(t.remainingAt(99999999)).toBe(15 * MIN);
  t.start(5000);
  expect(t.endMillis).toBe(5000 + 15 * MIN);
});

test('hết tập trung -> nghỉ ngắn, đủ 4 phiên -> nghỉ dài, hết nghỉ -> tập trung', () => {
  const t = new PomodoroTimer();
  for (let i = 1; i <= 4; i++) {
    t.reset('FOCUS'); t.start(0);
    expect(t.advanceIfFinished(25 * MIN)).toBe('FOCUS');
    expect(t.completedFocus).toBe(i);
    expect(t.phase).toBe(i % 4 === 0 ? 'LONG_BREAK' : 'SHORT_BREAK');
    expect(t.isRunning()).toBe(false); // chờ bấm Bắt đầu
  }
  t.start(0);
  expect(t.advanceIfFinished(15 * MIN)).toBe('LONG_BREAK');
  expect(t.phase).toBe('FOCUS');
});

test('chưa hết giờ thì không chuyển phiên', () => {
  const t = new PomodoroTimer(); t.start(0);
  expect(t.advanceIfFinished(MIN)).toBeNull();
});

test('thời lượng tùy chỉnh phải là số nguyên 1-180', () => {
  const t = new PomodoroTimer();
  expect(() => t.setMinutes('FOCUS', 0)).toThrow();
  expect(() => t.setMinutes('FOCUS', 181)).toThrow();
  expect(() => t.setMinutes('FOCUS', 2.5)).toThrow();
  t.setMinutes('FOCUS', 50);
  t.reset('FOCUS');
  expect(t.remainingMillis).toBe(50 * MIN);
  expect(t.minutesFor('SHORT_BREAK')).toBe(5);
});

test('lưu/khôi phục qua JSON (Firestore) và xử lý phiên hết giờ khi mở lại', () => {
  const t = new PomodoroTimer(); t.setMinutes('FOCUS', 30); t.start(1000);
  const restored = PomodoroTimer.fromJSON(JSON.parse(JSON.stringify(t.toJSON())));
  expect(restored.minutesFor('FOCUS')).toBe(30);
  expect(restored.isRunning()).toBe(true);
  expect(restored.advanceIfFinished(1000 + 31 * MIN)).toBe('FOCUS');
  expect(restored.phase).toBe('SHORT_BREAK');
});
