import {
  collection, doc, addDoc, setDoc, updateDoc, getDocs, query, where,
  onSnapshot, writeBatch, runTransaction,
} from 'firebase/firestore';
import { db } from './config';
import { REPEAT_NONE, REPEAT_MONTHLY, unfinishedMonthlyTasks } from '../utils/taskUtils';
import { today } from '../utils/dates';

import { deadlineAt, validateSchedule } from '../utils/scheduling';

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
  validateSchedule(task.startTime, task.endTime);
  if (task.monthlyTask && task.repeat) throw new Error('Nhiệm vụ tháng không thể đồng thời lặp lại');
  const listId = lists.some((l) => l.id === task.listId) ? task.listId : 'inbox';
  const data = {
    title,
    notes: task.notes || '',
    date: task.date,
    priority: task.priority || 0,
    repeat: task.repeat || REPEAT_NONE,
    startTime: task.startTime || null,
    endTime: task.endTime || null,
    important: !!task.important,
    monthlyTask: !!task.monthlyTask,
    monthKey: task.monthlyTask ? (task.monthKey || task.date.slice(0, 7)) : null,
    repeatDay: task.repeat === REPEAT_MONTHLY ? (task.repeatDay || Number(task.date.slice(-2))) : null,
    subtasks: (task.subtasks || []).map((item) => ({ ...item, title: item.title.trim() })).filter((item) => item.title),
    listId,
  };
  if (task.id) {
    const ref = doc(taskCol(uid), task.id);
    await runTransaction(db, async (tx) => {
      const current = (await tx.get(ref)).data();
      if (!current || current.deletedAt) throw new Error('Nhiệm vụ không còn trong danh sách');
      if (current.monthlyTask && !task.monthlyTask)
        throw new Error('Không thể bỏ trạng thái nhiệm vụ tháng trước khi hoàn thành');
      tx.update(ref, data);
    });
    return task.id;
  }
  const existing = await getDocs(query(taskCol(uid), where('monthlyTask', '==', true)));
  if (unfinishedMonthlyTasks(existing.docs.map((snapshot) => snapshot.data()), today().slice(0, 7)).length) {
    throw new Error('Tạo nhiệm vụ đang bị khóa vì còn nhiệm vụ tháng chưa hoàn thành. Hoàn thành các nhiệm vụ tháng cũ để mở khóa.');
  }
  const ref = await addDoc(taskCol(uid), { ...data, done: !!task.done, createdAt: Date.now() });
  return ref.id;
}

/**
 * Đánh dấu xong / chưa xong. Ghi lại thời điểm hoàn thành (completedAt) để thống kê.
 * Bỏ tick một việc đã lưu trữ thì tự động đưa nó trở lại danh sách (archived = false).
 */
export function setTaskDone(uid, taskId, done) {
  const ref = doc(taskCol(uid), taskId);
  return runTransaction(db, async (tx) => {
    const task = (await tx.get(ref)).data();
    if (!task || task.deletedAt || !!task.done === done) return;
    tx.update(ref, done ? completionFields(task) : { done: false, completedAt: null, completedDeadlineAt: null, archived: false });
  });
}

function completionFields(task) {
  return { done: true, completedAt: Date.now(), completedDeadlineAt: deadlineAt(task) };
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
    if (cur.deletedAt || cur.done || cur.repeat !== task.repeat || cur.date !== task.date) return false;
    tx.update(ref, { ...completionFields(cur), repeat: REPEAT_NONE });
    tx.set(nextRef, {
      title: cur.title, notes: cur.notes || '', date: nextDate, listId: cur.listId,
      priority: cur.priority || 0, repeat: cur.repeat, done: false, createdAt: Date.now(),
      startTime: cur.startTime || null, endTime: cur.endTime || null, important: !!cur.important,
      repeatDay: cur.repeat === REPEAT_MONTHLY ? (cur.repeatDay || Number(cur.date.slice(-2))) : null,
      monthlyTask: !!cur.monthlyTask, monthKey: cur.monthKey || null,
      subtasks: (cur.subtasks || []).map((item) => ({ ...item, done: false })),
    });
    return true;
  });
}

export function deleteTask(uid, taskId) {
  return updateDoc(doc(taskCol(uid), taskId), { deletedAt: Date.now() });
}

export async function updateTrash(uid, ids, permanentlyDelete = false) {
  for (let offset = 0; offset < ids.length; offset += 100) {
    const refs = ids.slice(offset, offset + 100).map((id) => doc(taskCol(uid), id));
    await runTransaction(db, async (tx) => {
      const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
      for (const snapshot of snapshots) {
        const task = snapshot.data();
        if (!task?.deletedAt) continue;
        if (permanentlyDelete && task.monthlyTask && !task.done)
          throw new Error('Không thể xóa vĩnh viễn nhiệm vụ tháng chưa hoàn thành');
        if (permanentlyDelete) tx.delete(snapshot.ref);
        else tx.update(snapshot.ref, { deletedAt: null });
      }
    });
  }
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
  const docs = snap.docs.filter((d) => !d.data().archived && !d.data().deletedAt);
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
