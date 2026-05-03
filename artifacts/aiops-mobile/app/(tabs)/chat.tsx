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
  timestamp: Date;
  functionCall?: { name: string; args: Record<string, unknown> };
}

const SUGGESTIONS = [
  "Send a Telegram message",
  "Set an alarm for 8am",
  "Search the web for AI news",
  "Create a new scenario",
  "Show system status",
];

const MOCK_RESPONSES: Record<string, string> = {
  default: "I understand your request. Let me process that for you and execute the appropriate action.",
  telegram: '{"function_call":{"name":"sendTelegramMessage","arguments":{"chat_id":12345,"message":"Hello!"}}}',
  alarm: '{"function_call":{"name":"setReminder","arguments":{"time":"08:00","note":"Wake up"}}}',
  search: '{"function_call":{"name":"performWebSearch","arguments":{"query":"AI news today"}}}',
  scenario: '{"function_call":{"name":"createScenario","arguments":{"name":"Auto Task","trigger":"keyword detected","action":"send notification"}}}',
  status: "System status: All 24 agents online. Success rate 98.6%. No critical issues detected. Operations running smoothly.",
};

function getResponse(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes("telegram")) return "I'll send that Telegram message right away.\n\n```json\n{\"function_call\":{\"name\":\"sendTelegramMessage\",\"arguments\":{\"message\":\"" + msg.substring(0, 30) + "...\"}}}\n```\n\nMessage sent successfully!";
  if (lower.includes("alarm") || lower.includes("reminder")) return "Setting your alarm now.\n\n```json\n{\"function_call\":{\"name\":\"setReminder\",\"arguments\":{\"time\":\"08:00\",\"note\":\"Reminder set\"}}}\n```\n\nReminder scheduled!";
  if (lower.includes("search")) return "Searching the web for you...\n\n**Results found:**\n• Latest AI breakthroughs in 2026\n• OpenAI, Google Gemini updates\n• New automation tools released\n\nShall I provide more details on any of these?";
  if (lower.includes("scenario")) return "Creating your automation scenario.\n\n```json\n{\"function_call\":{\"name\":\"createScenario\",\"arguments\":{\"trigger\":\"keyword\",\"action\":\"notify\"}}}\n```\n\nScenario created and enabled!";
  if (lower.includes("status")) return "**System Health Report:**\n\n✓ 24 Active Agents — Online\n✓ Success Rate — 98.6%\n✓ Operations today — 1,248\n✓ Issues resolved — 86\n\nAll systems operating normally.";
  return "I'm your AIOps assistant powered by Gemini AI. I can help you:\n\n• Send Telegram messages\n• Set alarms & reminders\n• Search the web\n• Create automation scenarios\n• Monitor system health\n\nWhat would you like me to do?";
}

interface MessageBubbleProps {
  message: Message;
  colors: any;
}

function MessageBubble({ message, colors }: MessageBubbleProps) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
      {!isUser && (
        <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
          <Feather name="cpu" size={14} color={colors.primary} />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.bubbleUser, { backgroundColor: colors.primary }]
            : [styles.bubbleBot, { backgroundColor: colors.card, borderColor: colors.border }],
          { maxWidth: "78%" },
        ]}
      >
        <Text
          style={[
            styles.bubbleText,
            { color: isUser ? colors.background : colors.foreground, fontFamily: "Inter_400Regular" },
          ]}
        >
          {message.content}
        </Text>
        <Text style={[styles.bubbleTime, { color: isUser ? colors.background + "99" : colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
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
    AsyncStorage.getItem("aiops_chat").then((data) => {
      if (data) {
        const parsed = JSON.parse(data);
        setMessages(parsed);
      } else {
        const welcome: Message = {
          id: "welcome",
          role: "assistant",
          content: "Hello! I'm your AIOps assistant powered by Gemini AI. I can automate tasks, send messages, set reminders, and more. What can I help you with?",
          timestamp: new Date(),
        };
        setMessages([welcome]);
      }
    });
  }, []);

  const save = (msgs: Message[]) => {
    AsyncStorage.setItem("aiops_chat", JSON.stringify(msgs));
  };

  const send = (text?: string) => {
    const content = (text || input).trim();
    if (!content) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    const updated = [userMsg, ...messages];
    setMessages(updated);
    save(updated);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const response = getResponse(content);
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
        timestamp: new Date(),
      };
      const final = [assistantMsg, ...updated];
      setMessages(final);
      save(final);
      setIsTyping(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 1200 + Math.random() * 800);
  };

  const clearChat = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setMessages([]);
    AsyncStorage.removeItem("aiops_chat");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, paddingHorizontal: 16, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.botAvatarLg, { backgroundColor: colors.primary + "22" }]}>
            <Feather name="cpu" size={22} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps Assistant</Text>
            <View style={styles.onlineRow}>
              <View style={[styles.onlineDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.onlineText, { color: colors.success, fontFamily: "Inter_400Regular" }]}>Gemini 2.5 • Online</Text>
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
            <View style={[styles.bubbleRow]}>
              <View style={[styles.botAvatar, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
                <Feather name="cpu" size={14} color={colors.primary} />
              </View>
              <View style={[styles.bubble, styles.bubbleBot, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
          placeholder="Ask AI to do something..."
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
          style={[styles.sendBtn, { backgroundColor: input.trim() ? colors.primary : colors.secondary }]}
        >
          <Feather name="send" size={18} color={input.trim() ? colors.background : colors.mutedForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth },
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
  bubbleUser: { borderBottomRightRadius: 4 },
  bubbleBot: { borderWidth: 1, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  bubbleTime: { fontSize: 11, alignSelf: "flex-end" },
  suggestion: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  suggestionText: { fontSize: 13 },
  inputArea: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 120 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", marginBottom: 2 },
});
