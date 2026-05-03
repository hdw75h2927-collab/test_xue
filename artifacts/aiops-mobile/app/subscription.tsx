import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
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

type PlanId = "free" | "premium" | "business";

const PLANS = [
  {
    id: "free" as PlanId,
    name: "Базовый",
    price: "Бесплатно",
    sub: "Навсегда бесплатно",
    color: "#6B7A99",
    icon: "user" as const,
    features: [
      { label: "5 активных сценариев", ok: true },
      { label: "100 AI-запросов в месяц", ok: true },
      { label: "Базовая аналитика", ok: true },
      { label: "Все 120 автоматизаций", ok: false },
      { label: "Безлимит AI-запросов", ok: false },
      { label: "Создание своих сценариев", ok: false },
    ],
  },
  {
    id: "premium" as PlanId,
    name: "Premium",
    price: "990 ₽",
    sub: "в месяц • экономия 2 ч/день",
    color: "#00E0FF",
    icon: "zap" as const,
    popular: true,
    badge: "🔥 Хит",
    features: [
      { label: "Все 120 автоматизаций", ok: true },
      { label: "Безлимит AI-запросов", ok: true },
      { label: "Свои сценарии и папки", ok: true },
      { label: "Расширенная аналитика", ok: true },
      { label: "AI-рекомендации каждый день", ok: true },
      { label: "Приоритетная поддержка 24/7", ok: false },
    ],
  },
  {
    id: "business" as PlanId,
    name: "Бизнес",
    price: "3 490 ₽",
    sub: "в месяц • ROI с первой недели",
    color: "#7A5CFF",
    icon: "briefcase" as const,
    badge: "💼 Для команд",
    features: [
      { label: "Всё из Premium", ok: true },
      { label: "Лидогенерация через AI", ok: true },
      { label: "Командный доступ (до 10 чел)", ok: true },
      { label: "CRM и email интеграции", ok: true },
      { label: "Приоритетная поддержка 24/7", ok: true },
      { label: "Персональный онбординг", ok: true },
    ],
  },
];

interface PlanCardProps {
  plan: typeof PLANS[0];
  isActive: boolean;
  onSelect: () => void;
}

function PlanCard({ plan, isActive, onSelect }: PlanCardProps) {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 1500, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: 1500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      glow.setValue(0);
    }
  }, [isActive]);

  const press = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onSelect();
  };

  return (
    <Pressable onPress={press}>
      <Animated.View style={[
        styles.planCard,
        {
          backgroundColor: isActive ? plan.color + "10" : colors.card,
          borderColor: isActive ? plan.color : colors.border,
          borderWidth: isActive ? 2 : 1,
          transform: [{ scale }],
          shadowColor: plan.color,
          shadowOpacity: isActive ? glow.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.5] }) : 0,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 0 },
        }
      ]}>
        {plan.badge && (
          <View style={[styles.badge, { backgroundColor: plan.color }]}>
            <Text style={[styles.badgeText, { fontFamily: "Inter_700Bold" }]}>{plan.badge}</Text>
          </View>
        )}

        <View style={styles.planHeader}>
          <View style={[styles.planIconWrap, { backgroundColor: plan.color + "22" }]}>
            <Feather name={plan.icon} size={22} color={plan.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.planName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{plan.name}</Text>
            <Text style={[styles.planSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{plan.sub}</Text>
          </View>
          <Text style={[styles.planPrice, { color: plan.color, fontFamily: "Inter_700Bold" }]}>{plan.price}</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.featureList}>
          {plan.features.map((f) => (
            <View key={f.label} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: f.ok ? plan.color + "22" : colors.secondary }]}>
                <Feather name={f.ok ? "check" : "x"} size={11} color={f.ok ? plan.color : colors.mutedForeground} />
              </View>
              <Text style={[styles.featureText, { color: f.ok ? colors.foreground : colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {f.label}
              </Text>
            </View>
          ))}
        </View>

        {isActive ? (
          <View style={[styles.activeRow, { backgroundColor: plan.color + "22" }]}>
            <Feather name="check-circle" size={16} color={plan.color} />
            <Text style={[styles.activeText, { color: plan.color, fontFamily: "Inter_600SemiBold" }]}>Текущий план</Text>
          </View>
        ) : (
          <Pressable onPress={press} style={[styles.ctaBtn, { backgroundColor: plan.color }]}>
            <Text style={[styles.ctaBtnText, { fontFamily: "Inter_700Bold" }]}>
              {plan.id === "free" ? "Использовать бесплатно" : plan.id === "premium" ? "Начать — 7 дней бесплатно" : "Подключить Бизнес"}
            </Text>
            <Feather name="arrow-right" size={16} color="#000" />
          </Pressable>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default function SubscriptionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState<PlanId>("free");

  useEffect(() => {
    AsyncStorage.getItem("aiops_prefs").then((d) => {
      if (d) { const p = JSON.parse(d); if (p.plan) setCurrentPlan(p.plan); }
    });
  }, []);

  const selectPlan = (id: PlanId) => {
    setCurrentPlan(id);
    AsyncStorage.getItem("aiops_prefs").then((d) => {
      const cur = d ? JSON.parse(d) : {};
      AsyncStorage.setItem("aiops_prefs", JSON.stringify({ ...cur, plan: id }));
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: (Platform.OS === "web" ? 20 : insets.top) + 12, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Подписка</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: Platform.OS === "web" ? 60 : insets.bottom + 40, paddingTop: 20, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.primary + "0D", borderColor: colors.primary + "30" }]}>
          <Text style={[styles.heroEmoji]}>🚀</Text>
          <Text style={[styles.heroTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Автоматизируй всё.{"\n"}Освободи своё время.
          </Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Пользователи Premium экономят в среднем{" "}
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>2 часа в день</Text>
            {" "}на рутинных задачах
          </Text>
          <View style={styles.statsRow}>
            {[
              { v: "1 248", l: "операций/день" },
              { v: "98.6%", l: "успешность" },
              { v: "120", l: "сценариев" },
            ].map(({ v, l }) => (
              <View key={l} style={[styles.statPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[{ color: colors.primary, fontSize: 16, fontFamily: "Inter_700Bold" }]}>{v}</Text>
                <Text style={[{ color: colors.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }]}>{l}</Text>
              </View>
            ))}
          </View>
        </View>

        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} isActive={currentPlan === plan.id} onSelect={() => selectPlan(plan.id)} />
        ))}

        {/* Trust */}
        <View style={styles.trustRow}>
          {[
            { icon: "shield" as const, text: "Безопасная оплата" },
            { icon: "refresh-cw" as const, text: "Отмена в любой момент" },
            { icon: "lock" as const, text: "Данные защищены" },
          ].map(({ icon, text }) => (
            <View key={text} style={styles.trustItem}>
              <Feather name={icon} size={14} color={colors.mutedForeground} />
              <Text style={[styles.trustText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{text}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.legal, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Premium — 7 дней бесплатно, затем 990 ₽/мес. Отмена в любой момент до окончания пробного периода.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  headerTitle: { fontSize: 18 },
  hero: { borderRadius: 20, borderWidth: 1, padding: 20, alignItems: "center", gap: 10 },
  heroEmoji: { fontSize: 36 },
  heroTitle: { fontSize: 22, textAlign: "center", lineHeight: 30 },
  heroSub: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  statPill: { flex: 1, alignItems: "center", padding: 10, borderRadius: 14, borderWidth: 1, gap: 2 },
  planCard: { borderRadius: 20, padding: 18, gap: 14, overflow: "hidden" },
  badge: { position: "absolute", top: 0, right: 0, paddingHorizontal: 14, paddingVertical: 6, borderBottomLeftRadius: 14 },
  badgeText: { color: "#000", fontSize: 11 },
  planHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  planIconWrap: { width: 46, height: 46, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  planName: { fontSize: 19 },
  planSub: { fontSize: 11, marginTop: 2 },
  planPrice: { fontSize: 18 },
  divider: { height: StyleSheet.hairlineWidth },
  featureList: { gap: 10 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureIcon: { width: 20, height: 20, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  featureText: { fontSize: 14, flex: 1 },
  activeRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 14 },
  activeText: { fontSize: 15 },
  ctaBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  ctaBtnText: { fontSize: 16, color: "#000" },
  trustRow: { flexDirection: "row", justifyContent: "space-around" },
  trustItem: { alignItems: "center", gap: 5 },
  trustText: { fontSize: 10, textAlign: "center" },
  legal: { fontSize: 11, textAlign: "center", lineHeight: 17 },
});
