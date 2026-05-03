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
    price: "0",
    period: "бесплатно",
    color: "#6B7A99",
    icon: "user",
    features: [
      { label: "5 сценариев", ok: true },
      { label: "100 AI-запросов/мес", ok: true },
      { label: "3 интеграции", ok: true },
      { label: "Базовая аналитика", ok: true },
      { label: "Все 40 сценариев", ok: false },
      { label: "AI-сводки дня", ok: false },
    ],
  },
  {
    id: "premium" as PlanId,
    name: "Premium",
    price: "990",
    period: "₽ / месяц",
    color: "#00E0FF",
    icon: "zap",
    popular: true,
    features: [
      { label: "Все 40 сценариев", ok: true },
      { label: "Безлимит AI-запросов", ok: true },
      { label: "1000+ интеграций", ok: true },
      { label: "Расширенная аналитика", ok: true },
      { label: "AI-сводки дня", ok: true },
      { label: "Приоритетная поддержка", ok: false },
    ],
  },
  {
    id: "business" as PlanId,
    name: "Бизнес",
    price: "3 490",
    period: "₽ / месяц",
    color: "#7A5CFF",
    icon: "briefcase",
    features: [
      { label: "Всё из Premium", ok: true },
      { label: "Лидогенерация AI", ok: true },
      { label: "Командный доступ (5 чел)", ok: true },
      { label: "CRM-интеграции", ok: true },
      { label: "AI-сводки дня", ok: true },
      { label: "Приоритетная поддержка 24/7", ok: true },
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

  const press = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    onSelect();
  };

  return (
    <Pressable onPress={press}>
      <Animated.View
        style={[
          styles.planCard,
          {
            backgroundColor: isActive ? plan.color + "12" : colors.card,
            borderColor: isActive ? plan.color : colors.border,
            borderWidth: isActive ? 1.5 : 1,
            transform: [{ scale }],
          },
        ]}
      >
        {plan.popular && (
          <View style={[styles.popularRibbon, { backgroundColor: plan.color }]}>
            <Text style={[styles.popularText, { fontFamily: "Inter_700Bold" }]}>ПОПУЛЯРНЫЙ</Text>
          </View>
        )}

        {/* Header */}
        <View style={styles.planHeader}>
          <View style={[styles.planIconWrap, { backgroundColor: plan.color + "22" }]}>
            <Feather name={plan.icon as any} size={22} color={plan.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.planName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{plan.name}</Text>
            <Text style={[styles.planPeriod, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{plan.period}</Text>
          </View>
          <View style={styles.priceBlock}>
            <Text style={[styles.currency, { color: plan.color, fontFamily: "Inter_400Regular" }]}>{plan.price !== "0" ? "" : ""}</Text>
            <Text style={[styles.price, { color: plan.color, fontFamily: "Inter_700Bold" }]}>{plan.price === "0" ? "Бесплатно" : plan.price + " ₽"}</Text>
          </View>
        </View>

        {/* Features */}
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

        {/* CTA */}
        {isActive ? (
          <View style={[styles.activeBadge, { backgroundColor: plan.color + "22" }]}>
            <Feather name="check-circle" size={15} color={plan.color} />
            <Text style={[styles.activeBadgeText, { color: plan.color, fontFamily: "Inter_600SemiBold" }]}>Активен</Text>
          </View>
        ) : (
          <Pressable
            onPress={press}
            style={[styles.ctaBtn, { backgroundColor: plan.color }]}
          >
            <Text style={[styles.ctaBtnText, { color: plan.id === "free" ? "#000" : "#000", fontFamily: "Inter_700Bold" }]}>
              {plan.id === "free" ? "Использовать бесплатно" : "Подключить"}
            </Text>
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
      if (d) {
        const p = JSON.parse(d);
        if (p.plan) setCurrentPlan(p.plan);
      }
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
      {/* Header */}
      <View style={[styles.header, { paddingTop: (Platform.OS === "web" ? 20 : insets.top) + 12, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Подписка</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: Platform.OS === "web" ? 40 : insets.bottom + 30,
          paddingTop: 20,
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
          <View style={[styles.heroIcon, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="star" size={26} color={colors.primary} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Выберите свой план
          </Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Масштабируйте автоматизацию вместе с бизнесом
          </Text>
        </View>

        {/* Plans */}
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isActive={currentPlan === plan.id}
            onSelect={() => selectPlan(plan.id)}
          />
        ))}

        {/* Trust badges */}
        <View style={styles.trustRow}>
          {[
            { icon: "shield", text: "Безопасная оплата" },
            { icon: "refresh-cw", text: "Отмена в любой момент" },
            { icon: "lock", text: "Данные защищены" },
          ].map(({ icon, text }) => (
            <View key={text} style={styles.trustItem}>
              <Feather name={icon as any} size={14} color={colors.mutedForeground} />
              <Text style={[styles.trustText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{text}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.legal, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Подписка возобновляется автоматически. Отменить можно в любое время в настройках. Оплата списывается в начале каждого периода.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  headerTitle: { fontSize: 18 },
  hero: { borderRadius: 20, borderWidth: 1, padding: 24, alignItems: "center", gap: 10 },
  heroIcon: { width: 56, height: 56, borderRadius: 28, justifyContent: "center", alignItems: "center" },
  heroTitle: { fontSize: 22, textAlign: "center" },
  heroSub: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  planCard: { borderRadius: 20, padding: 18, gap: 14, overflow: "hidden" },
  popularRibbon: { position: "absolute", top: 0, right: 0, paddingHorizontal: 14, paddingVertical: 6, borderBottomLeftRadius: 14 },
  popularText: { color: "#000", fontSize: 10, letterSpacing: 0.5 },
  planHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  planIconWrap: { width: 46, height: 46, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  planName: { fontSize: 19 },
  planPeriod: { fontSize: 12, marginTop: 2 },
  priceBlock: { alignItems: "flex-end" },
  currency: { fontSize: 12 },
  price: { fontSize: 17 },
  divider: { height: StyleSheet.hairlineWidth },
  featureList: { gap: 10 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureIcon: { width: 20, height: 20, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  featureText: { fontSize: 14, flex: 1 },
  activeBadge: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 14 },
  activeBadgeText: { fontSize: 15 },
  ctaBtn: { paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  ctaBtnText: { fontSize: 16 },
  trustRow: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 4 },
  trustItem: { alignItems: "center", gap: 5 },
  trustText: { fontSize: 10, textAlign: "center" },
  legal: { fontSize: 11, textAlign: "center", lineHeight: 17 },
});
