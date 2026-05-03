import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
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

interface Setting {
  key: string;
  label: string;
  placeholder: string;
  secure?: boolean;
  icon: string;
  color?: string;
}

const API_SETTINGS: Setting[] = [
  { key: "gemini_key", label: "Gemini API Key", placeholder: "AIza...", secure: true, icon: "cpu" },
  { key: "telegram_token", label: "Telegram Bot Token", placeholder: "1234567890:ABC...", secure: true, icon: "send" },
  { key: "telegram_chat_id", label: "Telegram Chat ID", placeholder: "12345678", icon: "hash" },
];

interface SettingRowProps {
  setting: Setting;
  value: string;
  onChange: (key: string, value: string) => void;
  colors: any;
}

function SettingRow({ setting, value, onChange, colors }: SettingRowProps) {
  const [show, setShow] = useState(false);
  return (
    <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: (setting.color || colors.primary) + "22" }]}>
        <Feather name={setting.icon as any} size={16} color={setting.color || colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{setting.label}</Text>
        <View style={styles.inputRow}>
          <TextInput
            value={value}
            onChangeText={(v) => onChange(setting.key, v)}
            placeholder={setting.placeholder}
            placeholderTextColor={colors.mutedForeground + "88"}
            secureTextEntry={setting.secure && !show}
            style={[styles.settingInput, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
          />
          {setting.secure && (
            <TouchableOpacity onPress={() => setShow(!show)}>
              <Feather name={show ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

interface ToggleRowProps {
  label: string;
  sub: string;
  icon: string;
  value: boolean;
  onChange: (v: boolean) => void;
  colors: any;
  iconColor?: string;
}

function ToggleRow({ label, sub, icon, value, onChange, colors, iconColor }: ToggleRowProps) {
  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange(!value);
  };
  return (
    <TouchableOpacity onPress={toggle} style={[styles.toggleRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: (iconColor || colors.accent) + "22" }]}>
        <Feather name={icon as any} size={16} color={iconColor || colors.accent} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel2, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
        <Text style={[styles.settingSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{sub}</Text>
      </View>
      <View style={[styles.toggle, { backgroundColor: value ? colors.primary + "33" : colors.secondary }]}>
        <View style={[styles.toggleKnob, { backgroundColor: value ? colors.primary : colors.mutedForeground, transform: [{ translateX: value ? 18 : 0 }] }]} />
      </View>
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [apiValues, setApiValues] = useState<Record<string, string>>({});
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [analytics, setAnalytics] = useState(true);
  const [streamMode, setStreamMode] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("aiops_settings").then((data) => {
      if (data) {
        const parsed = JSON.parse(data);
        setApiValues(parsed.api || {});
        setNotifications(parsed.notifications ?? true);
        setDarkMode(parsed.darkMode ?? true);
        setAnalytics(parsed.analytics ?? true);
        setStreamMode(parsed.streamMode ?? false);
      }
    });
  }, []);

  const save = (updates: object) => {
    const current = { api: apiValues, notifications, darkMode, analytics, streamMode, ...updates };
    AsyncStorage.setItem("aiops_settings", JSON.stringify(current));
  };

  const changeApi = (key: string, value: string) => {
    const updated = { ...apiValues, [key]: value };
    setApiValues(updated);
    save({ api: updated });
  };

  const saveAll = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    save({});
    Alert.alert("Saved", "Settings saved successfully.");
  };

  const clearData = () => {
    Alert.alert("Clear All Data", "This will delete all chats, scenarios, and settings. Cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["aiops_chat", "aiops_scenarios", "aiops_settings"]);
          setApiValues({});
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          Alert.alert("Done", "All data cleared.");
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, paddingHorizontal: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 24 }]}>Settings</Text>

      {/* Profile */}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.profileAvatar, { backgroundColor: colors.accent }]}>
          <Text style={[styles.profileInitials, { fontFamily: "Inter_700Bold" }]}>AI</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps Assistant</Text>
          <Text style={[styles.profileSub, { color: colors.primary, fontFamily: "Inter_400Regular" }]}>Gemini 2.5 Flash • Connected</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: colors.success + "22" }]}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.statusText, { color: colors.success, fontFamily: "Inter_500Medium" }]}>Active</Text>
        </View>
      </View>

      {/* API Configuration */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>API CONFIGURATION</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {API_SETTINGS.map((s) => (
          <SettingRow key={s.key} setting={s} value={apiValues[s.key] || ""} onChange={changeApi} colors={colors} />
        ))}
      </View>

      {/* Preferences */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>PREFERENCES</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ToggleRow label="Notifications" sub="Push alerts for operations" icon="bell" value={notifications} onChange={(v) => { setNotifications(v); save({ notifications: v }); }} colors={colors} iconColor={colors.primary} />
        <ToggleRow label="Dark Mode" sub="App appearance" icon="moon" value={darkMode} onChange={(v) => { setDarkMode(v); save({ darkMode: v }); }} colors={colors} iconColor={colors.accent} />
        <ToggleRow label="Analytics" sub="Usage statistics collection" icon="bar-chart-2" value={analytics} onChange={(v) => { setAnalytics(v); save({ analytics: v }); }} colors={colors} iconColor={colors.success} />
        <ToggleRow label="Stream Mode" sub="Real-time AI responses" icon="zap" value={streamMode} onChange={(v) => { setStreamMode(v); save({ streamMode: v }); }} colors={colors} iconColor={colors.warning} />
      </View>

      {/* About */}
      <Text style={[styles.groupLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>ABOUT</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <InfoRow icon="info" label="Version" value="1.0.0 MVP" colors={colors} />
        <InfoRow icon="cpu" label="AI Model" value="Gemini 2.5 Flash" colors={colors} />
        <InfoRow icon="shield" label="Privacy" value="Data on device" colors={colors} />
        <InfoRow icon="globe" label="Backend" value="Replit Cloud" colors={colors} />
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable onPress={saveAll} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
          <Feather name="save" size={18} color={colors.background} />
          <Text style={[styles.saveBtnText, { color: colors.background, fontFamily: "Inter_600SemiBold" }]}>Save Settings</Text>
        </Pressable>
        <Pressable onPress={clearData} style={[styles.dangerBtn, { borderColor: colors.destructive + "55" }]}>
          <Feather name="trash-2" size={18} color={colors.destructive} />
          <Text style={[styles.dangerBtnText, { color: colors.destructive, fontFamily: "Inter_500Medium" }]}>Clear All Data</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
      <Feather name={icon as any} size={16} color={colors.mutedForeground} />
      <Text style={[styles.infoLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 26 },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, gap: 12, marginBottom: 24 },
  profileAvatar: { width: 52, height: 52, borderRadius: 26, justifyContent: "center", alignItems: "center" },
  profileInitials: { color: "#FFF", fontSize: 18 },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17 },
  profileSub: { fontSize: 13 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontSize: 12 },
  groupLabel: { fontSize: 12, letterSpacing: 1, marginBottom: 8, marginTop: 8 },
  card: { borderRadius: 16, borderWidth: 1, marginBottom: 20, overflow: "hidden" },
  settingRow: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  settingContent: { flex: 1, gap: 4 },
  settingLabel: { fontSize: 11 },
  settingLabel2: { fontSize: 15 },
  settingSub: { fontSize: 12 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  settingInput: { flex: 1, fontSize: 15, padding: 0 },
  toggleRow: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  toggle: { width: 46, height: 26, borderRadius: 13, padding: 3, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  infoRow: { flexDirection: "row", alignItems: "center", padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  infoLabel: { flex: 1, fontSize: 15 },
  infoValue: { fontSize: 14 },
  actions: { gap: 12 },
  saveBtn: { flexDirection: "row", justifyContent: "center", alignItems: "center", padding: 16, borderRadius: 16, gap: 8 },
  saveBtnText: { fontSize: 16 },
  dangerBtn: { flexDirection: "row", justifyContent: "center", alignItems: "center", padding: 16, borderRadius: 16, gap: 8, borderWidth: 1 },
  dangerBtnText: { fontSize: 16 },
});
