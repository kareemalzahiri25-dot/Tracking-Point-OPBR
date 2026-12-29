import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq, inArray, sql } from "drizzle-orm";
import * as schema from "./schema";
import { SEED_CHARACTERS } from "./seed-data";

const optInt = z.number().int().min(0).max(999999999).nullable();
const piecesEnum = z.number().int().min(0).max(3);
const photoIn = z
  .object({
    dataBase64: z.string().min(1).max(12_000_000),
    mimeType: z.string().max(60),
  })
  .nullable()
  .optional();

const TAG_COLORS = [
  "oranye",
  "merah",
  "pink",
  "ungu",
  "biru",
  "teal",
  "hijau",
  "kuning",
  "abu",
] as const;
const tagColor = z.enum(TAG_COLORS);
const tagName = z.string().trim().min(1, "Nama tag tidak boleh kosong").max(40);
const tagIdsIn = z.array(z.number().int().positive()).max(100).optional();
const newTagsIn = z
  .array(z.object({ name: tagName, color: tagColor }))
  .max(20)
  .optional();

const characterOut = z.object({
  id: z.number(),
  name: z.string(),
  target: z.number().nullable(),
  score: z.number().nullable(),
  pieces: z.number(),
  photoUrl: z.string().nullable(),
  photoHidden: z.boolean(),
  hasDefaultPhoto: z.boolean(),
  tagIds: z.array(z.number()),
});

const tagOut = z.object({
  id: z.number(),
  name: z.string(),
  color: tagColor,
  count: z.number(),
});

async function ensureSeeded(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const existing = await db.select({ id: schema.characters.id }).from(schema.characters).limit(1);
  if (existing.length > 0) return 0;
  await db.insert(schema.characters).values(
    SEED_CHARACTERS.map((c, i) => ({
      id: c.no,
      name: c.name,
      role: c.role,
      element: c.element,
      power: c.power,
      boost: c.boost,
      remaining: c.remaining,
      note: c.note,
      sortOrder: i,
      hasDefaultPhoto: 1,
    })),
  );
  return SEED_CHARACTERS.length;
}

async function storePhoto(
  ctx: Ctx,
  photo: { dataBase64: string; mimeType: string },
): Promise<string> {
  if (!photo.mimeType.startsWith("image/")) {
    throw new Error("File foto harus berupa gambar.");
  }
  const bytes = Uint8Array.from(atob(photo.dataBase64), (ch) => ch.charCodeAt(0));
  const key = `photos/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await ctx.blobs.put(key, bytes, { contentType: photo.mimeType });
  return key;
}

/** Lepas foto unggahan satu karakter; hidden=1 berarti tampil inisial (foto bawaan ikut disembunyikan). */
async function clearCharacterPhoto(ctx: Ctx, id: number, hidden: boolean) {
  const db = ctx.db<typeof schema>();
  const [current] = await db
    .select({ photoBlobKey: schema.characters.photoBlobKey })
    .from(schema.characters)
    .where(eq(schema.characters.id, id))
    .limit(1);
  if (!current) throw new Error("Karakter tidak ditemukan.");
  await db
    .update(schema.characters)
    .set({ photoBlobKey: null, photoHidden: hidden ? 1 : 0, updatedAt: new Date() })
    .where(eq(schema.characters.id, id));
  if (current.photoBlobKey) {
    await ctx.blobs.delete(current.photoBlobKey).catch(() => undefined);
  }
}

/** Buat tag baru dari form; nama yang sudah ada (beda huruf besar-kecil) dipakai ulang. */
async function resolveNewTags(
  ctx: Ctx,
  newTags: { name: string; color: (typeof TAG_COLORS)[number] }[] | undefined,
): Promise<number[]> {
  if (!newTags || newTags.length === 0) return [];
  const db = ctx.db<typeof schema>();
  const ids: number[] = [];
  for (const t of newTags) {
    const name = t.name.trim();
    if (!name) continue;
    const [existing] = await db
      .select({ id: schema.tags.id })
      .from(schema.tags)
      .where(sql`lower(${schema.tags.name}) = ${name.toLowerCase()}`)
      .limit(1);
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    const [row] = await db
      .insert(schema.tags)
      .values({ name, color: t.color, createdAt: new Date() })
      .returning({ id: schema.tags.id });
    if (row) ids.push(row.id);
  }
  return ids;
}

/** Ganti seluruh tag satu karakter dengan daftar tagIds + tag baru dari form. */
async function setCharacterTags(
  ctx: Ctx,
  characterId: number,
  tagIds: number[] | undefined,
  newTags: { name: string; color: (typeof TAG_COLORS)[number] }[] | undefined,
) {
  const db = ctx.db<typeof schema>();
  const createdIds = await resolveNewTags(ctx, newTags);
  const wanted = [...new Set([...(tagIds ?? []), ...createdIds])];
  // Hanya tag yang benar-benar ada yang dipasang.
  let valid: number[] = [];
  if (wanted.length > 0) {
    const rows = await db
      .select({ id: schema.tags.id })
      .from(schema.tags)
      .where(inArray(schema.tags.id, wanted));
    valid = rows.map((r) => r.id);
  }
  await db
    .delete(schema.characterTags)
    .where(eq(schema.characterTags.characterId, characterId));
  if (valid.length > 0) {
    await db
      .insert(schema.characterTags)
      .values(valid.map((tagId) => ({ characterId, tagId })));
  }
}

async function assertTagNameFree(ctx: Ctx, name: string, exceptId?: number) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select({ id: schema.tags.id })
    .from(schema.tags)
    .where(sql`lower(${schema.tags.name}) = ${name.trim().toLowerCase()}`);
  if (rows.some((r) => r.id !== exceptId)) {
    throw new Error("Nama tag sudah dipakai. Pakai nama lain.");
  }
}

export const Actions = {
  seedCharacters: defineAction({
    description: "Mengisi 33 karakter awal dari screenshot user bila tabel masih kosong (idempoten, tidak menimpa catatan).",
    request: z.object({}),
    response: z.object({ seeded: z.number() }),
    async handler(ctx) {
      const seeded = await ensureSeeded(ctx);
      ctx.invalidateQueries();
      return { seeded };
    },
  }),

  listCharacters: defineAction({
    description: "Mengambil semua karakter sesuai urutan manual (nama, target score, score, kepingan 0-3, foto, tag) beserta daftar tag dan jumlah medal tiap tag.",
    request: z.object({}),
    response: z.object({
      characters: z.array(characterOut),
      tags: z.array(tagOut),
    }),
    async handler(ctx) {
      await ensureSeeded(ctx);
      const db = ctx.db<typeof schema>();
      const chars = await db
        .select()
        .from(schema.characters)
        .orderBy(asc(schema.characters.sortOrder), asc(schema.characters.id));
      const tagRows = await db
        .select()
        .from(schema.tags)
        .orderBy(asc(schema.tags.id));
      const links = await db.select().from(schema.characterTags);

      const tagIdsByChar = new Map<number, number[]>();
      const countByTag = new Map<number, number>();
      for (const link of links) {
        const arr = tagIdsByChar.get(link.characterId) ?? [];
        arr.push(link.tagId);
        tagIdsByChar.set(link.characterId, arr);
        countByTag.set(link.tagId, (countByTag.get(link.tagId) ?? 0) + 1);
      }

      const characters = await Promise.all(
        chars.map(async (c) => ({
          id: c.id,
          name: c.name,
          target: c.target,
          score: c.score,
          pieces: c.pieces,
          photoUrl: c.photoBlobKey ? await ctx.blobs.getUrl(c.photoBlobKey) : null,
          photoHidden: c.photoHidden === 1,
          hasDefaultPhoto: c.hasDefaultPhoto === 1,
          tagIds: tagIdsByChar.get(c.id) ?? [],
        })),
      );
      const tags = tagRows.map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
        count: countByTag.get(t.id) ?? 0,
      }));
      return { characters, tags };
    },
  }),

  addCharacter: defineAction({
    description: "Menambah karakter baru di urutan paling bawah: nama, target score, score, kepingan 0-3, foto opsional, dan tag (yang sudah ada maupun tag baru).",
    request: z.object({
      name: z.string().trim().min(1, "Nama tidak boleh kosong").max(80),
      target: optInt,
      score: optInt,
      pieces: piecesEnum,
      photo: photoIn,
      tagIds: tagIdsIn,
      newTags: newTagsIn,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await ensureSeeded(ctx);
      const db = ctx.db<typeof schema>();
      const photoBlobKey = args.photo ? await storePhoto(ctx, args.photo) : null;
      const [maxRow] = await db
        .select({ max: sql<number | null>`max(${schema.characters.sortOrder})` })
        .from(schema.characters);
      const [row] = await db
        .insert(schema.characters)
        .values({
          name: args.name,
          role: "",
          element: "",
          power: 0,
          remaining: 0,
          target: args.target,
          score: args.score,
          pieces: args.pieces,
          photoBlobKey,
          sortOrder: (maxRow?.max ?? -1) + 1,
          updatedAt: new Date(),
        })
        .returning({ id: schema.characters.id });
      if (!row) throw new Error("Gagal menambah karakter");
      await setCharacterTags(ctx, row.id, args.tagIds, args.newTags);
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateCharacter: defineAction({
    description: "Mengedit satu karakter: nama, target score, score, kepingan 0-3, ganti/hapus foto, dan tag (centang/lepas untuk memindahkan medal antar-tag, bisa buat tag baru).",
    request: z.object({
      id: z.number().int().positive(),
      name: z.string().trim().min(1, "Nama tidak boleh kosong").max(80),
      target: optInt,
      score: optInt,
      pieces: piecesEnum,
      photo: photoIn,
      removePhoto: z.boolean().optional(),
      tagIds: tagIdsIn,
      newTags: newTagsIn,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [current] = await db
        .select({ photoBlobKey: schema.characters.photoBlobKey })
        .from(schema.characters)
        .where(eq(schema.characters.id, args.id))
        .limit(1);
      let photoBlobKey = current?.photoBlobKey ?? null;
      let photoHidden: number | undefined;
      if (args.photo) {
        photoBlobKey = await storePhoto(ctx, args.photo);
        photoHidden = 0;
      } else if (args.removePhoto) {
        // Semantik lama: lepas foto unggahan, foto bawaan tampil lagi.
        photoBlobKey = null;
        photoHidden = 0;
      }
      await db
        .update(schema.characters)
        .set({
          name: args.name,
          target: args.target,
          score: args.score,
          pieces: args.pieces,
          photoBlobKey,
          ...(photoHidden == null ? {} : { photoHidden }),
          updatedAt: new Date(),
        })
        .where(eq(schema.characters.id, args.id));
      await setCharacterTags(ctx, args.id, args.tagIds, args.newTags);
      if (current?.photoBlobKey && current.photoBlobKey !== photoBlobKey) {
        await ctx.blobs.delete(current.photoBlobKey).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setPieces: defineAction({
    description: "Mengubah kepingan medal warna satu karakter (0-3; 3 berarti siap craft).",
    request: z.object({
      id: z.number().int().positive(),
      pieces: piecesEnum,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.characters)
        .set({ pieces: args.pieces, updatedAt: new Date() })
        .where(eq(schema.characters.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setCharacterPhoto: defineAction({
    description: "Menyimpan foto baru hasil potongan editor untuk satu karakter, menimpa foto bawaan/unggahan sebelumnya.",
    request: z.object({
      id: z.number().int().positive(),
      photo: z.object({
        dataBase64: z.string().min(1).max(12_000_000),
        mimeType: z.string().max(60),
      }),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [current] = await db
        .select({ photoBlobKey: schema.characters.photoBlobKey })
        .from(schema.characters)
        .where(eq(schema.characters.id, args.id))
        .limit(1);
      if (!current) throw new Error("Karakter tidak ditemukan.");
      const photoBlobKey = await storePhoto(ctx, args.photo);
      await db
        .update(schema.characters)
        .set({ photoBlobKey, photoHidden: 0, updatedAt: new Date() })
        .where(eq(schema.characters.id, args.id));
      if (current.photoBlobKey && current.photoBlobKey !== photoBlobKey) {
        await ctx.blobs.delete(current.photoBlobKey).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  restoreDefaultPhoto: defineAction({
    description: "Membatalkan foto custom satu karakter awal dan mengembalikan foto bawaan dari screenshot.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await clearCharacterPhoto(ctx, args.id, false);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  removeCharacterPhoto: defineAction({
    description: "Menghapus foto satu karakter sepenuhnya (termasuk menyembunyikan foto bawaan) sehingga tampil inisial nama.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await clearCharacterPhoto(ctx, args.id, true);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  reorderCharacters: defineAction({
    description: "Menyimpan urutan manual baru. orderedIds boleh hanya berisi kartu yang sedang tampil (mis. saat filter tag aktif): posisi kartu tersembunyi tidak berubah.",
    request: z.object({
      orderedIds: z.array(z.number().int().positive()).min(1).max(500),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const ids = [...new Set(args.orderedIds)];
      const rows = await db
        .select({ id: schema.characters.id, sortOrder: schema.characters.sortOrder })
        .from(schema.characters)
        .where(inArray(schema.characters.id, ids));
      const known = new Set(rows.map((r) => r.id));
      const ordered = ids.filter((id) => known.has(id));
      // Pakai ulang nilai sortOrder yang sudah dimiliki kartu-kartu ini,
      // dibagikan mengikuti urutan baru — kartu lain tidak tersentuh.
      const slots = rows.map((r) => r.sortOrder).sort((a, b) => a - b);
      for (let i = 0; i < ordered.length; i++) {
        const id = ordered[i];
        const slot = slots[i];
        if (id == null || slot == null) continue;
        await db
          .update(schema.characters)
          .set({ sortOrder: slot })
          .where(eq(schema.characters.id, id));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addTag: defineAction({
    description: "Menambah tag baru dengan nama dan warna. Nama tidak boleh kosong atau sama dengan tag lain (beda huruf besar-kecil tetap dianggap sama).",
    request: z.object({ name: tagName, color: tagColor }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await assertTagNameFree(ctx, args.name);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.tags)
        .values({ name: args.name.trim(), color: args.color, createdAt: new Date() })
        .returning({ id: schema.tags.id });
      if (!row) throw new Error("Gagal menambah tag");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateTag: defineAction({
    description: "Mengedit nama dan/atau warna satu tag; perubahan tampil di semua kartu dan chip filter.",
    request: z.object({
      id: z.number().int().positive(),
      name: tagName,
      color: tagColor,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await assertTagNameFree(ctx, args.name, args.id);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.tags)
        .set({ name: args.name.trim(), color: args.color })
        .where(eq(schema.tags.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteTag: defineAction({
    description: "Menghapus satu tag dan melepasnya dari semua medal; karakternya tidak ikut terhapus.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.characterTags)
        .where(eq(schema.characterTags.tagId, args.id));
      await db.delete(schema.tags).where(eq(schema.tags.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteCharacter: defineAction({
    description: "Menghapus satu karakter beserta foto unggahan dan tag yang terpasang padanya.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [current] = await db
        .select({ photoBlobKey: schema.characters.photoBlobKey })
        .from(schema.characters)
        .where(eq(schema.characters.id, args.id))
        .limit(1);
      await db
        .delete(schema.characterTags)
        .where(eq(schema.characterTags.characterId, args.id));
      await db.delete(schema.pushLogs).where(eq(schema.pushLogs.characterId, args.id));
      await db.delete(schema.characters).where(eq(schema.characters.id, args.id));
      if (current?.photoBlobKey) {
        await ctx.blobs.delete(current.photoBlobKey).catch(() => undefined);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
