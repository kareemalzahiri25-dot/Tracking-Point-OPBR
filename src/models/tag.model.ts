export type TagColor =
  | "oranye"
  | "merah"
  | "pink"
  | "ungu"
  | "biru"
  | "teal"
  | "hijau"
  | "kuning"
  | "abu";

export interface Tag {
  id: number;
  name: string;
  color: TagColor;
  createdAt?: number;
}

export interface TagWithCount extends Tag {
  count: number;
}

export interface NewTagInput {
  name: string;
  color: TagColor;
}

export interface TagColorPreset {
  key: TagColor;
  label: string;
  bg: string;
  fg: string;
}

export const TAG_COLORS: TagColorPreset[] = [
  { key: "oranye", label: "Oranye", bg: "#c2410c", fg: "#ffffff" },
  { key: "merah", label: "Merah", bg: "#b91c1c", fg: "#ffffff" },
  { key: "pink", label: "Pink", bg: "#be185d", fg: "#ffffff" },
  { key: "ungu", label: "Ungu", bg: "#6d28d9", fg: "#ffffff" },
  { key: "biru", label: "Biru", bg: "#1d4ed8", fg: "#ffffff" },
  { key: "teal", label: "Teal", bg: "#0f766e", fg: "#ffffff" },
  { key: "hijau", label: "Hijau", bg: "#15803d", fg: "#ffffff" },
  { key: "kuning", label: "Kuning", bg: "#eab308", fg: "#1a1200" },
  { key: "abu", label: "Abu-abu", bg: "#475569", fg: "#ffffff" },
];

export const MAX_TAG_NAME_LENGTH = 40;

export function getTagColor(key: TagColor): TagColorPreset {
  return TAG_COLORS.find((c) => c.key === key) ?? TAG_COLORS[0]!;
}

export function validateTagName(
  rawName: string,
  existingTags: Tag[],
  exceptId?: number,
): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) return "Nama tag tidak boleh kosong.";
  if (trimmed.length > MAX_TAG_NAME_LENGTH) {
    return `Nama tag maksimal ${MAX_TAG_NAME_LENGTH} karakter.`;
  }
  const duplicate = existingTags.some(
    (t) => t.id !== exceptId && t.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) return "Nama tag sudah dipakai. Pakai nama lain.";
  return null;
}
