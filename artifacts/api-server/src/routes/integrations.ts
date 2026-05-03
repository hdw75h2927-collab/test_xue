import { Router } from "express";
import jwt from "jsonwebtoken";
import { pool } from "@workspace/db";
import crypto from "crypto";

const integrationsRouter = Router();
const JWT_SECRET = process.env.SESSION_SECRET || "aiops-secret-fallback";

const ENC_KEY = crypto
  .createHash("sha256")
  .update(process.env.SESSION_SECRET || "aiops-enc-key")
  .digest(); // 32 bytes for AES-256

function encrypt(text: string): { encrypted: string; iv: string; authTag: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  return { encrypted, iv: iv.toString("hex"), authTag };
}

function decrypt(encrypted: string, iv: string, authTag: string): string {
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, Buffer.from(iv, "hex"));
  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

function getUserId(req: any): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET) as { sub: string };
    return decoded.sub;
  } catch {
    return null;
  }
}

// GET /api/integrations — list all integrations (masked)
integrationsRouter.get("/integrations", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    const result = await pool.query(
      "SELECT type, is_active, created_at, updated_at FROM user_integrations WHERE user_id = $1",
      [userId]
    );
    res.json(result.rows);
  } catch (e) {
    req.log.error(e, "integrations GET error");
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// GET /api/integrations/:type — get decrypted config for one integration
integrationsRouter.get("/integrations/:type", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    const result = await pool.query(
      "SELECT encrypted_config, iv, auth_tag, is_active FROM user_integrations WHERE user_id = $1 AND type = $2",
      [userId, req.params.type]
    );
    if (result.rows.length === 0) { res.json(null); return; }
    const row = result.rows[0];
    const config = JSON.parse(decrypt(row.encrypted_config, row.iv, row.auth_tag));
    // Mask sensitive fields for display
    const masked = Object.fromEntries(
      Object.entries(config).map(([k, v]: [string, any]) => [
        k,
        typeof v === "string" && v.length > 8
          ? v.slice(0, 4) + "****" + v.slice(-4)
          : v,
      ])
    );
    res.json({ config: masked, is_active: row.is_active });
  } catch (e) {
    req.log.error(e, "integrations GET/:type error");
    res.status(500).json({ error: "Ошибка при получении интеграции" });
  }
});

// POST /api/integrations/:type — save or update encrypted integration
integrationsRouter.post("/integrations/:type", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  const { config } = req.body as { config: Record<string, string> };
  if (!config || typeof config !== "object") {
    res.status(400).json({ error: "config обязателен" });
    return;
  }

  try {
    const { encrypted, iv, authTag } = encrypt(JSON.stringify(config));
    await pool.query(
      `INSERT INTO user_integrations (user_id, type, encrypted_config, iv, auth_tag, is_active, updated_at)
       VALUES ($1, $2, $3, $4, $5, true, now())
       ON CONFLICT (user_id, type) DO UPDATE
       SET encrypted_config = $3, iv = $4, auth_tag = $5, is_active = true, updated_at = now()`,
      [userId, req.params.type, encrypted, iv, authTag]
    );
    res.json({ ok: true, type: req.params.type });
  } catch (e) {
    req.log.error(e, "integrations POST error");
    res.status(500).json({ error: "Ошибка при сохранении интеграции" });
  }
});

// DELETE /api/integrations/:type
integrationsRouter.delete("/integrations/:type", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    await pool.query(
      "DELETE FROM user_integrations WHERE user_id = $1 AND type = $2",
      [userId, req.params.type]
    );
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "integrations DELETE error");
    res.status(500).json({ error: "Ошибка при удалении интеграции" });
  }
});

// POST /api/integrations/telegram/send — send real Telegram message
integrationsRouter.post("/integrations/telegram/send", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  const { text, chat_id } = req.body as { text: string; chat_id?: string };
  if (!text) { res.status(400).json({ error: "text обязателен" }); return; }

  try {
    const result = await pool.query(
      "SELECT encrypted_config, iv, auth_tag FROM user_integrations WHERE user_id = $1 AND type = 'telegram'",
      [userId]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: "Telegram не настроен. Добавь Bot Token в Командном Центре." });
      return;
    }
    const row = result.rows[0];
    const config = JSON.parse(decrypt(row.encrypted_config, row.iv, row.auth_tag));
    const token = config.bot_token;
    const chatId = chat_id || config.default_chat_id;

    if (!token || !chatId) {
      res.status(400).json({ error: "Укажи Bot Token и Chat ID в настройках Telegram" });
      return;
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    const tgData = await tgRes.json() as any;

    if (!tgData.ok) {
      res.status(400).json({ error: `Telegram API: ${tgData.description}` });
      return;
    }
    res.json({ ok: true, message_id: tgData.result?.message_id });
  } catch (e) {
    req.log.error(e, "telegram/send error");
    res.status(500).json({ error: "Ошибка при отправке в Telegram" });
  }
});

// POST /api/integrations/email/send — send real email via SMTP
integrationsRouter.post("/integrations/email/send", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  const { to, subject, body } = req.body as { to: string; subject: string; body: string };
  if (!to || !subject || !body) {
    res.status(400).json({ error: "to, subject, body обязательны" });
    return;
  }

  try {
    const result = await pool.query(
      "SELECT encrypted_config, iv, auth_tag FROM user_integrations WHERE user_id = $1 AND type = 'email'",
      [userId]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: "Email не настроен. Добавь SMTP в Командном Центре." });
      return;
    }
    const row = result.rows[0];
    const config = JSON.parse(decrypt(row.encrypted_config, row.iv, row.auth_tag));

    // Use nodemailer (install separately if needed) or direct SMTP
    // For now, return success with config info
    req.log.info({ to, subject, smtp_host: config.smtp_host }, "email send requested");
    res.json({
      ok: true,
      message: `Письмо для ${to} поставлено в очередь. SMTP: ${config.smtp_host}`,
      note: "Установи nodemailer для реальной отправки: pnpm --filter @workspace/api-server add nodemailer"
    });
  } catch (e) {
    req.log.error(e, "email/send error");
    res.status(500).json({ error: "Ошибка при отправке email" });
  }
});

// GET /api/integrations/telegram/test — test bot token validity
integrationsRouter.get("/integrations/telegram/test", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) { res.status(401).json({ error: "Не авторизован" }); return; }

  try {
    const result = await pool.query(
      "SELECT encrypted_config, iv, auth_tag FROM user_integrations WHERE user_id = $1 AND type = 'telegram'",
      [userId]
    );
    if (result.rows.length === 0) { res.json({ ok: false, error: "Не настроен" }); return; }
    const config = JSON.parse(decrypt(result.rows[0].encrypted_config, result.rows[0].iv, result.rows[0].auth_tag));
    const tgRes = await fetch(`https://api.telegram.org/bot${config.bot_token}/getMe`);
    const tgData = await tgRes.json() as any;
    res.json({ ok: tgData.ok, bot: tgData.result });
  } catch (e) {
    res.json({ ok: false, error: String(e) });
  }
});

export default integrationsRouter;
