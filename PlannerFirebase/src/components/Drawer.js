import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { SMART_LISTS } from '../utils/taskUtils';

const WIDTH = Math.min(320, Dimensions.get('window').width * 0.84);
const ICONS = {
  all: 'list-outline', today: 'checkmark-circle-outline', tomorrow: 'calendar-outline',
  upcoming: 'calendar-number-outline', inbox: 'file-tray-outline', work: 'briefcase-outline', personal: 'home-outline',
};

/** Menu bên trái: hồ sơ, tìm kiếm, việc đến hạn, cài đặt, các bộ lọc và danh sách. */
export default function Drawer({
  visible, onClose, displayName, username, lists, counts, activeId, onSelect,
  onProfile, onSearch, onSettings, onAddList, onManageLists,
}) {
  const x = useRef(new Animated.Value(-WIDTH)).current;
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (visible) { x.setValue(-WIDTH); Animated.timing(x, { toValue: 0, duration: 220, useNativeDriver: true }).start(); }
  }, [visible, x]);

  const close = (then) => () => { onClose(); if (then) setTimeout(then, 260); };
  const item = (id, label, icon) => {
    const on = activeId === id;
    return (
      <TouchableOpacity key={id} style={[s.item, on && { backgroundColor: '#DCEEF0' }]} onPress={close(() => onSelect(id))}
        accessibilityLabel={`Mở ${label}`}>
        <Ionicons name={icon} size={24} color={on ? colors.TEAL : colors.MUTED} />
        <Text numberOfLines={1} style={[s.itemText, on && { color: colors.TEAL, fontWeight: '700' }]}>{label}</Text>
        <Text style={[s.badge, on && { color: colors.TEAL }]}>{counts[id] ?? 0}</Text>
      </TouchableOpacity>
    );
  };
  const initial = (displayName || 'B').slice(0, 1).toUpperCase();
  const custom = lists.filter((l) => l.id !== 'inbox');

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={s.overlay}>
        <Animated.View style={[s.panel, { width: WIDTH, transform: [{ translateX: x }], paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity style={s.profile} onPress={close(onProfile)} accessibilityLabel="Mở hồ sơ cá nhân">
            <View style={s.avatar}><Text style={s.avatarText}>{initial}</Text></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text numberOfLines={1} style={s.name}>{displayName || 'Bạn'}</Text>
              <Text style={s.sub}>@{username}</Text>
            </View>
          </TouchableOpacity>
          <View style={s.tools}>
            <TouchableOpacity style={s.tool} onPress={close(onSearch)} accessibilityLabel="Tìm kiếm nhiệm vụ">
              <Ionicons name="search-outline" size={22} color={colors.TEAL} /></TouchableOpacity>
            <TouchableOpacity style={s.tool} onPress={close(() => onSelect('alerts'))} accessibilityLabel="Việc đến hạn">
              <Ionicons name="notifications-outline" size={22} color={colors.MUTED} /></TouchableOpacity>
            <TouchableOpacity style={s.tool} onPress={close(onSettings)} accessibilityLabel="Cài đặt">
              <Ionicons name="settings-outline" size={22} color={colors.MUTED} /></TouchableOpacity>
          </View>
          <Text style={s.caption}>KẾ HOẠCH CỦA BẠN</Text>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            {item('all', SMART_LISTS.all, ICONS.all)}
            {item('today', SMART_LISTS.today, ICONS.today)}
            {item('tomorrow', SMART_LISTS.tomorrow, ICONS.tomorrow)}
            {item('upcoming', SMART_LISTS.upcoming, ICONS.upcoming)}
            {item('overdue', SMART_LISTS.overdue, 'time-outline')}
            {item('important', SMART_LISTS.important, 'star-outline')}
            {item('trash', 'Thùng rác', 'trash-outline')}
            {item('inbox', 'Hộp thư đến', ICONS.inbox)}
            <Text style={[s.caption, { marginTop: 18 }]}>DANH SÁCH</Text>
            {custom.map((l) => item(l.id, l.name, ICONS[l.id] || 'list-outline'))}
          </ScrollView>
          <View style={s.footer}>
            <TouchableOpacity style={s.add} onPress={close(onAddList)}><Text style={s.addText}>＋  Thêm danh sách</Text></TouchableOpacity>
            <TouchableOpacity style={s.tool} onPress={close(onManageLists)} accessibilityLabel="Quản lý danh sách">
              <Ionicons name="options-outline" size={22} color={colors.MUTED} /></TouchableOpacity>
          </View>
        </Animated.View>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Đóng menu" />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(32,39,41,0.45)' },
  panel: { backgroundColor: colors.PAPER, paddingHorizontal: 14 },
  profile: { flexDirection: 'row', alignItems: 'center', paddingBottom: 18 },
  avatar: { width: 44, height: 44, borderRadius: 18, backgroundColor: colors.TEAL, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22 },
  name: { fontSize: 17, fontWeight: '700', color: colors.INK },
  sub: { fontSize: 11, color: colors.MUTED },
  tools: { flexDirection: 'row', backgroundColor: colors.SILVER, borderRadius: 18 },
  tool: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  caption: { fontSize: 10, letterSpacing: 1.6, color: colors.MUTED, marginTop: 22, marginBottom: 8, marginLeft: 12 },
  item: { flexDirection: 'row', alignItems: 'center', height: 54, paddingHorizontal: 12, borderRadius: 18 },
  itemText: { flex: 1, fontSize: 16, color: colors.INK, marginLeft: 14, marginRight: 8 },
  badge: { width: 30, textAlign: 'center', fontSize: 12, color: colors.MUTED },
  footer: { flexDirection: 'row', alignItems: 'center', paddingTop: 10 },
  add: { flex: 1, height: 48, justifyContent: 'center', alignItems: 'center' },
  addText: { color: colors.TEAL, fontSize: 14 },
});
