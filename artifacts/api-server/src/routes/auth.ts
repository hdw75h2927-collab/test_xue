import { Router } from "express";

const authRouter = Router();

const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";

// SUPABASE_URL may be a postgres:// URI — extract project ID and build REST base URL
function getSupabaseRestUrl(): string {
  const raw = process.env.SUPABASE_URL || "";
  if (raw.startsWith("https://")) return raw.replace(/\/$/, "");
  // postgres://...@db.<PROJECT_ID>.supabase.co:5432/postgres
  const match = raw.match(/@db\.([^.]+)\.supabase\.co/);
  if (match) return `https://${match[1]}.supabase.co`;
  // pooler URI with user postgres.<PROJECT_ID>
  const poolerMatch = raw.match(/\/\/postgres\.([^:@]+)[@:]/);
  if (poolerMatch) return `https://${poolerMatch[1]}.supabase.co`;
  throw new Error(`Cannot determine Supabase REST URL from: ${raw.substring(0, 30)}...`);
}

const SUPABASE_REST_URL = getSupabaseRestUrl();

async function supabasePost(path: string, body: object, token?: string) {
  const res = await fetch(`${SUPABASE_REST_URL}/auth/v1${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${token || SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

// POST /api/auth/signup
authRouter.post("/auth/signup", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }
  try {
    const { ok, data } = await supabasePost("/signup", { email, password });

    if (!ok) {
      const msg = data?.error_description || data?.msg || data?.message || "Ошибка регистрации";
      res.status(400).json({ error: translateError(msg) });
      return;
    }

    // If session returned → email confirmation is OFF, auto-login
    if (data?.access_token) {
      res.json({
        requiresConfirmation: false,
        user: data.user,
        session: {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_in: data.expires_in ?? 3600,
        },
      });
      return;
    }

    // Email confirmation required — user object may be in data.user or data itself
    const user = data?.user ?? (data?.id ? data : null);
    res.json({ requiresConfirmation: true, user });
  } catch (e) {
    req.log.error(e, "auth/signup error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// POST /api/auth/login
authRouter.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }
  try {
    const { ok, data } = await supabasePost("/token?grant_type=password", { email, password });
    if (!ok) {
      const msg = data?.error_description || data?.msg || data?.message || "Неверный email или пароль";
      res.status(400).json({ error: translateError(msg) });
      return;
    }
    res.json({
      user: data.user,
      session: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in ?? 3600,
      },
    });
  } catch (e) {
    req.log.error(e, "auth/login error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// POST /api/auth/refresh
authRouter.post("/auth/refresh", async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) {
    res.status(400).json({ error: "Refresh token обязателен" });
    return;
  }
  try {
    const { ok, data } = await supabasePost("/token?grant_type=refresh_token", { refresh_token });
    if (!ok) {
      res.status(401).json({ error: "Сессия истекла. Войдите снова." });
      return;
    }
    res.json({
      user: data.user,
      session: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in ?? 3600,
      },
    });
  } catch (e) {
    req.log.error(e, "auth/refresh error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// POST /api/auth/logout
authRouter.post("/auth/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    try {
      await fetch(`${SUPABASE_REST_URL}/auth/v1/logout`, {
        method: "POST",
        headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` },
      });
    } catch {}
  }
  res.json({ ok: true });
});

function translateError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials") || m.includes("invalid email or password")) return "Неверный email или пароль";
  if (m.includes("email not confirmed")) return "Email не подтверждён. Проверьте почту.";
  if (m.includes("user already registered") || m.includes("already been registered")) return "Пользователь с таким email уже существует";
  if (m.includes("password should be at least") || m.includes("password must be at least")) return "Пароль должен быть не менее 6 символов";
  if (m.includes("unable to validate email") || m.includes("invalid email")) return "Неверный формат email";
  if (m.includes("rate limit") || m.includes("over_email_send_rate_limit") || m.includes("too many")) return "Слишком много попыток. Подождите немного.";
  if (m.includes("signup is disabled")) return "Регистрация временно отключена";
  return msg;
}

export default authRouter;
