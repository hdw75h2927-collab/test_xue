import { pgTable, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  deviceId: text("device_id").notNull().unique(),
  plan: text("plan").notNull().default("free"),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  aiHintsEnabled: boolean("ai_hints_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const foldersTable = pgTable("folders", {
  id: text("id").primaryKey(),
  deviceId: text("device_id").notNull(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#00E0FF"),
  icon: text("icon").notNull().default("folder"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const scenariosTable = pgTable("scenarios", {
  id: text("id").primaryKey(),
  deviceId: text("device_id").notNull(),
  name: text("name").notNull(),
  trigger: text("trigger").notNull(),
  action: text("action").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  runs: integer("runs").notNull().default(0),
  folderId: text("folder_id"),
  fromTab: text("from_tab"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ createdAt: true, updatedAt: true });
export const insertFolderSchema = createInsertSchema(foldersTable).omit({ createdAt: true });
export const insertScenarioSchema = createInsertSchema(scenariosTable).omit({ createdAt: true, updatedAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type Folder = typeof foldersTable.$inferSelect;
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type Scenario = typeof scenariosTable.$inferSelect;
