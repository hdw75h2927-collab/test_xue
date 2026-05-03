import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "@workspace/db";

const authRouter = Router();

const JWT_SECRET = process.env.SESSION_SECRET || "aiops-secret-fallback";
const JWT_EXPIRES_IN = 60 * 60 * 24 * 30; // 30 days in seconds

function makeToken(userId: string, email: string) {
  return jwt.sign({ sub: userId, email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/auth/signup
authRouter.post("/auth/signup", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }
  if (!validateEmail(email.trim())) {
    res.status(400).json({ error: "Неверный формат email" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Пароль должен быть не менее 6 символов" });
    return;
  }

  try {
    const exists = await pool.query(
      "SELECT id FROM app_users WHERE email = $1",
      [email.trim().toLowerCase()]
    );
    if (exists.rows.length > 0) {
      res.status(400).json({ error: "Пользователь с таким email уже существует" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO app_users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email.trim().toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    const token = makeToken(user.id, user.email);

    res.json({
      user: { id: user.id, email: user.email },
      session: {
        access_token: token,
        refresh_token: token,
        expires_in: JWT_EXPIRES_IN,
      },
    });
  } catch (e) {
    req.log.error(e, "auth/signup error");
    res.status(500).json({ error: "Ошибка сервера при регистрации" });
  }
});

// POST /api/auth/login
authRouter.post("/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }

  try {
    const result = await pool.query(
      "SELECT id, email, password_hash FROM app_users WHERE email = $1",
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      res.status(400).json({ error: "Неверный email или пароль" });
      return;
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(400).json({ error: "Неверный email или пароль" });
      return;
    }

    const token = makeToken(user.id, user.email);
    res.json({
      user: { id: user.id, email: user.email },
      session: {
        access_token: token,
        refresh_token: token,
        expires_in: JWT_EXPIRES_IN,
      },
    });
  } catch (e) {
    req.log.error(e, "auth/login error");
    res.status(500).json({ error: "Ошибка сервера при входе" });
  }
});

// POST /api/auth/refresh
authRouter.post("/auth/refresh", async (req, res) => {
  const { refresh_token } = req.body ?? {};
  if (!refresh_token) {
    res.status(400).json({ error: "Refresh token обязателен" });
    return;
  }

  try {
    const decoded = jwt.verify(refresh_token, JWT_SECRET) as { sub: string; email: string };
    const result = await pool.query(
      "SELECT id, email FROM app_users WHERE id = $1",
      [decoded.sub]
    );
    if (result.rows.length === 0) {
      res.status(401).json({ error: "Пользователь не найден. Войдите снова." });
      return;
    }
    const user = result.rows[0];
    const token = makeToken(user.id, user.email);
    res.json({
      user: { id: user.id, email: user.email },
      session: { access_token: token, refresh_token: token, expires_in: JWT_EXPIRES_IN },
    });
  } catch {
    res.status(401).json({ error: "Сессия истекла. Войдите снова." });
  }
});

// POST /api/auth/logout
authRouter.post("/auth/logout", async (_req, res) => {
  res.json({ ok: true });
});

export default authRouter;
