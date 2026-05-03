import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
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

interface Scenario {
  id: string;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
  runs: number;
  lastRun?: string;
}

const DEFAULT_SCENARIOS: Scenario[] = [
  { id: "1", name: "New Lead Alert", trigger: "Telegram message received", action: "Send notification + log", enabled: true, runs: 142, lastRun: "2m ago" },
  { id: "2", name: "Daily Backup", trigger: "Every day at 03:00", action: "Database backup", enabled: true, runs: 30, lastRun: "21h ago" },
  { id: "3", name: "Security Scan", trigger: "Every 6 hours", action: "Run security check", enabled: false, runs: 8, lastRun: "6h ago" },
  { id: "4", name: "Report Generator", trigger: "Every Monday 09:00", action: "Generate + send report", enabled: true, runs: 12, lastRun: "6d ago" },
];

const TRIGGER_OPTIONS = [
  "Telegram message received",
  "Every day at 09:00",
  "Every day at 03:00",
  "Every hour",
  "Every 6 hours",
  "Every Monday 09:00",
  "Keyword detected",
];

const ACTION_OPTIONS = [
  "Send Telegram message",
  "Send notification",
  "Set alarm/reminder",
  "Database backup",
  "Run security check",
  "Generate + send report",
  "Web search",
];

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const [scenarios, setScenarios] = useState<Scenario[]>(DEFAULT_SCENARIOS);
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] = useState(TRIGGER_OPTIONS[0]);
  const [newAction, setNewAction] = useState(ACTION_OPTIONS[0]);

  useEffect(() => {
    AsyncStorage.getItem("aiops_scenarios").then((data) => {
      if (data) setScenarios(JSON.parse(data));
    });
  }, []);

  const save = (updated: Scenario[]) => {
    setScenarios(updated);
    AsyncStorage.setItem("aiops_scenarios", JSON.stringify(updated));
  };

  const toggleScenario = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    save(scenarios.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const deleteScenario = (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert("Delete Scenario", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => save(scenarios.filter((s) => s.id !== id)) },
    ]);
  };

  const createScenario = () => {
    if (!newName.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ns: Scenario = {
      id: Date.now().toString(),
      name: newName.trim(),
      trigger: newTrigger,
      action: newAction,
      enabled: true,
      runs: 0,
    };
    save([ns, ...scenarios]);
    setNewName("");
    setNewTrigger(TRIGGER_OPTIONS[0]);
    setNewAction(ACTION_OPTIONS[0]);
    setModalVisible(false);
  };

  const renderItem = ({ item }: { item: Scenario }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: item.enabled ? colors.primary + "44" : colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.statusDot, { backgroundColor: item.enabled ? colors.success : colors.mutedForeground }]} />
        <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{item.name}</Text>
        <TouchableOpacity onPress={() => toggleScenario(item.id)} style={[styles.toggle, { backgroundColor: item.enabled ? colors.primary + "22" : colors.secondary }]}>
          <View style={[styles.toggleKnob, { backgroundColor: item.enabled ? colors.primary : colors.mutedForeground, transform: [{ translateX: item.enabled ? 16 : 0 }] }]} />
        </TouchableOpacity>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.cardRow}>
        <View style={[styles.tagContainer, { backgroundColor: colors.accent + "22" }]}>
          <Feather name="zap" size={12} color={colors.accent} />
          <Text style={[styles.tagText, { color: colors.accent, fontFamily: "Inter_500Medium" }]}>  {item.trigger}</Text>
        </View>
      </View>
      <View style={[styles.tagContainer, { backgroundColor: colors.primary + "15", marginTop: 6 }]}>
        <Feather name="arrow-right" size={12} color={colors.primary} />
        <Text style={[styles.tagText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>  {item.action}</Text>
      </View>

      <View style={styles.cardFooter}>
        <Text style={[styles.footerText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Runs: {item.runs}
          {item.lastRun ? `  •  Last: ${item.lastRun}` : ""}
        </Text>
        <TouchableOpacity onPress={() => deleteScenario(item.id)}>
          <Feather name="trash-2" size={16} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.topBar, { paddingTop: topPad + 16, paddingHorizontal: 16, paddingBottom: 16 }]}>
        <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Scenarios</Text>
        <Pressable onPress={() => setModalVisible(true)} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
          <Feather name="plus" size={20} color={colors.background} />
        </Pressable>
      </View>

      {scenarios.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="git-merge" size={48} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>No scenarios yet</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Create automation rules to run tasks automatically
          </Text>
        </View>
      ) : (
        <FlatList
          data={scenarios}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 34 + 84 : 100, gap: 12 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>New Scenario</Text>
            <Text style={[styles.modalLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Name</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Morning Report"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
            />

            <Text style={[styles.modalLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 12 }]}>Trigger</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {TRIGGER_OPTIONS.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setNewTrigger(t)}
                    style={[styles.optionChip, { backgroundColor: newTrigger === t ? colors.accent : colors.secondary, borderColor: newTrigger === t ? colors.accent : colors.border }]}
                  >
                    <Text style={[styles.chipText, { color: newTrigger === t ? "#FFF" : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{t}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Text style={[styles.modalLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 4 }]}>Action</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {ACTION_OPTIONS.map((a) => (
                  <Pressable
                    key={a}
                    onPress={() => setNewAction(a)}
                    style={[styles.optionChip, { backgroundColor: newAction === a ? colors.primary : colors.secondary, borderColor: newAction === a ? colors.primary : colors.border }]}
                  >
                    <Text style={[styles.chipText, { color: newAction === a ? colors.background : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{a}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setModalVisible(false)} style={[styles.cancelBtn, { borderColor: colors.border }]}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={createScenario} style={[styles.createBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.createText, { color: colors.background, fontFamily: "Inter_600SemiBold" }]}>Create</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 26 },
  addBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  cardTitle: { flex: 1, fontSize: 16 },
  toggle: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: "center" },
  toggleKnob: { width: 20, height: 20, borderRadius: 10 },
  divider: { height: StyleSheet.hairlineWidth },
  cardRow: { flexDirection: "row" },
  tagContainer: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, alignSelf: "flex-start" },
  tagText: { fontSize: 12 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  footerText: { fontSize: 12 },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 32 },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalSheet: { borderRadius: 24, borderWidth: 1, padding: 24, margin: 12, gap: 8 },
  modalTitle: { fontSize: 22, marginBottom: 8 },
  modalLabel: { fontSize: 13, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15 },
  optionChip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { fontSize: 13 },
  modalActions: { flexDirection: "row", gap: 12 },
  cancelBtn: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  cancelText: { fontSize: 15 },
  createBtn: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  createText: { fontSize: 15 },
});
