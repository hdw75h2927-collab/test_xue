import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const chatRouter = Router();

const SYSTEM_PROMPT = `Ты AIOps Ассистент — умный AI-помощник для автоматизации задач. Ты говоришь исключительно на русском языке.
Ты умеешь:
- Отвечать на общие вопросы
- Решать математические задачи
- Помогать с автоматизацией: Telegram-сообщения, напоминания, сценарии, поиск
- Давать советы по продуктивности и бизнесу

Отвечай кратко и по делу. Если задают математический вопрос — вычисли и дай ответ. Если просят помочь с автоматизацией — покажи как можно это организовать через AIOps.`;

chatRouter.post("/chat", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  try {
    const geminiMessages = messages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: SYSTEM_PROMPT,
      },
    });

    const reply = response.text ?? "Не удалось получить ответ.";
    res.json({ reply, model: "gemini-2.5-flash", timestamp: new Date().toISOString() });
  } catch (error) {
    req.log.error({ error }, "Gemini API error");
    res.status(500).json({ error: "AI service error", reply: "Произошла ошибка при обращении к AI. Попробуйте ещё раз." });
  }
});

chatRouter.post("/chat/stream", async (req, res) => {
  const { messages } = req.body as { messages: { role: string; content: string }[] };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  try {
    const geminiMessages = messages.slice(-20).map((m) => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: geminiMessages,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: SYSTEM_PROMPT,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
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
