import { useEffect, useState } from 'react';
import { subscribeUser } from '../firebase/userService';
import { subscribeTasks, subscribeLists } from '../firebase/taskService';

/** Lắng nghe realtime hồ sơ, nhiệm vụ và danh sách của một người dùng. */
export default function useUserData(uid) {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [ready, setReady] = useState({ user: false, tasks: false, lists: false });
  const [error, setError] = useState(null);

  useEffect(() => {
    const mark = (key) => setReady((r) => (r[key] ? r : { ...r, [key]: true }));
    const fail = (e) => setError(e);
    const unsubs = [
      subscribeUser(uid, (u) => { setUser(u); mark('user'); }, fail),
      subscribeTasks(uid, (t) => { setTasks(t); mark('tasks'); }, fail),
      subscribeLists(uid, (l) => { setLists(l); mark('lists'); }, fail),
    ];
    return () => unsubs.forEach((u) => u());
  }, [uid]);

  return { user, tasks, lists, error, ready: ready.user && ready.tasks && ready.lists };
}
