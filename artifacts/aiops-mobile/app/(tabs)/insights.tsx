import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const AI_SUMMARIES = [
  "Сегодня система обработала 1 248 операций с рекордной успешностью 98.6%. Пиковая нагрузка — с 09:00 до 11:00. Рекомендую запустить сценарий «Утренний дайджест» для автоматизации этого периода.",
  "За последние 7 дней количество Telegram-сообщений выросло на 34%. Наибольшая активность в пятницу. Предлагаю настроить автоматическую отправку еженедельного отчёта каждый понедельник.",
  "Обнаружен паттерн: 87% пользовательских запросов связаны с автоматизацией Telegram. Рекомендую активировать пак «Маркетинг» для оптимизации этого направления.",
];

interface MetricTileProps {
  value: string;
  label: string;
  sub: string;
  color: string;
}

function MetricTile({ value, label, sub, color }: MetricTileProps) {
  const colors = useColors();
  return (
    <View style={[styles.metricTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.mtValue, { color, fontFamily: "Inter_700Bold" }]}>{value}</Text>
      <Text style={[styles.mtLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
      <Text style={[styles.mtSub, { color: colors.success, fontFamily: "Inter_400Regular" }]}>{sub}</Text>
    </View>
  );
}

interface BarFillProps { height: number; color: string; delay?: number }

function BarFillAnimated({ height, color, delay = 0 }: BarFillProps) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    setTimeout(() => Animated.timing(anim, { toValue: height, duration: 900, useNativeDriver: false }).start(), delay);
  }, []);
  return <Animated.View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: anim, backgroundColor: color, borderRadius: 4, opacity: 0.85 }} />;
}

const WEEKLY = [
  { day: "Пн", ops: 180, ok: 178 },
  { day: "Вт", ops: 220, ok: 215 },
  { day: "Ср", ops: 195, ok: 193 },
  { day: "Чт", ops: 310, ok: 306 },
  { day: "Пт", ops: 270, ok: 265 },
  { day: "Сб", ops: 140, ok: 139 },
  { day: "Вс", ops: 120, ok: 118 },
];
const MAX_W = Math.max(...WEEKLY.map((d) => d.ops));

interface MetricBarProps { label: string; value: number; max: number; color: string }
function MetricBar({ label, value, max, color }: MetricBarProps) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(anim, { toValue: value / max, duration: 900, useNativeDriver: false }).start(); }, []);
  return (
    <View style={{ marginBottom: 13 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5 }}>
        <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>{label}</Text>
        <Text style={{ color, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>{value}</Text>
      </View>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" }}>
        <Animated.View style={{ height: "100%", borderRadius: 3, backgroundColor: color, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
      </View>
    </View>
  );
}

interface InsightCardProps { icon: string; title: string; desc: string; value: string; trend: string; positive: boolean }
function InsightCard({ icon, title, desc, value, trend, positive }: InsightCardProps) {
  const colors = useColors();
  return (
    <View style={[styles.insCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.insIcon, { backgroundColor: colors.accent + "22" }]}>
        <Feather name={icon as any} size={18} color={colors.accent} />
      </View>
      <View style={styles.insContent}>
        <Text style={[styles.insTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{title}</Text>
        <Text style={[styles.insDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{desc}</Text>
      </View>
      <View style={styles.insRight}>
        <Text style={[styles.insValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{value}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Feather name={positive ? "arrow-up-right" : "arrow-down-right"} size={11} color={positive ? colors.success : colors.destructive} />
          <Text style={{ color: positive ? colors.success : colors.destructive, fontSize: 11, fontFamily: "Inter_500Medium" }}>{trend}</Text>
        </View>
      </View>
    </View>
  );
}

export default function InsightsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [summaryIdx, setSummaryIdx] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const nextSummary = () => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setSummaryIdx((i) => (i + 1) % AI_SUMMARIES.length);
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Аналитика</Text>

      {/* AI Daily Briefing */}
      <View style={[styles.aiBriefing, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "44" }]}>
        <View style={styles.aiHeader}>
          <View style={[styles.aiAvatarWrap, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="cpu" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.aiLabel, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>AI-сводка дня</Text>
            <Text style={[styles.aiTime, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Обновлено 5 мин назад</Text>
          </View>
          <Pressable onPress={nextSummary} style={[styles.refreshBtn, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="refresh-cw" size={14} color={colors.primary} />
          </Pressable>
        </View>
        <Animated.Text style={[styles.aiText, { color: colors.foreground, fontFamily: "Inter_400Regular", opacity: fadeAnim }]}>
          {AI_SUMMARIES[summaryIdx]}
        </Animated.Text>
        <View style={styles.aiDots}>
          {AI_SUMMARIES.map((_, i) => (
            <Pressable key={i} onPress={() => setSummaryIdx(i)} style={[styles.aiDot, { backgroundColor: i === summaryIdx ? colors.primary : colors.border, width: i === summaryIdx ? 18 : 6 }]} />
          ))}
        </View>
      </View>

      {/* Metrics grid */}
      <View style={styles.metricsGrid}>
        <MetricTile value="1 248" label="Операций" sub="+12.5%" color={colors.primary} />
        <MetricTile value="98.6%" label="Успешность" sub="+2.3%" color={colors.success} />
        <MetricTile value="24" label="Сценариев" sub="+6" color={colors.accent} />
        <MetricTile value="86" label="Решено" sub="+18.7%" color={colors.warning} />
      </View>

      {/* Weekly chart */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.secHeader}>
          <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Операции за неделю</Text>
          <View style={[styles.pill, { backgroundColor: colors.accent + "22" }]}>
            <Text style={[styles.pillText, { color: colors.accent, fontFamily: "Inter_500Medium" }]}>7 дней</Text>
          </View>
        </View>
        <View style={styles.weekChart}>
          {WEEKLY.map(({ day, ops, ok }) => {
            const opsPct = ops / MAX_W;
            return (
              <View key={day} style={styles.weekCol}>
                <Text style={[styles.weekVal, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{ops}</Text>
                <View style={[styles.weekTrack]}>
                  <BarFillAnimated height={opsPct * 90} color={colors.accent} />
                  <BarFillAnimated height={(ok / ops) * opsPct * 90} color={colors.primary} delay={200} />
                </View>
                <Text style={[styles.weekDay, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{day}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", gap: 16, justifyContent: "center", marginTop: 8 }}>
          {[{ color: colors.primary, l: "Успешно" }, { color: colors.accent, l: "Всего" }].map(({ color, l }) => (
            <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
              <Text style={{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }}>{l}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Function usage */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 14 }]}>Топ функций</Text>
        <MetricBar label="Telegram-сообщения" value={342} max={500} color={colors.primary} />
        <MetricBar label="Напоминания" value={218} max={500} color={colors.accent} />
        <MetricBar label="Веб-поиск" value={156} max={500} color={colors.success} />
        <MetricBar label="Запуски сценариев" value={89} max={500} color={colors.warning} />
        <MetricBar label="Отчёты" value={43} max={500} color={colors.destructive} />
      </View>

      {/* AI Recommendations */}
      <Text style={[styles.subhead, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Рекомендации AI</Text>
      <View style={{ gap: 10, marginTop: 10 }}>
        <InsightCard icon="trending-up" title="Пик активности" desc="09:00–11:00 — самое загруженное время" value="2ч окно" trend="+оптимально" positive />
        <InsightCard icon="shield" title="Безопасность" desc="Уязвимостей не обнаружено" value="98.6%" trend="+2.1%" positive />
        <InsightCard icon="zap" title="Автоматизация" desc="Задачи, выполненные AI" value="87%" trend="+5.4%" positive />
        <InsightCard icon="alert-circle" title="Сбои операций" desc="Превышено среднее время ответа" value="14" trend="-3 сегодня" positive={false} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 26, marginBottom: 16 },
  aiBriefing: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 16, gap: 12 },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  aiAvatarWrap: { width: 38, height: 38, borderRadius: 19, justifyContent: "center", alignItems: "center" },
  aiLabel: { fontSize: 15 },
  aiTime: { fontSize: 11, marginTop: 1 },
  refreshBtn: { marginLeft: "auto", width: 30, height: 30, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  aiText: { fontSize: 14, lineHeight: 22 },
  aiDots: { flexDirection: "row", gap: 5 },
  aiDot: { height: 6, borderRadius: 3 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  metricTile: { width: "47%", padding: 14, borderRadius: 16, borderWidth: 1, gap: 3 },
  mtValue: { fontSize: 22 },
  mtLabel: { fontSize: 13 },
  mtSub: { fontSize: 12 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 14 },
  secHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  secTitle: { fontSize: 15 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 12 },
  weekChart: { flexDirection: "row", justifyContent: "space-between", height: 120, alignItems: "flex-end", marginBottom: 8 },
  weekCol: { alignItems: "center", flex: 1, gap: 4 },
  weekVal: { fontSize: 9 },
  weekTrack: { width: "70%", height: 90, borderRadius: 4, overflow: "hidden", position: "relative" },
  weekDay: { fontSize: 10 },
  subhead: { fontSize: 18, marginTop: 4, marginBottom: 4 },
  insCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  insIcon: { width: 42, height: 42, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  insContent: { flex: 1, gap: 2 },
  insTitle: { fontSize: 14 },
  insDesc: { fontSize: 12 },
  insRight: { alignItems: "flex-end", gap: 2 },
  insValue: { fontSize: 15 },
});
