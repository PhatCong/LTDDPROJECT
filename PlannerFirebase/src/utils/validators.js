export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Cho phép dấu + ở đầu, 7–15 chữ số sau khi bỏ khoảng trắng, ngoặc, dấu chấm, gạch ngang. */
export const isValidPhone = (v) => /^\+?[0-9]{7,15}$/.test(v.replace(/[\s().-]/g, ''));

/** Trả về { field, message } cho lỗi đầu tiên, hoặc null nếu hợp lệ. */
export function validateProfile(v) {
  if (!(v.fullName || '').trim()) return { field: 'fullName', message: 'Vui lòng nhập họ tên' };
  const age = parseInt(String(v.age).trim(), 10);
  if (Number.isNaN(age)) return { field: 'age', message: 'Vui lòng nhập tuổi từ 1 đến 120' };
  if (age < 1 || age > 120) return { field: 'age', message: 'Tuổi phải từ 1 đến 120' };
  if (v.gender !== 'Nam' && v.gender !== 'Nữ') return { field: 'gender', message: 'Vui lòng chọn Nam hoặc Nữ' };
  const phone = (v.phone || '').trim();
  if (phone && !isValidPhone(phone)) return { field: 'phone', message: 'Số điện thoại chưa hợp lệ' };
  const email = (v.email || '').trim();
  if (email && !isValidEmail(email)) return { field: 'email', message: 'Email chưa hợp lệ' };
  return null;
}
