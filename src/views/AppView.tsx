import { useEffect, useMemo, useState } from "react";
import { useCharactersController } from "../controllers/useCharactersController";
import { useMedalSetsController } from "../controllers/useMedalSetsController";
import { useTagsController } from "../controllers/useTagsController";
import { useThemeController } from "../controllers/useThemeController";
import { useToastController } from "../controllers/useToastController";
import type { Character } from "../models/character.model";
import {
  buildCatalogIndex,
  getCachedMedalCatalog,
  getCachedTagEffects,
  loadMedalCatalog,
  loadTagEffects,
  type MedalCatalog,
  type TagEffectMap,
} from "../models/medalCatalog.model";
import type { TagWithCount } from "../models/tag.model";
import { CharacterCardView } from "./components/CharacterCardView";
import { CharacterFormView } from "./components/CharacterFormView";
import { EmptyStateView } from "./components/EmptyStateView";
import { FilterBarView } from "./components/FilterBarView";
import { MedalSetFormView } from "./components/MedalSetFormView";
import { MedalSetsPageView } from "./components/MedalSetsPageView";
import { ModalSheetView } from "./components/ModalSheetView";
import { PhotoEditorModalView } from "./components/PhotoEditorModalView";
import { SidebarView, type AppPage } from "./components/SidebarView";
import { TagManagerView } from "./components/TagManagerView";
import { ToastView } from "./components/ToastView";
import { TopbarView } from "./components/TopbarView";

const SIDEBAR_COLLAPSE_KEY = "opbr-sidebar-collapsed:v1";

function loadInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AppView() {
  const { theme, toggleTheme } = useThemeController();
  const { notice, showNotice } = useToastController();
  const [catalog, setCatalog] = useState<MedalCatalog | null>(() =>
    getCachedMedalCatalog(),
  );
  const [tagEffects, setTagEffects] = useState<TagEffectMap | null>(() =>
    getCachedTagEffects(),
  );

  useEffect(() => {
    let active = true;
    if (!catalog) {
      loadMedalCatalog()
        .then((data) => {
          if (active) setCatalog(data);
        })
        .catch(() => {
          // fallback nama snapshot tetap tampil jika katalog belum berhasil dimuat
        });
    }
    if (!tagEffects) {
      loadTagEffects()
        .then((data) => {
          if (active) setTagEffects(data);
        })
        .catch(() => {
          // efek tag opsional jika gagal dimuat
        });
    }
    return () => {
      active = false;
    };
  }, [catalog, tagEffects]);

  const catalogIndex = useMemo(() => buildCatalogIndex(catalog), [catalog]);
  const charCtrl = useCharactersController(showNotice, catalogIndex);
  const tagCtrl = useTagsController(charCtrl.db, charCtrl.setDb);
  const setsCtrl = useMedalSetsController(
    showNotice,
    catalogIndex,
    tagEffects,
    charCtrl.db.tags,
  );
  const [activePage, setActivePage] = useState<AppPage>("tracking");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setPickerOpen, setSetPickerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    loadInitialCollapsed,
  );

  const trackedByMedalKey = useMemo(() => {
    const map = new Map<string, Character>();
    for (const c of charCtrl.characters) {
      if (c.medalKey) map.set(c.medalKey, c);
    }
    return map;
  }, [charCtrl.characters]);

  const handleSelectPage = (page: AppPage) => {
    setActivePage(page);
    charCtrl.setAdding(false);
    charCtrl.setEditingId(null);
    charCtrl.setPhotoEditingId(null);
    charCtrl.setSorting(false);
    setsCtrl.setCreating(false);
    setsCtrl.setEditingId(null);
    setSetPickerOpen(false);
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // abaikan jika storage dibatasi
      }
      return next;
    });
  };

  const activeTagName =
    charCtrl.filter.kind === "tag"
      ? tagCtrl.tagsById.get(charCtrl.filter.id)?.name
      : undefined;

  return (
    <div className="flex h-[100dvh] items-center justify-center overflow-hidden bg-[var(--surface)] text-[var(--text)] lg:bg-[var(--bg)] lg:p-4">
      <div className="desktop-shell-shadow relative flex h-full w-full max-w-[1580px] flex-row overflow-hidden bg-[var(--surface)] lg:h-[calc(100dvh-2rem)] lg:gap-5 lg:rounded-[32px] lg:border lg:border-[var(--border)] lg:p-5">
        <SidebarView
          activePage={activePage}
          onSelectPage={handleSelectPage}
          totalCount={charCtrl.summary.total}
          setCount={setsCtrl.summary.total}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] lg:bg-transparent">
          <TopbarView
            title={
              activePage === "tracking" ? "Tracking Medal Warna" : "Set Medal"
            }
            compactTitle={
              activePage === "tracking" ? "Medal Warna" : "Set Medal"
            }
            primaryLabel={activePage === "tracking" ? "Tambah" : "Buat Set"}
            managingTags={charCtrl.managingTags}
            onOpenMenu={() => setMobileMenuOpen(true)}
            onOpenTags={charCtrl.openManagingTags}
            onOpenPrimary={() => {
              if (activePage === "tracking") charCtrl.openAdding();
              else setsCtrl.openCreating();
            }}
          />

          <div className="main-scroll flex-1 space-y-3.5 overflow-y-auto px-3 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] sm:space-y-4 sm:px-4 sm:pt-4 lg:px-0 lg:pt-5 lg:pr-2 lg:pb-6">
            {activePage === "tracking" ? (
              <>
                <FilterBarView
                  search={charCtrl.search}
                  onSearchChange={charCtrl.setSearch}
                  sortBy={charCtrl.sortBy}
                  onSortChange={charCtrl.setSortBy}
                  sorting={charCtrl.sorting}
                  onToggleSorting={charCtrl.toggleSorting}
                  totalCount={charCtrl.summary.total}
                  readyCount={charCtrl.summary.ready}
                  pushCount={charCtrl.summary.push}
                  reachedCount={charCtrl.summary.reached}
                  untaggedCount={charCtrl.summary.untagged}
                  tags={tagCtrl.tags}
                  activeFilter={charCtrl.filter}
                  onSelectFilter={charCtrl.setFilter}
                />

                {charCtrl.sorting && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2.5">
                    <p className="text-[13px] font-medium text-[var(--accent)]">
                      Geser pegangan atau ketuk Naik/Turun untuk mengatur urutan.
                      {charCtrl.filterActive &&
                        " Hanya kartu yang tampil yang berpindah."}
                    </p>
                    <button
                      type="button"
                      onClick={() => charCtrl.setSorting(false)}
                      className="cursor-pointer rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)]"
                    >
                      Selesai
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between px-0.5">
                  <p
                    className="num text-xs font-semibold text-[var(--dim)]"
                    aria-live="polite"
                  >
                    {charCtrl.visibleCharacters.length === charCtrl.characters.length
                      ? `Menampilkan ${charCtrl.characters.length} medal`
                      : `Menampilkan ${charCtrl.visibleCharacters.length} dari ${charCtrl.characters.length} medal`}
                  </p>
                </div>

                <section
                  aria-label="Daftar karakter"
                  className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:gap-4"
                >
                  {charCtrl.visibleCharacters.length === 0 ? (
                    <EmptyStateView
                      totalCount={charCtrl.characters.length}
                      search={charCtrl.search}
                      filter={charCtrl.filter}
                      activeTagName={activeTagName}
                      onClearSearch={() => charCtrl.setSearch("")}
                      onResetFilter={() => charCtrl.setFilter({ kind: "all" })}
                      onAddCharacter={charCtrl.openAdding}
                    />
                  ) : (
                    charCtrl.visibleCharacters.map((c, index) => (
                      <CharacterCardView
                        key={c.id}
                        character={c}
                        catalogItem={charCtrl.getCatalogItem(c)}
                        tags={c.tagIds
                          .map((id) => tagCtrl.tagsById.get(id))
                          .filter((t): t is TagWithCount => t != null)}
                        sorting={charCtrl.sorting}
                        dragging={charCtrl.dragId === c.id}
                        isFirst={index === 0}
                        isLast={index === charCtrl.visibleCharacters.length - 1}
                        cardRef={(el) => charCtrl.registerCardRef(c.id, el)}
                        onDragStart={(e) => charCtrl.onDragStart(e, c.id)}
                        onDragMove={charCtrl.onDragMove}
                        onDragEnd={charCtrl.onDragEnd}
                        onMoveUp={() => charCtrl.moveCard(c.id, -1)}
                        onMoveDown={() => charCtrl.moveCard(c.id, 1)}
                        onPiecesChange={(pieces) => charCtrl.setPieces(c.id, pieces)}
                        onChangeMedal={() => charCtrl.setPhotoEditingId(c.id)}
                        onOpenEdit={() => charCtrl.setEditingId(c.id)}
                      />
                    ))
                  )}
                </section>
              </>
            ) : (
              <MedalSetsPageView
                sets={setsCtrl.visibleSets}
                totalCount={setsCtrl.summary.total}
                completeCount={setsCtrl.summary.complete}
                incompleteCount={setsCtrl.summary.incomplete}
                tagCounts={setsCtrl.tagCounts}
                tags={tagCtrl.tags}
                tagsById={tagCtrl.tagsById}
                catalogIndex={catalogIndex}
                tagEffects={tagEffects}
                trackedByMedalKey={trackedByMedalKey}
                search={setsCtrl.search}
                onSearchChange={setsCtrl.setSearch}
                sortBy={setsCtrl.sortBy}
                onSortChange={setsCtrl.setSortBy}
                activeFilter={setsCtrl.filter}
                onSelectFilter={setsCtrl.setFilter}
                onCreateSet={setsCtrl.openCreating}
                onEditSet={(id) => setsCtrl.setEditingId(id)}
              />
            )}
          </div>
        </main>
      </div>

      <ToastView notice={notice} />

      {charCtrl.adding && (
        <PhotoEditorModalView
          title="Pilih Medal dari Katalog"
          addedMedalKeys={charCtrl.addedMedalKeys}
          onClose={() => charCtrl.setAdding(false)}
          onSelectMedalItem={(item) => charCtrl.addMedalFromCatalog(item)}
        />
      )}

      {charCtrl.editingCharacter && (
        <ModalSheetView
          title={charCtrl.getDisplayName(charCtrl.editingCharacter)}
          onClose={() => charCtrl.setEditingId(null)}
          disableEscape={charCtrl.photoCharacter != null}
        >
          <CharacterFormView
            formLabel={`Edit ${charCtrl.getDisplayName(charCtrl.editingCharacter)}`}
            submitLabel="Simpan"
            character={charCtrl.editingCharacter}
            catalogItem={charCtrl.getCatalogItem(charCtrl.editingCharacter)}
            catalogTagById={catalogIndex.tagById}
            tags={tagCtrl.tags}
            onCancel={() => charCtrl.setEditingId(null)}
            onDelete={() =>
              charCtrl.deleteCharacter(charCtrl.editingCharacter!.id)
            }
            onSubmit={(values) =>
              charCtrl.updateCharacter(charCtrl.editingCharacter!.id, values)
            }
          />
        </ModalSheetView>
      )}

      {charCtrl.managingTags && (
        <ModalSheetView
          title="Atur tag mandiri"
          onClose={() => charCtrl.setManagingTags(false)}
        >
          <TagManagerView
            tags={tagCtrl.tags}
            onAddTag={tagCtrl.addTag}
            onUpdateTag={tagCtrl.updateTag}
            onDeleteTag={tagCtrl.deleteTag}
            onNotice={(msg) => showNotice(msg)}
          />
        </ModalSheetView>
      )}

      {charCtrl.photoCharacter && (
        <PhotoEditorModalView
          name={charCtrl.getDisplayName(charCtrl.photoCharacter)}
          currentMedalKey={charCtrl.photoCharacter.medalKey}
          addedMedalKeys={charCtrl.addedMedalKeys}
          onClose={() => charCtrl.setPhotoEditingId(null)}
          onSelectMedalItem={(item) =>
            charCtrl.setCharacterMedal(charCtrl.photoCharacter!.id, item)
          }
        />
      )}

      {setsCtrl.creating && (
        <ModalSheetView
          title="Buat Set Medal"
          onClose={() => {
            setSetPickerOpen(false);
            setsCtrl.setCreating(false);
          }}
          disableEscape={setPickerOpen}
        >
          <MedalSetFormView
            formLabel="Buat Set Medal"
            submitLabel="Simpan Set"
            catalogIndex={catalogIndex}
            tagEffects={tagEffects}
            tags={tagCtrl.tags}
            trackedByMedalKey={trackedByMedalKey}
            onPickerOpenChange={setSetPickerOpen}
            onCancel={() => {
              setSetPickerOpen(false);
              setsCtrl.setCreating(false);
            }}
            onSubmit={(values) => {
              setSetPickerOpen(false);
              setsCtrl.addSet(values);
            }}
          />
        </ModalSheetView>
      )}

      {setsCtrl.editingSet && (
        <ModalSheetView
          title={setsCtrl.editingSet.name}
          onClose={() => {
            setSetPickerOpen(false);
            setsCtrl.setEditingId(null);
          }}
          disableEscape={setPickerOpen}
        >
          <MedalSetFormView
            formLabel={`Edit set ${setsCtrl.editingSet.name}`}
            submitLabel="Simpan"
            initial={setsCtrl.editingSet}
            catalogIndex={catalogIndex}
            tagEffects={tagEffects}
            tags={tagCtrl.tags}
            trackedByMedalKey={trackedByMedalKey}
            onPickerOpenChange={setSetPickerOpen}
            onCancel={() => {
              setSetPickerOpen(false);
              setsCtrl.setEditingId(null);
            }}
            onDelete={() => {
              setSetPickerOpen(false);
              setsCtrl.deleteSet(setsCtrl.editingSet!.id);
            }}
            onDuplicate={() => {
              setSetPickerOpen(false);
              setsCtrl.duplicateSet(setsCtrl.editingSet!.id);
            }}
            onSubmit={(values) => {
              setSetPickerOpen(false);
              setsCtrl.updateSet(setsCtrl.editingSet!.id, values);
            }}
          />
        </ModalSheetView>
      )}
    </div>
  );
}
