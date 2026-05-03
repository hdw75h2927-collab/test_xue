import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";

type PlanId = "free" | "premium" | "business";

interface ToggleRowProps {
  label: string;
  sub: string;
  icon: string;
  value: boolean;
  onChange: (v: boolean) => void;
  iconColor?: string;
}

function ToggleRow({ label, sub, icon, value, onChange, iconColor }: ToggleRowProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onChange(!value); }}
      style={[styles.row, { borderBottomColor: colors.border }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: (iconColor || colors.accent) + "22" }]}>
        <Feather name={icon as any} size={16} color={iconColor || colors.accent} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{label}</Text>
        <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{sub}</Text>
      </View>
      <View style={[styles.toggle, { backgroundColor: value ? colors.primary + "33" : colors.secondary }]}>
        <View style={[styles.knob, { backgroundColor: value ? colors.primary : colors.mutedForeground, transform: [{ translateX: value ? 18 : 0 }] }]} />
      </View>
    </TouchableOpacity>
  );
}

interface LinkRowProps {
  icon: string;
  label: string;
  value?: string;
  onPress: () => void;
  iconColor?: string;
  last?: boolean;
  badge?: string;
  badgeColor?: string;
}

function LinkRow({ icon, label, value, onPress, iconColor, last, badge, badgeColor }: LinkRowProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.row, { borderBottomColor: last ? "transparent" : colors.border }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: (iconColor || colors.mutedForeground) + "22" }]}>
        <Feather name={icon as any} size={16} color={iconColor || colors.mutedForeground} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1 }]}>{label}</Text>
      {badge && (
        <View style={{ backgroundColor: (badgeColor || colors.primary) + "22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginRight: 6 }}>
          <Text style={{ color: badgeColor || colors.primary, fontSize: 10, fontFamily: "Inter_700Bold" }}>{badge}</Text>
        </View>
      )}
      {value && <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginRight: 6 }]}>{value}</Text>}
      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

const PLAN_LABELS: Record<PlanId, string> = {
  free: "Базовый",
  premium: "Premium",
  business: "Бизнес",
};

const PLAN_COLORS: Record<PlanId, string> = {
  free: "#6B7A99",
  premium: "#00E0FF",
  business: "#7A5CFF",
};

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [currentPlan, setCurrentPlan] = useState<PlanId>("free");
  const [notifications, setNotifications] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState(true);
  const [streamMode, setStreamMode] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("aiops_prefs").then((d) => {
      if (!d) return;
      const p = JSON.parse(d);
      if (p.plan) setCurrentPlan(p.plan);
      if (p.notifications !== undefined) setNotifications(p.notifications);
      if (p.aiSuggestions !== undefined) setAiSuggestions(p.aiSuggestions);
      if (p.streamMode !== undefined) setStreamMode(p.streamMode);
      if (p.analytics !== undefined) setAnalyticsEnabled(p.analytics);
    });
  }, []);

  const savePref = (key: string, value: unknown) => {
    AsyncStorage.getItem("aiops_prefs").then((d) => {
      const cur = d ? JSON.parse(d) : {};
      AsyncStorage.setItem("aiops_prefs", JSON.stringify({ ...cur, [key]: value }));
    });
  };

  const planColor = PLAN_COLORS[currentPlan];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Настройки</Text>

      {/* Profile card */}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.profileAvatar, { backgroundColor: colors.accent }]}>
          <Feather name="user" size={22} color="#fff" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_700Bold" }]} numberOfLines={1}>
            {user?.email || "Пользователь"}
          </Text>
          <Text style={[{ color: colors.primary, fontSize: 12, fontFamily: "Inter_400Regular" }]}>Gemini 2.5 Flash</Text>
        </View>
        <View style={[styles.planPill, { backgroundColor: planColor + "22", borderColor: planColor + "55" }]}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: planColor }} />
          <Text style={[{ color: planColor, fontSize: 12, fontFamily: "Inter_700Bold" }]}>{PLAN_LABELS[currentPlan]}</Text>
        </View>
      </View>

      {/* Command Center */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>ИНТЕГРАЦИИ</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: "#00E0FF33" }]}>
        <LinkRow
          icon="terminal"
          label="Командный Центр"
          iconColor="#00E0FF"
          badge="НОВОЕ"
          badgeColor="#00E0FF"
          onPress={() => router.push("/command-center")}
          last
        />
      </View>

      {/* Subscription */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>ПОДПИСКА</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <LinkRow
          icon="star"
          label="Управление подпиской"
          value={PLAN_LABELS[currentPlan]}
          iconColor={planColor}
          onPress={() => router.push("/subscription")}
          last
        />
      </View>

      {/* Notifications & Preferences */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>НАСТРОЙКИ</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ToggleRow
          label="Уведомления"
          sub="Push-уведомления об операциях"
          icon="bell"
          value={notifications}
          onChange={(v) => { setNotifications(v); savePref("notifications", v); }}
          iconColor={colors.primary}
        />
        <ToggleRow
          label="AI-подсказки"
          sub="Умные рекомендации в чате"
          icon="zap"
          value={aiSuggestions}
          onChange={(v) => { setAiSuggestions(v); savePref("aiSuggestions", v); }}
          iconColor={colors.accent}
        />
        <ToggleRow
          label="Стриминг ответов"
          sub="Текст AI в реальном времени"
          icon="radio"
          value={streamMode}
          onChange={(v) => { setStreamMode(v); savePref("streamMode", v); }}
          iconColor={colors.success}
        />
        <ToggleRow
          label="Аналитика использования"
          sub="Анонимная статистика для улучшения"
          icon="bar-chart-2"
          value={analyticsEnabled}
          onChange={(v) => { setAnalyticsEnabled(v); savePref("analytics", v); }}
          iconColor={colors.warning}
        />
      </View>

      {/* About */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>О ПРИЛОЖЕНИИ</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Feather name="info" size={16} color={colors.mutedForeground} />
          <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1, marginLeft: 12 }]}>Версия</Text>
          <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>1.0.0</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Feather name="cpu" size={16} color={colors.mutedForeground} />
          <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1, marginLeft: 12 }]}>AI-модель</Text>
          <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Gemini 2.5 Flash</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Feather name="shield" size={16} color={colors.mutedForeground} />
          <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1, marginLeft: 12 }]}>Шифрование ключей</Text>
          <Text style={[styles.rowSub, { color: "#00E5A0", fontFamily: "Inter_600SemiBold" }]}>AES-256</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: "transparent" }]}>
          <Feather name="link" size={16} color={colors.mutedForeground} />
          <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1, marginLeft: 12 }]}>Сценариев доступно</Text>
          <Text style={[styles.rowSub, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>120</Text>
        </View>
      </View>

      {/* Logout */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>АККАУНТ</Text>
      <TouchableOpacity
        onPress={() => {
          Alert.alert("Выйти из аккаунта", "Вы уверены?", [
            { text: "Отмена", style: "cancel" },
            { text: "Выйти", style: "destructive", onPress: async () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); await signOut(); router.replace("/login"); } },
          ]);
        }}
        style={[styles.logoutBtn, { backgroundColor: colors.card, borderColor: colors.destructive + "44" }]}
      >
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[{ color: colors.destructive, fontSize: 15, fontFamily: "Inter_600SemiBold" }]}>Выйти из аккаунта</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 26, marginBottom: 20 },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, gap: 12, marginBottom: 20 },
  profileAvatar: { width: 48, height: 48, borderRadius: 24, justifyContent: "center", alignItems: "center" },
  planPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  groupLabel: { fontSize: 11, letterSpacing: 1, marginBottom: 8, marginTop: 4, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, borderWidth: 1, marginBottom: 20, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: "center", alignItems: "center", marginRight: 8 },
  rowContent: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15 },
  rowSub: { fontSize: 12 },
  toggle: { width: 46, height: 26, borderRadius: 13, padding: 3, justifyContent: "center" },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 20 },
  knob: { width: 20, height: 20, borderRadius: 10 },
});
