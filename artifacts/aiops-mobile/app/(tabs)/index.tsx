import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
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
  icon: string;
  iconLib?: "feather" | "mci";
}

function StatCard({ label, value, change, positive, icon, iconLib = "feather" }: StatCardProps) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;

  const onPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  return (
    <Pressable onPress={onPress}>
      <Animated.View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale }] }]}>
        <View style={[styles.statIcon, { backgroundColor: colors.primary + "1A" }]}>
          {iconLib === "mci" ? (
            <MaterialCommunityIcons name={icon as any} size={18} color={colors.primary} />
          ) : (
            <Feather name={icon as any} size={18} color={colors.primary} />
          )}
        </View>
        <Text style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{value}</Text>
        <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
        <View style={[styles.changeRow]}>
          <Feather
            name={positive ? "trending-up" : "trending-down"}
            size={12}
            color={positive ? colors.success : colors.destructive}
          />
          <Text style={[styles.changeText, { color: positive ? colors.success : colors.destructive, fontFamily: "Inter_500Medium" }]}>
            {" "}{change}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

interface ActivityBarProps {
  height: number;
  active?: boolean;
}

function ActivityBar({ height, active }: ActivityBarProps) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: height,
      duration: 800 + Math.random() * 400,
      useNativeDriver: false,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        width: 8,
        height: anim,
        borderRadius: 4,
        backgroundColor: active ? colors.primary : colors.accent,
        opacity: active ? 1 : 0.5,
        marginHorizontal: 3,
        alignSelf: "flex-end",
      }}
    />
  );
}

const ACTIVITY_BARS = [20, 45, 30, 60, 35, 80, 55, 40, 70, 50, 65, 90, 75, 45, 60, 35, 80, 55, 40, 70];

interface OperationRowProps {
  name: string;
  status: "success" | "warning" | "error";
  time: string;
}

function OperationRow({ name, status, time }: OperationRowProps) {
  const colors = useColors();
  const statusColor = status === "success" ? colors.success : status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = status === "success" ? "Success" : status === "warning" ? "Warning" : "Failed";

  return (
    <View style={[styles.operationRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.opDot, { backgroundColor: statusColor }]} />
      <Text style={[styles.opName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>{name}</Text>
      <Text style={[styles.opStatus, { color: statusColor, fontFamily: "Inter_500Medium" }]}>{statusLabel}</Text>
      <Text style={[styles.opTime, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{time}</Text>
    </View>
  );
}

const RECENT_OPS: OperationRowProps[] = [
  { name: "Database Backup", status: "success", time: "2m ago" },
  { name: "User Provisioning", status: "success", time: "5m ago" },
  { name: "CI/CD Pipeline", status: "success", time: "7m ago" },
  { name: "Security Scan", status: "warning", time: "12m ago" },
  { name: "API Rate Limiter", status: "success", time: "18m ago" },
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
          <Text style={[styles.greeting, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Good morning</Text>
          <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Overview</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="bell" size={20} color={colors.mutedForeground} />
            <View style={[styles.badge, { backgroundColor: colors.primary }]} />
          </Pressable>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={[styles.avatarText, { fontFamily: "Inter_700Bold" }]}>AA</Text>
          </View>
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard label="Total Operations" value="1,248" change="+12.5% vs last 24h" positive icon="activity" />
        <StatCard label="Success Rate" value="98.6%" change="+2.3% vs last 24h" positive icon="check-circle" />
        <StatCard label="Active Agents" value="24" change="+6 vs last 24h" positive icon="cpu" />
        <StatCard label="Resolved Issues" value="86" change="+18.7% vs last 24h" positive icon="shield" />
      </View>

      {/* Activity Chart */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Operations Activity</Text>
          <View style={[styles.pill, { backgroundColor: colors.primary + "1A" }]}>
            <Text style={[styles.pillText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>Last 24 hours</Text>
          </View>
        </View>
        <View style={styles.chartContainer}>
          {ACTIVITY_BARS.map((h, i) => (
            <ActivityBar key={i} height={h} active={i > 14} />
          ))}
        </View>
        <View style={styles.chartLabels}>
          {["00:00", "06:00", "12:00", "18:00", "24:00"].map((l) => (
            <Text key={l} style={[styles.chartLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{l}</Text>
          ))}
        </View>
      </View>

      {/* Recent Operations */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Recent Operations</Text>
          <Pressable>
            <Text style={[styles.seeAll, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>See all</Text>
          </Pressable>
        </View>
        {RECENT_OPS.map((op, i) => (
          <OperationRow key={i} {...op} />
        ))}
      </View>

      {/* System Health */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 16 }]}>System Health</Text>
        <View style={styles.healthRow}>
          <HealthRing value={98} colors={colors} />
          <View style={styles.healthLegend}>
            <LegendItem color={colors.success} label="Healthy" value="98%" colors={colors} />
            <LegendItem color={colors.warning} label="Warning" value="1.4%" colors={colors} />
            <LegendItem color={colors.destructive} label="Critical" value="0.6%" colors={colors} />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function HealthRing({ value, colors }: { value: number; colors: any }) {
  return (
    <View style={styles.healthRingContainer}>
      <View style={[styles.healthRingOuter, { borderColor: colors.border }]}>
        <View style={[styles.healthRingInner, { borderColor: colors.success }]}>
          <Text style={[styles.healthValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{value}%</Text>
          <Text style={[styles.healthSub, { color: colors.success, fontFamily: "Inter_400Regular" }]}>Healthy</Text>
        </View>
      </View>
    </View>
  );
}

function LegendItem({ color, label, value, colors }: { color: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
      <Text style={[styles.legendValue, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  greeting: { fontSize: 13 },
  headerTitle: { fontSize: 26, marginTop: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  badge: { position: "absolute", top: 8, right: 8, width: 8, height: 8, borderRadius: 4 },
  avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#FFF", fontSize: 13 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  statCard: {
    width: "47%",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  statIcon: { width: 32, height: 32, borderRadius: 9, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  statValue: { fontSize: 20, flexShrink: 1 },
  statLabel: { fontSize: 11, flexShrink: 1 },
  changeRow: { flexDirection: "row", alignItems: "center" },
  changeText: { fontSize: 11 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 12 },
  seeAll: { fontSize: 13 },
  chartContainer: { flexDirection: "row", alignItems: "flex-end", height: 80, marginBottom: 8 },
  chartLabels: { flexDirection: "row", justifyContent: "space-between" },
  chartLabel: { fontSize: 10 },
  operationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  opDot: { width: 8, height: 8, borderRadius: 4 },
  opName: { flex: 1, fontSize: 14 },
  opStatus: { fontSize: 12 },
  opTime: { fontSize: 12, minWidth: 50, textAlign: "right" },
  healthRow: { flexDirection: "row", alignItems: "center", gap: 24 },
  healthRingContainer: { flex: 1, alignItems: "center" },
  healthRingOuter: { width: 100, height: 100, borderRadius: 50, borderWidth: 8, justifyContent: "center", alignItems: "center" },
  healthRingInner: { width: 80, height: 80, borderRadius: 40, borderWidth: 6, justifyContent: "center", alignItems: "center" },
  healthValue: { fontSize: 20 },
  healthSub: { fontSize: 11 },
  healthLegend: { flex: 1, gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { flex: 1, fontSize: 13 },
  legendValue: { fontSize: 13 },
});
