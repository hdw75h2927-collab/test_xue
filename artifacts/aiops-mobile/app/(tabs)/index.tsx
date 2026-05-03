import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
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

interface StatCardProps {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  iconName: string;
  accentColor: string;
}

function StatCard({ label, value, change, positive, iconName, accentColor }: StatCardProps) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;
  const onPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
  };
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Animated.View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale }] }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={[styles.statIcon, { backgroundColor: accentColor + "22" }]}>
            <Feather name={iconName as any} size={15} color={accentColor} />
          </View>
          <View style={styles.changeRow}>
            <Feather name={positive ? "trending-up" : "trending-down"} size={11} color={positive ? colors.success : colors.destructive} />
            <Text style={[styles.changeText, { color: positive ? colors.success : colors.destructive, fontFamily: "Inter_500Medium" }]}>{change}</Text>
          </View>
        </View>
        <Text style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {value}
        </Text>
        <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function ActivityBar({ height, active }: { height: number; active?: boolean }) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: height, duration: 700 + Math.random() * 300, useNativeDriver: false }).start();
  }, []);
  return (
    <Animated.View style={{ width: 9, height: anim, borderRadius: 5, backgroundColor: active ? colors.primary : colors.accent, opacity: active ? 1 : 0.4, marginHorizontal: 2, alignSelf: "flex-end" }} />
  );
}

const ACTIVITY_BARS = [16, 38, 25, 50, 29, 70, 45, 35, 60, 42, 55, 85, 65, 40, 55, 28, 75, 48, 36, 64];

interface ProgressRowProps {
  label: string;
  value: number;
  max: number;
  color: string;
}

function ProgressRow({ label, value, max, color }: ProgressRowProps) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value / max, duration: 900, useNativeDriver: false }).start();
  }, []);
  return (
    <View style={{ marginBottom: 12 }}>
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

interface OperationRowProps {
  name: string;
  status: "success" | "warning" | "error";
  time: string;
}

function OperationRow({ name, status, time }: OperationRowProps) {
  const colors = useColors();
  const statusColor = status === "success" ? colors.success : status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = status === "success" ? "Успех" : status === "warning" ? "Внимание" : "Ошибка";
  return (
    <View style={[styles.opRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.opDot, { backgroundColor: statusColor }]} />
      <Text style={[styles.opName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>{name}</Text>
      <View style={[styles.opBadge, { backgroundColor: statusColor + "22" }]}>
        <Text style={[styles.opStatus, { color: statusColor, fontFamily: "Inter_500Medium" }]}>{statusLabel}</Text>
      </View>
      <Text style={[styles.opTime, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{time}</Text>
    </View>
  );
}

const RECENT_OPS: OperationRowProps[] = [
  { name: "Резервная копия БД", status: "success", time: "2м" },
  { name: "Рассылка лидам", status: "success", time: "5м" },
  { name: "CI/CD деплой", status: "success", time: "7м" },
  { name: "Анализ безопасности", status: "warning", time: "12м" },
  { name: "Обновление CRM", status: "success", time: "18м" },
];

const QUICK_ACTIONS = [
  { icon: "send", label: "Telegram", color: "#00E0FF" },
  { icon: "bell", label: "Напомнить", color: "#7A5CFF" },
  { icon: "search", label: "Поиск", color: "#00E5A0" },
  { icon: "zap", label: "Сценарий", color: "#FFB800" },
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Добро пожаловать</Text>
          <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Обзор</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="bell" size={20} color={colors.mutedForeground} />
            <View style={[styles.badge, { backgroundColor: colors.primary }]} />
          </Pressable>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={[styles.avatarText, { fontFamily: "Inter_700Bold" }]}>AI</Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={[styles.quickRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {QUICK_ACTIONS.map((a) => (
          <Pressable key={a.label} style={styles.quickItem} onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
            <View style={[styles.quickIcon, { backgroundColor: a.color + "22" }]}>
              <Feather name={a.icon as any} size={18} color={a.color} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Stats */}
      <View style={[styles.statsRow, { marginTop: 16 }]}>
        <StatCard label="Операций" value="1 248" change="+12.5%" positive iconName="activity" accentColor={colors.primary} />
        <StatCard label="Успешность" value="98.6%" change="+2.3%" positive iconName="check-circle" accentColor={colors.success} />
      </View>
      <View style={[styles.statsRow, { marginTop: 10 }]}>
        <StatCard label="Сценариев" value="24" change="+6" positive iconName="zap" accentColor={colors.accent} />
        <StatCard label="Решено" value="86" change="+18.7%" positive iconName="shield" accentColor={colors.warning} />
      </View>

      {/* Activity Chart */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.secHeader}>
          <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Активность операций</Text>
          <View style={[styles.pill, { backgroundColor: colors.primary + "1A" }]}>
            <Text style={[styles.pillText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>24ч</Text>
          </View>
        </View>
        <View style={styles.chartContainer}>
          {ACTIVITY_BARS.map((h, i) => <ActivityBar key={i} height={h} active={i > 14} />)}
        </View>
        <View style={styles.chartLabels}>
          {["00:00", "06:00", "12:00", "18:00", "24:00"].map((l) => (
            <Text key={l} style={[styles.chartLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{l}</Text>
          ))}
        </View>
      </View>

      {/* Function Usage */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 14 }]}>Использование функций</Text>
        <ProgressRow label="Telegram-сообщения" value={342} max={500} color={colors.primary} />
        <ProgressRow label="Напоминания" value={218} max={500} color={colors.accent} />
        <ProgressRow label="Веб-поиск" value={156} max={500} color={colors.success} />
        <ProgressRow label="Сценарии" value={89} max={500} color={colors.warning} />
      </View>

      {/* Recent Operations */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.secHeader}>
          <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Последние операции</Text>
          <Pressable>
            <Text style={[{ color: colors.primary, fontSize: 13, fontFamily: "Inter_500Medium" }]}>Все</Text>
          </Pressable>
        </View>
        {RECENT_OPS.map((op, i) => <OperationRow key={i} {...op} />)}
      </View>

      {/* System Health */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.secHeader}>
          <Text style={[styles.secTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Здоровье системы</Text>
          <View style={[styles.pill, { backgroundColor: colors.success + "22" }]}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success, marginRight: 4 }} />
            <Text style={[styles.pillText, { color: colors.success, fontFamily: "Inter_500Medium" }]}>Норма</Text>
          </View>
        </View>
        <HealthBar label="В норме" value={98} color={colors.success} colors={colors} />
        <HealthBar label="Внимание" value={1.4} color={colors.warning} colors={colors} />
        <HealthBar label="Критично" value={0.6} color={colors.destructive} colors={colors} />
      </View>
    </ScrollView>
  );
}

function HealthBar({ label, value, color, colors }: { label: string; value: number; color: string; colors: any }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value, duration: 900, useNativeDriver: false }).start();
  }, []);
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5 }}>
        <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>{label}</Text>
        <Text style={{ color, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>{value}%</Text>
      </View>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" }}>
        <Animated.View style={{ height: "100%", borderRadius: 3, backgroundColor: color, width: anim.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }) }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  greeting: { fontSize: 13 },
  headerTitle: { fontSize: 28, marginTop: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  badge: { position: "absolute", top: 9, right: 9, width: 7, height: 7, borderRadius: 3.5 },
  avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#FFF", fontSize: 13 },
  quickRow: { flexDirection: "row", justifyContent: "space-around", borderRadius: 16, borderWidth: 1, paddingVertical: 14 },
  quickItem: { alignItems: "center", gap: 6 },
  quickIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  quickLabel: { fontSize: 11 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, padding: 14, borderRadius: 16, borderWidth: 1, gap: 6 },
  statIcon: { width: 30, height: 30, borderRadius: 9, justifyContent: "center", alignItems: "center" },
  changeRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  changeText: { fontSize: 11 },
  statValue: { fontSize: 22, marginTop: 4 },
  statLabel: { fontSize: 12 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 14 },
  secHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  secTitle: { fontSize: 15 },
  pill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pillText: { fontSize: 12 },
  chartContainer: { flexDirection: "row", alignItems: "flex-end", height: 75, marginBottom: 8 },
  chartLabels: { flexDirection: "row", justifyContent: "space-between" },
  chartLabel: { fontSize: 10 },
  opRow: { flexDirection: "row", alignItems: "center", paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  opDot: { width: 7, height: 7, borderRadius: 3.5 },
  opName: { flex: 1, fontSize: 13 },
  opBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  opStatus: { fontSize: 11 },
  opTime: { fontSize: 11, minWidth: 28, textAlign: "right" },
});
