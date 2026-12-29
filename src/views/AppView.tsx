import { useState } from "react";
import { DEFAULT_MEDAL_KEY_BY_ID } from "../assets/medals/library";
import { useCharactersController } from "../controllers/useCharactersController";
import { useTagsController } from "../controllers/useTagsController";
import { useThemeController } from "../controllers/useThemeController";
import { useToastController } from "../controllers/useToastController";
import { getDisplayPhoto, isRoundMedalDisplay } from "../models/character.model";
import type { TagWithCount } from "../models/tag.model";
import { CharacterCardView } from "./components/CharacterCardView";
import { CharacterFormView } from "./components/CharacterFormView";
import { EmptyStateView } from "./components/EmptyStateView";
import { FilterBarView } from "./components/FilterBarView";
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
  const charCtrl = useCharactersController(showNotice);
  const tagCtrl = useTagsController(charCtrl.db, charCtrl.setDb);
  const [addPhotoEditorOpen, setAddPhotoEditorOpen] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>("tracking");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    loadInitialCollapsed,
  );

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
          onSelectPage={setActivePage}
          totalCount={charCtrl.summary.total}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] lg:bg-transparent">
          <TopbarView
            title="Tracking Medal Warna"
            managingTags={charCtrl.managingTags}
            onOpenMenu={() => setMobileMenuOpen(true)}
            onOpenTags={charCtrl.openManagingTags}
            onOpenAdd={charCtrl.openAdding}
          />

          <div className="main-scroll flex-1 space-y-3.5 overflow-y-auto px-3 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] sm:space-y-4 sm:px-4 sm:pt-4 lg:px-0 lg:pt-5 lg:pr-2 lg:pb-6">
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
                    onEditPhoto={() => charCtrl.setPhotoEditingId(c.id)}
                    onOpenEdit={() => charCtrl.setEditingId(c.id)}
                  />
                ))
              )}
            </section>
          </div>
        </main>
      </div>

      <ToastView notice={notice} />

      {charCtrl.adding && (
        <ModalSheetView
          title="Tambah karakter"
          onClose={() => {
            setAddPhotoEditorOpen(false);
            charCtrl.setAdding(false);
          }}
          disableEscape={addPhotoEditorOpen}
        >
          <CharacterFormView
            formLabel="Tambah karakter"
            submitLabel="Tambah"
            tags={tagCtrl.tags}
            initialTagIds={
              charCtrl.filter.kind === "tag" ? [charCtrl.filter.id] : []
            }
            onCancel={() => {
              setAddPhotoEditorOpen(false);
              charCtrl.setAdding(false);
            }}
            onPhotoEditorOpenChange={setAddPhotoEditorOpen}
            onSubmit={(values) => {
              setAddPhotoEditorOpen(false);
              charCtrl.addCharacter(values);
            }}
          />
        </ModalSheetView>
      )}

      {charCtrl.editingCharacter && (
        <ModalSheetView
          title={`Edit ${charCtrl.editingCharacter.name}`}
          onClose={() => charCtrl.setEditingId(null)}
          disableEscape={charCtrl.photoCharacter != null}
        >
          <CharacterFormView
            formLabel={`Edit ${charCtrl.editingCharacter.name}`}
            submitLabel="Simpan"
            initial={charCtrl.editingCharacter}
            tags={tagCtrl.tags}
            currentPhoto={getDisplayPhoto(charCtrl.editingCharacter)}
            onEditPhoto={() =>
              charCtrl.setPhotoEditingId(charCtrl.editingCharacter!.id)
            }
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
          title="Atur tag"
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
          name={charCtrl.photoCharacter.name}
          currentPhoto={getDisplayPhoto(charCtrl.photoCharacter)}
          currentMedalKey={charCtrl.photoCharacter.medalKey}
          isRoundMedal={isRoundMedalDisplay(charCtrl.photoCharacter)}
          canRestoreDefault={
            charCtrl.photoCharacter.hasDefaultPhoto &&
            (charCtrl.photoCharacter.photoDataUrl != null ||
              charCtrl.photoCharacter.photoHidden ||
              (charCtrl.photoCharacter.medalKey ?? null) !==
                (DEFAULT_MEDAL_KEY_BY_ID[charCtrl.photoCharacter.id] ?? null))
          }
          onClose={() => charCtrl.setPhotoEditingId(null)}
          onSavePhoto={(dataUrl) =>
            charCtrl.setCharacterPhoto(charCtrl.photoCharacter!.id, dataUrl)
          }
          onSelectMedal={(key) =>
            charCtrl.setCharacterMedal(charCtrl.photoCharacter!.id, key)
          }
          onRestoreDefault={() =>
            charCtrl.restoreDefaultPhoto(charCtrl.photoCharacter!.id)
          }
          onRemovePhoto={() =>
            charCtrl.removeCharacterPhoto(charCtrl.photoCharacter!.id)
          }
        />
      )}
    </div>
  );
}
