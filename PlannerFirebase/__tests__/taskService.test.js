import { addDoc, doc, runTransaction, updateDoc } from 'firebase/firestore';
import { completeRecurring, deleteTask, saveTask, setTaskDone, updateTrash } from '../src/firebase/taskService';

jest.mock('../src/firebase/config', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => 'tasks'),
  doc: jest.fn((_path, id) => id || 'next'),
  addDoc: jest.fn(), updateDoc: jest.fn(), runTransaction: jest.fn(),
}));

function transaction(tasks) {
  const tx = {
    get: jest.fn(async (ref) => ({ ref, data: () => tasks[ref], exists: () => !!tasks[ref] })),
    set: jest.fn(), update: jest.fn(), delete: jest.fn(),
  };
  runTransaction.mockImplementation((_db, work) => work(tx));
  return tx;
}

beforeEach(() => jest.clearAllMocks());

test('saving a task keeps old documents valid and discards blank subtasks', async () => {
  addDoc.mockResolvedValue({ id: 'new' });
  await expect(saveTask('u', { title: ' Ôn bài ', date: '2026-12-20', subtasks: [
    { id: 'a', title: '  Lập dàn ý ', done: true }, { id: 'b', title: ' ', done: false },
  ] }, [])).resolves.toBe('new');
  expect(addDoc).toHaveBeenCalledWith('tasks', expect.objectContaining({
    title: 'Ôn bài', startTime: null, endTime: null, important: false, listId: 'inbox',
    subtasks: [{ id: 'a', title: 'Lập dàn ý', done: true }],
  }));
});

test('editing a task never overwrites its completion state from a stale form', async () => {
  const tx = transaction({ item: { title: 'Cũ', done: true, completedAt: 9000 } });
  await saveTask('u', { id: 'item', title: 'Mới', date: '2026-12-20', done: false }, []);
  expect(tx.update).toHaveBeenCalledWith('item', expect.objectContaining({ title: 'Mới' }));
  expect(tx.update.mock.calls[0][1]).not.toHaveProperty('done');
  expect(tx.update.mock.calls[0][1]).not.toHaveProperty('completedAt');
});

test('completion snapshots the exact deadline and repeated ticks keep the original time', async () => {
  const item = { date: '2026-12-20', endTime: '10:00' };
  const tx = transaction({ item });
  await setTaskDone('u', 'item', true);
  expect(tx.update).toHaveBeenCalledWith('item', {
    done: true, completedAt: expect.any(Number), completedDeadlineAt: new Date(2026, 11, 20, 10).getTime(),
  });
  const completed = transaction({ item: { ...item, done: true, completedAt: 9000 } });
  await setTaskDone('u', 'item', true);
  expect(completed.update).not.toHaveBeenCalled();
});

test('next recurrence carries the time and restarts subtasks', async () => {
  const item = { id: 'item', title: 'Việc lặp', date: '2026-12-20', repeat: 1, important: true, startTime: '09:00', endTime: '10:00',
    subtasks: [{ id: 'a', title: 'Chuẩn bị', done: true }] };
  const tx = transaction({ item });
  await expect(completeRecurring('u', item, '2026-12-21')).resolves.toBe(true);
  expect(tx.set).toHaveBeenCalledWith('next', expect.objectContaining({
    date: '2026-12-21', startTime: '09:00', endTime: '10:00', important: true, done: false,
    subtasks: [{ id: 'a', title: 'Chuẩn bị', done: false }],
  }));
});

test('trash operations preserve archive state and never permanently delete active tasks', async () => {
  await deleteTask('u', 'trash');
  expect(updateDoc).toHaveBeenCalledWith('trash', { deletedAt: expect.any(Number) });
  expect(doc).toHaveBeenCalledWith('tasks', 'trash');
  const tx = transaction({ trash: { deletedAt: 1, archived: true }, active: { archived: true } });
  await updateTrash('u', ['trash', 'active']);
  expect(tx.update.mock.calls).toEqual([['trash', { deletedAt: null }]]);
  await updateTrash('u', ['trash', 'active'], true);
  expect(tx.delete.mock.calls).toEqual([['trash']]);
});
