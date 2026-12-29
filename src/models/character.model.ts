import { getMedalSrc } from "../assets/medals/library";
import { DEFAULT_PHOTOS, isDefaultMedalId } from "../assets/photos";
import type { NewTagInput } from "./tag.model";

export interface Character {
  id: number;
  name: string;
  target: number | null;
  score: number | null;
  pieces: number;
  photoDataUrl: string | null;
  /** Referensi ke gambar medal reusable di MEDAL_LIBRARY (opsional). */
  medalKey?: string | null;
  photoHidden: boolean;
  hasDefaultPhoto: boolean;
  tagIds: number[];
  sortOrder: number;
  updatedAt?: number;
}

export interface CharacterFormValues {
  name: string;
  target: number | null;
  score: number | null;
  pieces: number;
  photoDataUrl: string | null;
  medalKey?: string | null;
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

export const MAX_CHARACTER_NAME_LENGTH = 80;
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
): Character[] {
  if (sortBy === "manual") return chars;
  const copy = [...chars];
  if (sortBy === "name") {
    return copy.sort((a, b) => a.name.localeCompare(b.name, "id"));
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
  if (c.photoDataUrl) return c.photoDataUrl;
  if (!c.photoHidden && c.medalKey) {
    const medalSrc = getMedalSrc(c.medalKey);
    if (medalSrc) return medalSrc;
  }
  if (!c.photoHidden && c.hasDefaultPhoto) {
    return DEFAULT_PHOTOS[c.id] ?? null;
  }
  return null;
}

/** True bila foto yang sedang tampil adalah ikon medal bulat transparan (cocok pakai object-contain). */
export function isRoundMedalDisplay(c: Character): boolean {
  if (c.photoDataUrl || c.photoHidden) return false;
  if (c.medalKey && getMedalSrc(c.medalKey)) return true;
  return c.hasDefaultPhoto && isDefaultMedalId(c.id);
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
