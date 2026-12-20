import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button, Field, Sheet, useToast } from './ui';
import { colors } from '../theme';
import { goalProgress, summarizePeriod } from '../utils/reporting';
import { notifyGoal } from '../utils/notifications';

export function useDailyGoals(uid, tasks, sessions, day, goals, ready) {
  const toast = useToast();
  const { completed, focusMillis } = summarizePeriod(tasks, sessions, { start: day, end: day }, day);
  const taskGoal = goals?.tasks || 0;
  const focusGoal = goals?.minutes || 0;

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const check = async (id, hit, message) => {
      if (!hit || !active) return;
      const key = 'planner:goal:' + uid + ':' + id;
      if (await AsyncStorage.getItem(key) === day || !active) return;
      await AsyncStorage.setItem(key, day);
      if (active) {
        toast(message);
        await notifyGoal(message);
      }
    };
    async function announce() {
      const taskHit = taskGoal > 0 && completed >= taskGoal;
      const focusHit = focusGoal > 0 && focusMillis >= focusGoal * 60000;
      await check('tasks', taskHit, 'Đã đạt mục tiêu số nhiệm vụ.');
      await check('focus', focusHit, 'Đã đạt mục tiêu thời gian tập trung.');
    }
    announce().catch((e) => { if (active) toast(e.message); });
    return () => { active = false; };
  }, [uid, day, ready, completed, focusMillis, taskGoal, focusGoal, toast]);

  return { completed, focusMinutes: Math.floor(focusMillis / 60000), taskGoal, focusGoal };
}

export default function DailyGoals({ progress, onSave }) {
  const [editing, setEditing] = useState(false);
  const [tasks, setTasks] = useState('');
  const [minutes, setMinutes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = () => {
    setTasks(String(progress.taskGoal));
    setMinutes(String(progress.focusGoal));
    setError('');
    setEditing(true);
  };
  const save = async () => {
    if (!/^\d+$/.test(tasks) || !/^\d+$/.test(minutes) || +tasks > 999 || +minutes > 1440) {
      setError('Nhập từ 0 đến 999 nhiệm vụ và từ 0 đến 1440 phút.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSave({ tasks: Number(tasks), minutes: Number(minutes) });
      setEditing(false);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const bar = (name, value, target, unit) => (
    <View style={{ marginTop: 9 }}>
      <Text style={s.label}>{name} · {target ? value + '/' + target + ' ' + unit : 'Chưa đặt mục tiêu'}</Text>
      <View style={s.track}><View style={[s.bar, { width: goalProgress(value, target) + '%' }]} /></View>
    </View>
  );
  return (
    <View style={s.card}>
      <Text style={s.heading}>Mục tiêu hôm nay</Text>
      {bar('Hoàn thành', progress.completed, progress.taskGoal, 'việc')}
      {bar('Tập trung', progress.focusMinutes, progress.focusGoal, 'phút')}
      <Button kind="ghost" label="Đặt mục tiêu" onPress={open} />
      <Sheet visible={editing} onClose={busy ? undefined : () => setEditing(false)} title="Mục tiêu hằng ngày">
        <Text style={s.label}>Nhập 0 để tắt mục tiêu tương ứng.</Text>
        <Field label="Số nhiệm vụ hoàn thành" keyboardType="number-pad" value={tasks} onChangeText={setTasks} />
        <Field label="Số phút tập trung" keyboardType="number-pad" value={minutes} onChangeText={setMinutes} error={error} />
        <Button label="Lưu mục tiêu" disabled={busy} onPress={save} />
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 20, marginBottom: 14, marginTop: 12 },
  heading: { color: colors.INK, fontSize: 17, fontWeight: '700' },
  label: { color: colors.MUTED, fontSize: 13 },
  track: { backgroundColor: colors.SILVER, height: 8, borderRadius: 4, marginTop: 6, overflow: 'hidden' },
  bar: { backgroundColor: colors.TEAL, height: '100%' },
});
