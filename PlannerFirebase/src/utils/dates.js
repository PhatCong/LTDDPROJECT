const pad = (n) => String(n).padStart(2, '0');

/** Ngày dạng ISO yyyy-MM-dd, không múi giờ. */
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dateKey(new Date());

export function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function shiftDate(value, days) {
  const d = parseDate(value);
  d.setDate(d.getDate() + days);
  return dateKey(d);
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
