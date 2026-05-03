import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Modal,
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

type TabId = "ready" | "my" | "integrations";

interface Pack {
  id: string;
  name: string;
  icon: string;
  description: string;
  count: number;
  premium: boolean;
  color: string;
}

interface Scenario {
  id: string;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
  packId?: string;
  runs?: number;
}

interface Integration {
  id: string;
  name: string;
  icon: string;
  category: string;
  connected: boolean;
}

const PACKS: Pack[] = [
  { id: "business", name: "Бизнес Premium", icon: "briefcase", description: "Лидогенерация, CRM, анализ конкурентов, автоворонки", count: 12, premium: true, color: "#7A5CFF" },
  { id: "marketing", name: "Маркетинг", icon: "trending-up", description: "Публикации, контент, рассылки, A/B тесты", count: 8, premium: true, color: "#00E0FF" },
  { id: "sales", name: "Продажи", icon: "dollar-sign", description: "Трекинг сделок, напоминания, отчёты по воронке", count: 7, premium: false, color: "#00E5A0" },
  { id: "productivity", name: "Продуктивность", icon: "zap", description: "Утренние брифинги, дайджесты, тайм-трекинг", count: 6, premium: false, color: "#FFB800" },
  { id: "social", name: "Соц. сети", icon: "share-2", description: "Постинг в Telegram, VK, Instagram, YouTube", count: 5, premium: true, color: "#FF6B6B" },
  { id: "finance", name: "Финансы", icon: "bar-chart", description: "Мониторинг платежей, бюджет, P&L отчёты", count: 2, premium: true, color: "#00E0FF" },
];

const READY_SCENARIOS: Scenario[] = [
  { id: "r1", name: "Утренний дайджест", trigger: "Каждый день в 08:00", action: "Сводка новостей + задачи дня", packId: "productivity", enabled: false },
  { id: "r2", name: "Новый лид → Уведомление", trigger: "Сообщение в Telegram с ключевым словом", action: "Создать карточку лида + оповестить менеджера", packId: "business", enabled: false },
  { id: "r3", name: "Публикация в Telegram", trigger: "Каждый день в 12:00", action: "Автоматически опубликовать пост", packId: "social", enabled: false },
  { id: "r4", name: "Еженедельный отчёт", trigger: "Каждый понедельник в 09:00", action: "Сформировать и отправить отчёт", packId: "business", enabled: false },
  { id: "r5", name: "Резервная копия данных", trigger: "Каждую ночь в 03:00", action: "Бэкап базы данных", packId: "productivity", enabled: false },
  { id: "r6", name: "Мониторинг упоминаний", trigger: "Новое сообщение в чате", action: "Поиск ключевых слов + уведомление", packId: "marketing", enabled: false },
  { id: "r7", name: "Сделка закрыта", trigger: "Статус сделки изменился", action: "Поздравление команды + обновление CRM", packId: "sales", enabled: false },
  { id: "r8", name: "Финансовый дайджест", trigger: "Каждую пятницу в 18:00", action: "Отчёт по P&L за неделю", packId: "finance", enabled: false },
];

const INTEGRATIONS: Integration[] = [
  { id: "tg", name: "Telegram", icon: "send", category: "Мессенджеры", connected: true },
  { id: "wa", name: "WhatsApp", icon: "message-circle", category: "Мессенджеры", connected: false },
  { id: "gm", name: "Gmail", icon: "mail", category: "Email", connected: false },
  { id: "gc", name: "Google Calendar", icon: "calendar", category: "Продуктивность", connected: false },
  { id: "nt", name: "Notion", icon: "file-text", category: "Продуктивность", connected: false },
  { id: "sl", name: "Slack", icon: "slack", category: "Мессенджеры", connected: false },
  { id: "am", name: "AmoCRM", icon: "users", category: "CRM", connected: false },
  { id: "bt", name: "Bitrix24", icon: "briefcase", category: "CRM", connected: false },
  { id: "sh", name: "Shopify", icon: "shopping-bag", category: "E-commerce", connected: false },
  { id: "gs", name: "Google Sheets", icon: "grid", category: "Данные", connected: false },
  { id: "fb", name: "Facebook Ads", icon: "facebook", category: "Реклама", connected: false },
  { id: "yt", name: "YouTube", icon: "youtube", category: "Соц. сети", connected: false },
];

const TABS: { id: TabId; label: string }[] = [
  { id: "ready", label: "Паки" },
  { id: "my", label: "Мои" },
  { id: "integrations", label: "Интеграции" },
];

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [activeTab, setActiveTab] = useState<TabId>("ready");
  const [myScenarios, setMyScenarios] = useState<Scenario[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>(INTEGRATIONS);
  const [selectedPack, setSelectedPack] = useState<Pack | null>(null);
  const [packScenarios, setPackScenarios] = useState<Scenario[]>([]);

  useEffect(() => {
    AsyncStorage.getItem("aiops_my_scenarios").then((d) => {
      if (d) setMyScenarios(JSON.parse(d));
    });
  }, []);

  const saveScenarios = (list: Scenario[]) => {
    setMyScenarios(list);
    AsyncStorage.setItem("aiops_my_scenarios", JSON.stringify(list));
  };

  const openPack = (pack: Pack) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPack(pack);
    setPackScenarios(READY_SCENARIOS.filter((s) => s.packId === pack.id));
  };

  const addScenario = (s: Scenario) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ns: Scenario = { ...s, id: Date.now().toString(), enabled: true, runs: 0 };
    saveScenarios([ns, ...myScenarios]);
    setSelectedPack(null);
  };

  const toggleScenario = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveScenarios(myScenarios.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const deleteScenario = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    saveScenarios(myScenarios.filter((s) => s.id !== id));
  };

  const toggleIntegration = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIntegrations(integrations.map((i) => (i.id === id ? { ...i, connected: !i.connected } : i)));
  };

  const connectedCount = integrations.filter((i) => i.connected).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={{ paddingTop: topPad + 16, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: colors.background }}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Сценарии</Text>
          <View style={[styles.integrBadge, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="link" size={12} color={colors.primary} />
            <Text style={[styles.integrText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>1000+ интеграций</Text>
          </View>
        </View>
        {/* Tabs */}
        <View style={[styles.tabBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {TABS.map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setActiveTab(tab.id); }}
              style={[styles.tab, activeTab === tab.id && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.tabText, { color: activeTab === tab.id ? colors.background : colors.mutedForeground, fontFamily: activeTab === tab.id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                {tab.label}
              </Text>
              {tab.id === "my" && myScenarios.length > 0 && (
                <View style={[styles.tabBadge, { backgroundColor: activeTab === tab.id ? colors.background : colors.primary }]}>
                  <Text style={[styles.tabBadgeText, { color: activeTab === tab.id ? colors.primary : colors.background }]}>{myScenarios.length}</Text>
                </View>
              )}
              {tab.id === "integrations" && (
                <View style={[styles.tabBadge, { backgroundColor: activeTab === tab.id ? colors.background : colors.success }]}>
                  <Text style={[styles.tabBadgeText, { color: activeTab === tab.id ? colors.success : colors.background }]}>{connectedCount}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {/* Content */}
      {activeTab === "ready" && (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 12 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            40 готовых сценариев в 6 паках
          </Text>
          {PACKS.map((pack) => (
            <Pressable key={pack.id} onPress={() => openPack(pack)} style={[styles.packCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.packIcon, { backgroundColor: pack.color + "22" }]}>
                <Feather name={pack.icon as any} size={22} color={pack.color} />
              </View>
              <View style={styles.packInfo}>
                <View style={styles.packTitleRow}>
                  <Text style={[styles.packName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{pack.name}</Text>
                  {pack.premium && (
                    <View style={[styles.premBadge, { backgroundColor: pack.color + "22" }]}>
                      <Text style={[styles.premText, { color: pack.color, fontFamily: "Inter_700Bold" }]}>PRO</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.packDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]} numberOfLines={2}>{pack.description}</Text>
                <Text style={[styles.packCount, { color: pack.color, fontFamily: "Inter_500Medium" }]}>{pack.count} сценариев</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {activeTab === "my" && (
        <FlatList
          data={myScenarios}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 12, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="zap" size={44} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Нет активных сценариев</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Выберите готовый пак или создайте свой сценарий</Text>
              <Pressable onPress={() => setActiveTab("ready")} style={[styles.emptyBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.emptyBtnText, { color: colors.background, fontFamily: "Inter_600SemiBold" }]}>Открыть паки</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.myCard, { backgroundColor: colors.card, borderColor: item.enabled ? colors.primary + "55" : colors.border }]}>
              <View style={styles.myCardTop}>
                <View style={[styles.activeDot, { backgroundColor: item.enabled ? colors.success : colors.mutedForeground }]} />
                <Text style={[styles.myCardName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>{item.name}</Text>
                <TouchableOpacity onPress={() => toggleScenario(item.id)} style={[styles.toggle, { backgroundColor: item.enabled ? colors.primary + "33" : colors.secondary }]}>
                  <View style={[styles.toggleKnob, { backgroundColor: item.enabled ? colors.primary : colors.mutedForeground, transform: [{ translateX: item.enabled ? 18 : 0 }] }]} />
                </TouchableOpacity>
              </View>
              <View style={[styles.tagRow]}>
                <View style={[styles.tag, { backgroundColor: colors.accent + "22" }]}>
                  <Feather name="zap" size={11} color={colors.accent} />
                  <Text style={[styles.tagText, { color: colors.accent, fontFamily: "Inter_500Medium" }]}> {item.trigger}</Text>
                </View>
              </View>
              <View style={[styles.tag, { backgroundColor: colors.primary + "15", alignSelf: "flex-start" }]}>
                <Feather name="arrow-right" size={11} color={colors.primary} />
                <Text style={[styles.tagText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}> {item.action}</Text>
              </View>
              <View style={styles.myCardFooter}>
                <Text style={[styles.runsText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Запусков: {item.runs ?? 0}</Text>
                <TouchableOpacity onPress={() => deleteScenario(item.id)}>
                  <Feather name="trash-2" size={15} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {activeTab === "integrations" && (
        <FlatList
          data={INTEGRATIONS}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 10 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ marginBottom: 12 }}>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                {connectedCount} из {INTEGRATIONS.length} подключено • 1000+ доступно
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.intCard, { backgroundColor: colors.card, borderColor: item.connected ? colors.primary + "55" : colors.border }]}>
              <View style={[styles.intIcon, { backgroundColor: item.connected ? colors.primary + "22" : colors.secondary }]}>
                <Feather name={item.icon as any} size={18} color={item.connected ? colors.primary : colors.mutedForeground} />
              </View>
              <View style={styles.intInfo}>
                <Text style={[styles.intName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{item.name}</Text>
                <Text style={[styles.intCat, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{item.category}</Text>
              </View>
              <Pressable
                onPress={() => toggleIntegration(item.id)}
                style={[styles.connectBtn, { backgroundColor: item.connected ? colors.success + "22" : colors.primary, borderColor: item.connected ? colors.success : colors.primary }]}
              >
                <Text style={[styles.connectText, { color: item.connected ? colors.success : colors.background, fontFamily: "Inter_600SemiBold" }]}>
                  {item.connected ? "Вкл" : "Подкл."}
                </Text>
              </Pressable>
            </View>
          )}
        />
      )}

      {/* Pack Modal */}
      <Modal visible={!!selectedPack} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {selectedPack && (
              <>
                <View style={styles.modalHeader}>
                  <View style={[styles.packIcon, { backgroundColor: selectedPack.color + "22" }]}>
                    <Feather name={selectedPack.icon as any} size={20} color={selectedPack.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{selectedPack.name}</Text>
                    <Text style={[styles.modalSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{packScenarios.length} сценариев в паке</Text>
                  </View>
                  <Pressable onPress={() => setSelectedPack(null)}>
                    <Feather name="x" size={22} color={colors.mutedForeground} />
                  </Pressable>
                </View>
                <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                  {packScenarios.map((s) => (
                    <View key={s.id} style={[styles.packScenRow, { borderBottomColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.psName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{s.name}</Text>
                        <Text style={[styles.psTrigger, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{s.trigger}</Text>
                      </View>
                      <Pressable onPress={() => addScenario(s)} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
                        <Feather name="plus" size={16} color={colors.background} />
                      </Pressable>
                    </View>
                  ))}
                  {packScenarios.length === 0 && (
                    <Text style={[{ color: colors.mutedForeground, textAlign: "center", padding: 20, fontFamily: "Inter_400Regular" }]}>Скоро будет доступно</Text>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 26 },
  integrBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  integrText: { fontSize: 12 },
  tabBar: { flexDirection: "row", borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tab: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 5 },
  tabText: { fontSize: 13 },
  tabBadge: { borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1, minWidth: 18, alignItems: "center" },
  tabBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  sectionLabel: { fontSize: 13, marginBottom: 4 },
  packCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  packIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  packInfo: { flex: 1, gap: 4 },
  packTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  packName: { fontSize: 16 },
  premBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  premText: { fontSize: 10 },
  packDesc: { fontSize: 12, lineHeight: 17 },
  packCount: { fontSize: 12 },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, paddingTop: 80, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, textAlign: "center" },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14, marginTop: 8 },
  emptyBtnText: { fontSize: 15 },
  myCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  myCardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  activeDot: { width: 8, height: 8, borderRadius: 4 },
  myCardName: { flex: 1, fontSize: 15 },
  toggle: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  tagRow: { flexDirection: "row" },
  tag: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  tagText: { fontSize: 11 },
  myCardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  runsText: { fontSize: 12 },
  intCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 12, gap: 12 },
  intIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  intInfo: { flex: 1, gap: 2 },
  intName: { fontSize: 15 },
  intCat: { fontSize: 12 },
  connectBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  connectText: { fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalSheet: { borderRadius: 24, borderWidth: 1, padding: 20, margin: 12, gap: 16 },
  modalHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  modalTitle: { fontSize: 18 },
  modalSub: { fontSize: 13, marginTop: 2 },
  packScenRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 10 },
  psName: { fontSize: 14 },
  psTrigger: { fontSize: 12, marginTop: 2 },
  addBtn: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center" },
});
