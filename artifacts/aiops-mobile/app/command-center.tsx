import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";

const API_BASE = Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : "");

interface Integration {
  type: string;
  is_active: boolean;
  config?: Record<string, string>;
}

const INTEGRATION_META: Record<string, { icon: string; label: string; color: string; fields: { key: string; label: string; placeholder: string; secret?: boolean }[] }> = {
  telegram: {
    icon: "send",
    label: "Telegram",
    color: "#2AABEE",
    fields: [
      { key: "bot_token", label: "Bot Token", placeholder: "1234567890:ABC...", secret: true },
      { key: "default_chat_id", label: "Chat ID по умолчанию", placeholder: "-1001234567890 или @username" },
    ],
  },
  email: {
    icon: "mail",
    label: "Email (SMTP)",
    color: "#00E5A0",
    fields: [
      { key: "smtp_host", label: "SMTP Host", placeholder: "smtp.gmail.com" },
      { key: "smtp_port", label: "SMTP Port", placeholder: "587" },
      { key: "smtp_user", label: "Email", placeholder: "you@gmail.com" },
      { key: "smtp_pass", label: "Пароль / App Password", placeholder: "••••••••", secret: true },
      { key: "from_name", label: "Имя отправителя", placeholder: "AIOps Assistant" },
    ],
  },
  notion: {
    icon: "book-open",
    label: "Notion",
    color: "#ffffff",
    fields: [
      { key: "api_key", label: "Integration Token", placeholder: "secret_...", secret: true },
      { key: "database_id", label: "Database ID", placeholder: "xxxxxxxx-xxxx-xxxx-..." },
    ],
  },
  openai: {
    icon: "cpu",
    label: "OpenAI / GPT-4",
    color: "#10A37F",
    fields: [
      { key: "api_key", label: "API Key", placeholder: "sk-...", secret: true },
    ],
  },
};

export default function CommandCenterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const topPad = Platform.OS === "web" ? 20 : insets.top;

  const [integrations, setIntegrations] = useState<Record<string, Integration>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editFields, setEditFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  const headers = {
    "Content-Type": "application/json",
    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  const loadIntegrations = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/integrations`, { headers });
      if (res.ok) {
        const list: { type: string; is_active: boolean }[] = await res.json();
        const map: Record<string, Integration> = {};
        list.forEach((i) => { map[i.type] = i; });
        setIntegrations(map);
      }
    } catch {}
    setLoading(false);
  };

  const openEdit = (type: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditing(type);
    setEditFields({});
  };

  const saveIntegration = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/integrations/${editing}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ config: editFields }),
      });
      if (res.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEditing(null);
        loadIntegrations();
      } else {
        const data = await res.json();
        Alert.alert("Ошибка", data.error || "Не удалось сохранить");
      }
    } catch {
      Alert.alert("Ошибка", "Нет соединения с сервером");
    }
    setSaving(false);
  };

  const deleteIntegration = async (type: string) => {
    Alert.alert("Удалить интеграцию?", `Ключи ${INTEGRATION_META[type]?.label || type} будут удалены с сервера.`, [
      { text: "Отмена", style: "cancel" },
      {
        text: "Удалить", style: "destructive",
        onPress: async () => {
          await fetch(`${API_BASE}/api/integrations/${type}`, { method: "DELETE", headers });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          loadIntegrations();
        },
      },
    ]);
  };

  const testTelegram = async () => {
    setTesting("telegram");
    try {
      const res = await fetch(`${API_BASE}/api/integrations/telegram/test`, { headers });
      const data = await res.json();
      if (data.ok) {
        Alert.alert("✅ Подключено!", `Бот: @${data.bot?.username}\nИмя: ${data.bot?.first_name}`);
      } else {
        Alert.alert("❌ Ошибка", data.error || "Неверный токен");
      }
    } catch {
      Alert.alert("Ошибка", "Нет соединения");
    }
    setTesting(null);
  };

  const editMeta = editing ? INTEGRATION_META[editing] : null;
  const allFilled = editMeta?.fields
    .filter((f) => !f.key.includes("name") && !f.key.includes("from"))
    .every((f) => editFields[f.key]?.trim());

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Командный Центр</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Ключи зашифрованы AES-256</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {/* Info banner */}
        <View style={[styles.infoBanner, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
          <Feather name="shield" size={16} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[{ color: colors.primary, fontSize: 13, fontFamily: "Inter_600SemiBold" }]}>Безопасное хранение</Text>
            <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 }]}>
              API-ключи шифруются AES-256-GCM и хранятся на сервере. Никто не видит твои токены в открытом виде.
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ИНТЕГРАЦИИ</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          Object.entries(INTEGRATION_META).map(([type, meta]) => {
            const connected = !!integrations[type];
            return (
              <View key={type} style={[styles.card, { backgroundColor: colors.card, borderColor: connected ? meta.color + "55" : colors.border }]}>
                <View style={styles.cardTop}>
                  <View style={[styles.iconWrap, { backgroundColor: meta.color + "22" }]}>
                    <Feather name={meta.icon as any} size={20} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[{ color: colors.foreground, fontSize: 15, fontFamily: "Inter_600SemiBold" }]}>{meta.label}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: connected ? "#00E5A0" : colors.mutedForeground }} />
                      <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }]}>
                        {connected ? "Подключено" : "Не настроено"}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {connected && type === "telegram" && (
                      <TouchableOpacity
                        onPress={testTelegram}
                        style={[styles.testBtn, { borderColor: meta.color + "55", backgroundColor: meta.color + "15" }]}
                      >
                        {testing === "telegram" ? (
                          <ActivityIndicator size="small" color={meta.color} />
                        ) : (
                          <Feather name="check-circle" size={15} color={meta.color} />
                        )}
                      </TouchableOpacity>
                    )}
                    {connected && (
                      <TouchableOpacity onPress={() => deleteIntegration(type)} style={[styles.testBtn, { borderColor: colors.destructive + "44", backgroundColor: colors.destructive + "11" }]}>
                        <Feather name="trash-2" size={15} color={colors.destructive} />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => openEdit(type)}
                      style={[styles.editBtn, { backgroundColor: connected ? colors.secondary : meta.color, borderColor: connected ? colors.border : meta.color }]}
                    >
                      <Text style={[{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: connected ? colors.foreground : "#000" }]}>
                        {connected ? "Изменить" : "Настроить"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 8 }]}>КАК ИСПОЛЬЗОВАТЬ</Text>
        <View style={[styles.howToCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            { icon: "send", text: 'В чате: "Отправь в Telegram [кому] [текст]" — бот пришлёт реальное сообщение' },
            { icon: "mail", text: 'В чате: "Напиши email [адрес] [тема]" — письмо отправится через SMTP' },
            { icon: "zap", text: 'При создании сценария AI автоматически добавит шаги с настроенными интеграциями' },
          ].map(({ icon, text }, i) => (
            <View key={i} style={[styles.howRow, { borderBottomColor: i < 2 ? colors.border : "transparent" }]}>
              <Feather name={icon as any} size={14} color={colors.primary} />
              <Text style={[{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 }]}>{text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Edit Modal */}
      {editing && editMeta && (
        <View style={styles.editOverlay}>
          <Pressable style={styles.editBackdrop} onPress={() => setEditing(null)} />
          <View style={[styles.editSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.editHandle} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <View style={[styles.iconWrap, { backgroundColor: editMeta.color + "22" }]}>
                <Feather name={editMeta.icon as any} size={18} color={editMeta.color} />
              </View>
              <Text style={[{ color: colors.foreground, fontSize: 18, fontFamily: "Inter_700Bold" }]}>{editMeta.label}</Text>
            </View>
            <View style={[styles.encBadge, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}>
              <Feather name="lock" size={12} color={colors.primary} />
              <Text style={[{ color: colors.primary, fontSize: 11, fontFamily: "Inter_500Medium" }]}>Ключи зашифруются перед сохранением</Text>
            </View>
            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {editMeta.fields.map((f) => (
                <View key={f.key} style={{ marginBottom: 12 }}>
                  <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 5 }]}>{f.label}</Text>
                  <TextInput
                    value={editFields[f.key] || ""}
                    onChangeText={(t) => setEditFields((p) => ({ ...p, [f.key]: t }))}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.mutedForeground}
                    secureTextEntry={f.secret}
                    style={[styles.input, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              ))}
            </ScrollView>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
              <Pressable onPress={() => setEditing(null)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
              </Pressable>
              <Pressable
                onPress={saveIntegration}
                disabled={saving || !allFilled}
                style={[styles.saveBtn, { backgroundColor: allFilled && !saving ? editMeta.color : colors.secondary }]}
              >
                {saving ? <ActivityIndicator size="small" color="#000" /> : <Feather name="check" size={16} color="#000" />}
                <Text style={{ color: "#000", fontFamily: "Inter_700Bold", fontSize: 15 }}>Сохранить</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1 },
  headerTitle: { fontSize: 18 },
  headerSub: { fontSize: 11, marginTop: 2 },
  infoBanner: { flexDirection: "row", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, alignItems: "flex-start" },
  sectionLabel: { fontSize: 11, letterSpacing: 1, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  testBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  editBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  howToCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  howRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  editOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end", zIndex: 100 },
  editBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#00000066" },
  editSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 20, paddingBottom: 36 },
  editHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#ffffff33", alignSelf: "center", marginBottom: 16 },
  encBadge: { flexDirection: "row", alignItems: "center", gap: 6, padding: 8, borderRadius: 10, borderWidth: 1, marginBottom: 14 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  saveBtn: { flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12 },
});
