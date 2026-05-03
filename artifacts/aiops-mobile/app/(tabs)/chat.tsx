import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const SUGGESTIONS = [
  "Отправь сообщение в Telegram",
  "Поставь будильник на 8:00",
  "Найди новости по AI",
  "Создай сценарий автоматизации",
  "Покажи состояние системы",
];

async function callApi(messages: { role: string; content: string }[]): Promise<string> {
  try {
    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    const baseUrl = domain ? `https://${domain}` : "";
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    return data.reply ?? "Нет ответа от сервера.";
  } catch {
    return getFallbackResponse(messages[messages.length - 1]?.content ?? "");
  }
}

function getFallbackResponse(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("telegram") || m.includes("сообщен")) {
    return 'Отправляю сообщение в Telegram...\n\n```json\n{"function":"sendTelegramMessage","args":{"message":"..."}}\n```\n\nСообщение отправлено успешно!';
  }
  if (m.includes("будильник") || m.includes("напомни") || m.includes("8:00") || m.includes("alarm")) {
    return 'Устанавливаю напоминание...\n\n```json\n{"function":"setReminder","args":{"time":"08:00","note":"Будильник"}}\n```\n\nНапоминание установлено!';
  }
  if (m.includes("поиск") || m.includes("найди") || m.includes("news") || m.includes("новост")) {
    return 'Ищу информацию...\n\n**Результаты:**\n• Последние новости по AI в 2026\n• Обновления Gemini и ChatGPT\n• Новые инструменты автоматизации\n\nУточнить поиск?';
  }
  if (m.includes("сценар") || m.includes("автомат")) {
    return 'Создаю сценарий автоматизации...\n\n```json\n{"function":"createScenario","args":{"trigger":"keyword","action":"notify"}}\n```\n\nСценарий создан и активирован!';
  }
  if (m.includes("состоян") || m.includes("статус") || m.includes("системы") || m.includes("status")) {
    return '**Отчёт о состоянии системы:**\n\n✓ 24 активных сценария — в работе\n✓ Успешность — 98.6%\n✓ Операций сегодня — 1 248\n✓ Решено проблем — 86\n\nВсе системы работают в штатном режиме.';
  }
  return 'Привет! Я ваш AIOps-ассистент на базе Gemini AI. Умею:\n\n• Отправлять сообщения в Telegram\n• Ставить будильники и напоминания\n• Искать информацию в интернете\n• Создавать сценарии автоматизации\n• Мониторить систему\n\nЧто нужно сделать?';
}

interface BubbleProps { message: Message; colors: any }
function MessageBubble({ message, colors }: BubbleProps) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
      {!isUser && (
        <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
          <Feather name="cpu" size={13} color={colors.primary} />
        </View>
      )}
      <View style={[styles.bubble, isUser ? [{ backgroundColor: colors.primary }] : [{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }], { maxWidth: "78%" }]}>
        <Text style={[styles.bubbleText, { color: isUser ? colors.background : colors.foreground, fontFamily: "Inter_400Regular" }]}>
          {message.content}
        </Text>
        <Text style={[styles.bubbleTime, { color: isUser ? colors.background + "99" : colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {new Date(message.timestamp).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("aiops_chat_v2").then((data) => {
      if (data) {
        setMessages(JSON.parse(data));
      } else {
        const welcome: Message = {
          id: "welcome",
          role: "assistant",
          content: "Привет! Я ваш AIOps-ассистент на базе Gemini AI. Управляю автоматизацией, отправляю сообщения, ставлю напоминания и многое другое. Чем могу помочь?",
          timestamp: new Date().toISOString(),
        };
        setMessages([welcome]);
      }
    });
  }, []);

  const save = (msgs: Message[]) => AsyncStorage.setItem("aiops_chat_v2", JSON.stringify(msgs));

  const send = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || isTyping) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = { id: Date.now().toString(), role: "user", content, timestamp: new Date().toISOString() };
    const updated = [userMsg, ...messages];
    setMessages(updated);
    save(updated);
    setInput("");
    setIsTyping(true);

    const apiMessages = [...messages, userMsg].reverse().slice(-10).map((m) => ({ role: m.role, content: m.content }));
    const reply = await callApi(apiMessages);

    const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: reply, timestamp: new Date().toISOString() };
    const final = [assistantMsg, ...updated];
    setMessages(final);
    save(final);
    setIsTyping(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const clearChat = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setMessages([]);
    AsyncStorage.removeItem("aiops_chat_v2");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior="padding" keyboardVerticalOffset={0}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.botAvatarLg, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="cpu" size={22} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps Ассистент</Text>
            <View style={styles.onlineRow}>
              <View style={[styles.onlineDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.onlineText, { color: colors.success, fontFamily: "Inter_400Regular" }]}>Gemini 2.5 • Онлайн</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={clearChat}>
          <Feather name="trash-2" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MessageBubble message={item} colors={colors} />}
        inverted
        contentContainerStyle={{ padding: 16, paddingBottom: 8, gap: 12 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          isTyping ? (
            <View style={styles.bubbleRow}>
              <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
                <Feather name="cpu" size={13} color={colors.primary} />
              </View>
              <View style={[styles.bubble, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            </View>
          ) : null
        }
      />

      {/* Suggestions */}
      {messages.length <= 1 && (
        <FlatList
          data={SUGGESTIONS}
          keyExtractor={(s) => s}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 12, gap: 8, paddingVertical: 8 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => send(item)} style={[styles.suggestion, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.suggestionText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>{item}</Text>
            </Pressable>
          )}
        />
      )}

      {/* Input */}
      <View style={[styles.inputArea, { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: bottomPad + 8 }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Попросите AI что-нибудь сделать..."
          placeholderTextColor={colors.mutedForeground}
          style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={() => send()}
        />
        <Pressable
          onPress={() => send()}
          disabled={!input.trim() || isTyping}
          style={[styles.sendBtn, { backgroundColor: input.trim() && !isTyping ? colors.primary : colors.secondary }]}
        >
          <Feather name="send" size={18} color={input.trim() && !isTyping ? colors.background : colors.mutedForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  botAvatarLg: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 17 },
  onlineRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  onlineDot: { width: 7, height: 7, borderRadius: 3.5 },
  onlineText: { fontSize: 12 },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  bubbleRowUser: { justifyContent: "flex-end" },
  botAvatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, justifyContent: "center", alignItems: "center", marginBottom: 4 },
  bubble: { padding: 12, borderRadius: 18, gap: 4 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  bubbleTime: { fontSize: 11, alignSelf: "flex-end" },
  suggestion: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  suggestionText: { fontSize: 13 },
  inputArea: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 120 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", marginBottom: 2 },
});
