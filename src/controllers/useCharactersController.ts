import {
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { DEFAULT_MEDAL_KEY_BY_ID } from "../assets/medals/library";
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
import {
  loadDatabase,
  resolveTagsForCharacter,
  saveDatabase,
  type AppDatabase,
} from "../models/storage.model";
import type { ToastKind } from "./useToastController";

export function useCharactersController(
  showNotice: (msg: string, kind?: ToastKind) => void,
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
      if (query && !c.name.toLowerCase().includes(query)) return false;
      return true;
    });

    const sorted = sortCharacters(filtered, sortBy);

    if (!dragOrder || sortBy !== "manual") return sorted;
    const byId = new Map(sorted.map((c) => [c.id, c]));
    const ordered = dragOrder
      .map((id) => byId.get(id))
      .filter((c): c is Character => c != null);
    return ordered.length === sorted.length ? ordered : sorted;
  }, [db.characters, search, effectiveFilter, sortBy, dragOrder]);

  const setSortBy = (next: SortOption) => {
    setSortByState(next);
    if (next !== "manual") {
      setSorting(false);
    }
  };

  const addCharacter = (values: CharacterFormValues) => {
    const { tags, nextTagId, resolvedTagIds } = resolveTagsForCharacter(
      db,
      values.tagIds,
      values.newTags,
    );
    const maxSort = db.characters.reduce(
      (max, c) => Math.max(max, c.sortOrder),
      -1,
    );
    const newChar: Character = {
      id: db.nextCharacterId,
      name: values.name.trim(),
      target: values.target,
      score: values.score,
      pieces: values.pieces,
      photoDataUrl: values.photoDataUrl,
      medalKey: values.photoDataUrl ? null : (values.medalKey ?? null),
      photoHidden: false,
      hasDefaultPhoto: false,
      tagIds: resolvedTagIds,
      sortOrder: maxSort + 1,
      updatedAt: Date.now(),
    };

    persist({
      characters: [...db.characters, newChar],
      tags,
      nextCharacterId: db.nextCharacterId + 1,
      nextTagId,
    });
    setAdding(false);
    showNotice(`${newChar.name} ditambahkan.`);
  };

  const updateCharacter = (id: number, values: CharacterFormValues) => {
    const { tags, nextTagId, resolvedTagIds } = resolveTagsForCharacter(
      db,
      values.tagIds,
      values.newTags,
    );
    const nextChars = db.characters.map((c) =>
      c.id === id
        ? {
            ...c,
            name: values.name.trim(),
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
    showNotice(`Catatan ${values.name.trim()} tersimpan.`);
  };

  const deleteCharacter = (id: number) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Karakter";
    persist({
      ...db,
      characters: db.characters.filter((c) => c.id !== id),
    });
    setEditingId(null);
    showNotice(`${targetName} dihapus.`);
  };

  const setPieces = (id: number, pieces: number) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Medal";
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

  const setCharacterPhoto = (id: number, photoDataUrl: string) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Karakter";
    persist({
      ...db,
      characters: db.characters.map((c) =>
        c.id === id
          ? {
              ...c,
              photoDataUrl,
              medalKey: null,
              photoHidden: false,
              updatedAt: Date.now(),
            }
          : c,
      ),
    });
    showNotice(`Foto ${targetName} tersimpan.`);
  };

  const setCharacterMedal = (id: number, medalKey: string) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Karakter";
    persist({
      ...db,
      characters: db.characters.map((c) =>
        c.id === id
          ? {
              ...c,
              photoDataUrl: null,
              medalKey,
              photoHidden: false,
              updatedAt: Date.now(),
            }
          : c,
      ),
    });
    showNotice(`Gambar medal ${targetName} diperbarui.`);
  };

  const restoreDefaultPhoto = (id: number) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Karakter";
    const defaultMedal = DEFAULT_MEDAL_KEY_BY_ID[id] ?? null;
    persist({
      ...db,
      characters: db.characters.map((c) =>
        c.id === id
          ? {
              ...c,
              photoDataUrl: null,
              medalKey: defaultMedal,
              photoHidden: false,
              updatedAt: Date.now(),
            }
          : c,
      ),
    });
    showNotice(`Foto awal ${targetName} dikembalikan.`);
  };

  const removeCharacterPhoto = (id: number) => {
    const targetName =
      db.characters.find((c) => c.id === id)?.name ?? "Karakter";
    persist({
      ...db,
      characters: db.characters.map((c) =>
        c.id === id
          ? {
              ...c,
              photoDataUrl: null,
              medalKey: null,
              photoHidden: true,
              updatedAt: Date.now(),
            }
          : c,
      ),
    });
    showNotice(`Foto ${targetName} dihapus.`);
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
    const twoCol = window.innerWidth >= 1024;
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
    addCharacter,
    updateCharacter,
    deleteCharacter,
    setPieces,
    setCharacterPhoto,
    setCharacterMedal,
    restoreDefaultPhoto,
    removeCharacterPhoto,
  };
}
