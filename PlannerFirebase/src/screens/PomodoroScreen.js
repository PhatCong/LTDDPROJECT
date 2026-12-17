import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme';
import { Button, ChipRow, Field, Sheet } from '../components/ui';
import { MAX_MINUTES, MIN_MINUTES, PHASES, PHASE_KEYS, PomodoroTimer } from '../utils/pomodoro';
import { savePomodoro } from '../firebase/userService';

const R = 92, C = 2 * Math.PI * R;

/** Đồng hồ Pomodoro; trạng thái được lưu trên Firestore theo từng người dùng và khôi phục khi mở lại. */
export default function PomodoroScreen({ userId, saved }) {
  const timerRef = useRef(null);
  if (!timerRef.current) {
    timerRef.current = PomodoroTimer.fromJSON(saved);
  }
  const timer = timerRef.current;
  const [, redraw] = useReducer((x) => x + 1, 0);
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(false);
  const [minutesText, setMinutesText] = useState('');
  const [minutesError, setMinutesError] = useState('');

  const persist = useCallback(() => {
    savePomodoro(userId, timer.toJSON()).catch((e) => setStatus('Không lưu được: ' + e.message));
  }, [userId, timer]);

  const finish = useCallback((finished) => {
    setStatus(`Đã hết phiên ${PHASES[finished].label}. Tiếp theo: ${PHASES[timer.phase].label}. Nhấn Bắt đầu để tiếp tục.`);
    persist();
  }, [timer, persist]);

  // Xử lý phiên đã hết giờ trong lúc app bị đóng + đếm mỗi 250ms
  useEffect(() => {
    const first = timer.advanceIfFinished(Date.now());
    if (first) finish(first);
    const id = setInterval(() => {
      const done = timer.advanceIfFinished(Date.now());
      if (done) finish(done);
      redraw();
    }, 250);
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
    if (running) timer.pause(Date.now()); else timer.start(Date.now());
    persist(); redraw();
  };
  const reset = (phase) => { setStatus(''); timer.reset(phase); persist(); redraw(); };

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
    <View style={s.screen}>
      <ChipRow value={timer.phase} onChange={reset}
        options={PHASE_KEYS.map((k) => ({ value: k, label: PHASES[k].label }))} />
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

      <Sheet visible={editing} onClose={() => setEditing(false)} title={`Thời lượng: ${PHASES[timer.phase].label}`}>
        <Field label={`Số phút (${MIN_MINUTES}–${MAX_MINUTES})`} value={minutesText} onChangeText={setMinutesText}
          keyboardType="number-pad" error={minutesError} autoFocus />
        <Button label="Lưu" onPress={saveMinutes} />
        <Button label="Hủy" kind="ghost" onPress={() => setEditing(false)} style={{ marginTop: 8 }} />
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 20, alignItems: 'center' },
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
