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

export function createEmptySlots(): [
  MedalSlotRef | null,
  MedalSlotRef | null,
  MedalSlotRef | null,
] {
  return [null, null, null];
}

export function loadMedalSetsDatabase(): MedalSetDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sets: [], nextSetId: 1 };
    const parsed = JSON.parse(raw) as Partial<MedalSetDatabase>;
    if (!Array.isArray(parsed.sets)) return { sets: [], nextSetId: 1 };
    const maxId = parsed.sets.reduce((max, s) => Math.max(max, s.id ?? 0), 0);
    return {
      sets: parsed.sets,
      nextSetId: Math.max(parsed.nextSetId ?? 1, maxId + 1),
    };
  } catch {
    return { sets: [], nextSetId: 1 };
  }
}

export function saveMedalSetsDatabase(db: MedalSetDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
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
