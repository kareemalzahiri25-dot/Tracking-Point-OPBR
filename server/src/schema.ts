import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const characters = sqliteTable("characters", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  element: text("element").notNull(),
  power: integer("power").notNull(),
  boost: integer("boost"),
  remaining: integer("remaining").notNull(),
  note: text("note").notNull().default(""),
  score: integer("score"),
  rank: integer("rank"),
  target: integer("target"),
  status: text("status", { enum: ["belum", "push", "top500", "medal"] })
    .notNull()
    .default("belum"),
  userNote: text("user_note").notNull().default(""),
  pieces: integer("pieces").notNull().default(0),
  photoBlobKey: text("photo_blob_key"),
  /** 1 = user menghapus foto (tampil inisial), termasuk menyembunyikan foto bawaan. */
  photoHidden: integer("photo_hidden").notNull().default(0),
  /** 1 = karakter awal dengan foto bawaan dari screenshot user (id 1-33). */
  hasDefaultPhoto: integer("has_default_photo").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }),
});

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  color: text("color", {
    enum: ["oranye", "merah", "pink", "ungu", "biru", "teal", "hijau", "kuning", "abu"],
  })
    .notNull()
    .default("oranye"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }),
});

export const characterTags = sqliteTable(
  "character_tags",
  {
    characterId: integer("character_id").notNull(),
    tagId: integer("tag_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.characterId, t.tagId] })],
);

export const pushLogs = sqliteTable("push_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  characterId: integer("character_id").notNull(),
  date: text("date").notNull(),
  scoreStart: integer("score_start"),
  scoreEnd: integer("score_end"),
  rankEnd: integer("rank_end"),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
