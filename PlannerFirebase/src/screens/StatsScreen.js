import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme';
import { buildCalendar, displayDate, parseDate } from '../utils/dates';
import { heatLevel, listBreakdown, monthStats, dayStats, tasksOfDay } from '../utils/stats';
import PeriodReport from '../components/PeriodReport';
import { ChipRow } from '../components/ui';
import TaskCard from '../components/TaskCard';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const LIST_COLORS = ['#30B3DA', '#227B94', '#C08A2B', '#BD5353', '#6B8E5A', '#8A6FB5'];
// Mức 0..4 của heatmap (0: không có việc, 1: chưa xong gì ... 4: xong hết)
const HEAT_BG = ['#FFFFFF', '#F3DADA', '#CBEAF2', '#6CCBE5', colors.TEAL];
const RING_R = 42, RING_C = 2 * Math.PI * RING_R;

const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Bar({ percent, color }) {
  return (
    <View style={s.barBg}>
      <View style={[s.barFill, { width: `${Math.max(0, Math.min(100, percent))}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Danh sách "đã làm bao nhiêu / tổng" theo từng chủ đề (danh sách). */
function Breakdown({ rows, colorFor }) {
  return rows.map((r) => (
    <View key={r.listId} style={s.bdRow}>
      <View style={s.bdHead}>
        <View style={[s.dot, { backgroundColor: colorFor(r.listId) }]} />
        <Text style={s.bdName} numberOfLines={1}>{r.name}</Text>
        <Text style={s.bdNum}>{r.done}/{r.total} · {r.percent}%</Text>
      </View>
      <Bar percent={r.percent} color={colorFor(r.listId)} />
    </View>
  ));
}

/**
 * Thống kê tiến độ theo tháng và theo ngày, chia theo chủ đề (danh sách).
 * Việc đã lưu trữ vẫn được tính; việc tương lai chưa tới hạn không bị tính là "chưa xong".
 */
export default function StatsScreen({ tasks, lists, sessions, sessionsReady, sessionError, todayKey, now, onToggle, onEdit, onDelete, onUnarchive }) {
  const [section, setSection] = useState('report');
  const [month, setMonth] = useState(() => parseDate(todayKey));
  const [selected, setSelected] = useState(todayKey);

  const year = month.getFullYear();
  const m0 = month.getMonth();
  const stats = useMemo(() => monthStats(tasks, year, m0, todayKey), [tasks, year, m0, todayKey]);
  const byList = useMemo(() => listBreakdown(stats.tasks, lists), [stats.tasks, lists]);
  const rows = useMemo(() => buildCalendar(month, selected, false), [month, selected]);
  const dayTasks = useMemo(() => tasksOfDay(tasks, selected), [tasks, selected]);
  const day = useMemo(() => dayStats(tasks, selected), [tasks, selected]);
  const dayByList = useMemo(() => listBreakdown(dayTasks, lists), [dayTasks, lists]);

  const colorFor = (id) => LIST_COLORS[Math.max(0, lists.findIndex((l) => l.id === id)) % LIST_COLORS.length];
  const listName = (id) => (lists.find((l) => l.id === id) || { name: 'Hộp thư đến' }).name;

  const moveMonth = (n) => {
    const first = new Date(year, m0 + n, 1, 12);
    setMonth(first);
    // Về tháng hiện tại thì chọn hôm nay, các tháng khác chọn ngày 1
    setSelected(first.getFullYear() === parseDate(todayKey).getFullYear() && first.getMonth() === parseDate(todayKey).getMonth() ? todayKey : keyOf(first));
  };

  const isFuture = selected > todayKey;
  const ringProgress = stats.percent / 100;

  return (
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={{ marginBottom: 12 }}>
        <ChipRow value={section} onChange={setSection} options={[
          { value: 'report', label: 'Báo cáo' }, { value: 'calendar', label: 'Lịch hoạt động' },
        ]} />
      </View>
      {section === 'report' ? <>
      {sessionError ? <Text style={s.empty}>Không đọc được lịch sử tập trung: {sessionError.message}</Text> :
        !sessionsReady ? <Text style={s.empty}>Đang tải lịch sử tập trung…</Text> : null}
      <PeriodReport tasks={tasks} lists={lists} sessions={sessions} sessionsReady={sessionsReady} todayKey={todayKey} />
      </> : <>
      <Text style={s.section}>Tiến độ theo ngày kế hoạch</Text>
      {/* Chọn tháng */}
      <View style={s.nav}>
        <TouchableOpacity onPress={() => moveMonth(-1)} style={s.arrow} accessibilityLabel="Tháng trước"><Text style={s.arrowText}>‹</Text></TouchableOpacity>
        <Text style={s.navTitle}>Tháng {m0 + 1}/{year}</Text>
        <TouchableOpacity onPress={() => moveMonth(1)} style={s.arrow} accessibilityLabel="Tháng sau"><Text style={s.arrowText}>›</Text></TouchableOpacity>
      </View>

      {/* Tổng quan tháng */}
      <View style={s.summary}>
        <View style={s.ringBox}>
          <Svg width={104} height={104}>
            <Circle cx={52} cy={52} r={RING_R} stroke="#455154" strokeWidth={9} fill="none" />
            <Circle cx={52} cy={52} r={RING_R} stroke={colors.BLUE} strokeWidth={9} fill="none" strokeLinecap="round"
              strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - ringProgress)} rotation={-90} origin="52, 52" />
          </Svg>
          <View style={s.ringCenter} pointerEvents="none"><Text style={s.ringText}>{stats.percent}%</Text></View>
        </View>
        <View style={s.summaryCopy}>
          <Text style={s.summaryBig}>{stats.done} / {stats.total}</Text>
          <Text style={s.summaryLabel}>việc theo kế hoạch đã xong</Text>
          <Text style={s.summaryMeta}>{stats.activeDays} ngày có kế hoạch · chỉ tính đến hôm nay</Text>
        </View>
      </View>

      {/* Theo chủ đề */}
      <Text style={s.section}>Theo chủ đề trong tháng</Text>
      {byList.length === 0 ? (
        <Text style={s.empty}>Tháng này chưa có nhiệm vụ nào.</Text>
      ) : (
        <View style={s.card}><Breakdown rows={byList} colorFor={colorFor} /></View>
      )}

      {/* Heatmap theo ngày */}
      <Text style={s.section}>Tiến độ từng ngày</Text>
      <View style={s.card}>
        <View style={s.weekRow}>{WEEKDAYS.map((w) => <Text key={w} style={s.weekday}>{w}</Text>)}</View>
        {rows.map((row, i) => (
          <View key={i} style={s.weekRow}>
            {row.map((cell) => {
              if (!cell.inMonth) return <View key={cell.key} style={s.cellWrap} />;
              const level = cell.key > todayKey ? 0 : heatLevel(stats.days[cell.key]);
              const on = cell.key === selected;
              return (
                <TouchableOpacity key={cell.key} style={s.cellWrap} onPress={() => setSelected(cell.key)}
                  accessibilityLabel={`Ngày ${cell.day}`} accessibilityState={{ selected: on }}>
                  <View style={[s.cell, { backgroundColor: HEAT_BG[level] }, on && s.cellOn, cell.key === todayKey && !on && s.cellToday]}>
                    <Text style={[s.cellText, level === 4 && { color: '#fff' }, cell.key > todayKey && { color: '#9AA5A4' }]}>{cell.day}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
        <View style={s.legend}>
          <Text style={s.legendText}>Chưa xong</Text>
          {HEAT_BG.slice(1).map((c, i) => <View key={i} style={[s.legendBox, { backgroundColor: c }]} />)}
          <Text style={s.legendText}>Xong hết</Text>
        </View>
      </View>

      {/* Chi tiết ngày được chọn */}
      <Text style={s.section}>Ngày {displayDate(selected)}</Text>
      {day.total === 0 ? (
        <Text style={s.empty}>{isFuture ? 'Chưa có kế hoạch cho ngày này.' : 'Ngày này không có nhiệm vụ nào.'}</Text>
      ) : (
        <>
          <View style={s.card}>
            <Text style={s.dayLine}>{day.done} / {day.total} nhiệm vụ hoàn thành ({day.percent}%)</Text>
            <Bar percent={day.percent} color={colors.TEAL} />
            <View style={{ height: 10 }} />
            <Breakdown rows={dayByList} colorFor={colorFor} />
          </View>
          {dayTasks.map((t) => (
            <TaskCard key={t.id} task={t} now={now} listName={listName(t.listId)} onToggle={onToggle} onEdit={onEdit}
              onDelete={onDelete} onUnarchive={onUnarchive} />
          ))}
        </>
      )}
      </>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 40 },
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  arrow: { width: 44, height: 40, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 28, color: colors.TEAL },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '600', color: colors.INK },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.INK, borderRadius: 26, padding: 18 },
  ringBox: { width: 104, height: 104 },
  ringCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ringText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  summaryCopy: { flex: 1, marginLeft: 16 },
  summaryBig: { color: '#fff', fontSize: 28, fontWeight: '600' },
  summaryLabel: { color: '#BDE9F2', fontSize: 13, marginTop: 2 },
  summaryMeta: { color: '#B9C7C9', fontSize: 11, marginTop: 10 },
  section: { fontSize: 13, color: colors.MUTED, marginTop: 20, marginBottom: 10, marginLeft: 4 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 14, marginBottom: 10 },
  empty: { color: colors.MUTED, fontSize: 13, textAlign: 'center', paddingVertical: 14 },
  bdRow: { marginBottom: 12 },
  bdHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  bdName: { flex: 1, fontSize: 15, color: colors.INK },
  bdNum: { fontSize: 12, color: colors.MUTED },
  barBg: { height: 8, borderRadius: 4, backgroundColor: colors.SILVER, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  dayLine: { fontSize: 15, color: colors.INK, marginBottom: 8 },
  weekRow: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.MUTED, height: 26, lineHeight: 26 },
  cellWrap: { flex: 1, aspectRatio: 1, padding: 2 },
  cell: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.BORDER },
  cellOn: { borderColor: colors.INK, borderWidth: 2 },
  cellToday: { borderColor: colors.BLUE, borderWidth: 2 },
  cellText: { fontSize: 14, color: colors.INK },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  legendText: { fontSize: 11, color: colors.MUTED, marginHorizontal: 6 },
  legendBox: { width: 16, height: 16, borderRadius: 5, marginHorizontal: 2, borderWidth: 1, borderColor: colors.BORDER },
});
