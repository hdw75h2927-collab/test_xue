import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const API_BASE = Platform.OS === "web"
  ? ""
  : process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : "";

const SESSION_KEY = "aiops_session_v1";

interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  stored_at: number;
}

interface User {
  id: string;
  email: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null, user: null, loading: true,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session from storage on mount
  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY).then(async (raw) => {
      if (raw) {
        try {
          const saved: Session & { user?: User } = JSON.parse(raw);
          const now = Date.now() / 1000;
          const expiresAt = (saved.stored_at / 1000) + saved.expires_in - 60;

          if (now < expiresAt) {
            // Session still valid
            setSession(saved);
            setUser((saved as any).user ?? null);
          } else if (saved.refresh_token) {
            // Try to refresh
            const refreshed = await refreshSession(saved.refresh_token);
            if (refreshed) {
              setSession(refreshed.session);
              setUser(refreshed.user);
            }
          }
        } catch {}
      }
      setLoading(false);
    });
  }, []);

  async function refreshSession(refresh_token: string): Promise<{ session: Session; user: User } | null> {
    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const sess: Session = { ...data.session, stored_at: Date.now() };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...sess, user: data.user }));
      return { session: sess, user: data.user };
    } catch {
      return null;
    }
  }

  const signUp = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Ошибка регистрации" };
      // If email confirmation is OFF — session is returned, auto-login
      if (!data.requiresConfirmation && data.session?.access_token) {
        const sess: Session = { ...data.session, stored_at: Date.now() };
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...sess, user: data.user }));
        setSession(sess);
        setUser(data.user);
      }
      return { error: null };
    } catch {
      return { error: "Ошибка соединения с сервером" };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Неверный email или пароль" };
      const sess: Session = { ...data.session, stored_at: Date.now() };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ ...sess, user: data.user }));
      setSession(sess);
      setUser(data.user);
      return { error: null };
    } catch {
      return { error: "Ошибка соединения с сервером" };
    }
  };

  const signOut = async () => {
    if (session?.access_token) {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${session.access_token}` },
        });
      } catch {}
    }
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
