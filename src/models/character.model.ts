import { getMedalIconSrc } from "./medalCatalog.model";
import type { NewTagInput } from "./tag.model";

export interface Character {
  id: number;
  /** ID resmi medal dari medals-catalog.json. */
  catalogId: number | null;
  /** Key ikon resmi medal (mis. img_icon_medal_310200351). */
  medalKey: string | null;
  /** Snapshot nama resmi saat ditambahkan (fallback sebelum katalog termuat). */
  name: string;
  target: number | null;
  score: number | null;
  pieces: number;
  /** Tag mandiri buatan pengguna (tidak menimpa tag resmi katalog). */
  tagIds: number[];
  sortOrder: number;
  updatedAt?: number;
}

export interface CharacterFormValues {
  target: number | null;
  score: number | null;
  pieces: number;
  tagIds: number[];
  newTags: NewTagInput[];
}

export type FilterState =
  | { kind: "all" }
  | { kind: "ready" }
  | { kind: "push" }
  | { kind: "reached" }
  | { kind: "untagged" }
  | { kind: "tag"; id: number };

export type SortOption = "manual" | "ready" | "progress" | "name";

export interface CharacterSummary {
  total: number;
  ready: number;
  push: number;
  reached: number;
  untagged: number;
}

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "ready", label: "Siap craft dulu" },
  { value: "progress", label: "Progres tertinggi" },
  { value: "name", label: "Nama A–Z" },
];

export const MAX_PIECES = 3;

export function formatNumber(n: number | null | undefined): string {
  return n == null ? "—" : n.toLocaleString("id-ID");
}

export function parseNumber(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number(digits);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(999_999_999, parsed);
}

export function getSisaText(c: {
  target: number | null;
  score: number | null;
}): string | null {
  if (c.target == null || c.score == null) return null;
  return c.score >= c.target
    ? "Target tercapai"
    : `Sisa ${formatNumber(c.target - c.score)} lagi`;
}

export function getProgressPercent(c: {
  target: number | null;
  score: number | null;
}): number | null {
  if (c.target == null || c.target <= 0 || c.score == null) return null;
  return Math.min(100, Math.max(0, Math.round((c.score / c.target) * 100)));
}

export function isTargetReached(c: {
  target: number | null;
  score: number | null;
}): boolean {
  return c.target != null && c.score != null && c.score >= c.target;
}

export function isInProgress(c: {
  target: number | null;
  score: number | null;
  pieces: number;
}): boolean {
  if (c.pieces >= MAX_PIECES) return false;
  if (isTargetReached(c)) return false;
  return c.pieces > 0 || (c.score != null && c.score > 0);
}

export function getCharacterSummary(chars: Character[]): CharacterSummary {
  let ready = 0;
  let push = 0;
  let reached = 0;
  let untagged = 0;

  for (const c of chars) {
    if (c.pieces >= MAX_PIECES) ready += 1;
    if (isTargetReached(c)) reached += 1;
    if (isInProgress(c)) push += 1;
    if (c.tagIds.length === 0) untagged += 1;
  }

  return { total: chars.length, ready, push, reached, untagged };
}

export function sortCharacters(
  chars: Character[],
  sortBy: SortOption,
  getDisplayName?: (c: Character) => string,
): Character[] {
  if (sortBy === "manual") return chars;
  const copy = [...chars];
  if (sortBy === "name") {
    return copy.sort((a, b) => {
      const na = getDisplayName ? getDisplayName(a) : a.name;
      const nb = getDisplayName ? getDisplayName(b) : b.name;
      return na.localeCompare(nb, "id");
    });
  }
  if (sortBy === "ready") {
    return copy.sort((a, b) => {
      if (b.pieces !== a.pieces) return b.pieces - a.pieces;
      const pa = getProgressPercent(a) ?? -1;
      const pb = getProgressPercent(b) ?? -1;
      if (pb !== pa) return pb - pa;
      return a.sortOrder - b.sortOrder;
    });
  }
  if (sortBy === "progress") {
    return copy.sort((a, b) => {
      const pa = getProgressPercent(a) ?? -1;
      const pb = getProgressPercent(b) ?? -1;
      if (pb !== pa) return pb - pa;
      if (b.pieces !== a.pieces) return b.pieces - a.pieces;
      return a.sortOrder - b.sortOrder;
    });
  }
  return copy;
}

export function getDisplayPhoto(c: Character): string | null {
  return getMedalIconSrc(c.medalKey);
}

/**
 * Mengurutkan ulang hanya kartu yang sedang tampil; posisi kartu tersembunyi
 * (mis. saat filter aktif) tetap di slot aslinya.
 */
export function reorderVisibleCharacters(
  chars: Character[],
  orderedIds: number[],
): Character[] {
  const byId = new Map(chars.map((c) => [c.id, c]));
  const queue = orderedIds
    .map((id) => byId.get(id))
    .filter((c): c is Character => c != null);
  const visibleSet = new Set(orderedIds);
  let i = 0;

  return chars.map((c) => {
    if (!visibleSet.has(c.id)) return c;
    const next = queue[i];
    i += 1;
    return next ?? c;
  });
}

export function applySortOrderSlots(
  chars: Character[],
  orderedIds: number[],
): Character[] {
  const reordered = reorderVisibleCharacters(chars, orderedIds);
  return reordered.map((c, index) => ({ ...c, sortOrder: index }));
}
