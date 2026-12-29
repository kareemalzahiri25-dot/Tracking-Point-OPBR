DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE characters (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  element TEXT NOT NULL,
  power INTEGER NOT NULL,
  boost INTEGER,
  remaining INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  score INTEGER,
  rank INTEGER,
  target INTEGER,
  status TEXT NOT NULL DEFAULT 'belum',
  user_note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER
);
--> statement-breakpoint
CREATE TABLE push_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  score_start INTEGER,
  score_end INTEGER,
  rank_end INTEGER,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
