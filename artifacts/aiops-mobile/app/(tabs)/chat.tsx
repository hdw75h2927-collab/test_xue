import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Clipboard,
  FlatList,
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
import { useDeviceId } from "@/hooks/useDeviceId";
import { usePlan } from "@/hooks/usePlan";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const SUGGESTIONS = [
  "Найди тренды AI в 2025 году",
  "Помоги создать сценарий автоматизации",
  "Составь план на неделю",
  "Проанализируй мой бизнес",
  "Напиши скрипт для Telegram-бота",
  "Что такое AIOps?",
];

const API_BASE = (() => {
  if (Platform.OS === "web") return "";
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  return domain ? `https://${domain}` : "";
})();

async function callGemini(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (e: string) => void,
) {
  try {
    const res = await fetch(`${API_BASE}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });

    if (!res.ok || !res.body) throw new Error("no stream");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) onChunk(data.content);
            if (data.done) { onDone(); return; }
          } catch {}
        }
      }
    }
    onDone();
  } catch {
    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
      });
      if (res.ok) {
        const data = await res.json();
        onChunk(data.reply ?? "Ошибка AI.");
      } else {
        onChunk("Не удалось подключиться к AI. Проверьте соединение.");
      }
    } catch {
      onError("Ошибка подключения к серверу.");
    }
    onDone();
  }
}

interface ThinkingDotsProps { color: string }
function ThinkingDots({ color }: ThinkingDotsProps) {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 400, useNativeDriver: true }),
        ])
      )
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);
  return (
    <View style={{ flexDirection: "row", gap: 4, paddingVertical: 6, paddingHorizontal: 4 }}>
      {dots.map((dot, i) => (
        <Animated.View key={i} style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color, opacity: dot }} />
      ))}
    </View>
  );
}

interface BubbleProps {
  message: Message;
  colors: any;
  onCopy: (text: string) => void;
  onRetry: (text: string) => void;
  isLast: boolean;
}

function MessageBubble({ message, colors, onCopy, onRetry, isLast }: BubbleProps) {
  const isUser = message.role === "user";
  const [showActions, setShowActions] = useState(false);

  return (
    <Pressable
      onLongPress={() => { setShowActions(!showActions); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
      style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}
    >
      {!isUser && (
        <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
          <Feather name="cpu" size={13} color={colors.primary} />
        </View>
      )}
      <View style={{ maxWidth: "78%", gap: 4 }}>
        <View style={[styles.bubble, isUser ? { backgroundColor: colors.primary } : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.bubbleText, { color: isUser ? colors.background : colors.foreground, fontFamily: "Inter_400Regular" }]}>
            {message.content}
          </Text>
          <Text style={[styles.bubbleTime, { color: isUser ? colors.background + "99" : colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            {new Date(message.timestamp).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
        {showActions && (
          <View style={[styles.actionsRow, isUser && { justifyContent: "flex-end" }]}>
            <Pressable onPress={() => { onCopy(message.content); setShowActions(false); }} style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="copy" size={12} color={colors.mutedForeground} />
              <Text style={[styles.actionText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Копировать</Text>
            </Pressable>
            {isUser && (
              <Pressable onPress={() => { onRetry(message.content); setShowActions(false); }} style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="refresh-cw" size={12} color={colors.primary} />
                <Text style={[styles.actionText, { color: colors.primary, fontFamily: "Inter_500Medium" }]}>Повторить</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const deviceId = useDeviceId();
  const { canSendAI, remainingToday, recordAIRequest, limits, plan } = usePlan();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [copied, setCopied] = useState(false);
  const streamRef = useRef("");

  const WELCOME: Message = {
    id: "welcome_v2",
    role: "assistant",
    content: "Привет! Я AIOps — твой AI-помощник на базе Gemini 2.5 Flash.\n\nАвтоматизирую рутину, ищу информацию в интернете в реальном времени, помогаю с бизнесом, анализирую данные и создаю сценарии под любую задачу.\n\nПросто напиши что нужно — и я сделаю это за тебя.",
    timestamp: new Date().toISOString(),
  };

  useEffect(() => {
    if (!deviceId) return;
    fetch(`${API_BASE}/api/sync/chat`, {
      headers: { "x-device-id": deviceId },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const msgs: Message[] = rows.map((r: any) => ({
            id: r.id,
            role: r.role as "user" | "assistant",
            content: r.content,
            timestamp: r.createdAt,
          }));
          setMessages(msgs);
          AsyncStorage.setItem("aiops_chat_v4", JSON.stringify(msgs));
        } else {
          AsyncStorage.getItem("aiops_chat_v4").then((data) => {
            if (data) {
              const parsed: Message[] = JSON.parse(data);
              // Upgrade old welcome message to new version
              const upgraded = parsed.map((m) =>
                m.id === "welcome"
                  ? { ...m, id: "welcome_v2", content: WELCOME.content }
                  : m
              );
              setMessages(upgraded);
            } else {
              setMessages([WELCOME]);
            }
          });
        }
      })
      .catch(() => {
        AsyncStorage.getItem("aiops_chat_v4").then((data) => {
          setMessages(data ? JSON.parse(data) : [WELCOME]);
        });
      });
  }, [deviceId]);

  const syncToDb = (msgs: Message[]) => {
    if (!deviceId) return;
    const toSync = msgs.slice(0, 2);
    fetch(`${API_BASE}/api/sync/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-device-id": deviceId },
      body: JSON.stringify({ messages: toSync.map((m) => ({ id: m.id, role: m.role, content: m.content })) }),
    }).catch(() => {});
  };

  const save = (msgs: Message[]) => {
    AsyncStorage.setItem("aiops_chat_v4", JSON.stringify(msgs));
    syncToDb(msgs);
  };

  const send = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || isTyping) return;

    if (!canSendAI) {
      const limitMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Достигнут дневной лимит ${limits.aiRequestsPerDay} запросов для плана Базовый.\n\nОформи Premium для безлимитных запросов — 990 ₽/мес, 7 дней бесплатно.`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [limitMsg, ...prev]);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = { id: Date.now().toString(), role: "user", content, timestamp: new Date().toISOString() };
    const withUser = [userMsg, ...messages];
    setMessages(withUser);
    save(withUser);
    setInput("");
    setIsTyping(true);
    setStreamingText("");
    streamRef.current = "";

    await recordAIRequest();

    const apiMessages = [...messages]
      .reverse()
      .concat([userMsg])
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content }));

    await callGemini(
      apiMessages,
      (chunk) => {
        streamRef.current += chunk;
        setStreamingText(streamRef.current);
      },
      () => {
        const reply = streamRef.current.trim();
        if (!reply) {
          fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: apiMessages }),
          })
            .then((r) => r.ok ? r.json() : Promise.reject("bad status"))
            .then((data) => {
              const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: data.reply || "Нет ответа.", timestamp: new Date().toISOString() };
              const final = [assistantMsg, userMsg, ...messages];
              setMessages(final);
              save(final);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            })
            .catch(() => {
              const errMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: "Ошибка соединения с AI. Попробуйте ещё раз.", timestamp: new Date().toISOString() };
              setMessages([errMsg, userMsg, ...messages]);
            })
            .finally(() => { setIsTyping(false); setStreamingText(""); streamRef.current = ""; });
          return;
        }
        const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: reply, timestamp: new Date().toISOString() };
        const final = [assistantMsg, userMsg, ...messages];
        setMessages(final);
        save(final);
        setIsTyping(false);
        setStreamingText("");
        streamRef.current = "";
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      (err) => {
        const errMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: err, timestamp: new Date().toISOString() };
        const final = [errMsg, userMsg, ...messages];
        setMessages(final);
        save(final);
        setIsTyping(false);
        setStreamingText("");
        streamRef.current = "";
      }
    );
  };

  const copyMsg = (text: string) => {
    Clipboard.setString(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearChat = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setMessages([WELCOME]);
    AsyncStorage.removeItem("aiops_chat_v4");
    if (deviceId) {
      fetch(`${API_BASE}/api/sync/chat`, {
        method: "DELETE",
        headers: { "x-device-id": deviceId },
      }).catch(() => {});
    }
  };

  const showSuggestions = messages.length <= 1;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior="padding" keyboardVerticalOffset={0}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.botAvatarLg, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "33" }]}>
            <Feather name="cpu" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps Ассистент</Text>
            <View style={styles.onlineRow}>
              <View style={[styles.onlineDot, { backgroundColor: isTyping ? colors.warning : colors.success }]} />
              <Text style={[styles.onlineText, { color: isTyping ? colors.warning : colors.success, fontFamily: "Inter_400Regular" }]}>
                {isTyping ? "Думает..." : "Gemini 2.5 • Онлайн"}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          {copied && (
            <View style={[styles.copiedBadge, { backgroundColor: colors.success + "22" }]}>
              <Text style={{ color: colors.success, fontSize: 11, fontFamily: "Inter_500Medium" }}>Скопировано</Text>
            </View>
          )}
          {plan === "free" && remainingToday !== Infinity && (
            <View style={[styles.limitBadge, { backgroundColor: remainingToday <= 5 ? colors.destructive + "22" : colors.card, borderColor: remainingToday <= 5 ? colors.destructive + "55" : colors.border }]}>
              <Text style={{ color: remainingToday <= 5 ? colors.destructive : colors.mutedForeground, fontSize: 11, fontFamily: "Inter_500Medium" }}>
                {remainingToday}/{limits.aiRequestsPerDay}
              </Text>
            </View>
          )}
          <TouchableOpacity onPress={clearChat} style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="trash-2" size={17} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item, index }) => (
          <MessageBubble
            message={item}
            colors={colors}
            onCopy={copyMsg}
            onRetry={send}
            isLast={index === 0}
          />
        )}
        inverted
        contentContainerStyle={{ padding: 14, paddingBottom: 8, gap: 10 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          isTyping ? (
            <View style={styles.bubbleRow}>
              <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
                <Feather name="cpu" size={13} color={colors.primary} />
              </View>
              <View style={[styles.bubble, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                {streamingText ? (
                  <Text style={[styles.bubbleText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>{streamingText}</Text>
                ) : (
                  <ThinkingDots color={colors.primary} />
                )}
              </View>
            </View>
          ) : null
        }
      />

      {/* Quick suggestions */}
      {showSuggestions && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6, gap: 8, alignItems: "center" }}
          style={{ flexGrow: 0, flexShrink: 0 }}
        >
          {SUGGESTIONS.map((s) => (
            <Pressable
              key={s}
              onPress={() => send(s)}
              style={[styles.suggestion, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.suggestionText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Free plan upgrade banner */}
      {!canSendAI && (
        <Pressable
          onPress={() => router.push("/subscription")}
          style={[styles.limitBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "44" }]}
        >
          <Feather name="lock" size={14} color={colors.destructive} />
          <Text style={[styles.limitBannerText, { color: colors.destructive, fontFamily: "Inter_500Medium" }]}>
            Лимит запросов исчерпан. Нажми для Premium
          </Text>
          <Feather name="chevron-right" size={14} color={colors.destructive} />
        </Pressable>
      )}

      {/* Input */}
      <View style={[styles.inputArea, { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: bottomPad + 8 }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={canSendAI ? "Напишите AI сообщение..." : "Лимит запросов на сегодня исчерпан"}
          placeholderTextColor={colors.mutedForeground}
          style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
          multiline
          maxLength={2000}
          onSubmitEditing={() => send()}
          editable={canSendAI}
        />
        <Pressable
          onPress={() => send()}
          disabled={!input.trim() || isTyping || !canSendAI}
          style={[styles.sendBtn, { backgroundColor: input.trim() && !isTyping && canSendAI ? colors.primary : colors.secondary }]}
        >
          {isTyping ? (
            <ActivityIndicator size="small" color={colors.mutedForeground} />
          ) : (
            <Feather name="send" size={18} color={input.trim() && canSendAI ? colors.background : colors.mutedForeground} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  botAvatarLg: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 16 },
  onlineRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3 },
  onlineText: { fontSize: 12 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  limitBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  copiedBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  bubbleRowUser: { justifyContent: "flex-end" },
  botAvatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  bubble: { padding: 11, borderRadius: 18, gap: 3 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  bubbleTime: { fontSize: 10, alignSelf: "flex-end" },
  actionsRow: { flexDirection: "row", gap: 6 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, borderWidth: 1 },
  actionText: { fontSize: 12 },
  suggestion: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
  suggestionText: { fontSize: 13 },
  limitBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 12, marginBottom: 8, padding: 10, borderRadius: 12, borderWidth: 1 },
  limitBannerText: { flex: 1, fontSize: 13 },
  inputArea: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 120 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", marginBottom: 2 },
});
