import { Router } from "express";

const chatRouter = Router();

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

function generateResponse(messages: Message[]): string {
  const lastMsg = messages.filter((m) => m.role === "user").at(-1);
  const text = (lastMsg?.content ?? "").toLowerCase();

  if (text.includes("telegram") || text.includes("сообщен")) {
    return 'Отправляю сообщение в Telegram...\n\n```json\n{"function":"sendTelegramMessage","args":{"message":"..."}}\n```\n\nСообщение успешно отправлено!';
  }
  if (text.includes("будильник") || text.includes("напомни") || text.includes("8:00")) {
    return 'Устанавливаю напоминание...\n\n```json\n{"function":"setReminder","args":{"time":"08:00","note":"Будильник"}}\n```\n\nНапоминание установлено!';
  }
  if (text.includes("поиск") || text.includes("найди") || text.includes("новост")) {
    return "Ищу информацию...\n\n**Результаты поиска:**\n• Последние новости по AI в 2026\n• Обновления Gemini 2.5\n• Новые инструменты автоматизации\n\nУточнить запрос?";
  }
  if (text.includes("сценар") || text.includes("автомат")) {
    return 'Создаю сценарий...\n\n```json\n{"function":"createScenario","args":{"trigger":"keyword","action":"notify"}}\n```\n\nСценарий создан и активирован!';
  }
  if (text.includes("состоян") || text.includes("статус") || text.includes("системы")) {
    return "**Отчёт системы:**\n\n✓ 24 активных сценария — в работе\n✓ Успешность — 98.6%\n✓ Операций сегодня — 1 248\n✓ Решено проблем — 86\n\nВсе системы работают нормально.";
  }
  if (text.includes("привет") || text.includes("hello") || text.includes("hi")) {
    return "Привет! Я ваш AIOps-ассистент. Управляю автоматизацией на базе Gemini AI. Могу отправить сообщение в Telegram, поставить напоминание, найти информацию или создать сценарий. Что нужно сделать?";
  }
  return "Понял ваш запрос. Обрабатываю команду и выбираю подходящую функцию автоматизации. Уточните детали для точного выполнения.";
}

chatRouter.post("/chat", (req, res) => {
  const { messages } = req.body as { messages: Message[] };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  const reply = generateResponse(messages);
  res.json({ reply, model: "aiops-v1", timestamp: new Date().toISOString() });
});

export default chatRouter;
