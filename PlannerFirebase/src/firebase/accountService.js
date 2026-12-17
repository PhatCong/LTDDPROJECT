import AsyncStorage from '@react-native-async-storage/async-storage';

const ACTIVE_KEY = 'planner_active_name';

/** Chuẩn hóa Unicode + chữ thường: "An" và "an" dùng chung dữ liệu. */
export function nameKey(name) {
  return String(name || '').trim().toLowerCase().normalize('NFC');
}

/** ID document của người dùng trong Firestore (an toàn với ký tự đặc biệt, có dấu). */
export function userIdFor(name) {
  return 'u_' + encodeURIComponent(nameKey(name));
}

export async function getActiveName() {
  try {
    return (await AsyncStorage.getItem(ACTIVE_KEY)) || '';
  } catch (e) {
    return '';
  }
}

export async function setActiveName(name) {
  await AsyncStorage.setItem(ACTIVE_KEY, name.trim());
}
