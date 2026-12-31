export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;

export const PHASES = {
  FOCUS: { minutes: 25, label: 'Tập trung' },
  SHORT_BREAK: { minutes: 5, label: 'Nghỉ ngắn' },
  LONG_BREAK: { minutes: 15, label: 'Nghỉ dài' },
};
export const PHASE_KEYS = Object.keys(PHASES);

export function taskFocusDuration(task) {
  if (!task?.startTime || !task?.endTime) return null;
  const [startHour, startMinute] = task.startTime.split(':').map(Number);
  const [endHour, endMinute] = task.endTime.split(':').map(Number);
  const minutes = endHour * 60 + endMinute - startHour * 60 - startMinute;
  return Number.isInteger(minutes) && minutes > 0 ? minutes * 60000 : null;
}

/** Đồng hồ Pomodoro: dùng mốc kết thúc (endMillis) nên vẫn đúng khi app bị đóng rồi mở lại. */
export class PomodoroTimer {
  constructor({ phase = 'FOCUS', remainingMillis, endMillis = 0, completedFocus = 0, customMinutes = {} } = {}) {
    this.customMinutes = {};
    PHASE_KEYS.forEach((k) => {
      const m = customMinutes[k];
      if (Number.isInteger(m) && m >= MIN_MINUTES && m <= MAX_MINUTES) this.customMinutes[k] = m;
    });
    this.phase = PHASES[phase] ? phase : 'FOCUS';
    this.remainingMillis = typeof remainingMillis === 'number' ? remainingMillis : this.durationFor(this.phase);
    this.endMillis = endMillis;
    this.completedFocus = completedFocus;
  }

  static fromJSON(data) {
    if (!data) return new PomodoroTimer();
    return new PomodoroTimer({
      phase: data.phase, remainingMillis: data.remaining, endMillis: data.end || 0,
      completedFocus: data.completed || 0, customMinutes: data.minutes || {},
    });
  }

  toJSON() {
    return {
      phase: this.phase, remaining: this.remainingMillis, end: this.endMillis, completed: this.completedFocus,
      minutes: Object.fromEntries(PHASE_KEYS.map((k) => [k, this.minutesFor(k)])),
    };
  }

  isRunning() { return this.endMillis !== 0; }

  remainingAt(now) {
    if (!this.isRunning()) return this.remainingMillis;
    return Math.max(0, Math.min(this.remainingMillis, this.endMillis - now));
  }

  start(now) { if (!this.isRunning()) this.endMillis = now + this.remainingMillis; }

  pause(now) {
    this.remainingMillis = this.remainingAt(now);
    this.endMillis = 0;
  }

  minutesFor(phase) { return this.customMinutes[phase] ?? PHASES[phase].minutes; }
  durationFor(phase) { return this.minutesFor(phase) * 60000; }

  setMinutes(phase, minutes) {
    if (!Number.isInteger(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES)
      throw new Error(`Thời lượng phải là số nguyên từ ${MIN_MINUTES} đến ${MAX_MINUTES} phút`);
    this.customMinutes[phase] = minutes;
  }

  reset(phase) {
    this.phase = phase;
    this.remainingMillis = this.durationFor(phase);
    this.endMillis = 0;
  }

  /** Hết giờ: tập trung -> nghỉ ngắn (mỗi 4 phiên -> nghỉ dài); nghỉ -> tập trung. Trả về phiên vừa kết thúc. */
  advanceIfFinished(now) {
    if (!this.isRunning() || this.remainingAt(now) > 0) return null;
    const finished = this.phase;
    if (finished === 'FOCUS') {
      this.completedFocus++;
      this.reset(this.completedFocus % 4 === 0 ? 'LONG_BREAK' : 'SHORT_BREAK');
    } else {
      this.reset('FOCUS');
    }
    return finished;
  }
}
