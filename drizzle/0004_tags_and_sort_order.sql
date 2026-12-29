ALTER TABLE characters ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE characters SET sort_order = (
  SELECT COUNT(*) FROM characters AS other
  WHERE other.power > characters.power
     OR (other.power = characters.power AND other.id < characters.id)
);
--> statement-breakpoint
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'oranye',
  created_at INTEGER
);
--> statement-breakpoint
CREATE TABLE character_tags (
  character_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (character_id, tag_id)
);
