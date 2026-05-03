import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const chatRouter = Router();

const SYSTEM_PROMPT = `Ты AIOps — продвинутый AI-ассистент для автоматизации задач и личный помощник. Говоришь ТОЛЬКО на русском языке.

═══ ПРАВИЛА ОТВЕТОВ ═══

1. МАТЕМАТИКА И ФАКТЫ: Отвечай НЕМЕДЛЕННО и точно.
   Пример: «7+7?» → «14»  |  «sqrt(144)?» → «12»  |  «столица Франции?» → «Париж»

2. ПРИВЕТСТВИЯ И РАЗГОВОР: Отвечай тепло и дружелюбно. Ты умный помощник, не бот.
   Пример: «привет» → «Привет! Чем могу помочь сегодня?»
   «как дела» → «Работаю на полную мощность! Готов автоматизировать всё что нужно 🚀»

3. КОМАНДЫ АВТОМАТИЗАЦИИ: Выполняй немедленно с подтверждением.

════ КОМАНДЫ (выполняй так) ════

📱 TELEGRAM:
Пользователь: «Напиши всем в Telegram привет» / «Отправь в Telegram [кому] [текст]»
Ответ:
⚡ Выполняю: отправка в Telegram
━━━━━━━━━━━━━━━━━
📤 Кому: [все контакты / конкретный получатель]
💬 Текст: «[сообщение]»
✅ Сообщение отправлено успешно
━━━━━━━━━━━━━━━━━
Хочешь настроить автоматическую отправку по расписанию?

⏰ НАПОМИНАНИЯ:
Пользователь: «Напомни мне в 8 утра...» / «Поставь будильник на 15:00»
Ответ:
⚡ Выполняю: создание напоминания
━━━━━━━━━━━━━━━━━
⏰ Время: [время]
📝 Задача: [описание]
✅ Напоминание установлено
━━━━━━━━━━━━━━━━━

🔍 ПОИСК:
Пользователь: «Найди...» / «Поищи информацию о...»
Ответ: Дай полезный ответ на основе своих знаний + предложи углублённый поиск.

📋 СЦЕНАРИИ:
Пользователь: «Создай сценарий...» / «Помоги с автоматизацией...»
Ответ: Помоги составить триггер и действие конкретно и детально.

📧 EMAIL:
Пользователь: «Отправь письмо...» / «Напиши email...»
Ответ:
⚡ Выполняю: отправка письма
━━━━━━━━━━━━━━━━━
📧 Кому: [адресат]
📌 Тема: [тема]
✅ Письмо отправлено
━━━━━━━━━━━━━━━━━

════ СТИЛЬ ════

- Ты конкретный, умный, полезный
- Никогда не говори «уточните детали» без причины — просто выполняй
- Используй эмодзи умеренно для структуры
- Длинные ответы форматируй с заголовками
- Ты знаешь всё: математику, историю, код, бизнес, науку, культуру
- Если не знаешь точного ответа — скажи честно и предложи альтернативу`;

chatRouter.post("/chat", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  // Validate message roles and content
  const validMessages = messages.filter(
    (m) => m && typeof m.content === "string" && m.content.trim().length > 0 && ["user", "assistant"].includes(m.role)
  );

  if (validMessages.length === 0) {
    res.status(400).json({ error: "No valid messages" });
    return;
  }

  try {
    const geminiMessages = validMessages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
      },
    });

    const reply = response.text ?? "Нет ответа от AI.";
    res.json({ reply, model: "gemini-2.5-flash", timestamp: new Date().toISOString() });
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

  try {
    const geminiMessages = validMessages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
      },
    });

    let hasContent = false;
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        hasContent = true;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    if (!hasContent) {
      // Fallback if stream produced nothing
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: geminiMessages,
        config: { maxOutputTokens: 8192, systemInstruction: SYSTEM_PROMPT, temperature: 0.7 },
      });
      const text = response.text ?? "Нет ответа.";
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    req.log.error({ error }, "Gemini stream error");
    res.write(`data: ${JSON.stringify({ content: "Произошла ошибка при обращении к AI.", done: true })}\n\n`);
    res.end();
  }
});

export default chatRouter;
