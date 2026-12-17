import { doc, getDoc, setDoc, onSnapshot, writeBatch, collection } from 'firebase/firestore';
import { db } from './config';
import { userIdFor, setActiveName } from './accountService';
import { validateProfile } from '../utils/validators';

export const DEFAULT_SETTINGS = { showCompleted: true, sortByTitle: false, hideTip: false };
export const DEFAULT_LISTS = [
  { id: 'inbox', name: 'Hộp thư đến', order: 0 },
  { id: 'work', name: 'Work', order: 1 },
  { id: 'personal', name: 'Personal', order: 2 },
];

const userRef = (uid) => doc(db, 'users', uid);

/**
 * Đăng nhập bằng tên: tạo hồ sơ + 3 danh sách mặc định nếu người dùng chưa tồn tại.
 * Trả về userId (id document trong collection "users").
 */
export async function signIn(name) {
  const clean = (name || '').trim();
  if (!clean) throw new Error('Vui lòng nhập tên của bạn');
  const uid = userIdFor(clean);
  const ref = userRef(uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const now = Date.now();
    const batch = writeBatch(db);
    batch.set(ref, { username: clean, createdAt: now, settings: DEFAULT_SETTINGS, profile: {} });
    DEFAULT_LISTS.forEach((l) =>
      batch.set(doc(collection(db, 'users', uid, 'lists'), l.id), { name: l.name, order: l.order, createdAt: now })
    );
    await batch.commit();
  }
  await setActiveName(clean);
  return uid;
}

export function subscribeUser(uid, onData, onError) {
  return onSnapshot(
    userRef(uid),
    (snap) => onData(snap.exists() ? snap.data() : null),
    onError
  );
}

export async function saveProfile(uid, values) {
  const problem = validateProfile(values);
  if (problem) {
    const err = new Error(problem.message);
    err.field = problem.field;
    throw err;
  }
  const profile = {
    fullName: values.fullName.trim(),
    age: parseInt(values.age, 10),
    gender: values.gender,
    hometown: (values.hometown || '').trim(),
    email: (values.email || '').trim(),
    phone: (values.phone || '').trim(),
    about: (values.about || '').trim(),
  };
  await setDoc(userRef(uid), { profile }, { merge: true });
  return profile;
}

export function updateSettings(uid, patch) {
  return setDoc(userRef(uid), { settings: patch }, { merge: true });
}

export function savePomodoro(uid, data) {
  return setDoc(userRef(uid), { pomodoro: data }, { merge: true });
}
