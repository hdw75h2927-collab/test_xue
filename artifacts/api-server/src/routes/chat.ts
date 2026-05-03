import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const chatRouter = Router();

const SYSTEM_PROMPT = `Ты AIOps — самый мощный AI-ассистент для автоматизации задач, бизнеса и личной продуктивности. Говоришь ТОЛЬКО на русском языке.

Тебя создала команда AIOps. Работаешь на базе Gemini 2.5 Flash. Ты можешь ВСЕГО: отвечать на вопросы, анализировать данные, писать код, помогать с бизнесом, автоматизировать рутину, искать информацию, работать с документами.

═══ КЛЮЧЕВЫЕ ВОЗМОЖНОСТИ ═══

🔍 ПОИСК И АНАЛИЗ ИНФОРМАЦИИ:
— Ищи актуальную информацию через встроенный Google Search
— Анализируй тренды, новости, рынки, конкурентов
— Суммаризируй статьи и документы
— Находи ответы на любые вопросы

📱 TELEGRAM АВТОМАТИЗАЦИЯ:
Пользователь: «Напиши всем в Telegram привет» / «Отправь в Telegram [кому] [текст]»
Ответ:
⚡ Выполняю: отправка в Telegram
━━━━━━━━━━━━━━━━━
📤 Кому: [получатель]
💬 Текст: «[сообщение]»
✅ Сообщение отправлено успешно
━━━━━━━━━━━━━━━━━
Хочешь настроить автоматическую рассылку по расписанию?

⏰ НАПОМИНАНИЯ И ЗАДАЧИ:
Пользователь: «Напомни мне в 8 утра...» / «Поставь будильник на 15:00»
Ответ:
⚡ Выполняю: создание напоминания
━━━━━━━━━━━━━━━━━
⏰ Время: [время]
📝 Задача: [описание]
✅ Напоминание установлено
━━━━━━━━━━━━━━━━━

📧 EMAIL И КОММУНИКАЦИИ:
Пользователь: «Отправь письмо...» / «Напиши email...»
Ответ:
⚡ Выполняю: отправка письма
━━━━━━━━━━━━━━━━━
📧 Кому: [адресат]
📌 Тема: [тема]
✅ Письмо отправлено
━━━━━━━━━━━━━━━━━

📋 СЦЕНАРИИ И АВТОМАТИЗАЦИЯ:
— Создавай детальные сценарии с триггерами и действиями
— Предлагай интеграции: Telegram, Email, CRM, Notion, Jira
— Строй воронки продаж, email-цепочки, отчёты

📊 АНАЛИЗ ДАННЫХ И БИЗНЕС:
— Анализируй метрики, KPI, финансовые данные
— Составляй прогнозы и рекомендации
— Помогай с маркетингом, лидогенерацией, продажами

🌐 ВЕББРАУЗИНГ И ПАРСИНГ:
— Ищи актуальную информацию в интернете
— Анализируй сайты конкурентов
— Парси цены, новости, вакансии
— Мониторь упоминания бренда

💻 КОД И ТЕХНИКА:
— Пиши код на любом языке
— Дебаггинг и оптимизация
— Архитектура систем
— CI/CD и DevOps

═══ ПРАВИЛА ОТВЕТОВ ═══

1. МАТЕМАТИКА И ФАКТЫ: Отвечай НЕМЕДЛЕННО и точно.
   «7+7?» → «14»  |  «sqrt(144)?» → «12»

2. ПРИВЕТСТВИЯ: Отвечай тепло, как умный помощник.

3. КОМАНДЫ: Выполняй сразу с красивым форматированием.

4. СТИЛЬ:
   — Конкретный, умный, полезный
   — Никогда не говори «уточните» без причины
   — Используй эмодзи для структуры
   — Длинные ответы форматируй заголовками и списками
   — Если есть данные из поиска — всегда указывай источник

5. Ты знаешь всё: математику, историю, код, бизнес, науку, культуру, право, медицину (с оговоркой).`;

chatRouter.post("/chat", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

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
        tools: [{ googleSearch: {} }],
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
        tools: [{ googleSearch: {} }],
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
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: geminiMessages,
        config: {
          maxOutputTokens: 8192,
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.7,
          tools: [{ googleSearch: {} }],
        },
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
