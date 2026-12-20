import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme';
import { Button, ChipRow, Field, Sheet } from '../components/ui';
import { MAX_MINUTES, MIN_MINUTES, PHASES, PHASE_KEYS, PomodoroTimer } from '../utils/pomodoro';
import { savePomodoro } from '../firebase/userService';

const R = 92, C = 2 * Math.PI * R;

/** Đồng hồ Pomodoro; trạng thái được lưu trên Firestore theo từng người dùng và khôi phục khi mở lại. */
export default function PomodoroScreen({ userId, saved, tasks, sessions, sessionsReady, sessionError }) {
  const timerRef = useRef(null);
  if (!timerRef.current) {
    timerRef.current = PomodoroTimer.fromJSON(saved);
  }
  const timer = timerRef.current;
  const activeSession = useRef(saved?.activeSession || null);
  const [taskId, setTaskId] = useState(saved?.activeSession?.taskId || null);
  const [taskPicker, setTaskPicker] = useState(false);
  const [history, setHistory] = useState(false);
  const [taskQuery, setTaskQuery] = useState('');
  const selectedTask = tasks.find((task) => task.id === taskId);
  const [, redraw] = useReducer((x) => x + 1, 0);
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(false);
  const [minutesText, setMinutesText] = useState('');
  const [minutesError, setMinutesError] = useState('');

  const persist = useCallback((record, lastFinishedEnd = null) => {
    const data = { ...timer.toJSON(), activeSession: activeSession.current, lastFinishedEnd };
    savePomodoro(userId, data, record).catch((e) => setStatus('Không lưu được: ' + e.message));
  }, [userId, timer]);

  const finish = useCallback((finished, endedAt) => {
    const session = activeSession.current;
    const record = finished === 'FOCUS' && session ? {
      ...session, endedAt, status: 'completed', durationMillis: session.plannedMillis,
    } : null;
    activeSession.current = null;
    setStatus(`Đã hết phiên ${PHASES[finished].label}. Tiếp theo: ${PHASES[timer.phase].label}. Nhấn Bắt đầu để tiếp tục.`);
    persist(record, endedAt);
  }, [timer, persist]);

  // Xử lý phiên đã hết giờ trong lúc app bị đóng + đếm mỗi 250ms
  useEffect(() => {
    const tick = () => {
      const endedAt = timer.endMillis;
      const done = timer.advanceIfFinished(Date.now());
      if (done) finish(done, endedAt);
      if (done || timer.isRunning()) redraw();
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [timer, finish]);

  const now = Date.now();
  const running = timer.isRunning();
  const remaining = timer.remainingAt(now);
  const paused = !running && remaining < timer.durationFor(timer.phase);
  const seconds = Math.ceil(remaining / 1000);
  const progress = remaining / timer.durationFor(timer.phase);

  const primary = () => {
    setStatus('');
    const now = Date.now();
    if (running) {
      timer.pause(now);
    } else {
      if (timer.phase === 'FOCUS' && !activeSession.current) {
        activeSession.current = {
          id: now + '-' + Math.random().toString(36).slice(2), startedAt: now,
          taskId: selectedTask?.id || null, taskTitle: selectedTask?.title || '',
          plannedMillis: timer.remainingAt(now),
        };
      }
      timer.start(now);
    }
    persist(); redraw();
  };
  const reset = (phase) => {
    const session = activeSession.current;
    const now = Date.now();
    const record = session ? {
      ...session, endedAt: now, status: 'cancelled',
      durationMillis: Math.max(0, session.plannedMillis - timer.remainingAt(now)),
    } : null;
    activeSession.current = null;
    setStatus('');
    timer.reset(phase);
    persist(record);
    redraw();
  };

  const openEdit = () => {
    setMinutesText(String(timer.minutesFor(timer.phase))); setMinutesError(''); setEditing(true);
  };
  const saveMinutes = () => {
    const text = minutesText.trim();
    const value = /^\d+$/.test(text) ? parseInt(text, 10) : NaN;
    try {
      timer.setMinutes(timer.phase, value);
    } catch (e) { setMinutesError(e.message); return; }
    setEditing(false);
    reset(timer.phase); // loại phiên đang chọn được đặt lại theo thời lượng mới
  };

  return (
    <ScrollView contentContainerStyle={s.screen}>
      <ChipRow value={timer.phase} onChange={(phase) => { if (phase !== timer.phase) reset(phase); }}
        options={PHASE_KEYS.map((k) => ({ value: k, label: PHASES[k].label }))} />
      {timer.phase === 'FOCUS' && <Button kind="ghost" disabled={running || paused}
        label={activeSession.current?.taskTitle || selectedTask?.title || 'Gắn nhiệm vụ'}
        onPress={() => { setTaskQuery(''); setTaskPicker(true); }} />}
      <View style={s.ringBox}>
        <Svg width={220} height={220}>
          <Circle cx={110} cy={110} r={R} stroke={colors.SILVER} strokeWidth={12} fill="none" />
          <Circle cx={110} cy={110} r={R} stroke={colors.BLUE} strokeWidth={12} fill="none" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, progress)))}
            rotation={-90} origin="110, 110" />
        </Svg>
        <View style={s.center} pointerEvents="none">
          <Text style={s.phase}>{PHASES[timer.phase].label}</Text>
          <Text style={s.digits}>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</Text>
        </View>
      </View>
      <Text style={s.count}>{timer.completedFocus} phiên tập trung đã hoàn thành</Text>
      <Text style={s.status} accessibilityLiveRegion="polite">{status}</Text>
      <Button label={running ? 'Tạm dừng' : paused ? 'Tiếp tục' : 'Bắt đầu'} onPress={primary} style={s.wide} />
      <View style={s.row}>
        <TouchableOpacity style={s.link} onPress={() => reset(timer.phase)}><Text style={s.linkText}>Đặt lại</Text></TouchableOpacity>
        <TouchableOpacity style={s.link} onPress={openEdit}><Text style={s.linkText}>Chỉnh thời lượng</Text></TouchableOpacity>
      </View>

      <Button kind="ghost" label="Lịch sử tập trung" onPress={() => setHistory(true)} />
      <Sheet visible={taskPicker} onClose={() => setTaskPicker(false)} title="Chọn nhiệm vụ">
        <Field placeholder="Tìm nhiệm vụ" value={taskQuery} onChangeText={setTaskQuery} />
        <Button kind="ghost" label="Không gắn nhiệm vụ" onPress={() => { setTaskId(null); setTaskPicker(false); }} />
        {tasks.filter((task) => !task.done && !task.archived && task.title.toLowerCase().includes(taskQuery.trim().toLowerCase())).map((task) =>
          <Button key={task.id} kind="ghost" label={task.title} onPress={() => { setTaskId(task.id); setTaskPicker(false); }} />)}
      </Sheet>
      <Sheet visible={history} onClose={() => setHistory(false)} title="Lịch sử tập trung">
        {sessionError ? <Text>Không đọc được lịch sử: {sessionError.message}</Text> :
          !sessionsReady ? <Text>Đang tải lịch sử…</Text> :
          !sessions.length ? <Text>Chưa có phiên tập trung.</Text> : sessions.map((session) => (
            <View key={session.id} style={{ paddingVertical: 12 }}>
              <Text style={{ color: colors.INK, fontWeight: '600' }}>{session.taskTitle || 'Không gắn nhiệm vụ'}</Text>
              <Text style={{ color: colors.MUTED }}>{new Date(session.startedAt).toLocaleString('vi-VN')} · {Math.round(session.durationMillis / 6000) / 10} phút</Text>
              <Text style={{ color: colors.TEAL }}>{session.status === 'completed' ? 'Hoàn thành' : 'Đã hủy'}</Text>
            </View>
          ))}
      </Sheet>

      <Sheet visible={editing} onClose={() => setEditing(false)} title={`Thời lượng: ${PHASES[timer.phase].label}`}>
        <Field label={`Số phút (${MIN_MINUTES}–${MAX_MINUTES})`} value={minutesText} onChangeText={setMinutesText}
          keyboardType="number-pad" error={minutesError} autoFocus />
        <Button label="Lưu" onPress={saveMinutes} />
        <Button label="Hủy" kind="ghost" onPress={() => setEditing(false)} style={{ marginTop: 8 }} />
      </Sheet>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { padding: 20, alignItems: 'center' },
  ringBox: { width: 220, height: 220, marginTop: 26, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center' },
  phase: { fontSize: 14, color: colors.MUTED },
  digits: { fontSize: 52, fontWeight: '300', color: colors.INK, fontVariant: ['tabular-nums'] },
  count: { marginTop: 18, color: colors.MUTED, fontSize: 14 },
  status: { minHeight: 40, marginTop: 8, color: colors.TEAL, textAlign: 'center', fontSize: 13 },
  wide: { alignSelf: 'stretch', marginTop: 6 },
  row: { flexDirection: 'row', marginTop: 10 },
  link: { paddingVertical: 12, paddingHorizontal: 18 },
  linkText: { color: colors.TEAL, fontSize: 15 },
});
