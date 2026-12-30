import {
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  applySortOrderSlots,
  getCharacterSummary,
  isInProgress,
  isTargetReached,
  MAX_PIECES,
  sortCharacters,
  type Character,
  type CharacterFormValues,
  type FilterState,
  type SortOption,
} from "../models/character.model";
import type {
  MedalCatalogIndex,
  MedalCatalogItem,
} from "../models/medalCatalog.model";
import {
  loadDatabase,
  resolveTagsForCharacter,
  saveDatabase,
  type AppDatabase,
} from "../models/storage.model";
import type { ToastKind } from "./useToastController";

export function useCharactersController(
  showNotice: (msg: string, kind?: ToastKind) => void,
  catalogIndex: MedalCatalogIndex,
) {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterState>({ kind: "all" });
  const [sortBy, setSortByState] = useState<SortOption>("manual");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [sorting, setSorting] = useState(false);
  const [managingTags, setManagingTags] = useState(false);
  const [photoEditingId, setPhotoEditingId] = useState<number | null>(null);

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOrder, setDragOrder] = useState<number[] | null>(null);
  const dragRef = useRef<{
    id: number;
    original: number[];
    order: number[];
  } | null>(null);
  const cardRefs = useRef(new Map<number, HTMLElement>());

  const persist = (next: AppDatabase) => {
    saveDatabase(next);
    setDb(next);
  };

  const getCatalogItem = (c: Character): MedalCatalogItem | undefined => {
    if (c.medalKey) {
      const byKey = catalogIndex.byIcon.get(c.medalKey);
      if (byKey) return byKey;
    }
    if (c.catalogId != null) {
      return catalogIndex.byId.get(c.catalogId);
    }
    return undefined;
  };

  const getDisplayName = (c: Character): string =>
    getCatalogItem(c)?.name ?? c.name;

  const addedMedalKeys = useMemo(() => {
    const set = new Set<string>();
    for (const c of db.characters) {
      if (c.medalKey) set.add(c.medalKey);
    }
    return set;
  }, [db.characters]);

  const summary = useMemo(
    () => getCharacterSummary(db.characters),
    [db.characters],
  );

  const effectiveFilter: FilterState = useMemo(() => {
    if (filter.kind === "tag" && !db.tags.some((t) => t.id === filter.id)) {
      return { kind: "all" };
    }
    return filter;
  }, [filter, db.tags]);

  const filterActive = effectiveFilter.kind !== "all" || search.trim() !== "";

  const visibleCharacters = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = db.characters.filter((c) => {
      if (effectiveFilter.kind === "ready" && c.pieces < MAX_PIECES) {
        return false;
      }
      if (effectiveFilter.kind === "push" && !isInProgress(c)) {
        return false;
      }
      if (effectiveFilter.kind === "reached" && !isTargetReached(c)) {
        return false;
      }
      if (effectiveFilter.kind === "untagged" && c.tagIds.length > 0) {
        return false;
      }
      if (
        effectiveFilter.kind === "tag" &&
        !c.tagIds.includes(effectiveFilter.id)
      ) {
        return false;
      }
      if (query) {
        const item = getCatalogItem(c);
        const officialTagNames = item
          ? item.tags
              .map((tid) => catalogIndex.tagById.get(tid)?.name ?? "")
              .join(" ")
          : "";
        const hay = [
          item?.name ?? c.name,
          item?.id ?? c.catalogId ?? "",
          item?.char ?? "",
          officialTagNames,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const sorted = sortCharacters(filtered, sortBy, getDisplayName);

    if (!dragOrder || sortBy !== "manual") return sorted;
    const byId = new Map(sorted.map((c) => [c.id, c]));
    const ordered = dragOrder
      .map((id) => byId.get(id))
      .filter((c): c is Character => c != null);
    return ordered.length === sorted.length ? ordered : sorted;
  }, [db.characters, search, effectiveFilter, sortBy, dragOrder, catalogIndex]);

  const setSortBy = (next: SortOption) => {
    setSortByState(next);
    if (next !== "manual") {
      setSorting(false);
    }
  };

  const addMedalFromCatalog = (item: MedalCatalogItem) => {
    const duplicate = db.characters.find(
      (c) => c.medalKey === item.icon || c.catalogId === item.id,
    );
    if (duplicate) {
      setAdding(false);
      showNotice(`${item.name} sudah ada di daftar tracking.`);
      return;
    }

    const maxSort = db.characters.reduce(
      (max, c) => Math.max(max, c.sortOrder),
      -1,
    );
    const initialTagIds =
      effectiveFilter.kind === "tag" ? [effectiveFilter.id] : [];

    const newChar: Character = {
      id: db.nextCharacterId,
      catalogId: item.id,
      medalKey: item.icon,
      name: item.name,
      target: null,
      score: null,
      pieces: 0,
      tagIds: initialTagIds,
      sortOrder: maxSort + 1,
      updatedAt: Date.now(),
    };

    persist({
      ...db,
      characters: [...db.characters, newChar],
      nextCharacterId: db.nextCharacterId + 1,
    });
    setAdding(false);
    showNotice(`${item.name} ditambahkan. Ketuk kartu untuk atur target & tag.`);
  };

  const updateCharacter = (id: number, values: CharacterFormValues) => {
    const { tags, nextTagId, resolvedTagIds } = resolveTagsForCharacter(
      db,
      values.tagIds,
      values.newTags,
    );
    const targetChar = db.characters.find((c) => c.id === id);
    const displayName = targetChar ? getDisplayName(targetChar) : "Medal";
    const nextChars = db.characters.map((c) =>
      c.id === id
        ? {
            ...c,
            target: values.target,
            score: values.score,
            pieces: values.pieces,
            tagIds: resolvedTagIds,
            updatedAt: Date.now(),
          }
        : c,
    );

    persist({
      ...db,
      characters: nextChars,
      tags,
      nextTagId,
    });
    setEditingId(null);
    showNotice(`Catatan ${displayName} tersimpan.`);
  };

  const deleteCharacter = (id: number) => {
    const target = db.characters.find((c) => c.id === id);
    const targetName = target ? getDisplayName(target) : "Medal";
    persist({
      ...db,
      characters: db.characters.filter((c) => c.id !== id),
    });
    setEditingId(null);
    showNotice(`${targetName} dihapus.`);
  };

  const setPieces = (id: number, pieces: number) => {
    const target = db.characters.find((c) => c.id === id);
    const targetName = target ? getDisplayName(target) : "Medal";
    try {
      persist({
        ...db,
        characters: db.characters.map((c) =>
          c.id === id ? { ...c, pieces, updatedAt: Date.now() } : c,
        ),
      });
      showNotice(
        pieces >= MAX_PIECES
          ? `${targetName}: 3 keping, siap craft.`
          : `${targetName}: ${pieces} dari 3 keping.`,
      );
    } catch (err) {
      showNotice(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan kepingan. Coba lagi.",
        "error",
      );
    }
  };

  const setCharacterMedal = (id: number, item: MedalCatalogItem) => {
    const duplicate = db.characters.find(
      (c) => c.id !== id && (c.medalKey === item.icon || c.catalogId === item.id),
    );
    if (duplicate) {
      showNotice(`${item.name} sudah ada di daftar tracking.`, "error");
      return;
    }

    persist({
      ...db,
      characters: db.characters.map((c) =>
        c.id === id
          ? {
              ...c,
              catalogId: item.id,
              medalKey: item.icon,
              name: item.name,
              updatedAt: Date.now(),
            }
          : c,
      ),
    });
    showNotice(`Medal diganti ke ${item.name}.`);
  };

  const commitReorder = (orderedIds: number[]) => {
    setDragId(null);
    setDragOrder(null);
    dragRef.current = null;
    try {
      persist({
        ...db,
        characters: applySortOrderSlots(db.characters, orderedIds),
      });
      showNotice("Urutan tersimpan.");
    } catch {
      showNotice("Gagal menyimpan urutan. Coba lagi.", "error");
    }
  };

  const moveCard = (id: number, dir: -1 | 1) => {
    const ids = visibleCharacters.map((c) => c.id);
    const idx = ids.indexOf(id);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    const current = next[idx]!;
    next[idx] = next[swap]!;
    next[swap] = current;
    commitReorder(next);
  };

  const onDragStart = (e: ReactPointerEvent<HTMLElement>, id: number) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const order = visibleCharacters.map((c) => c.id);
    dragRef.current = { id, original: order, order };
    setDragId(id);
    setDragOrder(order);
  };

  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (e.clientY < 90) window.scrollBy(0, -14);
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14);

    const others = drag.order.filter((id) => id !== drag.id);
    const twoCol = window.innerWidth >= 1280;
    let insertAt = others.length;

    for (let i = 0; i < others.length; i++) {
      const el = cardRefs.current.get(others[i]!);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const before = twoCol
        ? e.clientY < rect.top + 4 ||
          (e.clientY <= rect.bottom - 4 &&
            e.clientX < rect.left + rect.width / 2)
        : e.clientY < rect.top + rect.height / 2;
      if (before) {
        insertAt = i;
        break;
      }
    }

    const next = [
      ...others.slice(0, insertAt),
      drag.id,
      ...others.slice(insertAt),
    ];
    if (next.some((id, i) => id !== drag.order[i])) {
      drag.order = next;
      setDragOrder(next);
    }
  };

  const onDragEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const changed = drag.order.some((id, i) => id !== drag.original[i]);
    if (changed) {
      commitReorder(drag.order);
    } else {
      dragRef.current = null;
      setDragId(null);
      setDragOrder(null);
    }
  };

  const toggleSorting = () => {
    setSorting((prev) => {
      const next = !prev;
      if (next) {
        setSortByState("manual");
        setAdding(false);
        setEditingId(null);
        setManagingTags(false);
      }
      return next;
    });
  };

  const openAdding = () => {
    setSorting(false);
    setEditingId(null);
    setManagingTags(false);
    setAdding(true);
  };

  const openManagingTags = () => {
    setSorting(false);
    setEditingId(null);
    setAdding(false);
    setManagingTags(true);
  };

  const registerCardRef = (id: number, el: HTMLElement | null) => {
    if (el) cardRefs.current.set(id, el);
    else cardRefs.current.delete(id);
  };

  const editingCharacter =
    db.characters.find((c) => c.id === editingId) ?? null;

  const photoCharacter =
    db.characters.find((c) => c.id === photoEditingId) ?? null;

  return {
    db,
    setDb,
    characters: db.characters,
    visibleCharacters,
    addedMedalKeys,
    getCatalogItem,
    getDisplayName,
    summary,
    search,
    setSearch,
    filter: effectiveFilter,
    setFilter,
    filterActive,
    sortBy,
    setSortBy,
    adding,
    setAdding,
    openAdding,
    editingId,
    setEditingId,
    editingCharacter,
    sorting,
    setSorting,
    toggleSorting,
    managingTags,
    setManagingTags,
    openManagingTags,
    photoEditingId,
    setPhotoEditingId,
    photoCharacter,
    dragId,
    registerCardRef,
    onDragStart,
    onDragMove,
    onDragEnd,
    moveCard,
    addMedalFromCatalog,
    updateCharacter,
    deleteCharacter,
    setPieces,
    setCharacterMedal,
  };
}
