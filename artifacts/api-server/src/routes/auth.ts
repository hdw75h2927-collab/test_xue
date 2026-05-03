import { Router } from "express";

const authRouter = Router();

const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";

async function supabaseAuth(path: string, body: object) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

authRouter.post("/auth/signup", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: "Email и пароль обязательны" }); return; }
  try {
    const { ok, data } = await supabaseAuth("/signup", { email, password });
    if (!ok) {
      const msg = data?.error_description || data?.msg || "Ошибка регистрации";
      res.status(400).json({ error: translateError(msg) });
      return;
    }
    res.json({ user: data.user, session: data.session });
  } catch (e) {
    req.log.error(e, "auth/signup error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

authRouter.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: "Email и пароль обязательны" }); return; }
  try {
    const { ok, data } = await supabaseAuth("/token?grant_type=password", { email, password });
    if (!ok) {
      const msg = data?.error_description || data?.msg || "Неверный email или пароль";
      res.status(400).json({ error: translateError(msg) });
      return;
    }
    res.json({ user: data.user, session: { access_token: data.access_token, refresh_token: data.refresh_token, expires_in: data.expires_in } });
  } catch (e) {
    req.log.error(e, "auth/login error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

authRouter.post("/auth/refresh", async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) { res.status(400).json({ error: "Refresh token обязателен" }); return; }
  try {
    const { ok, data } = await supabaseAuth("/token?grant_type=refresh_token", { refresh_token });
    if (!ok) { res.status(401).json({ error: "Сессия истекла. Войдите снова." }); return; }
    res.json({ user: data.user, session: { access_token: data.access_token, refresh_token: data.refresh_token, expires_in: data.expires_in } });
  } catch (e) {
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

authRouter.post("/auth/logout", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` },
      });
    } catch {}
  }
  res.json({ ok: true });
});

function translateError(msg: string): string {
  if (msg.includes("Invalid login credentials") || msg.includes("invalid_credentials")) return "Неверный email или пароль";
  if (msg.includes("Email not confirmed")) return "Подтвердите email перед входом";
  if (msg.includes("User already registered")) return "Пользователь уже зарегистрирован";
  if (msg.includes("Password should be at least")) return "Пароль должен быть не менее 6 символов";
  if (msg.includes("Unable to validate email")) return "Неверный формат email";
  if (msg.includes("rate limit") || msg.includes("over_email_send_rate_limit")) return "Слишком много попыток. Подождите немного";
  return msg;
}

export default authRouter;
