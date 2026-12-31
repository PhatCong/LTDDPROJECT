import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, AppState, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import useUserData from '../hooks/useUserData';
import { DEFAULT_SETTINGS, updateSettings } from '../firebase/userService';
import * as tasksApi from '../firebase/taskService';
import { daysOfMonth, displayDate, nextRepeatDate, parseDate, shiftDate, today } from '../utils/dates';
import { SMART_LISTS, matchesList, pendingCount, sortTasks, taskMatchesDate, taskMonth, unfinishedMonthlyTasks } from '../utils/taskUtils';
import { OptionSheet, useToast } from '../components/ui';
import TaskCard from '../components/TaskCard';
import TaskEditor from '../components/TaskEditor';
import CalendarGrid from '../components/CalendarGrid';
import Drawer from '../components/Drawer';
import SettingsSheet from '../components/SettingsSheet';
import SearchSheet from '../components/SearchSheet';
import { ListEditor, ManageLists } from '../components/ListSheets';
import DatePicker from '../components/DatePicker';
import PomodoroScreen from './PomodoroScreen';
import StatsScreen from './StatsScreen';
import TrashSheet from '../components/TrashSheet';
import DailyGoals, { useDailyGoals } from '../components/DailyGoals';
import { enableNotifications, reminderEntries, syncNotifications } from '../utils/notifications';
import { EmptyArtwork, TimerDial } from '../components/Artwork';

export default function MainScreen({ userId, username, onProfile, onSwitchUser }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user, tasks: allTasks, lists, sessions, sessionsReady, sessionError, ready, error } = useUserData(userId);
  const tasks = useMemo(() => allTasks.filter((task) => !task.deletedAt), [allTasks]);
  const trash = useMemo(() => allTasks.filter((task) => task.deletedAt).sort((a, b) => b.deletedAt - a.deletedAt), [allTasks]);
  const [trashOpen, setTrashOpen] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [resume, setResume] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 15000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') { setNow(Date.now()); setResume((value) => value + 1); }
    });
    return () => { clearInterval(tick); subscription.remove(); };
  }, []);

  const [tab, setTab] = useState('list'); // list | calendar | stats | focus
  const [returnTab, setReturnTab] = useState('list');
  const [activeList, setActiveList] = useState('today');
  const [selectedDate, setSelectedDate] = useState(today());
  const [month, setMonth] = useState(new Date());
  const [weekOnly, setWeekOnly] = useState(false);
  const [agendaOnly, setAgendaOnly] = useState(false);

  const [drawer, setDrawer] = useState(false);
  const [editor, setEditor] = useState({ open: false, task: null });
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [listEditor, setListEditor] = useState({ open: false, list: null });
  const [manageOpen, setManageOpen] = useState(false);
  const [pickTitleDate, setPickTitleDate] = useState(false);
  const [busyIds, setBusyIds] = useState({});

  const settings = useMemo(() => ({
    ...DEFAULT_SETTINGS, remindStart: false, remindDeadline: false, reminderMinutes: 15, remindPomodoro: false,
    ...user?.settings,
  }), [user?.settings]);
  const { remindStart, remindDeadline, reminderMinutes, remindPomodoro } = settings;
  const pomodoroEnd = user?.pomodoro?.end;
  const lastFinishedEnd = user?.pomodoro?.lastFinishedEnd;
  useEffect(() => {
    if (!ready || error) return;
    const entries = reminderEntries(userId, tasks, { end: pomodoroEnd, lastFinishedEnd }, {
      remindStart, remindDeadline, reminderMinutes, remindPomodoro,
    }, Date.now(), true);
    let active = true;
    syncNotifications(entries).catch((e) => { if (active) toast('Không thể cập nhật nhắc nhở: ' + e.message); });
    return () => { active = false; };
  }, [userId, ready, error, tasks, pomodoroEnd, lastFinishedEnd, remindStart, remindDeadline, reminderMinutes, remindPomodoro, resume, toast]);
  const switchUser = () => {
    syncNotifications([]).catch((e) => toast(e.message));
    onSwitchUser();
  };
  const saveSettings = async (draft) => {
    if (draft.remindStart || draft.remindDeadline || draft.remindPomodoro) await enableNotifications();
    const patch = {};
    for (const key of ['showCompleted', 'sortByTitle', 'taskOrder', 'hideTip', 'remindStart', 'remindDeadline', 'reminderMinutes', 'remindPomodoro']) {
      if (draft[key] !== undefined && draft[key] !== settings[key]) patch[key] = draft[key];
    }
    if (Object.keys(patch).length) await updateSettings(userId, patch);
  };
  const profile = (user && user.profile) || {};
  const displayName = profile.fullName || username;
  const calendarTab = tab === 'calendar';
  const todayKey = today();
  const goals = useDailyGoals(userId, tasks, sessions, todayKey, settings.goals, ready && sessionsReady && !error);

  const listName = (id) => (lists.find((l) => l.id === id) || { name: 'Hộp thư đến' }).name;
  const smartTitle = SMART_LISTS[activeList];
  const pageTitle = smartTitle || listName(activeList);
  // Nếu danh sách đang xem bị xóa ở nơi khác, quay về Hộp thư đến
  const effectiveList = !smartTitle && !lists.some((l) => l.id === activeList) && lists.length ? 'inbox' : activeList;

  const date = calendarTab ? selectedDate : todayKey;
  const lockedTasks = useMemo(
    () => unfinishedMonthlyTasks(allTasks, todayKey.slice(0, 7)),
    [allTasks, todayKey]
  );
  const creationLocked = lockedTasks.length > 0;
  const lockMonth = lockedTasks[0] ? taskMonth(lockedTasks[0]) : '';
  const visible = useMemo(() => {
    const list = tasks.filter((t) => {
      const match = calendarTab ? agendaOnly || taskMatchesDate(t, date) : matchesList(t, effectiveList, date, now);
      const overdueMonthlyGoal = !calendarTab && effectiveList === 'today' && t.monthlyTask &&
        !t.done && taskMonth(t) < todayKey.slice(0, 7);
      return !t.archived && (match || overdueMonthlyGoal) && (settings.showCompleted || !t.done);
    });
    return sortTasks(list, { order: settings.taskOrder, sortByTitle: settings.sortByTitle,
      byDate: !calendarTab && effectiveList === 'upcoming' && !settings.sortByTitle });
  }, [tasks, calendarTab, agendaOnly, date, effectiveList, settings.showCompleted, settings.sortByTitle, settings.taskOrder, now, todayKey]);

  const counts = useMemo(() => {
    const ids = [...Object.keys(SMART_LISTS), ...lists.map((l) => l.id)];
    return { ...Object.fromEntries(ids.map((id) => [id, pendingCount(tasks, id, todayKey, now)])), trash: trash.length };
  }, [tasks, lists, todayKey, now, trash.length]);

  const openDates = useMemo(() => new Set(tasks.filter((t) => !t.done).flatMap((t) =>
    t.monthlyTask ? daysOfMonth(taskMonth(t)) : [t.date])), [tasks]);
  const todayTasks = tasks.filter((t) => taskMatchesDate(t, todayKey));
  const todayDone = todayTasks.filter((t) => t.done).length;

  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message || 'Có lỗi xảy ra'); } };

  /* ---------- Nhiệm vụ ---------- */
  const toggleTask = (task, checked) => {
    if (busyIds[task.id]) return;
    setBusyIds((b) => ({ ...b, [task.id]: true }));
    run(async () => {
      if (checked && task.repeat) {
        const next = nextRepeatDate(task);
        if (await tasksApi.completeRecurring(userId, task, next)) toast('Lần tiếp theo: ' + displayDate(next));
      } else {
        await tasksApi.setTaskDone(userId, task.id, checked);
      }
    }).finally(() => setBusyIds((b) => ({ ...b, [task.id]: false })));
  };

  const confirmDelete = (task) =>
    Alert.alert('Chuyển vào thùng rác?', task.title, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Chuyển vào thùng rác', style: 'destructive', onPress: () => run(async () => { await tasksApi.deleteTask(userId, task.id); setEditor({ open: false, task: null }); }) },
    ]);

  const editorDefaults = useMemo(() => {
    let d = todayKey;
    if (calendarTab) d = selectedDate;
    else if (effectiveList === 'tomorrow' || effectiveList === 'upcoming') d = shiftDate(todayKey, 1);
    const isRealList = !smartTitle && lists.some((l) => l.id === effectiveList);
    return { date: d, listId: isRealList ? effectiveList : 'inbox' };
  }, [calendarTab, selectedDate, effectiveList, smartTitle, lists, todayKey]);

  const saveFromEditor = async (draft) => {
    await tasksApi.saveTask(userId, draft, lists);
    setEditor({ open: false, task: null });
    const shows = calendarTab ? agendaOnly || draft.date === selectedDate : matchesList({ ...draft, done: false }, effectiveList, todayKey);
    if (!shows) toast('Đã lưu vào ngày ' + displayDate(draft.date));
  };

  /* ---------- Danh sách ---------- */
  const selectPage = (id) => {
    if (id === 'trash') { setTrashOpen(true); return; }
    setActiveList(id); setTab('list');
  };
  const submitList = (name) => {
    if (listEditor.list) return tasksApi.renameList(userId, listEditor.list.id, name, lists);
    return tasksApi.createList(userId, name, lists).then((id) => { setActiveList(id); setTab('list'); });
  };
  const deleteListNow = (list) =>
    run(async () => { await tasksApi.deleteList(userId, list.id); if (activeList === list.id) setActiveList('inbox'); });
  const openManage = () => {
    if (lists.every((l) => l.id === 'inbox')) setListEditor({ open: true, list: null });
    else setManageOpen(true);
  };

  /* ---------- Lịch ---------- */
  const moveMonth = (amount) => {
    const first = new Date(month.getFullYear(), month.getMonth() + amount, 1, 12);
    setMonth(first);
    setSelectedDate(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`);
  };
  const goToday = () => { setSelectedDate(todayKey); setMonth(new Date()); };

  const archiveDone = () =>
    Alert.alert('Lưu trữ các việc đã hoàn thành?',
      'Các việc này sẽ được ẩn khỏi danh sách nhưng vẫn được tính trong tab Thống kê. Bạn có thể chuyển từng việc vào thùng rác từ màn hình chi tiết.', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Lưu trữ', onPress: () => run(async () => {
          const n = await tasksApi.archiveCompleted(userId);
          toast(n ? `Đã lưu trữ ${n} việc` : 'Không có việc nào cần lưu trữ');
        }) },
      ]);

  if (error) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        <Text style={s.errTitle}>Không đọc được dữ liệu Firebase</Text>
        <Text style={s.errText}>{error.message}</Text>
        <Text style={s.errHint}>Kiểm tra: đã tạo Firestore Database chưa, Rules đã cho phép đọc/ghi chưa, và thiết bị có Internet không.</Text>
        <TouchableOpacity onPress={switchUser}><Text style={s.link}>Quay lại màn hình chào</Text></TouchableOpacity>
      </View>
    );
  }
  if (!ready) return <View style={s.center}><ActivityIndicator size="large" color={colors.TEAL} /></View>;

  const headerTitle = calendarTab ? `Tháng ${month.getMonth() + 1}` : pageTitle;
  const icon = (name, color, label, onPress) => (
    <TouchableOpacity key={name} onPress={onPress} accessibilityLabel={label} style={s.iconBtn}>
      <Ionicons name={name} size={24} color={color} />
    </TouchableOpacity>
  );
  const tabItem = (id, label, iconName) => {
    const on = tab === id;
    return (
      <TouchableOpacity key={id} style={[s.tab, on && { backgroundColor: colors.SELECTED }]} accessibilityLabel={label}
        onPress={() => {
          if (id === 'focus') setReturnTab(tab === 'focus' ? returnTab : tab);
          if (id === 'calendar') goToday();
          if (id === 'list') setActiveList('today');
          setTab(id);
        }}>
        <Ionicons name={iconName} size={22} color={on ? colors.TEAL : colors.MUTED} />
        <Text style={[s.tabText, on && { color: colors.TEAL, fontWeight: '700' }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const emptyHeading = calendarTab ? 'Một khoảng trống cho bạn' : effectiveList === 'today' ? 'Hôm nay, bạn muốn làm gì?' : 'Chưa có nhiệm vụ ở đây';
  const emptyHint = calendarTab ? 'Thêm một kế hoạch, hoặc tận hưởng thời gian rảnh.' : 'Bắt đầu bằng một nhiệm vụ nhỏ với nút +';

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      {tab === 'stats' ? (
        <View style={{ flex: 1 }}>
          <View style={s.header}>
            <View style={{ flex: 1, paddingLeft: 10 }}>
              <Text style={s.eyebrow}>TIẾN ĐỘ CỦA BẠN</Text>
              <Text style={s.title}>Thống kê</Text>
            </View>
          </View>
          <StatsScreen tasks={tasks} lists={lists} sessions={sessions} todayKey={todayKey}
            sessionsReady={sessionsReady} sessionError={sessionError} now={now}
            onEdit={(task) => setEditor({ open: true, task })} onDelete={confirmDelete}
            onUnarchive={(task) => run(() => tasksApi.unarchiveTask(userId, task.id))} />
        </View>
      ) : tab !== 'focus' ? (
        <>
          <View style={s.header}>
            {!calendarTab ? icon('menu', colors.INK, 'Danh sách', () => setDrawer(true)) : null}
            <TouchableOpacity style={{ flex: 1, paddingLeft: 10 }} disabled={!calendarTab} onPress={goToday}
              onLongPress={() => setPickTitleDate(true)} accessibilityLabel={calendarTab ? 'Về hôm nay. Nhấn giữ để chọn ngày' : headerTitle}>
              <Text style={s.eyebrow}>{calendarTab ? 'SẮP XẾP THỜI GIAN' : 'MỖI NGÀY MỘT CHÚT'}</Text>
              <Text numberOfLines={1} style={s.title}>{headerTitle}</Text>
            </TouchableOpacity>
            {calendarTab ? (
              <>
                {icon('reader-outline', agendaOnly ? colors.TEAL : colors.MUTED, 'Bật hoặc tắt danh sách lịch', () => setAgendaOnly(!agendaOnly))}
                {icon('calendar-number-outline', weekOnly ? colors.TEAL : colors.MUTED, 'Chuyển lịch tuần hoặc tháng', () => { setWeekOnly(!weekOnly); setAgendaOnly(false); })}
              </>
            ) : icon('bulb-outline', colors.MUTED, 'Gợi ý sử dụng', () => Alert.alert('Lên kế hoạch hôm nay',
              'Nhấn + để thêm việc. Chạm vào nhiệm vụ để sửa; chọn ô tròn để hoàn thành. Dùng tab Lịch để xem công việc vào ngày khác.', [{ text: 'Đã hiểu' }]))}
            {icon('ellipsis-vertical', colors.MUTED, 'Tùy chọn', () => setOptionsOpen(true))}
          </View>

          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
              {creationLocked ? (
                <View style={s.lockNotice}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.DANGER} />
                  <Text style={s.lockText}>
                    Tạo nhiệm vụ đang khóa: còn nhiệm vụ tháng {lockMonth.slice(5, 7)}/{lockMonth.slice(0, 4)} chưa hoàn thành.
                    Hoàn thành nhiệm vụ tháng còn thiếu để mở khóa.
                  </Text>
                </View>
              ) : null}
              {calendarTab && !agendaOnly ? (
                <CalendarGrid month={month} selectedDate={selectedDate} weekOnly={weekOnly} openDates={openDates}
                  onSelect={setSelectedDate} onPrev={() => moveMonth(-1)} onNext={() => moveMonth(1)} />
              ) : null}
              {!calendarTab && effectiveList === 'today' ? (
                <>
                  <View style={s.overview}>
                    <View style={s.overviewCopy}>
                      <Text style={s.hello} numberOfLines={1}>{displayName ? `Chào, ${displayName}.` : 'Một ngày mới.'}</Text>
                      <Text style={s.motto}>{'Từng việc nhỏ,\nmột ngày tốt hơn.'}</Text>
                      <Text style={s.progressText}>{todayDone} / {todayTasks.length} nhiệm vụ hoàn thành</Text>
                      <View style={s.barBg}><View style={[s.barFill, { width: `${todayTasks.length ? (todayDone / todayTasks.length) * 100 : 0}%` }]} /></View>
                    </View>
                    <TimerDial />
                  </View>
                  <DailyGoals progress={goals} onSave={(value) => updateSettings(userId, { goals: value })} />
                  {!settings.hideTip ? (
                    <View style={s.banner}>
                      <Text style={s.bannerText}>{'Dành thời gian cho điều quan trọng.\nNhấn + để lên kế hoạch hôm nay.'}</Text>
                      <TouchableOpacity onPress={() => run(() => updateSettings(userId, { hideTip: true }))} accessibilityLabel="Đóng hướng dẫn" style={s.iconBtn}>
                        <Ionicons name="close" size={20} color={colors.TEAL} />
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </>
              ) : null}

              {visible.length > 0 ? <Text style={s.dateLabel}>{calendarTab && agendaOnly ? 'Tất cả nhiệm vụ' : !calendarTab && effectiveList !== 'today' ? pageTitle : displayDate(date)}</Text> : null}
              {visible.length === 0 ? (
                <View style={s.empty}>
                  <EmptyArtwork variant={calendarTab ? 'calendar' : 'moon'} />
                  <Text style={s.emptyTitle}>{emptyHeading}</Text>
                  <Text style={s.emptyHint}>{emptyHint}</Text>
                </View>
              ) : visible.map((t) => (
                <TaskCard key={t.id} task={t} now={now} listName={listName(t.listId)} onToggle={toggleTask}
                  onEdit={(task) => setEditor({ open: true, task })} onDelete={confirmDelete} />
              ))}
            </ScrollView>
            <TouchableOpacity style={[s.fab, creationLocked && s.fabLocked]} onPress={() => {
              if (creationLocked) {
                Alert.alert('Chưa thể tạo nhiệm vụ', 'Hoàn thành các nhiệm vụ tháng còn thiếu để mở khóa.');
                return;
              }
              setEditor({ open: true, task: null });
            }} accessibilityLabel={creationLocked ? 'Đang khóa tạo nhiệm vụ' : 'Thêm nhiệm vụ'}>
              <Ionicons name={creationLocked ? 'lock-closed' : 'add'} size={creationLocked ? 24 : 32} color="#fff" />
            </TouchableOpacity>
          </View>
        </>
      ) : null}
      <View style={{ flex: 1, display: tab === 'focus' ? 'flex' : 'none' }}>
          <View style={s.focusHeader}>
            <TouchableOpacity onPress={() => setTab(returnTab)} accessibilityRole="button" accessibilityLabel="Quay lại">
              <Text style={s.focusBack}>‹  Quay lại</Text>
            </TouchableOpacity>
            <Text style={s.focusTitle}>Pomodoro</Text>
          </View>
          <PomodoroScreen userId={userId} saved={user?.pomodoro} tasks={tasks}
            sessions={sessions} sessionsReady={sessionsReady} sessionError={sessionError} onToggleTask={toggleTask} />
      </View>

      <View style={[s.tabs, { marginBottom: Math.max(insets.bottom, 12) }]}>
        {tabItem('list', 'Hôm nay', 'checkmark-circle-outline')}
        {tabItem('calendar', 'Lịch', 'calendar-outline')}
        {tabItem('stats', 'Thống kê', 'stats-chart-outline')}
        {tabItem('focus', 'Tập trung', 'timer-outline')}
      </View>

      <Drawer visible={drawer} onClose={() => setDrawer(false)} displayName={displayName} username={username} lists={lists}
        counts={counts} activeId={calendarTab ? null : effectiveList} onSelect={selectPage} onProfile={onProfile}
        onSearch={() => setSearchOpen(true)} onSettings={() => setSettingsOpen(true)}
        onAddList={() => setListEditor({ open: true, list: null })} onManageLists={openManage} />

      <TaskEditor visible={editor.open} task={editor.task} defaults={editorDefaults} lists={lists}
        onClose={() => setEditor({ open: false, task: null })} onSave={saveFromEditor} onDelete={confirmDelete} />

      <OptionSheet visible={optionsOpen} onClose={() => setOptionsOpen(false)} title="Tùy chọn" options={[
        { label: settings.showCompleted ? 'Ẩn việc đã hoàn thành' : 'Hiện việc đã hoàn thành', onPress: () => run(() => updateSettings(userId, { showCompleted: !settings.showCompleted })) },
        { label: 'Sắp xếp theo tên', onPress: () => run(() => updateSettings(userId, { taskOrder: 'title', sortByTitle: true })) },
        { label: 'Sắp xếp theo thời gian', onPress: () => run(() => updateSettings(userId, { taskOrder: 'time', sortByTitle: false })) },
        { label: 'Sắp xếp theo ưu tiên', onPress: () => run(() => updateSettings(userId, { taskOrder: 'priority', sortByTitle: false })) },
        { label: 'Tìm và lọc nhiệm vụ', onPress: () => setSearchOpen(true) },
        { label: 'Mở thùng rác', onPress: () => setTrashOpen(true) },
        { label: 'Lưu trữ các việc đã hoàn thành', onPress: archiveDone },
      ]} />

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} username={username} settings={settings}
        onSave={saveSettings} onSwitchUser={switchUser} />

      <SearchSheet visible={searchOpen} onClose={() => setSearchOpen(false)} tasks={tasks} lists={lists} listName={listName}
        onPick={(task) => setEditor({ open: true, task })} />

      <TrashSheet visible={trashOpen} onClose={() => setTrashOpen(false)} tasks={trash}
        onChange={(ids, remove) => tasksApi.updateTrash(userId, ids, remove)} />

      <ListEditor visible={listEditor.open} list={listEditor.list} onClose={() => setListEditor({ open: false, list: null })} onSubmit={submitList} />
      <ManageLists visible={manageOpen} onClose={() => setManageOpen(false)} lists={lists}
        onRename={(list) => setListEditor({ open: true, list })} onDelete={deleteListNow} />

      <DatePicker visible={pickTitleDate} value={selectedDate} onClose={() => setPickTitleDate(false)}
        onPick={(d) => { setSelectedDate(d); setMonth(parseDate(d)); }} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.PAPER },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: colors.PAPER },
  errTitle: { fontSize: 18, fontWeight: '700', color: colors.DANGER, marginBottom: 8 },
  errText: { color: colors.INK, textAlign: 'center' },
  errHint: { color: colors.MUTED, textAlign: 'center', marginTop: 12 },
  link: { color: colors.TEAL, marginTop: 20, fontSize: 16 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6 },
  focusHeader: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  focusBack: { color: colors.INK, fontSize: 14, paddingVertical: 8 },
  focusTitle: { color: colors.INK, fontSize: 32, fontWeight: '700', marginTop: 16 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 10, letterSpacing: 1.6, color: colors.MUTED },
  title: { fontSize: 26, fontWeight: '500', color: colors.INK },
  overview: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.INK, borderRadius: 26, paddingVertical: 20, paddingLeft: 20, paddingRight: 12 },
  overviewCopy: { flex: 1 },
  hello: { color: '#B9C7C9', fontSize: 13 },
  motto: { color: '#fff', fontSize: 21, fontWeight: '500', marginTop: 8, marginBottom: 14 },
  progressText: { color: '#BDE9F2', fontSize: 11 },
  barBg: { height: 4, borderRadius: 2, backgroundColor: '#455154', marginTop: 10 },
  barFill: { height: 4, borderRadius: 2, backgroundColor: colors.BLUE },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.TIP, borderRadius: 20, paddingLeft: 14, marginTop: 12, marginBottom: 4 },
  bannerText: { flex: 1, color: colors.TEAL, fontSize: 12, lineHeight: 17 },
  dateLabel: { fontSize: 13, color: colors.MUTED, marginTop: 14, marginBottom: 10 },
  empty: { alignItems: 'center', paddingVertical: 20, paddingHorizontal: 12 },
  emptyTitle: { fontSize: 16, color: colors.INK, marginTop: 14 },
  emptyHint: { fontSize: 12, color: colors.MUTED, marginTop: 8, textAlign: 'center' },
  lockNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCE8E8', borderRadius: 14, padding: 12, marginBottom: 8 },
  lockText: { flex: 1, color: colors.DANGER, fontSize: 12, lineHeight: 18 },
  fab: {
    position: 'absolute', right: 24, bottom: 16, width: 60, height: 60, borderRadius: 22, backgroundColor: colors.BLUE,
    alignItems: 'center', justifyContent: 'center', elevation: 7, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  fabLocked: { backgroundColor: colors.MUTED },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 24, padding: 6, marginHorizontal: 18, marginTop: 2, elevation: 3 },
  tab: { flex: 1, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  tabText: { marginTop: 2, fontSize: 11, color: colors.MUTED },
});
