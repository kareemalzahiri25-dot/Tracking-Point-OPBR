import { useMemo, useState } from "react";
import type {
  MedalCatalogIndex,
  TagEffectMap,
} from "../models/medalCatalog.model";
import {
  computeSetTags,
  getFilledSlotCount,
  loadMedalSetsDatabase,
  resolveSlotCatalogItem,
  saveMedalSetsDatabase,
  sortMedalSets,
  type MedalSet,
  type MedalSetDatabase,
  type MedalSetFilterState,
  type MedalSetSortOption,
  type MedalSlotRef,
} from "../models/medalSet.model";
import type { Tag } from "../models/tag.model";
import type { ToastKind } from "./useToastController";

export interface MedalSetFormValues {
  name: string;
  note: string;
  slots: [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null];
  tagIds: number[];
}

export function useMedalSetsController(
  showNotice: (msg: string, kind?: ToastKind) => void,
  catalogIndex: MedalCatalogIndex,
  tagEffects: TagEffectMap | null,
  availableTags: Tag[],
) {
  const [db, setDb] = useState<MedalSetDatabase>(() => loadMedalSetsDatabase());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MedalSetFilterState>({ kind: "all" });
  const [sortBy, setSortBy] = useState<MedalSetSortOption>("newest");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const persist = (next: MedalSetDatabase) => {
    saveMedalSetsDatabase(next);
    setDb(next);
  };

  const effectiveFilter: MedalSetFilterState = useMemo(() => {
    if (
      filter.kind === "tag" &&
      !availableTags.some((t) => t.id === filter.id)
    ) {
      return { kind: "all" };
    }
    return filter;
  }, [filter, availableTags]);

  const summary = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    for (const s of db.sets) {
      if (getFilledSlotCount(s.slots) >= 3) complete += 1;
      else incomplete += 1;
    }
    return { total: db.sets.length, complete, incomplete };
  }, [db.sets]);

  const tagCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of db.sets) {
      for (const tid of s.tagIds) {
        map.set(tid, (map.get(tid) ?? 0) + 1);
      }
    }
    return map;
  }, [db.sets]);

  const visibleSets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = db.sets.filter((s) => {
      const filled = getFilledSlotCount(s.slots);
      if (effectiveFilter.kind === "complete" && filled < 3) return false;
      if (effectiveFilter.kind === "incomplete" && filled >= 3) return false;
      if (
        effectiveFilter.kind === "tag" &&
        !s.tagIds.includes(effectiveFilter.id)
      ) {
        return false;
      }
      if (q) {
        const slotNames = s.slots
          .map((slot) => {
            const item = resolveSlotCatalogItem(slot, catalogIndex);
            return item?.name ?? slot?.name ?? "";
          })
          .join(" ");
        const activeTags = computeSetTags(s.slots, catalogIndex, tagEffects)
          .allActive.map((t) => `${t.tag.name} ${t.shortEffect ?? ""}`)
          .join(" ");
        const hay = `${s.name} ${s.note} ${slotNames} ${activeTags}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortMedalSets(filtered, sortBy, catalogIndex, tagEffects);
  }, [db.sets, search, effectiveFilter, sortBy, catalogIndex, tagEffects]);

  const addSet = (values: MedalSetFormValues) => {
    const now = Date.now();
    const nextSet: MedalSet = {
      id: db.nextSetId,
      name: values.name.trim(),
      note: values.note.trim(),
      slots: values.slots,
      tagIds: values.tagIds,
      createdAt: now,
      updatedAt: now,
    };
    persist({
      sets: [nextSet, ...db.sets],
      nextSetId: db.nextSetId + 1,
    });
    setCreating(false);
    showNotice(`Set "${nextSet.name}" tersimpan.`);
  };

  const updateSet = (id: number, values: MedalSetFormValues) => {
    const now = Date.now();
    persist({
      ...db,
      sets: db.sets.map((s) =>
        s.id === id
          ? {
              ...s,
              name: values.name.trim(),
              note: values.note.trim(),
              slots: values.slots,
              tagIds: values.tagIds,
              updatedAt: now,
            }
          : s,
      ),
    });
    setEditingId(null);
    showNotice(`Set "${values.name.trim()}" diperbarui.`);
  };

  const deleteSet = (id: number) => {
    const name = db.sets.find((s) => s.id === id)?.name ?? "Set medal";
    persist({
      ...db,
      sets: db.sets.filter((s) => s.id !== id),
    });
    setEditingId(null);
    showNotice(`Set "${name}" dihapus.`);
  };

  const duplicateSet = (id: number) => {
    const source = db.sets.find((s) => s.id === id);
    if (!source) return;
    const now = Date.now();
    const copy: MedalSet = {
      id: db.nextSetId,
      name: `${source.name} (Salinan)`,
      note: source.note,
      slots: [
        source.slots[0] ? { ...source.slots[0] } : null,
        source.slots[1] ? { ...source.slots[1] } : null,
        source.slots[2] ? { ...source.slots[2] } : null,
      ],
      tagIds: [...source.tagIds],
      createdAt: now,
      updatedAt: now,
    };
    persist({
      sets: [copy, ...db.sets],
      nextSetId: db.nextSetId + 1,
    });
    setEditingId(null);
    showNotice(`Set "${copy.name}" dibuat.`);
  };

  const editingSet = db.sets.find((s) => s.id === editingId) ?? null;

  return {
    sets: db.sets,
    visibleSets,
    summary,
    tagCounts,
    search,
    setSearch,
    filter: effectiveFilter,
    setFilter,
    sortBy,
    setSortBy,
    creating,
    setCreating,
    openCreating: () => {
      setEditingId(null);
      setCreating(true);
    },
    editingId,
    setEditingId,
    editingSet,
    addSet,
    updateSet,
    deleteSet,
    duplicateSet,
  };
}
