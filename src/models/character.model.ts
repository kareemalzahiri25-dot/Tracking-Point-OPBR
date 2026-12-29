import { DEFAULT_PHOTOS } from "../assets/photos";
import type { NewTagInput } from "./tag.model";

export interface Character {
  id: number;
  name: string;
  target: number | null;
  score: number | null;
  pieces: number;
  photoDataUrl: string | null;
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
  tagIds: number[];
  newTags: NewTagInput[];
}

export type FilterState =
  | { kind: "all" }
  | { kind: "untagged" }
  | { kind: "tag"; id: number };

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

export function getDisplayPhoto(c: Character): string | null {
  if (c.photoDataUrl) return c.photoDataUrl;
  if (!c.photoHidden && c.hasDefaultPhoto) {
    return DEFAULT_PHOTOS[c.id] ?? null;
  }
  return null;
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
