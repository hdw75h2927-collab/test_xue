import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { useAuth } from "@/hooks/useAuth";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setError("Заполните все поля");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    if (isLogin) {
      const { error: err } = await signIn(email.trim(), password);
      if (err) {
        setError(err);
      } else {
        router.replace("/(tabs)");
      }
    } else {
      const { error: err } = await signUp(email.trim(), password);
      if (err) {
        setError(err);
      } else {
        setSuccess("Аккаунт создан! Проверьте email для подтверждения, затем войдите.");
        setIsLogin(true);
        setPassword("");
      }
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoBlock}>
          <View style={[styles.logoIcon, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
            <Feather name="cpu" size={40} color={colors.primary} />
          </View>
          <Text style={[styles.logoTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>AIOps</Text>
          <Text style={[styles.logoSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Автоматизируй всё с AI
          </Text>
        </View>

        {/* Card */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Tab switcher */}
          <View style={[styles.tabRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Pressable
              onPress={() => { setIsLogin(true); setError(""); setSuccess(""); }}
              style={[styles.tab, isLogin && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.tabText, { color: isLogin ? colors.background : colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
                Войти
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { setIsLogin(false); setError(""); setSuccess(""); }}
              style={[styles.tab, !isLogin && { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.tabText, { color: !isLogin ? "#fff" : colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
                Регистрация
              </Text>
            </Pressable>
          </View>

          {/* Email */}
          <View style={styles.fieldBlock}>
            <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Email</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: error && !email ? colors.destructive : colors.border }]}>
              <Feather name="mail" size={16} color={colors.mutedForeground} style={{ marginLeft: 12 }} />
              <TextInput
                value={email}
                onChangeText={(t) => { setEmail(t); setError(""); }}
                placeholder="you@example.com"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldBlock}>
            <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Пароль</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: error && !password ? colors.destructive : colors.border }]}>
              <Feather name="lock" size={16} color={colors.mutedForeground} style={{ marginLeft: 12 }} />
              <TextInput
                value={password}
                onChangeText={(t) => { setPassword(t); setError(""); }}
                placeholder={isLogin ? "Введите пароль" : "Минимум 6 символов"}
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} style={{ paddingHorizontal: 12 }}>
                <Feather name={showPassword ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
              </Pressable>
            </View>
          </View>

          {/* Error / Success */}
          {!!error && (
            <View style={[styles.alert, { backgroundColor: colors.destructive + "22", borderColor: colors.destructive + "44" }]}>
              <Feather name="alert-circle" size={14} color={colors.destructive} />
              <Text style={[styles.alertText, { color: colors.destructive, fontFamily: "Inter_400Regular" }]}>{error}</Text>
            </View>
          )}
          {!!success && (
            <View style={[styles.alert, { backgroundColor: colors.success + "22", borderColor: colors.success + "44" }]}>
              <Feather name="check-circle" size={14} color={colors.success} />
              <Text style={[styles.alertText, { color: colors.success, fontFamily: "Inter_400Regular" }]}>{success}</Text>
            </View>
          )}

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            style={[styles.submitBtn, { backgroundColor: isLogin ? colors.primary : colors.accent }]}
          >
            {loading ? (
              <ActivityIndicator color={colors.background} size="small" />
            ) : (
              <>
                <Feather name={isLogin ? "log-in" : "user-plus"} size={18} color={colors.background} />
                <Text style={[styles.submitText, { color: colors.background, fontFamily: "Inter_700Bold" }]}>
                  {isLogin ? "Войти" : "Создать аккаунт"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <Text style={[styles.footer, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Регистрируясь, вы соглашаетесь с условиями использования
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 20, justifyContent: "center", gap: 24 },
  logoBlock: { alignItems: "center", gap: 12 },
  logoIcon: { width: 80, height: 80, borderRadius: 24, borderWidth: 2, justifyContent: "center", alignItems: "center" },
  logoTitle: { fontSize: 36, letterSpacing: -1 },
  logoSub: { fontSize: 15 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  tabRow: { flexDirection: "row", borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabText: { fontSize: 14 },
  fieldBlock: { gap: 6 },
  label: { fontSize: 13, marginLeft: 2 },
  inputWrap: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 12, height: 50 },
  input: { flex: 1, fontSize: 15, paddingHorizontal: 12 },
  alert: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  alertText: { flex: 1, fontSize: 13, lineHeight: 18 },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 52, borderRadius: 14, marginTop: 4 },
  submitText: { fontSize: 16 },
  footer: { textAlign: "center", fontSize: 12, lineHeight: 18 },
});
