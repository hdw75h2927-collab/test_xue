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
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={[styles.statIcon, { backgroundColor: accentColor + "22" }]}>
            <Feather name={iconName as any} size={16} color={accentColor} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Feather
              name={positive ? "trending-up" : "trending-down"}
              size={11}
              color={positive ? colors.success : colors.destructive}
            />
            <Text style={{ color: positive ? colors.success : colors.destructive, fontSize: 11, fontFamily: "Inter_500Medium" }}>
              {change}
            </Text>
          </View>
        </View>
        <Text
          style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {value}
        </Text>
        <Text style={[styles.statLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

interface OperationRowProps {
  name: string;
  status: "success" | "warning" | "error";
  time: string;
}

function OperationRow({ name, status, time }: OperationRowProps) {
  const colors = useColors();
  const statusColor =
    status === "success" ? colors.success : status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = status === "success" ? "Success" : status === "warning" ? "Warning" : "Failed";

  return (
    <View style={[styles.operationRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.opDot, { backgroundColor: statusColor }]} />
      <Text style={[styles.opName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>
        {name}
      </Text>
      <View style={[styles.opBadge, { backgroundColor: statusColor + "22" }]}>
        <Text style={[styles.opStatus, { color: statusColor, fontFamily: "Inter_500Medium" }]}>{statusLabel}</Text>
      </View>
      <Text style={[styles.opTime, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{time}</Text>
    </View>
  );
}

interface AgentRowProps {
  name: string;
  status: "online" | "busy" | "offline";
}

function AgentRow({ name, status }: AgentRowProps) {
  const colors = useColors();
  const statusColor = status === "online" ? colors.success : status === "busy" ? colors.warning : colors.mutedForeground;
  return (
    <View style={[styles.agentRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.agentAvatar, { backgroundColor: colors.primary + "22" }]}>
        <Feather name="cpu" size={13} color={colors.primary} />
      </View>
      <Text style={[styles.agentName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{name}</Text>
      <View style={[styles.agentStatusBadge, { backgroundColor: statusColor + "22" }]}>
        <View style={[styles.agentDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.agentStatusText, { color: statusColor, fontFamily: "Inter_500Medium" }]}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </View>
    </View>
  );
}

const RECENT_OPS: OperationRowProps[] = [
  { name: "Database Backup", status: "success", time: "2m ago" },
  { name: "User Provisioning", status: "success", time: "5m ago" },
  { name: "CI/CD Pipeline", status: "success", time: "7m ago" },
  { name: "Security Scan", status: "warning", time: "12m ago" },
];

const AGENTS: AgentRowProps[] = [
  { name: "AI Agent 01", status: "online" },
  { name: "AI Agent 02", status: "online" },
  { name: "AI Agent 03", status: "busy" },
  { name: "AI Agent 04", status: "online" },
];

const ACTIVITY_BARS = [18, 42, 28, 55, 32, 75, 50, 38, 65, 45, 60, 88, 70, 42, 58, 30, 78, 52, 38, 68];

function ActivityBar({ height, active }: { height: number; active?: boolean }) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: height, duration: 700 + Math.random() * 300, useNativeDriver: false }).start();
  }, []);
  return (
    <Animated.View
      style={{
        width: 9, height: anim, borderRadius: 5,
        backgroundColor: active ? colors.primary : colors.accent,
        opacity: active ? 1 : 0.45, marginHorizontal: 2, alignSelf: "flex-end",
      }}
    />
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: topPad + 16,
        paddingBottom: Platform.OS === "web" ? 34 + 84 : 100,
        paddingHorizontal: 16,
      }}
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

      {/* Stats — 2x2 grid, each card fills half width */}
      <View style={styles.statsRow}>
        <StatCard label="Operations" value="1,248" change="+12.5%" positive iconName="activity" accentColor={colors.primary} />
        <StatCard label="Success Rate" value="98.6%" change="+2.3%" positive iconName="check-circle" accentColor={colors.success} />
      </View>
      <View style={[styles.statsRow, { marginTop: 10 }]}>
        <StatCard label="Active Agents" value="24" change="+6" positive iconName="cpu" accentColor={colors.accent} />
        <StatCard label="Resolved" value="86" change="+18.7%" positive iconName="shield" accentColor={colors.warning} />
      </View>

      {/* Operations Activity Chart */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Operations Activity</Text>
          <View style={[styles.pill, { backgroundColor: colors.primary + "1A" }]}>
            <Text style={[styles.pillText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>Last 24h</Text>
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

      {/* Two columns: Recent Ops + Active Agents */}
      <View style={styles.twoCol}>
        {/* Recent Operations */}
        <View style={[styles.halfSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 10 }]}>
            Recent Operations
          </Text>
          {RECENT_OPS.map((op, i) => (
            <OperationRow key={i} {...op} />
          ))}
        </View>
        {/* Active Agents */}
        <View style={[styles.halfSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 10 }]}>
            Active Agents
          </Text>
          {AGENTS.map((a, i) => (
            <AgentRow key={i} {...a} />
          ))}
        </View>
      </View>

      {/* System Health */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>System Health</Text>
          <View style={[styles.pill, { backgroundColor: colors.success + "22" }]}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success, marginRight: 5 }} />
            <Text style={[styles.pillText, { color: colors.success, fontFamily: "Inter_500Medium" }]}>Healthy</Text>
          </View>
        </View>
        <View style={styles.healthBars}>
          <HealthItem label="Healthy" value={98} color={colors.success} colors={colors} />
          <HealthItem label="Warning" value={1.4} color={colors.warning} colors={colors} />
          <HealthItem label="Critical" value={0.6} color={colors.destructive} colors={colors} />
        </View>
      </View>
    </ScrollView>
  );
}

function HealthItem({ label, value, color, colors }: { label: string; value: number; color: string; colors: any }) {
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
      <View style={[styles.healthTrack, { backgroundColor: colors.border }]}>
        <Animated.View style={[styles.healthFill, {
          backgroundColor: color,
          width: anim.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }),
        }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  greeting: { fontSize: 13 },
  headerTitle: { fontSize: 28, marginTop: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  badge: { position: "absolute", top: 9, right: 9, width: 7, height: 7, borderRadius: 3.5 },
  avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#FFF", fontSize: 13 },

  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  statIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  statValue: { fontSize: 22, marginTop: 6 },
  statLabel: { fontSize: 12 },

  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 14 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 15 },
  pill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pillText: { fontSize: 12 },

  chartContainer: { flexDirection: "row", alignItems: "flex-end", height: 80, marginBottom: 8 },
  chartLabels: { flexDirection: "row", justifyContent: "space-between" },
  chartLabel: { fontSize: 10 },

  twoCol: { flexDirection: "row", gap: 10, marginTop: 14 },
  halfSection: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 12 },

  operationRow: { flexDirection: "row", alignItems: "center", paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, gap: 6 },
  opDot: { width: 7, height: 7, borderRadius: 3.5, flexShrink: 0 },
  opName: { flex: 1, fontSize: 12 },
  opBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  opStatus: { fontSize: 10 },
  opTime: { fontSize: 10, minWidth: 36, textAlign: "right" },

  agentRow: { flexDirection: "row", alignItems: "center", paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  agentAvatar: { width: 26, height: 26, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  agentName: { flex: 1, fontSize: 12 },
  agentStatusBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10, gap: 4 },
  agentDot: { width: 5, height: 5, borderRadius: 2.5 },
  agentStatusText: { fontSize: 10 },

  healthBars: { gap: 2 },
  healthTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  healthFill: { height: "100%", borderRadius: 3 },
});
