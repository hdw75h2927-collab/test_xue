import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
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

type PlanId = "free" | "premium" | "business";

interface Plan {
  id: PlanId;
  name: string;
  price: string;
  period: string;
  features: string[];
  highlight?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Базовый",
    price: "0 ₽",
    period: "навсегда",
    features: ["5 сценариев", "100 AI-запросов/мес", "3 интеграции", "Базовая аналитика"],
  },
  {
    id: "premium",
    name: "Premium",
    price: "990 ₽",
    period: "в месяц",
    features: ["Все 40 сценариев", "Безлимит AI-запросов", "1000+ интеграций", "Расширенная аналитика", "AI-сводки"],
    highlight: true,
  },
  {
    id: "business",
    name: "Бизнес",
    price: "3 490 ₽",
    period: "в месяц",
    features: ["Всё из Premium", "Лидогенерация", "CRM-интеграции", "Командный доступ (5 чел)", "Приоритетная поддержка"],
  },
];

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
      style={[styles.toggleRow, { borderBottomColor: colors.border }]}
    >
      <View style={[styles.iconWrap, { backgroundColor: (iconColor || colors.accent) + "22" }]}>
        <Feather name={icon as any} size={16} color={iconColor || colors.accent} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{label}</Text>
        <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{sub}</Text>
      </View>
      <View style={[styles.toggle, { backgroundColor: value ? colors.primary + "33" : colors.secondary }]}>
        <View style={[styles.toggleKnob, { backgroundColor: value ? colors.primary : colors.mutedForeground, transform: [{ translateX: value ? 18 : 0 }] }]} />
      </View>
    </TouchableOpacity>
  );
}

interface InfoRowProps {
  icon: string;
  label: string;
  value: string;
  last?: boolean;
}

function InfoRow({ icon, label, value, last }: InfoRowProps) {
  const colors = useColors();
  return (
    <View style={[styles.toggleRow, { borderBottomColor: last ? "transparent" : colors.border }]}>
      <Feather name={icon as any} size={16} color={colors.mutedForeground} />
      <Text style={[styles.rowLabel, { color: colors.foreground, fontFamily: "Inter_500Medium", flex: 1, marginLeft: 12 }]}>{label}</Text>
      <Text style={[styles.rowSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{value}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [currentPlan, setCurrentPlan] = useState<PlanId>("free");
  const [notifications, setNotifications] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState(true);
  const [streamMode, setStreamMode] = useState(false);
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

  const selectPlan = (id: PlanId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentPlan(id);
    savePref("plan", id);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Настройки</Text>

      {/* Profile */}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
          <Feather name="cpu" size={22} color="#fff" />
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps Assistant</Text>
          <Text style={[styles.profileSub, { color: colors.primary, fontFamily: "Inter_400Regular" }]}>
            Gemini 2.5 • {currentPlan === "free" ? "Базовый план" : currentPlan === "premium" ? "Premium" : "Бизнес"}
          </Text>
        </View>
        <View style={[styles.planBadge, { backgroundColor: currentPlan === "free" ? colors.secondary : currentPlan === "premium" ? colors.primary + "22" : colors.accent + "22" }]}>
          <Text style={[styles.planBadgeText, { color: currentPlan === "free" ? colors.mutedForeground : currentPlan === "premium" ? colors.primary : colors.accent, fontFamily: "Inter_600SemiBold" }]}>
            {currentPlan === "free" ? "Free" : currentPlan === "premium" ? "PRO" : "BIZ"}
          </Text>
        </View>
      </View>

      {/* Subscription / Paywall */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>ПОДПИСКА</Text>
      <View style={{ gap: 10, marginBottom: 20 }}>
        {PLANS.map((plan) => {
          const isActive = currentPlan === plan.id;
          const borderColor = isActive
            ? plan.highlight ? colors.primary : plan.id === "business" ? colors.accent : colors.border
            : colors.border;
          return (
            <Pressable
              key={plan.id}
              onPress={() => selectPlan(plan.id)}
              style={[
                styles.planCard,
                {
                  backgroundColor: isActive ? (plan.highlight ? colors.primary + "12" : colors.card) : colors.card,
                  borderColor,
                  borderWidth: isActive ? 1.5 : 1,
                },
              ]}
            >
              {plan.highlight && (
                <View style={[styles.popularBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.popularText, { fontFamily: "Inter_700Bold" }]}>ПОПУЛЯРНЫЙ</Text>
                </View>
              )}
              <View style={styles.planHeader}>
                <View>
                  <Text style={[styles.planName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{plan.name}</Text>
                  <Text style={[styles.planPeriod, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{plan.period}</Text>
                </View>
                <View style={styles.planPriceRow}>
                  <Text style={[styles.planPrice, { color: plan.highlight ? colors.primary : colors.foreground, fontFamily: "Inter_700Bold" }]}>{plan.price}</Text>
                  {isActive && <View style={[styles.checkDot, { backgroundColor: plan.highlight ? colors.primary : colors.success }]}><Feather name="check" size={12} color="#fff" /></View>}
                </View>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.featureList}>
                {plan.features.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <Feather name="check-circle" size={13} color={plan.highlight ? colors.primary : colors.success} />
                    <Text style={[styles.featureText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>{f}</Text>
                  </View>
                ))}
              </View>
              {!isActive && (
                <Pressable
                  onPress={() => selectPlan(plan.id)}
                  style={[styles.subscribeBtn, { backgroundColor: plan.highlight ? colors.primary : colors.secondary, borderColor: plan.highlight ? colors.primary : colors.border }]}
                >
                  <Text style={[styles.subscribeBtnText, { color: plan.highlight ? colors.background : colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                    {plan.id === "free" ? "Выбрать бесплатный" : "Подключить"}
                  </Text>
                </Pressable>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Preferences */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>НАСТРОЙКИ</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ToggleRow label="Уведомления" sub="Push-оповещения об операциях" icon="bell" value={notifications} onChange={(v) => { setNotifications(v); savePref("notifications", v); }} iconColor={colors.primary} />
        <ToggleRow label="AI-подсказки" sub="Умные рекомендации в чате" icon="zap" value={aiSuggestions} onChange={(v) => { setAiSuggestions(v); savePref("aiSuggestions", v); }} iconColor={colors.accent} />
        <ToggleRow label="Стриминг ответов" sub="Отображение AI-ответа в реальном времени" icon="radio" value={streamMode} onChange={(v) => { setStreamMode(v); savePref("streamMode", v); }} iconColor={colors.success} />
        <ToggleRow label="Аналитика" sub="Сбор статистики использования" icon="bar-chart-2" value={analyticsEnabled} onChange={(v) => { setAnalyticsEnabled(v); savePref("analytics", v); }} iconColor={colors.warning} />
      </View>

      {/* About */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>О ПРИЛОЖЕНИИ</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <InfoRow icon="info" label="Версия" value="1.0.0" />
        <InfoRow icon="cpu" label="AI модель" value="Gemini 2.5 Flash" />
        <InfoRow icon="globe" label="Интеграций доступно" value="1000+" last />
      </View>

      <Text style={[styles.legalText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        Нажимая «Подключить», вы соглашаетесь с условиями использования и политикой конфиденциальности AIOps.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 26, marginBottom: 20 },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, gap: 12, marginBottom: 20 },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: "center", alignItems: "center" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17 },
  profileSub: { fontSize: 13 },
  planBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  planBadgeText: { fontSize: 12 },
  groupLabel: { fontSize: 11, letterSpacing: 1.2, marginBottom: 10, marginTop: 4 },
  planCard: { borderRadius: 16, padding: 16, gap: 12, overflow: "hidden" },
  popularBadge: { position: "absolute", top: 0, right: 0, paddingHorizontal: 12, paddingVertical: 5, borderBottomLeftRadius: 12 },
  popularText: { color: "#000", fontSize: 10 },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planName: { fontSize: 18 },
  planPeriod: { fontSize: 12, marginTop: 2 },
  planPriceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  planPrice: { fontSize: 20 },
  checkDot: { width: 22, height: 22, borderRadius: 11, justifyContent: "center", alignItems: "center" },
  divider: { height: StyleSheet.hairlineWidth },
  featureList: { gap: 8 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureText: { fontSize: 14 },
  subscribeBtn: { borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center", marginTop: 4 },
  subscribeBtnText: { fontSize: 15 },
  card: { borderRadius: 16, borderWidth: 1, marginBottom: 20, overflow: "hidden" },
  toggleRow: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  iconWrap: { width: 34, height: 34, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  rowContent: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15 },
  rowSub: { fontSize: 12 },
  toggle: { width: 46, height: 26, borderRadius: 13, padding: 3, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  legalText: { fontSize: 11, textAlign: "center", marginTop: 8, lineHeight: 16 },
});
