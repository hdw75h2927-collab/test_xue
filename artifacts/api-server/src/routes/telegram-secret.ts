import { Router } from "express";
import jwt from "jsonwebtoken";
import { pool } from "@workspace/db";
import { randomUUID } from "crypto";

const secretRouter = Router();
const JWT_SECRET = process.env.SESSION_SECRET || "aiops-secret-fallback";

function getUserId(req: any): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET) as { sub: string };
    return decoded.sub;
  } catch { return null; }
}

// POST /api/telegram/secret/:secret_key/confirm — confirm Chat ID for secret link
secretRouter.post("/telegram/secret/:secret_key/confirm", async (req, res) => {
  const { chat_id } = req.body as { chat_id?: string };
  if (!chat_id?.trim()) {
    res.status(400).json({ error: "chat_id обязателен" });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT user_id, contact_name FROM telegram_secret_links 
       WHERE secret_key = $1 AND expires_at > now()`,
      [req.params.secret_key]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Secret ключ не найден или истёк" });
      return;
    }

    const { user_id, contact_name } = result.rows[0];

    // Save contact
    const saveResult = await pool.query(
      `INSERT INTO user_telegram_contacts (user_id, name, chat_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, name) DO UPDATE SET chat_id = $3
       RETURNING id`,
      [user_id, contact_name, chat_id.trim()]
    );

    // Delete secret link
    await pool.query("DELETE FROM telegram_secret_links WHERE secret_key = $1", [
      req.params.secret_key,
    ]);

    res.json({ ok: true, contact: { name: contact_name, chat_id: chat_id.trim() } });
  } catch (e) {
    req.log.error(e, "telegram/secret/confirm error");
    res.status(500).json({ error: "Ошибка при сохранении контакта" });
  }
});

// POST /api/telegram/secret/generate — generate new secret for missing contact
secretRouter.post("/telegram/secret/generate", async (req, res) => {
  const { contact_name } = req.body as { contact_name?: string };
  if (!contact_name?.trim()) {
    res.status(400).json({ error: "contact_name обязателен" });
    return;
  }

  const userId = getUserId(req);
  if (!userId) {
    // Allow unauthenticated users to generate secrets
    // They'll be tied to an IP or something, but for simplicity, allow
  }

  try {
    const secretKey = randomUUID();
    await pool.query(
      `INSERT INTO telegram_secret_links (secret_key, user_id, contact_name)
       VALUES ($1, $2, $3)`,
      [secretKey, userId || "00000000-0000-0000-0000-000000000000", contact_name.trim()]
    );

    res.json({ ok: true, secret_key: secretKey });
  } catch (e) {
    req.log.error(e, "telegram/secret/generate error");
    res.status(500).json({ error: "Ошибка при создании secret ключа" });
  }
});

export default secretRouter;
