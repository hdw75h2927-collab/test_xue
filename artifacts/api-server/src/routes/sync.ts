import { Router } from "express";
import { db, chatMessagesTable, scenariosTable, foldersTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const syncRouter = Router();

function deviceId(req: any): string {
  return (req.headers["x-device-id"] as string) || "unknown";
}

// ── User ──────────────────────────────────────────────────────────────────────

syncRouter.post("/sync/user", async (req, res) => {
  const did = deviceId(req);
  const { plan, notificationsEnabled, aiHintsEnabled } = req.body;
  try {
    const id = `user_${did}`;
    await db
      .insert(usersTable)
      .values({ id, deviceId: did, plan: plan ?? "free", notificationsEnabled: notificationsEnabled ?? true, aiHintsEnabled: aiHintsEnabled ?? true })
      .onConflictDoUpdate({
        target: usersTable.deviceId,
        set: { plan: plan ?? "free", notificationsEnabled: notificationsEnabled ?? true, aiHintsEnabled: aiHintsEnabled ?? true, updatedAt: new Date() },
      });
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "sync/user error");
    res.status(500).json({ ok: false });
  }
});

syncRouter.get("/sync/user", async (req, res) => {
  const did = deviceId(req);
  try {
    const rows = await db.select().from(usersTable).where(eq(usersTable.deviceId, did)).limit(1);
    res.json(rows[0] ?? null);
  } catch (e) {
    req.log.error(e, "sync/user get error");
    res.status(500).json(null);
  }
});

// ── Chat ──────────────────────────────────────────────────────────────────────

syncRouter.post("/sync/chat", async (req, res) => {
  const did = deviceId(req);
  const { messages } = req.body as { messages: { id: string; role: string; content: string }[] };
  if (!Array.isArray(messages) || messages.length === 0) { res.json({ ok: true }); return; }
  try {
    await db
      .insert(chatMessagesTable)
      .values(messages.map((m) => ({ id: m.id, deviceId: did, role: m.role, content: m.content })))
      .onConflictDoNothing();
    res.json({ ok: true, saved: messages.length });
  } catch (e) {
    req.log.error(e, "sync/chat error");
    res.status(500).json({ ok: false });
  }
});

syncRouter.get("/sync/chat", async (req, res) => {
  const did = deviceId(req);
  try {
    const rows = await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.deviceId, did))
      .orderBy(desc(chatMessagesTable.createdAt))
      .limit(100);
    res.json(rows);
  } catch (e) {
    req.log.error(e, "sync/chat get error");
    res.status(500).json([]);
  }
});

syncRouter.delete("/sync/chat", async (req, res) => {
  const did = deviceId(req);
  try {
    await db.delete(chatMessagesTable).where(eq(chatMessagesTable.deviceId, did));
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "sync/chat delete error");
    res.status(500).json({ ok: false });
  }
});

// ── Scenarios ─────────────────────────────────────────────────────────────────

syncRouter.post("/sync/scenarios", async (req, res) => {
  const did = deviceId(req);
  const { scenarios } = req.body as { scenarios: any[] };
  if (!Array.isArray(scenarios)) { res.json({ ok: true }); return; }
  try {
    if (scenarios.length > 0) {
      await db
        .insert(scenariosTable)
        .values(scenarios.map((s) => ({
          id: s.id, deviceId: did, name: s.name, trigger: s.trigger,
          action: s.action, enabled: s.enabled ?? true, runs: s.runs ?? 0,
          folderId: s.folderId ?? null, fromTab: s.fromTab ?? null,
        })))
        .onConflictDoUpdate({
          target: scenariosTable.id,
          set: { name: scenariosTable.name, trigger: scenariosTable.trigger, action: scenariosTable.action, enabled: scenariosTable.enabled, runs: scenariosTable.runs, updatedAt: new Date() },
        });
    }
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "sync/scenarios error");
    res.status(500).json({ ok: false });
  }
});

syncRouter.get("/sync/scenarios", async (req, res) => {
  const did = deviceId(req);
  try {
    const rows = await db.select().from(scenariosTable).where(eq(scenariosTable.deviceId, did)).orderBy(desc(scenariosTable.createdAt));
    res.json(rows);
  } catch (e) {
    req.log.error(e, "sync/scenarios get error");
    res.status(500).json([]);
  }
});

syncRouter.delete("/sync/scenarios/:id", async (req, res) => {
  const did = deviceId(req);
  try {
    await db.delete(scenariosTable).where(eq(scenariosTable.id, req.params.id));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false });
  }
});

// ── Folders ───────────────────────────────────────────────────────────────────

syncRouter.post("/sync/folders", async (req, res) => {
  const did = deviceId(req);
  const { folders } = req.body as { folders: any[] };
  if (!Array.isArray(folders)) { res.json({ ok: true }); return; }
  try {
    if (folders.length > 0) {
      await db
        .insert(foldersTable)
        .values(folders.map((f) => ({ id: f.id, deviceId: did, name: f.name, color: f.color, icon: f.icon })))
        .onConflictDoUpdate({ target: foldersTable.id, set: { name: foldersTable.name, color: foldersTable.color, icon: foldersTable.icon } });
    }
    res.json({ ok: true });
  } catch (e) {
    req.log.error(e, "sync/folders error");
    res.status(500).json({ ok: false });
  }
});

syncRouter.get("/sync/folders", async (req, res) => {
  const did = deviceId(req);
  try {
    const rows = await db.select().from(foldersTable).where(eq(foldersTable.deviceId, did)).orderBy(foldersTable.createdAt);
    res.json(rows);
  } catch (e) {
    req.log.error(e, "sync/folders get error");
    res.status(500).json([]);
  }
});

syncRouter.delete("/sync/folders/:id", async (req, res) => {
  try {
    await db.delete(foldersTable).where(eq(foldersTable.id, req.params.id));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false });
  }
});

export default syncRouter;
