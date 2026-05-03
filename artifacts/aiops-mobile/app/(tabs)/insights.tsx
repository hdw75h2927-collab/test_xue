import { Feather } from "@expo/vector-icons";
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

interface MetricBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
  colors: any;
}

function MetricBar({ label, value, max, color, colors }: MetricBarProps) {
  const anim = useRef(new Animated.Value(0)).current;
  const pct = value / max;

  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: 900, useNativeDriver: false }).start();
  }, []);

  return (
    <View style={styles.metricRow}>
      <View style={styles.metricLabelRow}>
        <Text style={[styles.metricLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
        <Text style={[styles.metricValue, { color: color, fontFamily: "Inter_600SemiBold" }]}>{value}</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
        <Animated.View style={[styles.barFill, { backgroundColor: color, width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
      </View>
    </View>
  );
}

interface DonutSegmentProps {
  percentage: number;
  color: string;
  size: number;
  strokeWidth: number;
}

interface InsightCardProps {
  icon: string;
  title: string;
  description: string;
  value: string;
  trend: string;
  positive: boolean;
  colors: any;
}

function InsightCard({ icon, title, description, value, trend, positive, colors }: InsightCardProps) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPressIn={() => Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }).start()}
      onPressOut={() => Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }).start()}
    >
      <Animated.View style={[styles.insightCard, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale }] }]}>
        <View style={[styles.insightIcon, { backgroundColor: colors.accent + "22" }]}>
          <Feather name={icon as any} size={20} color={colors.accent} />
        </View>
        <View style={styles.insightContent}>
          <Text style={[styles.insightTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{title}</Text>
          <Text style={[styles.insightDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{description}</Text>
        </View>
        <View style={styles.insightRight}>
          <Text style={[styles.insightValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{value}</Text>
          <View style={styles.trendRow}>
            <Feather name={positive ? "arrow-up-right" : "arrow-down-right"} size={12} color={positive ? colors.success : colors.destructive} />
            <Text style={[styles.trendText, { color: positive ? colors.success : colors.destructive, fontFamily: "Inter_500Medium" }]}>{trend}</Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const WEEKLY_DATA = [
  { day: "Mon", ops: 180, success: 178 },
  { day: "Tue", ops: 220, success: 215 },
  { day: "Wed", ops: 195, success: 193 },
  { day: "Thu", ops: 310, success: 306 },
  { day: "Fri", ops: 270, success: 265 },
  { day: "Sat", ops: 140, success: 139 },
  { day: "Sun", ops: 120, success: 118 },
];

const MAX_OPS = Math.max(...WEEKLY_DATA.map((d) => d.ops));

function WeeklyChart({ colors }: { colors: any }) {
  return (
    <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Weekly Operations</Text>
        <View style={[styles.pill, { backgroundColor: colors.accent + "22" }]}>
          <Text style={[styles.pillText, { color: colors.accent, fontFamily: "Inter_500Medium" }]}>This week</Text>
        </View>
      </View>
      <View style={styles.weekChart}>
        {WEEKLY_DATA.map(({ day, ops, success }) => {
          const opsPct = ops / MAX_OPS;
          const successPct = success / ops;
          return (
            <View key={day} style={styles.weekBarCol}>
              <Text style={[styles.weekBarValue, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{ops}</Text>
              <View style={[styles.weekBarTrack, { height: 100 }]}>
                <BarFillAnimated height={opsPct * 100} color={colors.accent} />
                <BarFillAnimated height={successPct * opsPct * 100} color={colors.primary} delay={200} />
              </View>
              <Text style={[styles.weekDayLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{day}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.legendRow}>
        <LegendDot color={colors.primary} label="Success" colors={colors} />
        <LegendDot color={colors.accent} label="Total Ops" colors={colors} />
      </View>
    </View>
  );
}

function BarFillAnimated({ height, color, delay = 0 }: { height: number; color: string; delay?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    setTimeout(() => {
      Animated.timing(anim, { toValue: height, duration: 900, useNativeDriver: false }).start();
    }, delay);
  }, []);
  return <Animated.View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: anim, backgroundColor: color, borderRadius: 4, opacity: 0.85 }} />;
}

function LegendDot({ color, label, colors }: { color: string; label: string; colors: any }) {
  return (
    <View style={styles.legendDotRow}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendDotLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
    </View>
  );
}

export default function InsightsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 20 }]}>Insights</Text>

      {/* Top metrics */}
      <View style={styles.metricsGrid}>
        <MetricTile value="1,248" label="Operations" sub="+12.5%" colors={colors} color={colors.primary} />
        <MetricTile value="98.6%" label="Success Rate" sub="+2.3%" colors={colors} color={colors.success} />
        <MetricTile value="24" label="Active Agents" sub="+6" colors={colors} color={colors.accent} />
        <MetricTile value="86" label="Issues Fixed" sub="+18.7%" colors={colors} color={colors.warning} />
      </View>

      {/* Weekly chart */}
      <WeeklyChart colors={colors} />

      {/* Function usage */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold", marginBottom: 16 }]}>
          Function Usage
        </Text>
        <MetricBar label="Telegram Messages" value={342} max={500} color={colors.primary} colors={colors} />
        <MetricBar label="Reminders Set" value={218} max={500} color={colors.accent} colors={colors} />
        <MetricBar label="Web Searches" value={156} max={500} color={colors.success} colors={colors} />
        <MetricBar label="Scenarios Run" value={89} max={500} color={colors.warning} colors={colors} />
        <MetricBar label="SMS Sent" value={43} max={500} color={colors.destructive} colors={colors} />
      </View>

      {/* AI Insights */}
      <Text style={[styles.subheading, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>AI Recommendations</Text>
      <View style={{ gap: 10, marginTop: 10 }}>
        <InsightCard
          icon="trending-up"
          title="Peak Hours Detected"
          description="Most operations at 09:00–11:00"
          value="2h window"
          trend="optimal"
          positive
          colors={colors}
        />
        <InsightCard
          icon="shield"
          title="Security Health"
          description="No vulnerabilities detected"
          value="98.6%"
          trend="+2.1%"
          positive
          colors={colors}
        />
        <InsightCard
          icon="zap"
          title="Automation Rate"
          description="Tasks completed by AI"
          value="87%"
          trend="+5.4%"
          positive
          colors={colors}
        />
        <InsightCard
          icon="alert-circle"
          title="Failed Operations"
          description="Avg response time exceeded"
          value="14"
          trend="-3 today"
          positive={false}
          colors={colors}
        />
      </View>
    </ScrollView>
  );
}

function MetricTile({ value, label, sub, colors, color }: { value: string; label: string; sub: string; colors: any; color: string }) {
  return (
    <View style={[styles.metricTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.metricTileValue, { color, fontFamily: "Inter_700Bold" }]}>{value}</Text>
      <Text style={[styles.metricTileLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
      <Text style={[styles.metricTileSub, { color: colors.success, fontFamily: "Inter_400Regular" }]}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 26 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  metricTile: { width: "47%", padding: 16, borderRadius: 16, borderWidth: 1, gap: 4 },
  metricTileValue: { fontSize: 24 },
  metricTileLabel: { fontSize: 13 },
  metricTileSub: { fontSize: 12 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 12 },
  weekChart: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 130, marginBottom: 12 },
  weekBarCol: { alignItems: "center", flex: 1, gap: 4 },
  weekBarValue: { fontSize: 9 },
  weekBarTrack: { width: "70%", borderRadius: 4, overflow: "hidden", position: "relative", backgroundColor: "transparent" },
  weekDayLabel: { fontSize: 10 },
  legendRow: { flexDirection: "row", gap: 16, justifyContent: "center" },
  legendDotRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendDotLabel: { fontSize: 13 },
  metricRow: { gap: 6, marginBottom: 14 },
  metricLabelRow: { flexDirection: "row", justifyContent: "space-between" },
  metricLabel: { fontSize: 14 },
  metricValue: { fontSize: 14 },
  barTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3 },
  subheading: { fontSize: 18, marginTop: 4, marginBottom: 4 },
  insightCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  insightIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  insightContent: { flex: 1, gap: 2 },
  insightTitle: { fontSize: 14 },
  insightDesc: { fontSize: 12 },
  insightRight: { alignItems: "flex-end", gap: 2 },
  insightValue: { fontSize: 16 },
  trendRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  trendText: { fontSize: 11 },
});
