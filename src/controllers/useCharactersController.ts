import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  applySortOrderSlots,
  getCharacterSummary,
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
  const [managingTags, setManagingTags] = useState(false);
  const [photoEditingId, setPhotoEditingId] = useState<number | null>(null);

  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOrder, setDragOrder] = useState<number[] | null>(null);
  const dragRef = useRef<{
    id: number;
    original: number[];
    order: number[];
  } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const didDragResetTimerRef = useRef<number | null>(null);
  const pointerStateRef = useRef<{
    id: number;
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);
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

  const latestRef = useRef({
    db,
    visibleCharacters,
    sortBy,
    showNotice,
  });

  useEffect(() => {
    latestRef.current = {
      db,
      visibleCharacters,
      sortBy,
      showNotice,
    };
  }, [db, visibleCharacters, sortBy, showNotice]);

  const setSortBy = (next: SortOption) => {
    setSortByState(next);
  };

  const addMedalFromCatalog = (item: MedalCatalogItem) => {
    if (item.event) {
      setAdding(false);
      showNotice(
        "Medal event tidak bisa ditambahkan ke Tracking Medal Warna.",
        "error",
      );
      return;
    }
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
    if (item.event) {
      showNotice(
        "Medal event tidak bisa dipakai di Tracking Medal Warna.",
        "error",
      );
      return;
    }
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

  const clearHoldTimer = () => {
    if (holdTimerRef.current != null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const stopAutoScroll = () => {
    if (scrollRafRef.current != null) {
      window.cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = null;
    }
  };

  const detachDragListeners = () => {
    if (cleanupListenersRef.current) {
      cleanupListenersRef.current();
      cleanupListenersRef.current = null;
    }
  };

  const markDidDrag = () => {
    didDragRef.current = true;
    if (didDragResetTimerRef.current != null) {
      window.clearTimeout(didDragResetTimerRef.current);
    }
    didDragResetTimerRef.current = window.setTimeout(() => {
      didDragRef.current = false;
      didDragResetTimerRef.current = null;
    }, 350);
  };

  const consumeDidDrag = () => {
    const hadDrag = didDragRef.current;
    didDragRef.current = false;
    if (didDragResetTimerRef.current != null) {
      window.clearTimeout(didDragResetTimerRef.current);
      didDragResetTimerRef.current = null;
    }
    return hadDrag;
  };

  const commitReorder = (orderedIds: number[]) => {
    const { db: currentDb, showNotice: notify } = latestRef.current;
    setDragId(null);
    setDragOrder(null);
    dragRef.current = null;
    try {
      persist({
        ...currentDb,
        characters: applySortOrderSlots(currentDb.characters, orderedIds),
      });
      notify("Urutan tersimpan.");
    } catch {
      notify("Gagal menyimpan urutan. Coba lagi.", "error");
    }
  };

  const moveCard = (id: number, dir: -1 | 1) => {
    if (latestRef.current.sortBy !== "manual") {
      latestRef.current.showNotice(
        "Ubah urutan ke Manual untuk menggeser kartu.",
      );
      return;
    }
    const ids = latestRef.current.visibleCharacters.map((c) => c.id);
    const idx = ids.indexOf(id);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    const current = next[idx]!;
    next[idx] = next[swap]!;
    next[swap] = current;
    commitReorder(next);
  };

  const updateDragPosition = (clientX: number, clientY: number) => {
    const drag = dragRef.current;
    if (!drag) return;

    const others = drag.order.filter((itemId) => itemId !== drag.id);
    const twoCol = window.innerWidth >= 1280;
    let insertAt = others.length;

    for (let i = 0; i < others.length; i++) {
      const el = cardRefs.current.get(others[i]!);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const before = twoCol
        ? clientY < rect.top + 4 ||
          (clientY <= rect.bottom - 4 && clientX < rect.left + rect.width / 2)
        : clientY < rect.top + rect.height / 2;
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
    if (next.some((itemId, i) => itemId !== drag.order[i])) {
      drag.order = next;
      setDragOrder(next);
    }
  };

  const startAutoScrollLoop = () => {
    stopAutoScroll();
    const tick = () => {
      const drag = dragRef.current;
      const ps = pointerStateRef.current;
      if (!drag || !ps) {
        scrollRafRef.current = null;
        return;
      }

      const container = scrollContainerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        const edge = 72;
        let delta = 0;
        if (ps.lastY < rect.top + edge) {
          const ratio = Math.min(1, (rect.top + edge - ps.lastY) / edge);
          delta = -Math.ceil(4 + ratio * 10);
        } else if (ps.lastY > rect.bottom - edge) {
          const ratio = Math.min(1, (ps.lastY - (rect.bottom - edge)) / edge);
          delta = Math.ceil(4 + ratio * 10);
        }
        if (delta !== 0) {
          container.scrollTop += delta;
          updateDragPosition(ps.lastX, ps.lastY);
        }
      }

      scrollRafRef.current = window.requestAnimationFrame(tick);
    };
    scrollRafRef.current = window.requestAnimationFrame(tick);
  };

  const finishInteraction = (commit: boolean) => {
    clearHoldTimer();
    stopAutoScroll();
    detachDragListeners();
    pointerStateRef.current = null;

    const drag = dragRef.current;
    if (!drag) return;

    const changed = drag.order.some((itemId, i) => itemId !== drag.original[i]);
    if (commit && changed) {
      commitReorder(drag.order);
    } else {
      dragRef.current = null;
      setDragId(null);
      setDragOrder(null);
    }
  };

  const activateDrag = () => {
    clearHoldTimer();
    const ps = pointerStateRef.current;
    if (!ps || dragRef.current) return;

    const { sortBy: currentSort, visibleCharacters: list, showNotice: notify } =
      latestRef.current;

    if (currentSort !== "manual") {
      markDidDrag();
      notify("Ubah urutan ke Manual untuk menggeser kartu.");
      finishInteraction(false);
      return;
    }

    if (list.length < 2) {
      finishInteraction(false);
      return;
    }

    const order = list.map((c) => c.id);
    dragRef.current = { id: ps.id, original: order, order };
    markDidDrag();
    setDragId(ps.id);
    setDragOrder(order);

    try {
      navigator.vibrate?.(15);
    } catch {
      // abaikan jika perangkat tidak mendukung getar
    }
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // abaikan
    }

    startAutoScrollLoop();
  };

  const onCardPointerDown = (
    e: ReactPointerEvent<HTMLElement>,
    id: number,
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("[data-no-drag]")) return;

    finishInteraction(false);
    didDragRef.current = false;

    const state = {
      id,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    pointerStateRef.current = state;

    const holdDelay = e.pointerType === "mouse" ? 180 : 300;
    holdTimerRef.current = window.setTimeout(() => {
      activateDrag();
    }, holdDelay);

    const onWindowPointerMove = (ev: PointerEvent) => {
      const ps = pointerStateRef.current;
      if (!ps || ev.pointerId !== ps.pointerId) return;
      ps.lastX = ev.clientX;
      ps.lastY = ev.clientY;

      if (!dragRef.current) {
        const dist = Math.hypot(
          ev.clientX - ps.startX,
          ev.clientY - ps.startY,
        );
        if (ps.pointerType === "mouse") {
          if (dist > 6) activateDrag();
        } else if (dist > 8) {
          // Pengguna sedang scroll vertikal di HP
          finishInteraction(false);
        }
        return;
      }

      updateDragPosition(ev.clientX, ev.clientY);
    };

    const onWindowTouchMove = (ev: TouchEvent) => {
      if (!dragRef.current) return;
      ev.preventDefault();
      const touch = ev.touches[0];
      if (!touch) return;
      const ps = pointerStateRef.current;
      if (ps) {
        ps.lastX = touch.clientX;
        ps.lastY = touch.clientY;
      }
      updateDragPosition(touch.clientX, touch.clientY);
    };

    const onWindowPointerUp = (ev: PointerEvent) => {
      const ps = pointerStateRef.current;
      if (!ps || ev.pointerId !== ps.pointerId) return;
      const wasDragging = dragRef.current != null;
      if (wasDragging) markDidDrag();
      finishInteraction(true);
    };

    const onWindowPointerCancel = (ev: PointerEvent) => {
      const ps = pointerStateRef.current;
      if (!ps || ev.pointerId !== ps.pointerId) return;
      finishInteraction(false);
    };

    const onWindowKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && dragRef.current) {
        ev.preventDefault();
        finishInteraction(false);
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerCancel);
    window.addEventListener("touchmove", onWindowTouchMove, { passive: false });
    window.addEventListener("keydown", onWindowKeyDown);

    cleanupListenersRef.current = () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerCancel);
      window.removeEventListener("touchmove", onWindowTouchMove);
      window.removeEventListener("keydown", onWindowKeyDown);
    };
  };

  useEffect(() => {
    return () => {
      clearHoldTimer();
      stopAutoScroll();
      detachDragListeners();
      if (didDragResetTimerRef.current != null) {
        window.clearTimeout(didDragResetTimerRef.current);
      }
    };
  }, []);

  const openAdding = () => {
    finishInteraction(false);
    setEditingId(null);
    setManagingTags(false);
    setAdding(true);
  };

  const openManagingTags = () => {
    finishInteraction(false);
    setEditingId(null);
    setAdding(false);
    setManagingTags(true);
  };

  const registerScrollContainer = (el: HTMLElement | null) => {
    scrollContainerRef.current = el;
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
    managingTags,
    setManagingTags,
    openManagingTags,
    photoEditingId,
    setPhotoEditingId,
    photoCharacter,
    dragId,
    registerScrollContainer,
    registerCardRef,
    onCardPointerDown,
    consumeDidDrag,
    moveCard,
    addMedalFromCatalog,
    updateCharacter,
    deleteCharacter,
    setPieces,
    setCharacterMedal,
  };
}
