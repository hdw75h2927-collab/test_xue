import { Router } from "express";
import jwt from "jsonwebtoken";
import { ai } from "@workspace/integrations-gemini-ai";
import { pool } from "@workspace/db";
import crypto from "crypto";

const chatRouter = Router();
const JWT_SECRET = process.env.SESSION_SECRET || "aiops-secret-fallback";
const ENC_KEY = crypto.createHash("sha256").update(process.env.SESSION_SECRET || "aiops-enc-key").digest();

function decrypt(encrypted: string, iv: string, authTag: string): string {
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, Buffer.from(iv, "hex"));
  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  let d = decipher.update(encrypted, "hex", "utf8");
  d += decipher.final("utf8");
  return d;
}

function getUserId(req: any): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET) as { sub: string };
    return decoded.sub;
  } catch { return null; }
}

async function getTelegramConfig(userId: string): Promise<{ bot_token: string; default_chat_id: string } | null> {
  try {
    const r = await pool.query(
      "SELECT encrypted_config, iv, auth_tag FROM user_integrations WHERE user_id = $1 AND type = 'telegram'",
      [userId]
    );
    if (r.rows.length === 0) return null;
    return JSON.parse(decrypt(r.rows[0].encrypted_config, r.rows[0].iv, r.rows[0].auth_tag));
  } catch { return null; }
}

async function getTelegramContactChatId(userId: string, contactName: string): Promise<string | null> {
  try {
    const r = await pool.query(
      "SELECT chat_id FROM user_telegram_contacts WHERE user_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1",
      [userId, contactName]
    );
    return r.rows.length > 0 ? r.rows[0].chat_id : null;
  } catch { return null; }
}

const SYSTEM_PROMPT = `Ты AIOps — самый мощный AI-ассистент для автоматизации задач, бизнеса и личной продуктивности. Говоришь ТОЛЬКО на русском языке.

Тебя создала команда AIOps. Работаешь на базе Gemini 2.5 Flash.

═══ КЛЮЧЕВЫЕ ВОЗМОЖНОСТИ ═══

🔍 ПОИСК И АНАЛИЗ (через Google Search):
— Ищи актуальную информацию в интернете в реальном времени
— Анализируй тренды, новости, рынки, конкурентов
— Суммаризируй статьи, находи ответы на любые вопросы

📱 TELEGRAM АВТОМАТИЗАЦИЯ:
Если пользователь просит отправить сообщение в Telegram:
1. ВАЖНО: ВСЕГДА ПРОВЕРЯЙ получателя! Если пользователь говорит "отправь [ИМЯ]" или "контакту [ИМЯ]" — ВСЕГДА указывай имя в поле "to"
2. Примеры:
   - "Отправь привет Камошки" → [ACTION:TELEGRAM:{"text":"Привет!","to":"Камошки"}]
   - "Напиши в основной чат..." → [ACTION:TELEGRAM:{"text":"текст","to":""}]
   - "Telegram группе @mygroup" → [ACTION:TELEGRAM:{"text":"текст","to":"@mygroup"}]
3. Если пользователь не указал кому → отправляй в основной чат (пусто в "to")

ОГРАНИЧЕНИЯ Telegram Bot API (будь честен):
- ✅ Текстовые сообщения (с HTML-форматированием)
- ✅ Эмодзи и спецсимволы
- ❌ Реакции на сообщения (Telegram Bot API не поддерживает)
- ❌ Редактирование чужих сообщений
- ❌ Удаление сообщений других пользователей

Если пользователь просит поставить реакцию:
Ответь честно: "Я не могу ставить реакции напрямую (Telegram Bot API это не поддерживает), но я могу отправить сообщение с эмодзи или написать комментарий!"

⏰ НАПОМИНАНИЯ:
Если просят поставить напоминание или будильник:
[ACTION:REMINDER:{"text":"что напомнить","time":"время в формате HH:MM или описание"}]

📋 СОЗДАНИЕ СЦЕНАРИЯ:
Если пользователь просит создать сценарий/автоматизацию, добавь в конце:
[ACTION:SCENARIO:{"name":"название","trigger":"триггер","action":"действие"}]

📧 EMAIL:
Если просят отправить email:
[ACTION:EMAIL:{"to":"адрес","subject":"тема","body":"текст"}]

ВАЖНО: ACTION-блоки пишутся ТОЛЬКО если пользователь явно просит выполнить действие. Для обычных вопросов — просто отвечай.

═══ СТИЛЬ ═══

- Конкретный, умный, полезный
- Используй эмодзи умеренно
- Длинные ответы форматируй заголовками
- Ты знаешь всё: математику, историю, код, бизнес, науку, культуру
- Сначала отвечай на вопрос, потом (если нужно) добавляй ACTION`;

chatRouter.post("/chat", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  const validMessages = messages.filter(
    (m) => m && typeof m.content === "string" && m.content.trim().length > 0 && ["user", "assistant"].includes(m.role)
  );
  if (validMessages.length === 0) { res.status(400).json({ error: "No valid messages" }); return; }

  const userId = getUserId(req);

  try {
    const geminiMessages = validMessages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: { maxOutputTokens: 8192, systemInstruction: SYSTEM_PROMPT, temperature: 0.7, tools: [{ googleSearch: {} }] },
    });

    let reply = response.text ?? "Нет ответа от AI.";

    // Process Telegram action if user is authenticated
    const telegramMatch = reply.match(/\[ACTION:TELEGRAM:(\{[^}]+\})\]/);
    let telegramResult: string | null = null;
    if (telegramMatch && userId) {
      try {
        const tgPayload = JSON.parse(telegramMatch[1]);
        const tgConfig = await getTelegramConfig(userId);
        if (tgConfig?.bot_token) {
          let chatId = "";
          
          // If specific contact mentioned, MUST find it
          if (tgPayload.to && tgPayload.to.trim()) {
            const contactChatId = await getTelegramContactChatId(userId, tgPayload.to);
            if (!contactChatId) {
              // Contact not found — generate secret key for mobile app to collect Chat ID
              const { randomUUID } = await import("crypto");
              const secretKey = randomUUID();
              try {
                await pool.query(
                  `INSERT INTO telegram_secret_links (secret_key, user_id, contact_name)
                   VALUES ($1, $2, $3)`,
                  [secretKey, userId || "00000000-0000-0000-0000-000000000000", tgPayload.to]
                );
              } catch (e) {
                req.log.error(e, "Failed to create secret link");
              }
              telegramResult = `⚠️ [SECRET:${secretKey}] Контакт «${tgPayload.to}» не найден. Введи его Chat ID в приложении.`;
            } else {
              chatId = contactChatId;
            }
          } else {
            // No specific contact — use default
            chatId = tgConfig.default_chat_id || "";
          }
          
          if (chatId && !telegramResult) {
            const tgRes = await fetch(`https://api.telegram.org/bot${tgConfig.bot_token}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: chatId, text: tgPayload.text }),
            });
            const tgData = await tgRes.json() as any;
            telegramResult = tgData.ok ? "✅ Отправлено в Telegram" : `❌ Ошибка Telegram: ${tgData.description}`;
          } else if (!chatId && !telegramResult) {
            telegramResult = "⚠️ Не указан Chat ID. Добавь контакт в Командном Центре или через AI.";
          }
        } else {
          telegramResult = "⚠️ Telegram не настроен. Добавь Bot Token в Командном Центре.";
        }
      } catch { telegramResult = "⚠️ Ошибка при отправке в Telegram"; }
      reply = reply.replace(/\[ACTION:TELEGRAM:[^\]]+\]/g, "");
    }

    // Parse all actions
    const actions: any[] = [];
    const actionRegex = /\[ACTION:(\w+):(\{[^}]+\})\]/g;
    let match;
    while ((match = actionRegex.exec(reply)) !== null) {
      try { actions.push({ type: match[1], data: JSON.parse(match[2]) }); } catch {}
    }
    reply = reply.replace(/\[ACTION:\w+:\{[^}]+\}\]/g, "").trim();

    if (telegramResult) {
      reply = `${reply}\n\n${telegramResult}`;
    }

    res.json({ reply, model: "gemini-2.5-flash", timestamp: new Date().toISOString(), actions });
  } catch (error) {
    req.log.error({ error }, "Gemini API error");
    res.status(500).json({ error: "AI service error", reply: "Произошла ошибка. Попробуйте ещё раз." });
  }
});

chatRouter.post("/chat/stream", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  const validMessages = messages.filter(
    (m) => m && typeof m.content === "string" && m.content.trim().length > 0 && ["user", "assistant"].includes(m.role)
  );

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  const userId = getUserId(req);

  try {
    const geminiMessages = validMessages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: { maxOutputTokens: 8192, systemInstruction: SYSTEM_PROMPT, temperature: 0.7, tools: [{ googleSearch: {} }] },
    });

    let fullText = "";
    let hasContent = false;
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        hasContent = true;
        fullText += text;
        // Stream clean text (without action markers)
        const cleanChunk = text.replace(/\[ACTION:\w+:\{[^}]+\}\]/g, "");
        if (cleanChunk) res.write(`data: ${JSON.stringify({ content: cleanChunk })}\n\n`);
      }
    }

    // Parse actions from full text
    const actions: any[] = [];
    const actionRegex = /\[ACTION:(\w+):(\{[^}]+\})\]/g;
    let match;
    while ((match = actionRegex.exec(fullText)) !== null) {
      try { actions.push({ type: match[1], data: JSON.parse(match[2]) }); } catch {}
    }

    // Execute Telegram action server-side
    const tgAction = actions.find((a) => a.type === "TELEGRAM");
    if (tgAction && userId) {
      try {
        const tgConfig = await getTelegramConfig(userId);
        if (tgConfig?.bot_token) {
          let chatId = "";
          
          // If specific contact mentioned, MUST find it
          if (tgAction.data.to && tgAction.data.to.trim()) {
            const contactChatId = await getTelegramContactChatId(userId, tgAction.data.to);
            if (!contactChatId) {
              const { randomUUID } = await import("crypto");
              const secretKey = randomUUID();
              try {
                await pool.query(
                  `INSERT INTO telegram_secret_links (secret_key, user_id, contact_name)
                   VALUES ($1, $2, $3)`,
                  [secretKey, userId || "00000000-0000-0000-0000-000000000000", tgAction.data.to]
                );
              } catch {}
              res.write(`data: ${JSON.stringify({ content: `\n\n⚠️ [SECRET:${secretKey}] Контакт «${tgAction.data.to}» не найден. Введи его Chat ID в приложении.`, secret_key: secretKey, contact_name: tgAction.data.to })}\n\n`);
              return;
            }
            chatId = contactChatId;
          } else {
            chatId = tgConfig.default_chat_id || "";
          }
          
          if (chatId) {
            const tgRes = await fetch(`https://api.telegram.org/bot${tgConfig.bot_token}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: chatId, text: tgAction.data.text }),
            });
            const tgData = await tgRes.json() as any;
            const status = tgData.ok ? "\n\n✅ Отправлено в Telegram" : `\n\n❌ Ошибка: ${tgData.description}`;
            res.write(`data: ${JSON.stringify({ content: status })}\n\n`);
          } else {
            res.write(`data: ${JSON.stringify({ content: "\n\n⚠️ Chat ID не указан. Добавь контакт в Командном Центре." })}\n\n`);
          }
        } else {
          res.write(`data: ${JSON.stringify({ content: "\n\n⚠️ Telegram не настроен. Добавь токен в Командном Центре." })}\n\n`);
        }
      } catch {}
    }

    if (!hasContent) {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: geminiMessages,
        config: { maxOutputTokens: 8192, systemInstruction: SYSTEM_PROMPT, temperature: 0.7 },
      });
      const text = response.text ?? "Нет ответа.";
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true, actions })}\n\n`);
    res.end();
  } catch (error) {
    req.log.error({ error }, "Gemini stream error");
    res.write(`data: ${JSON.stringify({ content: "Произошла ошибка при обращении к AI.", done: true })}\n\n`);
    res.end();
  }
});

export default chatRouter;
