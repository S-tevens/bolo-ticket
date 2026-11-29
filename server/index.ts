// Entry point: `node server/index.ts` (Node 24 runs TypeScript directly).
// Every setting is optional; with none set, the API runs with local SQLite and no Wispr speech.
import { createServer } from "node:http";
import { createApp } from "./app.ts";
import { openDb, ticketSecret } from "./db.ts";

const port = Number(process.env.PORT ?? 8080);
const dbFile = process.env.DB_FILE ?? "./data/bolo.db";
const wisprKey = process.env.WISPR_API_KEY?.trim() || undefined;

const db = openDb(dbFile);
const secret = ticketSecret(db, process.env.TICKET_SECRET?.trim() || undefined);
const server = createServer(createApp({ db, secret, wisprKey }));

server.listen(port, () => {
  console.log(`Bolo Ticket API on :${port} · database ${dbFile} · Wispr speech ${wisprKey ? "ON" : "off (browser speech only)"}`);
});

const shutdown = () => server.close(() => (db.close(), process.exit(0)));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
