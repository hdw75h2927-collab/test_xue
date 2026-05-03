import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import * as FileSystem from "expo-file-system";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { useAuth } from "@/hooks/useAuth";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  isVoice?: boolean;
}

interface ChatAction {
  type: "SCENARIO" | "TELEGRAM" | "EMAIL" | "REMINDER";
  data: Record<string, string>;
}

const SUGGESTIONS = [
  "Найди тренды AI в 2025 году",
  "Создай сценарий: утренний дайджест в Telegram",
  "Отправь в Telegram: Привет от AIOps!",
  "Составь план на неделю",
  "Напиши email: краткий отчёт по итогам недели",
  "Что такое AIOps?",
];

const API_BASE = (() => {
  if (Platform.OS === "web") return "";
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  return domain ? `https://${domain}` : "";
})();

async function callGemini(
  messages: { role: string; content: string }[],
  token: string | undefined,
  onChunk: (text: string) => void,
  onDone: (actions?: ChatAction[]) => void,
  onError: (e: string) => void,
) {
  const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    const res = await fetch(`${API_BASE}/api/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ messages }),
    });

    if (!res.ok || !res.body) throw new Error("no stream");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalActions: ChatAction[] = [];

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
            if (data.actions) finalActions = data.actions;
            if (data.done) { onDone(finalActions); return; }
          } catch {}
        }
      }
    }
    onDone(finalActions);
  } catch {
    try {
      const authHeaders2: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders2 },
        body: JSON.stringify({ messages }),
      });
      if (res.ok) {
        const data = await res.json();
        onChunk(data.reply ?? "Ошибка AI.");
        onDone(data.actions || []);
      } else {
        onChunk("Не удалось подключиться к AI. Проверьте соединение.");
        onDone();
      }
    } catch {
      onError("Ошибка подключения к серверу.");
    }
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
          {message.isVoice && isUser && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 }}>
              <Feather name="mic" size={11} color={colors.background + "CC"} />
              <Text style={{ color: colors.background + "AA", fontSize: 10, fontFamily: "Inter_500Medium" }}>Голосовое</Text>
            </View>
          )}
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
  const { session } = useAuth();
  const token = session?.access_token;

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [copied, setCopied] = useState(false);
  const streamRef = useRef("");

  // Voice state
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const voicePulse = useRef(new Animated.Value(1)).current;

  // Secret key modal for collecting Chat ID
  const [secretModal, setSecretModal] = useState<{ secret_key: string; contact_name: string } | null>(null);
  const [secretInput, setSecretInput] = useState("");
  const [secretSubmitting, setSecretSubmitting] = useState(false);

  const WELCOME: Message = {
    id: "welcome_v4",
    role: "assistant",
    content: "Привет! Я AIOps — твой AI-помощник на базе Gemini 2.5 Flash.\n\nАвтоматизирую рутину, ищу информацию в реальном времени, отправляю сообщения в Telegram, создаю сценарии автоматизации и многое другое.\n\n🎤 Нажми микрофон для голосового ввода\n⚡ Попробуй: «Создай сценарий...» или «Отправь в Telegram...»",
    timestamp: new Date().toISOString(),
  };

  useEffect(() => {
    if (!deviceId) return;
    fetch(`${API_BASE}/api/sync/chat`, { headers: { "x-device-id": deviceId } })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          const msgs: Message[] = rows.map((r: any) => ({ id: r.id, role: r.role as "user" | "assistant", content: r.content, timestamp: r.createdAt }));
          setMessages(msgs);
          AsyncStorage.setItem("aiops_chat_v5", JSON.stringify(msgs));
        } else {
          AsyncStorage.getItem("aiops_chat_v5").then((data) => {
            setMessages(data ? JSON.parse(data) : [WELCOME]);
          });
        }
      })
      .catch(() => {
        AsyncStorage.getItem("aiops_chat_v5").then((data) => {
          setMessages(data ? JSON.parse(data) : [WELCOME]);
        });
      });
  }, [deviceId]);

  const syncToDb = (msgs: Message[]) => {
    if (!deviceId) return;
    fetch(`${API_BASE}/api/sync/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-device-id": deviceId },
      body: JSON.stringify({ messages: msgs.slice(0, 2).map((m) => ({ id: m.id, role: m.role, content: m.content })) }),
    }).catch(() => {});
  };

  const save = (msgs: Message[]) => {
    AsyncStorage.setItem("aiops_chat_v5", JSON.stringify(msgs));
    syncToDb(msgs);
  };

  // Telegram contacts (local AsyncStorage)
  const saveContact = async (name: string, chatId: string) => {
    try {
      const contacts = JSON.parse(await AsyncStorage.getItem("aiops_telegram_contacts") || "{}");
      contacts[name.toLowerCase()] = chatId;
      await AsyncStorage.setItem("aiops_telegram_contacts", JSON.stringify(contacts));
      
      // Also sync to server if authorized
      if (token) {
        fetch(`${API_BASE}/api/telegram/contacts`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name, chat_id: chatId }),
        }).catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  };

  const getContactChatId = async (name: string): Promise<string | null> => {
    try {
      const contacts = JSON.parse(await AsyncStorage.getItem("aiops_telegram_contacts") || "{}");
      return contacts[name.toLowerCase()] || null;
    } catch {
      return null;
    }
  };

  // Handle AI actions (create scenario, send telegram, etc.)
  const handleActions = async (actions: ChatAction[], replyText: string) => {
    if (!actions || actions.length === 0) return;

    for (const action of actions) {
      if (action.type === "SCENARIO") {
        const { name, trigger, action: act } = action.data;
        Alert.alert(
          "⚡ Создать сценарий?",
          `AI предлагает создать автоматизацию:\n\n📋 ${name}\n🔔 Триггер: ${trigger || "по запросу"}\n⚙️ Действие: ${act || "выполнить"}`,
          [
            { text: "Отмена", style: "cancel" },
            {
              text: "Создать",
              onPress: async () => {
                try {
                  const authH = token ? { Authorization: `Bearer ${token}` } : {};
                  await fetch(`${API_BASE}/api/sync/scenarios`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-device-id": deviceId || "", ...authH },
                    body: JSON.stringify({
                      name: name || "Новый сценарий",
                      description: `${trigger || ""} → ${act || ""}`,
                      trigger: trigger || "manual",
                      action: act || "notify",
                      isActive: true,
                    }),
                  });
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  Alert.alert("✅ Готово!", `Сценарий «${name}» создан.\nОткрой вкладку Сценарии для управления.`);
                } catch {
                  Alert.alert("Ошибка", "Не удалось создать сценарий");
                }
              },
            },
          ]
        );
      } else if (action.type === "TELEGRAM") {
        const { text, to } = action.data;
        // If recipient specified but not default chat
        if (to && to.trim()) {
          const chatId = await getContactChatId(to);
          if (!chatId) {
            // Ask user for Chat ID
            Alert.alert(
              `📨 Chat ID для ${to}?`,
              `AI хочет отправить сообщение контакту «${to}», но я не знаю его Chat ID.\n\nКак получить Chat ID смотри в Командном Центре.`,
              [
                { text: "Отмена", style: "cancel" },
                {
                  text: "Ввести Chat ID",
                  onPress: () => {
                    Alert.prompt(
                      "Chat ID",
                      `Введи Chat ID для контакта «${to}»:\n(Например: -1001234567890 или @username)`,
                      [
                        { text: "Отмена", style: "cancel" },
                        {
                          text: "Сохранить",
                          onPress: async (cid) => {
                            if (cid?.trim()) {
                              const saved = await saveContact(to, cid);
                              if (saved) {
                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                                Alert.alert("✅ Сохранено!", `Chat ID для ${to} сохранён на сервере.\nТеперь можно отправлять сообщения без повторного ввода.`);
                              } else {
                                Alert.alert("❌ Ошибка", "Не удалось сохранить контакт");
                              }
                            }
                          },
                        },
                      ]
                    );
                  },
                },
              ]
            );
            continue;
          }
          // Send to saved contact (via server, which will look up the contact)
          try {
            const authH = token ? { Authorization: `Bearer ${token}` } : {};
            const res = await fetch(`${API_BASE}/api/integrations/telegram/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json", ...authH },
              body: JSON.stringify({ text, chat_id: chatId }),
            });
            const result = await res.json() as any;
            if (result.ok) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert("✅ Отправлено!", `Сообщение отправлено контакту ${to}`);
            } else {
              Alert.alert("❌ Ошибка", result.error || "Не удалось отправить");
            }
          } catch {
            Alert.alert("❌ Ошибка", "Нет соединения");
          }
        }
      }
    }
  };

  const send = async (text?: string, isVoice = false) => {
    const content = (text || input).trim();
    if (!content || isTyping) return;

    if (!canSendAI) {
      const limitMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Достигнут дневной лимит ${limits.aiRequestsPerDay} запросов для плана Базовый.\n\nОформи Premium для безлимитных запросов — 990 ₽/мес.`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [limitMsg, ...prev]);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const userMsg: Message = { id: Date.now().toString(), role: "user", content, timestamp: new Date().toISOString(), isVoice };
    const withUser = [userMsg, ...messages];
    setMessages(withUser);
    save(withUser);
    setInput("");
    setIsTyping(true);
    setStreamingText("");
    streamRef.current = "";
    await recordAIRequest();

    const apiMessages = [...messages].reverse().concat([userMsg]).slice(-20).map((m) => ({ role: m.role, content: m.content }));

    await callGemini(
      apiMessages,
      token,
      (chunk) => {
        streamRef.current += chunk;
        setStreamingText(streamRef.current);
      },
      async (actions) => {
        const reply = streamRef.current.trim();
        if (!reply) {
          const errMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: "Нет ответа от AI. Попробуйте ещё раз.", timestamp: new Date().toISOString() };
          const final = [errMsg, userMsg, ...messages];
          setMessages(final);
          save(final);
          setIsTyping(false);
          setStreamingText("");
          streamRef.current = "";
          return;
        }

        // Check for secret key in reply (for collecting Chat ID)
        const secretMatch = reply.match(/\[SECRET:([a-f0-9\-]+)\]/);
        if (secretMatch) {
          const secretKey = secretMatch[1];
          // Extract contact name from the reply
          const contactMatch = reply.match(/Контакт «([^»]+)»/);
          const contactName = contactMatch ? contactMatch[1] : "Unknown";
          
          setSecretModal({ secret_key: secretKey, contact_name: contactName });
          setSecretInput("");
          
          // Still show the message in chat
          const cleanReply = reply.replace(/\[SECRET:[a-f0-9\-]+\]/, "").trim();
          const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: cleanReply || reply, timestamp: new Date().toISOString() };
          const final = [assistantMsg, userMsg, ...messages];
          setMessages(final);
          save(final);
          setIsTyping(false);
          setStreamingText("");
          streamRef.current = "";
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
        if (actions && actions.length > 0) await handleActions(actions, reply);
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

  // ── Voice recording ──────────────────────────────────────────
  const startVoicePulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(voicePulse, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        Animated.timing(voicePulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopVoicePulse = () => {
    voicePulse.stopAnimation();
    voicePulse.setValue(1);
  };

  const startRecording = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Голосовой ввод", "Запись доступна только на Android. На веб используй текстовый ввод.");
      return;
    }
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Нет доступа", "Разреши доступ к микрофону в настройках телефона.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setIsRecording(true);
      startVoicePulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e) {
      Alert.alert("Ошибка", "Не удалось начать запись.");
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    try {
      setIsRecording(false);
      stopVoicePulse();
      setIsProcessingVoice(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (!uri) { setIsProcessingVoice(false); return; }

      // Read audio as base64 using expo-file-system (works on native Android)
      let base64: string;
      try {
        if (Platform.OS === "web") {
          const resp = await fetch(uri);
          const blob = await resp.blob();
          base64 = await new Promise<string>((res, rej) => {
            const r = new FileReader();
            r.onloadend = () => res((r.result as string).split(",")[1]);
            r.onerror = rej;
            r.readAsDataURL(blob);
          });
        } else {
          base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        }
      } catch {
        setIsProcessingVoice(false);
        Alert.alert("Ошибка", "Не удалось прочитать аудиофайл.");
        return;
      }

      try {
        const authH = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(`${API_BASE}/api/chat/voice`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authH },
          body: JSON.stringify({ audio: base64, mimeType: "audio/m4a" }),
        });
        if (res.ok) {
          const data = await res.json();
          setIsProcessingVoice(false);
          if (data.reply) {
            await send(data.reply, false);
            Speech.speak(data.reply.slice(0, 400), { language: "ru-RU", rate: 1.1 });
          }
        } else {
          setIsProcessingVoice(false);
          Alert.alert("Ошибка", "Не удалось обработать голосовое сообщение.");
        }
      } catch {
        setIsProcessingVoice(false);
        Alert.alert("Ошибка", "Нет соединения с сервером.");
      }
    } catch {
      setIsRecording(false);
      setIsProcessingVoice(false);
      stopVoicePulse();
      Alert.alert("Ошибка", "Не удалось остановить запись.");
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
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
    AsyncStorage.removeItem("aiops_chat_v5");
    if (deviceId) {
      fetch(`${API_BASE}/api/sync/chat`, { method: "DELETE", headers: { "x-device-id": deviceId } }).catch(() => {});
    }
  };

  const showSuggestions = messages.length <= 1;

  const submitSecret = async () => {
    if (!secretModal || !secretInput.trim()) {
      Alert.alert("Ошибка", "Введи Chat ID");
      return;
    }

    setSecretSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/telegram/secret/${secretModal.secret_key}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: secretInput.trim() }),
      });
      
      if (res.ok) {
        await saveContact(secretModal.contact_name, secretInput.trim());
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("✅ Сохранено!", `Chat ID для ${secretModal.contact_name} сохранён.\nПопробуй отправить сообщение ещё раз!`);
        setSecretModal(null);
        setSecretInput("");
      } else {
        const err = await res.json();
        Alert.alert("Ошибка", err.error || "Не удалось сохранить Chat ID");
      }
    } catch {
      Alert.alert("Ошибка", "Нет соединения с сервером");
    }
    setSecretSubmitting(false);
  };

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
              <View style={[styles.onlineDot, { backgroundColor: isTyping ? colors.warning : isRecording ? "#FF4757" : colors.success }]} />
              <Text style={[styles.onlineText, { color: isTyping ? colors.warning : isRecording ? "#FF4757" : colors.success, fontFamily: "Inter_400Regular" }]}>
                {isTyping ? "Думает..." : isRecording ? "Запись..." : isProcessingVoice ? "Обработка..." : "Gemini 2.5 • Онлайн"}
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
            onRetry={(t) => send(t)}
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

      {/* Limit banner */}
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

      {/* Input area */}
      <View style={[styles.inputArea, { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: bottomPad + 8 }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={canSendAI ? "Напишите AI сообщение..." : "Лимит запросов исчерпан"}
          placeholderTextColor={colors.mutedForeground}
          style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
          multiline
          maxLength={2000}
          onSubmitEditing={() => send()}
          editable={canSendAI && !isRecording}
        />

        {/* Voice button */}
        {canSendAI && !isTyping && (
          <Animated.View style={{ transform: [{ scale: voicePulse }] }}>
            <Pressable
              onPress={toggleRecording}
              disabled={isProcessingVoice}
              style={[
                styles.voiceBtn,
                {
                  backgroundColor: isRecording ? "#FF4757" : isProcessingVoice ? colors.secondary : colors.card,
                  borderColor: isRecording ? "#FF4757" : colors.border,
                },
              ]}
            >
              {isProcessingVoice ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Feather name={isRecording ? "square" : "mic"} size={18} color={isRecording ? "#fff" : colors.mutedForeground} />
              )}
            </Pressable>
          </Animated.View>
        )}

        {/* Send button */}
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

      {/* Secret Modal for Chat ID input */}
      {secretModal && (
        <View style={styles.secretOverlay}>
          <Pressable style={styles.secretBackdrop} onPress={() => secretModal && !secretSubmitting && setSecretModal(null)} />
          <View style={[styles.secretModal, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.secretTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              📨 Добавить контакт «{secretModal.contact_name}»
            </Text>
            <Text style={[styles.secretDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              Введи Chat ID контакта. Как его получить смотри в Командном Центре.
            </Text>
            <TextInput
              value={secretInput}
              onChangeText={setSecretInput}
              placeholder="Например: -1001234567890 или 123456789"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.secretInput, { backgroundColor: colors.background, color: colors.foreground, borderColor: colors.border, fontFamily: "Inter_400Regular" }]}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!secretSubmitting}
            />
            <View style={styles.secretButtons}>
              <Pressable
                onPress={() => setSecretModal(null)}
                disabled={secretSubmitting}
                style={[styles.secretCancel, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_500Medium" }}>Отмена</Text>
              </Pressable>
              <Pressable
                onPress={submitSecret}
                disabled={!secretInput.trim() || secretSubmitting}
                style={[styles.secretSubmit, { backgroundColor: secretInput.trim() && !secretSubmitting ? colors.primary : colors.secondary }]}
              >
                {secretSubmitting ? (
                  <ActivityIndicator size="small" color={colors.background} />
                ) : (
                  <Text style={{ color: colors.background, fontFamily: "Inter_700Bold", fontSize: 15 }}>Run</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      )}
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
  voiceBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", borderWidth: 1, marginBottom: 2 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", marginBottom: 2 },
  secretOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: "center", alignItems: "center", zIndex: 999 },
  secretBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#00000066" },
  secretModal: { borderRadius: 20, borderWidth: 1, padding: 24, width: "85%", gap: 12 },
  secretTitle: { fontSize: 17 },
  secretDesc: { fontSize: 13, lineHeight: 18 },
  secretInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  secretButtons: { flexDirection: "row", gap: 10, marginTop: 8 },
  secretCancel: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  secretSubmit: { flex: 1.5, paddingVertical: 12, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
