import { Router } from "express";
import jwt from "jsonwebtoken";
import { pool } from "@workspace/db";

const contactsRouter = Router();
const JWT_SECRET = process.env.SESSION_SECRET || "aiops-secret-fallback";

function getUserId(req: any): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET) as { sub: string };
    return decoded.sub;
  } catch { return null; }
}

// GET /api/telegram/contacts — list all contacts for user
contactsRouter.get("/telegram/contacts", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    const result = await pool.query(
      "SELECT id, name, chat_id, created_at FROM user_telegram_contacts WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    res.json(result.rows);
  } catch (e) {
    req.log.error(e, "telegram/contacts GET error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// POST /api/telegram/contacts — add or update contact
contactsRouter.post("/telegram/contacts", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  const { name, chat_id } = req.body as { name?: string; chat_id?: string };
  if (!name || !chat_id) {
    res.status(400).json({ error: "name и chat_id обязательны" });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO user_telegram_contacts (user_id, name, chat_id, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (user_id, name) DO UPDATE
       SET chat_id = $3, updated_at = now()
       RETURNING id, name, chat_id`,
      [userId, name, chat_id]
    );
    res.json({ ok: true, contact: result.rows[0] });
  } catch (e) {
    req.log.error(e, "telegram/contacts POST error");
    res.status(500).json({ error: "Ошибка при сохранении контакта" });
  }
});

// DELETE /api/telegram/contacts/:name — delete contact
contactsRouter.delete("/telegram/contacts/:name", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    await pool.query(
      "DELETE FROM user_telegram_contacts WHERE user_id = $1 AND LOWER(name) = LOWER($2)",
      [userId, req.params.name]
    );
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "telegram/contacts DELETE error");
    res.status(500).json({ error: "Ошибка при удалении контакта" });
  }
});

// GET /api/telegram/contacts/:name — get specific contact chat_id
contactsRouter.get("/telegram/contacts/:name", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    const result = await pool.query(
      "SELECT chat_id FROM user_telegram_contacts WHERE user_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1",
      [userId, req.params.name]
    );
    if (result.rows.length === 0) { res.json(null); return; }
    res.json({ chat_id: result.rows[0].chat_id });
  } catch (e) {
    req.log.error(e, "telegram/contacts GET/:name error");
    res.status(500).json({ error: "Ошибка при получении контакта" });
  }
});

export default contactsRouter;
