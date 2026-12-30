import {
  getShortTagEffect,
  type MedalCatalogIndex,
  type MedalCatalogItem,
  type MedalTag,
  type TagEffectMap,
} from "./medalCatalog.model";

export interface MedalSlotRef {
  catalogId: number;
  medalKey: string;
  name: string;
}

export interface MedalSet {
  id: number;
  name: string;
  note: string;
  slots: [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null];
  /** Tag mandiri pengguna (referensi ke db.tags bersama Tracking Medal Warna). */
  tagIds: number[];
  createdAt: number;
  updatedAt: number;
}

export interface MedalSetDatabase {
  sets: MedalSet[];
  nextSetId: number;
}

export type MedalSetFilterState =
  | { kind: "all" }
  | { kind: "complete" }
  | { kind: "incomplete" }
  | { kind: "tag"; id: number };

export type MedalSetSortOption = "newest" | "name" | "trio";

export const MEDAL_SET_SORT_OPTIONS: { value: MedalSetSortOption; label: string }[] = [
  { value: "newest", label: "Terbaru" },
  { value: "trio", label: "Trio terbanyak" },
  { value: "name", label: "Nama A–Z" },
];

export const MAX_SET_NAME_LENGTH = 80;
export const MAX_SET_NOTE_LENGTH = 160;

const STORAGE_KEY = "opbr-medal-sets:v1";
const BACKUP_KEY = "opbr-medal-sets:backup";
const CORRUPT_BACKUP_KEY = "opbr-medal-sets:corrupt-backup";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeSlot(raw: unknown): MedalSlotRef | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.medalKey !== "string" || !raw.medalKey.trim()) return null;
  return {
    catalogId:
      typeof raw.catalogId === "number" && Number.isFinite(raw.catalogId)
        ? raw.catalogId
        : 0,
    medalKey: raw.medalKey,
    name: typeof raw.name === "string" ? raw.name : raw.medalKey,
  };
}

function normalizeMedalSet(raw: unknown, index: number): MedalSet | null {
  if (!isPlainObject(raw)) return null;
  const id =
    typeof raw.id === "number" && Number.isFinite(raw.id) ? raw.id : index + 1;
  const rawSlots = Array.isArray(raw.slots) ? raw.slots : [];
  const slots: [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null] = [
    normalizeSlot(rawSlots[0]),
    normalizeSlot(rawSlots[1]),
    normalizeSlot(rawSlots[2]),
  ];
  const now = Date.now();
  return {
    id,
    name:
      typeof raw.name === "string" && raw.name.trim() !== ""
        ? raw.name
        : `Set #${id}`,
    note: typeof raw.note === "string" ? raw.note : "",
    slots,
    tagIds: Array.isArray(raw.tagIds)
      ? raw.tagIds.filter((tid): tid is number => typeof tid === "number" && Number.isFinite(tid))
      : [],
    createdAt:
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : now,
    updatedAt:
      typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : now,
  };
}

function parseSetsRaw(raw: string): MedalSetDatabase | null {
  const parsed: unknown = JSON.parse(raw);
  if (!isPlainObject(parsed) || !Array.isArray(parsed.sets)) return null;
  const sets = parsed.sets
    .map((s, idx) => normalizeMedalSet(s, idx))
    .filter((s): s is MedalSet => s != null);
  const maxId = sets.reduce((max, s) => Math.max(max, s.id), 0);
  return {
    sets,
    nextSetId: Math.max(
      typeof parsed.nextSetId === "number" && Number.isFinite(parsed.nextSetId)
        ? parsed.nextSetId
        : 1,
      maxId + 1,
    ),
  };
}

function safeSaveRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // abaikan jika storage penuh/diblokir saat membuat backup
  }
}

export function createEmptySlots(): [
  MedalSlotRef | null,
  MedalSlotRef | null,
  MedalSlotRef | null,
] {
  return [null, null, null];
}

export function loadMedalSetsDatabase(): MedalSetDatabase {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { sets: [], nextSetId: 1 };
  }

  if (raw) {
    try {
      const parsed = parseSetsRaw(raw);
      if (parsed) {
        if (parsed.sets.length > 0) {
          safeSaveRaw(BACKUP_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
      safeSaveRaw(CORRUPT_BACKUP_KEY, raw);
    } catch {
      safeSaveRaw(CORRUPT_BACKUP_KEY, raw);
    }
  }

  try {
    const backupRaw = window.localStorage.getItem(BACKUP_KEY);
    if (backupRaw) {
      const backup = parseSetsRaw(backupRaw);
      if (backup && backup.sets.length > 0) return backup;
    }
  } catch {
    // abaikan jika backup tidak terbaca
  }

  return { sets: [], nextSetId: 1 };
}

export function saveMedalSetsDatabase(db: MedalSetDatabase): void {
  try {
    const serialized = JSON.stringify(db);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    if (db.sets.length > 0) {
      safeSaveRaw(BACKUP_KEY, serialized);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "QuotaExceededError") {
      throw new Error(
        "Penyimpanan browser penuh. Hapus sebagian data lama dan coba lagi.",
      );
    }
    throw new Error("Gagal menyimpan set medal ke browser.");
  }
}

export function resolveSlotCatalogItem(
  slot: MedalSlotRef | null,
  catalogIndex: MedalCatalogIndex,
): MedalCatalogItem | undefined {
  if (!slot) return undefined;
  return (
    catalogIndex.byIcon.get(slot.medalKey) ??
    catalogIndex.byId.get(slot.catalogId)
  );
}

export function getFilledSlotCount(
  slots: [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null],
): number {
  return slots.filter((s) => s != null).length;
}

export interface ComputedSetTag {
  tag: MedalTag;
  count: number; // 1 | 2 | 3
  tier: "trio" | "pair" | "single";
  effectDetail: string | null;
  shortEffect: string | null;
  pairDetail: string | null;
  trioDetail: string | null;
}

export interface ComputedSetTagSummary {
  trio: ComputedSetTag[];
  pair: ComputedSetTag[];
  single: ComputedSetTag[];
  allActive: ComputedSetTag[];
}

export function computeSetTags(
  slots: [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null],
  catalogIndex: MedalCatalogIndex,
  tagEffects: TagEffectMap | null,
): ComputedSetTagSummary {
  const counts = new Map<number, number>();
  for (const slot of slots) {
    const item = resolveSlotCatalogItem(slot, catalogIndex);
    if (!item) continue;
    // Pastikan 1 tag hanya dihitung 1x per medal
    const uniqueTagIds = new Set(item.tags);
    for (const tid of uniqueTagIds) {
      counts.set(tid, (counts.get(tid) ?? 0) + 1);
    }
  }

  const trio: ComputedSetTag[] = [];
  const pair: ComputedSetTag[] = [];
  const single: ComputedSetTag[] = [];

  for (const [tid, rawCount] of counts.entries()) {
    const tag = catalogIndex.tagById.get(tid);
    if (!tag) continue;
    const count = Math.min(3, rawCount);
    const fx = tagEffects?.[String(tid)];
    const tier: ComputedSetTag["tier"] =
      count >= 3 ? "trio" : count === 2 ? "pair" : "single";
    const effectDetail =
      tier === "trio"
        ? (fx?.trio ?? null)
        : tier === "pair"
          ? (fx?.pair ?? null)
          : null;
    const entry: ComputedSetTag = {
      tag,
      count,
      tier,
      effectDetail,
      shortEffect: getShortTagEffect(effectDetail ?? undefined),
      pairDetail: fx?.pair ?? null,
      trioDetail: fx?.trio ?? null,
    };
    if (tier === "trio") trio.push(entry);
    else if (tier === "pair") pair.push(entry);
    else single.push(entry);
  }

  const bySort = (a: ComputedSetTag, b: ComputedSetTag) =>
    a.tag.sort_id - b.tag.sort_id;

  trio.sort(bySort);
  pair.sort(bySort);
  single.sort(bySort);

  return {
    trio,
    pair,
    single,
    allActive: [...trio, ...pair],
  };
}

export interface AggregatedTagEffect {
  key: string;
  label: string;
  detail: string;
  tags: { name: string; count: number; tier: "trio" | "pair" }[];
}

/**
 * Mengelompokkan efek tag aktif yang sama (mis. beberapa tag memberi efek Skill 1 CD)
 * agar pengguna mudah melihat daftar efek tanpa duplikasi baris membingungkan.
 */
export function groupActiveTagEffects(
  activeTags: ComputedSetTag[],
): AggregatedTagEffect[] {
  const map = new Map<string, AggregatedTagEffect>();
  for (const item of activeTags) {
    if (item.tier === "single" || !item.effectDetail) continue;
    const key = item.effectDetail;
    const existing = map.get(key);
    if (existing) {
      existing.tags.push({
        name: item.tag.name,
        count: item.count,
        tier: item.tier,
      });
    } else {
      map.set(key, {
        key,
        label: item.shortEffect ?? item.effectDetail,
        detail: item.effectDetail,
        tags: [{ name: item.tag.name, count: item.count, tier: item.tier }],
      });
    }
  }
  return Array.from(map.values());
}

export function sortMedalSets(
  sets: MedalSet[],
  sortBy: MedalSetSortOption,
  catalogIndex: MedalCatalogIndex,
  tagEffects: TagEffectMap | null,
): MedalSet[] {
  const copy = [...sets];
  if (sortBy === "name") {
    return copy.sort((a, b) => a.name.localeCompare(b.name, "id"));
  }
  if (sortBy === "trio") {
    return copy.sort((a, b) => {
      const sa = computeSetTags(a.slots, catalogIndex, tagEffects);
      const sb = computeSetTags(b.slots, catalogIndex, tagEffects);
      if (sb.trio.length !== sa.trio.length) {
        return sb.trio.length - sa.trio.length;
      }
      if (sb.pair.length !== sa.pair.length) {
        return sb.pair.length - sa.pair.length;
      }
      return b.updatedAt - a.updatedAt;
    });
  }
  return copy.sort((a, b) => b.updatedAt - a.updatedAt);
}
