import {
  collection, doc, addDoc, setDoc, updateDoc, deleteDoc, getDocs, query, where,
  onSnapshot, writeBatch, runTransaction,
} from 'firebase/firestore';
import { db } from './config';
import { REPEAT_NONE } from '../utils/taskUtils';

const taskCol = (uid) => collection(db, 'users', uid, 'tasks');
const listCol = (uid) => collection(db, 'users', uid, 'lists');

export function subscribeTasks(uid, onData, onError) {
  return onSnapshot(
    taskCol(uid),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  );
}

export function subscribeLists(uid, onData, onError) {
  return onSnapshot(
    listCol(uid),
    (snap) => {
      const lists = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      lists.sort((a, b) => (a.order ?? 3) - (b.order ?? 3) || (a.createdAt || 0) - (b.createdAt || 0));
      onData(lists);
    },
    onError
  );
}

/** Thêm mới (không có task.id) hoặc cập nhật nhiệm vụ. */
export async function saveTask(uid, task, lists = []) {
  const title = (task.title || '').trim();
  if (!title) throw new Error('Tên nhiệm vụ không được để trống');
  const listId = lists.some((l) => l.id === task.listId) ? task.listId : 'inbox';
  const data = {
    title,
    notes: task.notes || '',
    date: task.date,
    priority: task.priority || 0,
    repeat: task.repeat || REPEAT_NONE,
    done: !!task.done,
    listId,
  };
  if (task.id) {
    await updateDoc(doc(taskCol(uid), task.id), data);
    return task.id;
  }
  const ref = await addDoc(taskCol(uid), { ...data, createdAt: Date.now() });
  return ref.id;
}

/**
 * Đánh dấu xong / chưa xong. Ghi lại thời điểm hoàn thành (completedAt) để thống kê.
 * Bỏ tick một việc đã lưu trữ thì tự động đưa nó trở lại danh sách (archived = false).
 */
export function setTaskDone(uid, taskId, done) {
  const patch = done ? { done: true, completedAt: Date.now() } : { done: false, completedAt: null, archived: false };
  return updateDoc(doc(taskCol(uid), taskId), patch);
}

/**
 * Hoàn thành việc lặp: đánh dấu xong bản hiện tại và tạo bản kế tiếp, trong CÙNG một transaction.
 * Trả về false nếu việc đã được hoàn thành/đổi quy tắc ở nơi khác (tránh tạo trùng).
 */
export function completeRecurring(uid, task, nextDate) {
  const ref = doc(taskCol(uid), task.id);
  const nextRef = doc(taskCol(uid));
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return false;
    const cur = snap.data();
    if (cur.done || cur.repeat !== task.repeat) return false;
    tx.update(ref, { done: true, completedAt: Date.now(), repeat: REPEAT_NONE });
    tx.set(nextRef, {
      title: cur.title, notes: cur.notes || '', date: nextDate, listId: cur.listId,
      priority: cur.priority || 0, repeat: cur.repeat, done: false, createdAt: Date.now(),
    });
    return true;
  });
}

export function deleteTask(uid, taskId) {
  return deleteDoc(doc(taskCol(uid), taskId));
}

async function commitInChunks(ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    ops.slice(i, i + 400).forEach((fn) => fn(batch));
    await batch.commit();
  }
}

/**
 * Lưu trữ các việc đã hoàn thành: ẩn khỏi các danh sách nhưng VẪN được tính trong Thống kê.
 * (Muốn xóa hẳn một việc thì dùng deleteTask - việc bị xóa sẽ không còn trong thống kê.)
 * Trả về số việc vừa được lưu trữ.
 */
export async function archiveCompleted(uid) {
  const snap = await getDocs(query(taskCol(uid), where('done', '==', true)));
  // Lọc phía client để bắt cả các việc cũ chưa có trường `archived`
  const docs = snap.docs.filter((d) => !d.data().archived);
  await commitInChunks(docs.map((d) => (batch) => batch.update(d.ref, { archived: true })));
  return docs.length;
}

export function unarchiveTask(uid, taskId) {
  return updateDoc(doc(taskCol(uid), taskId), { archived: false });
}

function checkedListName(name, lists, ignoreId) {
  const clean = (name || '').trim();
  if (!clean) throw new Error('Vui lòng nhập tên danh sách');
  if (lists.some((l) => l.id !== ignoreId && l.name.toLowerCase() === clean.toLowerCase()))
    throw new Error('Tên danh sách đã tồn tại');
  return clean;
}

export async function createList(uid, name, lists) {
  const clean = checkedListName(name, lists);
  const ref = doc(listCol(uid));
  await setDoc(ref, { name: clean, order: 3, createdAt: Date.now() });
  return ref.id;
}

export async function renameList(uid, id, name, lists) {
  if (id === 'inbox') throw new Error('Không thể đổi tên Hộp thư đến');
  const clean = checkedListName(name, lists, id);
  await updateDoc(doc(listCol(uid), id), { name: clean });
}

/** Chuyển mọi việc về Hộp thư đến rồi xóa danh sách, trong cùng một batch (atomic). */
export async function deleteList(uid, id) {
  if (id === 'inbox') throw new Error('Không thể xóa Hộp thư đến');
  const snap = await getDocs(query(taskCol(uid), where('listId', '==', id)));
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.update(d.ref, { listId: 'inbox' }));
  batch.delete(doc(listCol(uid), id));
  await batch.commit();
}
