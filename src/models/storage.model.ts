import { DEFAULT_MEDAL_KEY_BY_ID } from "../assets/medals/library";
import type { Character } from "./character.model";
import { createSeedCharacters } from "./seed.data";
import type { NewTagInput, Tag } from "./tag.model";

export interface AppDatabase {
  characters: Character[];
  tags: Tag[];
  nextCharacterId: number;
  nextTagId: number;
  dataVersion?: number;
}

const STORAGE_KEY = "opbr-medal-warna-tracker:v1";
const CURRENT_DATA_VERSION = 2;

function createInitialDatabase(): AppDatabase {
  const characters = createSeedCharacters();
  const maxId = characters.reduce((max, c) => Math.max(max, c.id), 0);
  return {
    characters,
    tags: [],
    nextCharacterId: maxId + 1,
    nextTagId: 1,
    dataVersion: CURRENT_DATA_VERSION,
  };
}

/**
 * Migrasi aman v1 -> v2 untuk pengguna lama:
 * - Gunko -> Doll (id 1)
 * - Luffy (baju merah) -> Luffy 2 Years (id 4)
 * - Luffy Snakeman -> Luffy Boundman (id 23)
 * - Tambah Luffy (Onigashima) (id 34) tepat di sebelah Luffy (Wano) (id 3)
 * - Tambah Luffy ft Law (id 35) tepat setelah Luffy (Onigashima)
 * - Pasang medalKey default tanpa menghapus skor/target/kepingan/tag yang sudah disimpan.
 */
function migrateToV2(db: AppDatabase): AppDatabase {
  const renameMap: Record<number, { from: string; to: string }> = {
    1: { from: "Gunko", to: "Doll" },
    4: { from: "Luffy (baju merah)", to: "Luffy 2 Years" },
    23: { from: "Luffy Snakeman", to: "Luffy Boundman" },
  };

  let chars: Character[] = [...db.characters]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    .map((c) => {
      const rename = renameMap[c.id];
      const nextName =
        rename && c.name.trim().toLowerCase() === rename.from.toLowerCase()
          ? rename.to
          : c.name;
      const defaultMedal = DEFAULT_MEDAL_KEY_BY_ID[c.id] ?? null;
      return {
        ...c,
        name: nextName,
        medalKey: c.medalKey ?? defaultMedal,
        hasDefaultPhoto: c.hasDefaultPhoto || defaultMedal != null,
      };
    });

  const existingIds = new Set(chars.map((c) => c.id));
  const toInsert: Character[] = [];

  if (!existingIds.has(34)) {
    toInsert.push({
      id: 34,
      name: "Luffy (Onigashima)",
      target: null,
      score: null,
      pieces: 0,
      photoDataUrl: null,
      medalKey: DEFAULT_MEDAL_KEY_BY_ID[34] ?? null,
      photoHidden: false,
      hasDefaultPhoto: true,
      tagIds: [],
      sortOrder: 0,
    });
  }

  if (!existingIds.has(35)) {
    toInsert.push({
      id: 35,
      name: "Luffy ft Law",
      target: null,
      score: null,
      pieces: 0,
      photoDataUrl: null,
      medalKey: DEFAULT_MEDAL_KEY_BY_ID[35] ?? null,
      photoHidden: false,
      hasDefaultPhoto: true,
      tagIds: [],
      sortOrder: 0,
    });
  }

  if (toInsert.length > 0) {
    const wanoIdx = chars.findIndex((c) => c.id === 3);
    if (wanoIdx >= 0) {
      chars = [
        ...chars.slice(0, wanoIdx + 1),
        ...toInsert,
        ...chars.slice(wanoIdx + 1),
      ];
    } else {
      chars = [...chars, ...toInsert];
    }
  }

  const normalizedChars = chars.map((c, index) => ({ ...c, sortOrder: index }));
  const maxCharId = normalizedChars.reduce((max, c) => Math.max(max, c.id), 0);

  return {
    ...db,
    characters: normalizedChars,
    nextCharacterId: Math.max(db.nextCharacterId, maxCharId + 1),
    dataVersion: CURRENT_DATA_VERSION,
  };
}

export function loadDatabase(): AppDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    if (!Array.isArray(parsed.characters) || !Array.isArray(parsed.tags)) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const maxCharId = parsed.characters.reduce((max, c) => Math.max(max, c.id), 0);
    const maxTagId = parsed.tags.reduce((max, t) => Math.max(max, t.id), 0);

    let db: AppDatabase = {
      characters: [...parsed.characters].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
      ),
      tags: [...parsed.tags].sort((a, b) => a.id - b.id),
      nextCharacterId: Math.max(parsed.nextCharacterId ?? 1, maxCharId + 1),
      nextTagId: Math.max(parsed.nextTagId ?? 1, maxTagId + 1),
      dataVersion: parsed.dataVersion ?? 1,
    };

    if ((db.dataVersion ?? 1) < CURRENT_DATA_VERSION) {
      db = migrateToV2(db);
      saveDatabase(db);
    }

    return db;
  } catch {
    return createInitialDatabase();
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    if (err instanceof DOMException && err.name === "QuotaExceededError") {
      throw new Error(
        "Penyimpanan browser penuh. Hapus sebagian foto custom atau gunakan foto lebih kecil.",
      );
    }
    throw new Error("Gagal menyimpan data ke browser.");
  }
}

/**
 * Menggabungkan tagIds yang dipilih dengan tag baru dari form;
 * tag baru yang namanya sudah ada (beda kapitalisasi) akan dipakai ulang.
 */
export function resolveTagsForCharacter(
  db: AppDatabase,
  selectedTagIds: number[],
  newTags: NewTagInput[],
): { tags: Tag[]; nextTagId: number; resolvedTagIds: number[] } {
  const tags = [...db.tags];
  let nextTagId = db.nextTagId;
  const resolved = new Set<number>(
    selectedTagIds.filter((id) => tags.some((t) => t.id === id)),
  );

  for (const input of newTags) {
    const name = input.name.trim();
    if (!name) continue;
    const existing = tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      resolved.add(existing.id);
      continue;
    }
    const created: Tag = {
      id: nextTagId++,
      name,
      color: input.color,
      createdAt: Date.now(),
    };
    tags.push(created);
    resolved.add(created.id);
  }

  return { tags, nextTagId, resolvedTagIds: [...resolved] };
}
