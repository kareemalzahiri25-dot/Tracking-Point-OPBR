import type { Character } from "./character.model";
import type { NewTagInput, Tag } from "./tag.model";

export interface AppDatabase {
  characters: Character[];
  tags: Tag[];
  nextCharacterId: number;
  nextTagId: number;
  dataVersion?: number;
}

/**
 * v2: Catalog-first — data lama tidak dibawa agar daftar dimulai bersih
 * dan seluruh entri ditambahkan langsung dari katalog 723 medal OPBR.
 */
const STORAGE_KEY = "opbr-medal-warna-tracker:v2";
const CURRENT_DATA_VERSION = 3;

function createInitialDatabase(): AppDatabase {
  return {
    characters: [],
    tags: [],
    nextCharacterId: 1,
    nextTagId: 1,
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

    return {
      characters: [...parsed.characters].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
      ),
      tags: [...parsed.tags].sort((a, b) => a.id - b.id),
      nextCharacterId: Math.max(parsed.nextCharacterId ?? 1, maxCharId + 1),
      nextTagId: Math.max(parsed.nextTagId ?? 1, maxTagId + 1),
      dataVersion: parsed.dataVersion ?? CURRENT_DATA_VERSION,
    };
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
        "Penyimpanan browser penuh. Hapus sebagian data lama dan coba lagi.",
      );
    }
    throw new Error("Gagal menyimpan data ke browser.");
  }
}

/**
 * Menggabungkan tagIds mandiri yang dipilih dengan tag baru dari form;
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
