ALTER TABLE characters ADD COLUMN photo_hidden INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE characters ADD COLUMN has_default_photo INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE characters SET has_default_photo = 1 WHERE id BETWEEN 1 AND 33;
