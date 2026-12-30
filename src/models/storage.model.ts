import { MAX_PIECES, type Character } from "./character.model";
import { TAG_COLORS, type NewTagInput, type Tag, type TagColor } from "./tag.model";

export interface AppDatabase {
  characters: Character[];
  tags: Tag[];
  nextCharacterId: number;
  nextTagId: number;
  dataVersion?: number;
  /** Menandai migrasi/pemulihan satu kali dari key versi lama (v1) agar penghapusan manual tidak dihidupkan ulang. */
  migratedFromLegacy?: boolean;
}

/**
 * Key utama penyimpanan tracking medal.
 * JANGAN mengganti STORAGE_KEY pada update fitur berikutnya agar data pengguna
 * tidak terputus/hilang. Gunakan migrasi aditif & normalisasi di bawah ini.
 */
const STORAGE_KEY = "opbr-medal-warna-tracker:v2";
const LEGACY_KEYS = ["opbr-medal-warna-tracker:v1"];
const BACKUP_KEY = "opbr-medal-warna-tracker:backup";
const CORRUPT_BACKUP_KEY = "opbr-medal-warna-tracker:corrupt-backup";
const CURRENT_DATA_VERSION = 3;

const VALID_TAG_COLORS = new Set<string>(TAG_COLORS.map((c) => c.key));

function createInitialDatabase(migratedFromLegacy = false): AppDatabase {
  return {
    characters: [],
    tags: [],
    nextCharacterId: 1,
    nextTagId: 1,
    dataVersion: CURRENT_DATA_VERSION,
    ...(migratedFromLegacy ? { migratedFromLegacy: true } : {}),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeNumberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeCharacter(raw: unknown, index: number): Character | null {
  if (!isPlainObject(raw)) return null;
  const id =
    typeof raw.id === "number" && Number.isFinite(raw.id) ? raw.id : index + 1;
  const rawPieces =
    typeof raw.pieces === "number" && Number.isFinite(raw.pieces)
      ? Math.round(raw.pieces)
      : 0;
  const pieces = Math.min(MAX_PIECES, Math.max(0, rawPieces));

  return {
    id,
    catalogId: normalizeNumberOrNull(raw.catalogId),
    medalKey:
      typeof raw.medalKey === "string" && raw.medalKey.trim() !== ""
        ? raw.medalKey
        : null,
    name:
      typeof raw.name === "string" && raw.name.trim() !== ""
        ? raw.name
        : `Medal #${id}`,
    target: normalizeNumberOrNull(raw.target),
    score: normalizeNumberOrNull(raw.score),
    pieces,
    tagIds: Array.isArray(raw.tagIds)
      ? raw.tagIds.filter((tid): tid is number => typeof tid === "number" && Number.isFinite(tid))
      : [],
    sortOrder:
      typeof raw.sortOrder === "number" && Number.isFinite(raw.sortOrder)
        ? raw.sortOrder
        : index,
    ...(typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt)
      ? { updatedAt: raw.updatedAt }
      : {}),
  };
}

function normalizeTag(raw: unknown, index: number): Tag | null {
  if (!isPlainObject(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
  const id =
    typeof raw.id === "number" && Number.isFinite(raw.id) ? raw.id : index + 1;
  const color: TagColor =
    typeof raw.color === "string" && VALID_TAG_COLORS.has(raw.color)
      ? (raw.color as TagColor)
      : "oranye";

  return {
    id,
    name,
    color,
    createdAt:
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function parseDatabaseRaw(raw: string): AppDatabase | null {
  const parsed: unknown = JSON.parse(raw);
  if (!isPlainObject(parsed)) return null;

  const hasChars = Array.isArray(parsed.characters);
  const hasTags = Array.isArray(parsed.tags);
  if (!hasChars && !hasTags) return null;

  const characters = (hasChars ? (parsed.characters as unknown[]) : [])
    .map((c, idx) => normalizeCharacter(c, idx))
    .filter((c): c is Character => c != null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

  const tags = (hasTags ? (parsed.tags as unknown[]) : [])
    .map((t, idx) => normalizeTag(t, idx))
    .filter((t): t is Tag => t != null)
    .sort((a, b) => a.id - b.id);

  const maxCharId = characters.reduce((max, c) => Math.max(max, c.id), 0);
  const maxTagId = tags.reduce((max, t) => Math.max(max, t.id), 0);

  return {
    characters,
    tags,
    nextCharacterId: Math.max(
      typeof parsed.nextCharacterId === "number" && Number.isFinite(parsed.nextCharacterId)
        ? parsed.nextCharacterId
        : 1,
      maxCharId + 1,
    ),
    nextTagId: Math.max(
      typeof parsed.nextTagId === "number" && Number.isFinite(parsed.nextTagId)
        ? parsed.nextTagId
        : 1,
      maxTagId + 1,
    ),
    dataVersion: CURRENT_DATA_VERSION,
    ...(parsed.migratedFromLegacy === true ? { migratedFromLegacy: true } : {}),
  };
}

function safeSaveRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // abaikan jika penyimpanan penuh/diblokir saat membuat salinan cadangan
  }
}

function tryReadBackup(): AppDatabase | null {
  try {
    const raw = window.localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = parseDatabaseRaw(raw);
    if (!parsed || (parsed.characters.length === 0 && parsed.tags.length === 0)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function tryMigrateLegacy(): AppDatabase | null {
  for (const key of LEGACY_KEYS) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = parseDatabaseRaw(raw);
      if (!parsed || (parsed.characters.length === 0 && parsed.tags.length === 0)) {
        continue;
      }
      // Jangan hapus key lama agar tetap aman sebagai arsip pemulihan.
      return {
        ...parsed,
        dataVersion: CURRENT_DATA_VERSION,
        migratedFromLegacy: true,
      };
    } catch {
      continue;
    }
  }
  return null;
}

export function loadDatabase(): AppDatabase {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return createInitialDatabase();
  }

  if (raw) {
    try {
      const parsed = parseDatabaseRaw(raw);
      if (parsed) {
        // Jika v2 masih kosong dan belum pernah migrasi dari v1, pulihkan otomatis.
        if (
          parsed.characters.length === 0 &&
          parsed.tags.length === 0 &&
          !parsed.migratedFromLegacy
        ) {
          const legacy = tryMigrateLegacy();
          if (legacy) {
            try {
              saveDatabase(legacy);
            } catch {
              // tetap kembalikan data hasil migrasi di memori
            }
            return legacy;
          }
        }
        // Perbarui backup bayangan saat data valid dan tidak kosong.
        if (parsed.characters.length > 0 || parsed.tags.length > 0) {
          safeSaveRaw(BACKUP_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
      // Jangan timpa data yang ada di STORAGE_KEY jika format tidak dikenali; simpan salinan mentahnya.
      safeSaveRaw(CORRUPT_BACKUP_KEY, raw);
    } catch {
      safeSaveRaw(CORRUPT_BACKUP_KEY, raw);
    }

    const recovered = tryReadBackup() ?? tryMigrateLegacy();
    if (recovered) return recovered;
    return createInitialDatabase();
  }

  const recovered = tryReadBackup() ?? tryMigrateLegacy();
  if (recovered) {
    try {
      saveDatabase(recovered);
    } catch {
      // tetap kembalikan data di memori
    }
    return recovered;
  }

  const initial = createInitialDatabase(true);
  try {
    saveDatabase(initial);
  } catch {
    // abaikan jika storage diblokir
  }
  return initial;
}

export function saveDatabase(db: AppDatabase): void {
  try {
    const serialized = JSON.stringify({
      ...db,
      dataVersion: CURRENT_DATA_VERSION,
    });
    window.localStorage.setItem(STORAGE_KEY, serialized);
    if (db.characters.length > 0 || db.tags.length > 0) {
      safeSaveRaw(BACKUP_KEY, serialized);
    }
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
