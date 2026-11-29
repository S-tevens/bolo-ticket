// SQLite storage using Node's built-in driver (no native modules to compile).
// Holds issued tickets and session metrics. No audio and no transcripts are ever stored.
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";

// Loaded with require: Vite (used by the test runner) strips the "node:" prefix from imports and
// doesn't know this newer built-in, while plain require resolves it in every Node runtime.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

export type Db = DatabaseSyncType;

export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tickets (
      id          TEXT PRIMARY KEY,
      sig         TEXT NOT NULL,
      origin      TEXT NOT NULL,
      dest        TEXT NOT NULL,
      adults      INTEGER NOT NULL,
      children    INTEGER NOT NULL,
      cls         TEXT NOT NULL,
      travel_date TEXT NOT NULL,
      fare_total  INTEGER NOT NULL,
      pay_method  TEXT NOT NULL,
      lang        TEXT NOT NULL,
      issued_at   TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id          TEXT PRIMARY KEY,
      data        TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );
  `);
  return db;
}

/** The secret that signs tickets: from TICKET_SECRET if set, otherwise generated once and kept in the database. */
export function ticketSecret(db: Db, fromEnv?: string): string {
  if (fromEnv) return fromEnv;
  const row = db.prepare("SELECT value FROM settings WHERE key = 'ticket_secret'").get() as { value: string } | undefined;
  if (row) return row.value;
  const secret = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO settings (key, value) VALUES ('ticket_secret', ?)").run(secret);
  return secret;
}
