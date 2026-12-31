const pad = (n) => String(n).padStart(2, '0');

/** Ngày dạng ISO yyyy-MM-dd, không múi giờ. */
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dateKey(new Date());
export const lastDayOfMonth = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return dateKey(new Date(year, monthNumber, 0, 12));
};
export const daysOfMonth = (month) => {
  const lastDay = Number(lastDayOfMonth(month).slice(-2));
  return Array.from({ length: lastDay }, (_, index) => `${month}-${pad(index + 1)}`);
};

export function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function shiftDate(value, days) {
  const d = parseDate(value);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

function monthlyDate(month, day) {
  const date = parseDate(`${month}-01`);
  const lastDay = Number(lastDayOfMonth(month).slice(-2));
  date.setDate(Math.min(day, lastDay));
  return dateKey(date);
}

function nextMonth(month) {
  const date = parseDate(`${month}-01`);
  date.setMonth(date.getMonth() + 1);
  return dateKey(date).slice(0, 7);
}

export function displayDate(value) {
  const d = parseDate(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/**
 * Ngày kế tiếp của việc lặp.
 * - Chưa quá hạn: cộng 1 ngày (hằng ngày) hoặc 7 ngày (hằng tuần).
 * - Quá hạn: hằng ngày -> ngày mai; hằng tuần -> ngày gần nhất sau hôm nay đúng thứ cũ.
 */
export function nextRepeatDate(task, current = today()) {
  if (task.repeat === 3) {
    const anchorDay = task.repeatDay || Number(task.date.slice(-2));
    if (task.date >= current) return monthlyDate(nextMonth(task.date.slice(0, 7)), anchorDay);
    const candidate = monthlyDate(current.slice(0, 7), anchorDay);
    return candidate > current ? candidate : monthlyDate(nextMonth(current.slice(0, 7)), anchorDay);
  }
  const interval = task.repeat === 2 ? 7 : 1;
  if (task.date >= current) return shiftDate(task.date, interval);
  if (interval === 1) return shiftDate(current, 1);
  const weekday = parseDate(task.date).getDay();
  const currentWeekday = parseDate(current).getDay();
  return shiftDate(current, 1 + ((weekday - currentWeekday + 6) % 7));
}

const mondayOffset = (d) => (d.getDay() + 6) % 7;

/**
 * Lưới lịch bắt đầu từ Thứ Hai. Chế độ tháng: 6 hàng; chế độ tuần: tuần chứa ngày được chọn.
 * Trả về mảng các hàng, mỗi ô: { key, day, inMonth }.
 */
export function buildCalendar(monthDate, selectedDate, weekOnly) {
  let cursor;
  if (weekOnly) {
    cursor = parseDate(selectedDate);
  } else {
    cursor = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1, 12);
  }
  cursor.setDate(cursor.getDate() - mondayOffset(cursor));
  const rows = [];
  for (let r = 0; r < (weekOnly ? 1 : 6); r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      row.push({ key: dateKey(cursor), day: cursor.getDate(), inMonth: cursor.getMonth() === monthDate.getMonth() });
      cursor.setDate(cursor.getDate() + 1);
    }
    rows.push(row);
  }
  return rows;
}
