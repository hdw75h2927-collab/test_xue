import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const voiceRouter = Router();

const SYSTEM_PROMPT = `Ты AIOps — голосовой AI-ассистент для автоматизации задач. Говоришь ТОЛЬКО на русском языке. Отвечай кратко и чётко — твои ответы будут зачитываться вслух. Максимум 3-4 предложения. Без форматирования, без эмодзи, без списков — только чистый текст.`;

// POST /api/chat/voice — process audio input with Gemini
voiceRouter.post("/chat/voice", async (req, res) => {
  const { audio, mimeType, messages } = req.body as {
    audio?: string;
    mimeType?: string;
    messages?: { role: string; content: string }[];
  };

  if (!audio && (!messages || messages.length === 0)) {
    res.status(400).json({ error: "audio or messages required" });
    return;
  }

  try {
    let contents: any[];

    if (audio) {
      contents = [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType || "audio/m4a",
                data: audio,
              },
            },
            { text: "Ответь на это голосовое сообщение как AIOps-ассистент. Краткий ответ — 2-3 предложения." },
          ],
        },
      ];
    } else {
      const prevMessages = (messages || []).filter(
        (m) => m && typeof m.content === "string" && m.content.trim().length > 0
      );
      contents = prevMessages.slice(-10).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        maxOutputTokens: 512,
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
      },
    });

    const reply = response.text ?? "Не удалось получить ответ.";
    res.json({ reply, model: "gemini-2.5-flash" });
  } catch (error) {
    req.log.error({ error }, "voice API error");
    res.status(500).json({ error: "Ошибка AI", reply: "Произошла ошибка. Попробуйте снова." });
  }
});

export default voiceRouter;
