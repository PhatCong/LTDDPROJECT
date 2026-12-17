import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Button, ChipRow, Field, useToast } from '../components/ui';
import useUserData from '../hooks/useUserData';
import { saveProfile } from '../firebase/userService';

/** Hồ sơ cá nhân lưu trên Firestore (users/{userId}.profile). Username bị khóa sau khi vào app bằng tên. */
export default function ProfileScreen({ userId, username, onBack }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user, ready } = useUserData(userId);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const refs = useRef({});

  // Nạp dữ liệu một lần khi Firestore sẵn sàng; không cập nhật state trong lúc render.
  useEffect(() => {
    if (!ready) return;
    const p = (user && user.profile) || {};
    setForm((current) => current || {
      fullName: p.fullName || '', age: p.age ? String(p.age) : '', gender: p.gender || '',
      hometown: p.hometown || '', email: p.email || '', phone: p.phone || '', about: p.about || '',
    });
  }, [ready, user]);
  const saved = (user && user.profile) || {};
  const shownName = saved.fullName || username || 'Bạn';
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })); };

  const save = async () => {
    setSaving(true);
    try {
      await saveProfile(userId, form);
      Keyboard.dismiss();
      toast('Đã lưu thông tin người dùng');
    } catch (e) {
      if (e.field) {
        setErrors({ [e.field]: e.message });
        if (refs.current[e.field]) refs.current[e.field].focus();
        if (e.field === 'gender') toast(e.message);
      } else toast('Không lưu được: ' + e.message);
    }
    setSaving(false);
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.toolbar}>
        <TouchableOpacity onPress={onBack} style={s.back} accessibilityLabel="Quay lại"><Text style={s.backText}>‹</Text></TouchableOpacity>
        <Text style={s.title}>Thông tin người dùng</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          <View style={s.avatar}><Text style={s.avatarText}>{shownName.slice(0, 1).toUpperCase()}</Text></View>
          <Text style={s.cardName}>{shownName}</Text>
          <Text style={s.cardHandle}>@{username}</Text>
        </View>
        {!form ? <Text style={{ textAlign: 'center', marginTop: 24, color: colors.MUTED }}>Đang tải…</Text> : (
          <>
            <Field label="Username *" value={username} editable={false} style={{ color: colors.MUTED }} />
            <Field ref={(r) => (refs.current.fullName = r)} label="Họ và tên" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} autoCapitalize="words" />
            <Field ref={(r) => (refs.current.age = r)} label="Tuổi" value={form.age} onChangeText={set('age')} error={errors.age} keyboardType="number-pad" maxLength={3} />
            <Text style={s.label}>Giới tính</Text>
            <ChipRow value={form.gender} onChange={set('gender')} options={[{ value: 'Nam', label: 'Nam' }, { value: 'Nữ', label: 'Nữ' }]} />
            {errors.gender ? <Text style={s.error}>{errors.gender}</Text> : null}
            <Field label="Quê quán" value={form.hometown} onChangeText={set('hometown')} autoCapitalize="words" />
            <Field ref={(r) => (refs.current.email = r)} label="Email" value={form.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
            <Field ref={(r) => (refs.current.phone = r)} label="Số điện thoại" value={form.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" />
            <Field label="Giới thiệu" value={form.about} onChangeText={set('about')} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} />
            <Button label="Lưu thông tin" onPress={save} disabled={saving} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.PAPER },
  toolbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, color: colors.TEAL, lineHeight: 38 },
  title: { fontSize: 22, fontWeight: '700', color: colors.INK },
  card: { backgroundColor: colors.INK, borderRadius: 26, padding: 22, alignItems: 'center' },
  avatar: { width: 68, height: 68, borderRadius: 22, backgroundColor: colors.TEAL, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30 },
  cardName: { color: '#fff', fontSize: 22, marginTop: 12 },
  cardHandle: { color: '#BDE9F2', fontSize: 14, marginTop: 4 },
  label: { fontSize: 13, color: colors.TEAL, marginTop: 18, marginBottom: 8, marginLeft: 4 },
  error: { color: colors.DANGER, fontSize: 12, marginTop: 4, marginLeft: 4 },
});
