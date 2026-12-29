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
import { HeaderView } from "./components/HeaderView";
import { ModalSheetView } from "./components/ModalSheetView";
import { PhotoEditorModalView } from "./components/PhotoEditorModalView";
import { SummaryStripView } from "./components/SummaryStripView";
import { TagManagerView } from "./components/TagManagerView";
import { ToastView } from "./components/ToastView";

export function AppView() {
  const { theme, toggleTheme } = useThemeController();
  const { notice, showNotice } = useToastController();
  const charCtrl = useCharactersController(showNotice);
  const tagCtrl = useTagsController(charCtrl.db, charCtrl.setDb);
  const [addPhotoEditorOpen, setAddPhotoEditorOpen] = useState(false);

  const activeTagName =
    charCtrl.filter.kind === "tag"
      ? tagCtrl.tagsById.get(charCtrl.filter.id)?.name
      : undefined;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <HeaderView
        theme={theme}
        managingTags={charCtrl.managingTags}
        onToggleTheme={toggleTheme}
        onOpenTags={charCtrl.openManagingTags}
        onOpenAdd={charCtrl.openAdding}
      />

      <main className="mx-auto w-full max-w-xl px-4 pb-24 sm:max-w-2xl sm:px-6 lg:max-w-5xl lg:px-8">
        <SummaryStripView
          summary={charCtrl.summary}
          activeFilter={charCtrl.filter}
          onSelectFilter={charCtrl.setFilter}
        />

        <FilterBarView
          search={charCtrl.search}
          onSearchChange={charCtrl.setSearch}
          sortBy={charCtrl.sortBy}
          onSortChange={charCtrl.setSortBy}
          sorting={charCtrl.sorting}
          onToggleSorting={charCtrl.toggleSorting}
          totalCount={charCtrl.summary.total}
          untaggedCount={charCtrl.summary.untagged}
          tags={tagCtrl.tags}
          activeFilter={charCtrl.filter}
          onSelectFilter={charCtrl.setFilter}
        />

        {charCtrl.sorting && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2.5">
            <p className="text-[13px] font-medium text-[var(--accent)]">
              Geser pegangan atau ketuk Naik/Turun untuk mengatur urutan.
              {charCtrl.filterActive && " Hanya kartu yang tampil yang berpindah."}
            </p>
            <button
              type="button"
              onClick={() => charCtrl.setSorting(false)}
              className="rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)]"
            >
              Selesai
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <p className="num text-[13px] font-medium text-[var(--dim)]" aria-live="polite">
            {charCtrl.visibleCharacters.length === charCtrl.characters.length
              ? `Menampilkan ${charCtrl.characters.length} medal`
              : `Menampilkan ${charCtrl.visibleCharacters.length} dari ${charCtrl.characters.length} medal`}
          </p>
        </div>

        <section
          aria-label="Daftar karakter"
          className="mt-2.5 grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4"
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
      </main>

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
