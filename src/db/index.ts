import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const databasePath =
  process.env.DATABASE_PATH ?? join(process.cwd(), "data", "daily-zen.db");

mkdirSync(dirname(databasePath), { recursive: true });

const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    avatar TEXT CHECK (avatar IN ('male', 'female'))
  );
  INSERT OR IGNORE INTO profile (id, avatar) VALUES (1, NULL);

  CREATE TABLE IF NOT EXISTS routines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('habit', 'task')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS checkins (
    routine_id INTEGER NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    PRIMARY KEY (routine_id, date)
  );
`);

const routineCount = db
  .prepare("SELECT COUNT(*) AS count FROM routines")
  .get() as { count: number };

if (routineCount.count === 0) {
  const addRoutine = db.prepare(
    "INSERT INTO routines (title, kind) VALUES (?, ?)",
  );
  const seed = db.transaction(() => {
    addRoutine.run("Өглөөний сунгалт", "habit");
    addRoutine.run("10 минут ном унших", "habit");
    addRoutine.run("Усаа уух", "habit");
    addRoutine.run("Өдрийн ажлаа төлөвлөх", "task");
  });
  seed();
}

export default db;
