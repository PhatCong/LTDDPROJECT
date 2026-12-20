import { useEffect, useState } from 'react';
import { subscribeUser, subscribeFocusSessions } from '../firebase/userService';
import { subscribeTasks, subscribeLists } from '../firebase/taskService';

/** Lắng nghe realtime hồ sơ, nhiệm vụ và danh sách của một người dùng. */
export default function useUserData(uid) {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [sessionError, setSessionError] = useState(null);
  const [sessionsReady, setSessionsReady] = useState(false);
  const [lists, setLists] = useState([]);
  const [ready, setReady] = useState({ user: false, tasks: false, lists: false });
  const [error, setError] = useState(null);

  useEffect(() => {
    const mark = (key) => setReady((r) => (r[key] ? r : { ...r, [key]: true }));
    const fail = (e) => setError(e);
    const unsubs = [
      subscribeUser(uid, (u) => { setUser(u); mark('user'); }, fail),
      subscribeTasks(uid, (t) => { setTasks(t); mark('tasks'); }, fail),
      subscribeFocusSessions(uid, (data) => { setSessions(data); setSessionsReady(true); }, setSessionError),
      subscribeLists(uid, (l) => { setLists(l); mark('lists'); }, fail),
    ];
    return () => unsubs.forEach((u) => u());
  }, [uid]);

  return { user, tasks, lists, sessions, sessionsReady, sessionError, error, ready: ready.user && ready.tasks && ready.lists };
}
