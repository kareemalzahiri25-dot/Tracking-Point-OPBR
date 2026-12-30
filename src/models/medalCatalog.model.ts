export interface MedalTag {
  id: number;
  name: string;
  category: number;
  sort_id: number;
}

export interface MedalAffectType {
  id: number;
  name: string;
  type_ids: number[];
}

export interface MedalCatalogItem {
  id: number;
  name: string;
  icon: string;
  event: boolean;
  type: number;
  tags: number[];
  aff?: number;
  trait?: string;
  char?: string;
}

export interface MedalCatalog {
  source: string;
  total: number;
  tags: MedalTag[];
  affect_types: MedalAffectType[];
  medals: MedalCatalogItem[];
}

export type MedalKindFilter = "all" | "normal" | "event";

export const TAG_CATEGORY_LABELS: Record<number, string> = {
  1: "Arc / Laut",
  2: "Kru / Afiliasi",
  3: "Buah Iblis",
  4: "Peran",
  5: "Ras",
  6: "Kemampuan",
  7: "Gelar / Status",
  8: "Keluarga / Suku",
  9: "Kelompok Lain",
};

let cachedCatalog: MedalCatalog | null = null;
let inflightPromise: Promise<MedalCatalog> | null = null;

export function getCachedMedalCatalog(): MedalCatalog | null {
  return cachedCatalog;
}

export async function loadMedalCatalog(): Promise<MedalCatalog> {
  if (cachedCatalog) return cachedCatalog;
  if (!inflightPromise) {
    inflightPromise = fetch("/medal-assets/medals-catalog.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Gagal memuat katalog medal (HTTP ${res.status})`);
        }
        return res.json() as Promise<MedalCatalog>;
      })
      .then((data) => {
        cachedCatalog = data;
        return data;
      })
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

export interface MedalFilterState {
  query: string;
  kind: MedalKindFilter;
  affectTypeId: number | null;
  tagIds: number[];
}

export interface MedalCatalogIndex {
  byIcon: Map<string, MedalCatalogItem>;
  byId: Map<number, MedalCatalogItem>;
  tagById: Map<number, MedalTag>;
}

export function getMedalIconSrc(iconKey: string | null | undefined): string | null {
  if (!iconKey) return null;
  return `/medal-assets/medals/${iconKey}.webp`;
}

export function buildCatalogIndex(catalog: MedalCatalog | null): MedalCatalogIndex {
  const byIcon = new Map<string, MedalCatalogItem>();
  const byId = new Map<number, MedalCatalogItem>();
  const tagById = new Map<number, MedalTag>();

  if (catalog) {
    for (const item of catalog.medals) {
      byIcon.set(item.icon, item);
      byId.set(item.id, item);
    }
    for (const tag of catalog.tags) {
      tagById.set(tag.id, tag);
    }
  }

  return { byIcon, byId, tagById };
}

export function filterCatalogMedals(
  medals: MedalCatalogItem[],
  affectTypes: MedalAffectType[],
  filter: MedalFilterState,
): MedalCatalogItem[] {
  const q = filter.query.trim().toLowerCase();
  let allowedAffs: Set<number> | null = null;
  if (filter.affectTypeId != null) {
    const aff = affectTypes.find((a) => a.id === filter.affectTypeId);
    if (aff) {
      allowedAffs = new Set(aff.type_ids);
    }
  }

  return medals.filter((m) => {
    if (filter.kind === "normal" && m.event) return false;
    if (filter.kind === "event" && !m.event) return false;
    if (allowedAffs && (m.aff == null || !allowedAffs.has(m.aff))) return false;
    if (filter.tagIds.length > 0) {
      for (const tid of filter.tagIds) {
        if (!m.tags.includes(tid)) return false;
      }
    }
    if (q) {
      const hay = `${m.name} ${m.char ?? ""} ${m.trait ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
