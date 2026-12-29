import { useEffect, useRef } from "react";
import { useCharactersController } from "../controllers/useCharactersController";
import { useTagsController } from "../controllers/useTagsController";
import { useToastController } from "../controllers/useToastController";
import { getDisplayPhoto } from "../models/character.model";
import type { TagWithCount } from "../models/tag.model";
import { CharacterCardView } from "./components/CharacterCardView";
import { CharacterFormView } from "./components/CharacterFormView";
import { EmptyStateView } from "./components/EmptyStateView";
import { FilterBarView } from "./components/FilterBarView";
import { HeaderView } from "./components/HeaderView";
import { PhotoEditorModalView } from "./components/PhotoEditorModalView";
import { TagManagerView } from "./components/TagManagerView";
import { ToastView } from "./components/ToastView";

export function AppView() {
  const { notice, showNotice } = useToastController();
  const charCtrl = useCharactersController(showNotice);
  const tagCtrl = useTagsController(charCtrl.db, charCtrl.setDb);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!charCtrl.adding && !charCtrl.managingTags) return;
    const panel = panelRef.current;
    if (!panel) return;
    const top = panel.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      panel.scrollIntoView({ block: "start" });
    }
  }, [charCtrl.adding, charCtrl.managingTags]);

  const activeTagName =
    charCtrl.filter.kind === "tag"
      ? tagCtrl.tagsById.get(charCtrl.filter.id)?.name
      : undefined;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <main className="mx-auto w-full max-w-xl px-4 pb-24 sm:px-6 md:max-w-2xl lg:max-w-5xl lg:px-8">
        <header className="pt-safe sticky top-0 z-40 -mx-4 bg-[var(--bg)]/95 px-4 pb-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <HeaderView
            visibleCount={charCtrl.visibleCharacters.length}
            totalCount={charCtrl.characters.length}
            adding={charCtrl.adding}
            sorting={charCtrl.sorting}
            managingTags={charCtrl.managingTags}
            search={charCtrl.search}
            onToggleAdding={charCtrl.toggleAdding}
            onToggleSorting={charCtrl.toggleSorting}
            onToggleManagingTags={charCtrl.toggleManagingTags}
            onSearchChange={charCtrl.setSearch}
          />

          <FilterBarView
            totalCount={charCtrl.characters.length}
            untaggedCount={charCtrl.untaggedCount}
            tags={tagCtrl.tags}
            activeFilter={charCtrl.filter}
            onSelectFilter={charCtrl.setFilter}
          />
        </header>

        <div ref={panelRef}>
          {charCtrl.sorting && (
            <p className="mt-2 text-[13px] text-[var(--dim)]">
              Geser pegangan, atau ketuk Naik/Turun.
              {charCtrl.filterActive && " Hanya yang tampil yang berpindah."}
            </p>
          )}

          {charCtrl.managingTags && (
            <TagManagerView
              tags={tagCtrl.tags}
              onAddTag={tagCtrl.addTag}
              onUpdateTag={tagCtrl.updateTag}
              onDeleteTag={tagCtrl.deleteTag}
              onNotice={(msg) => showNotice(msg)}
            />
          )}

          {charCtrl.adding && (
            <CharacterFormView
              title="Tambah karakter"
              submitLabel="Tambah"
              tags={tagCtrl.tags}
              initialTagIds={
                charCtrl.filter.kind === "tag" ? [charCtrl.filter.id] : []
              }
              onCancel={() => charCtrl.setAdding(false)}
              onSubmit={charCtrl.addCharacter}
            />
          )}
        </div>

        {charCtrl.filterActive && (
          <p className="sr-only" aria-live="polite">
            {charCtrl.visibleCharacters.length} dari {charCtrl.characters.length}{" "}
            medal tampil
          </p>
        )}

        <section
          aria-label="Daftar karakter"
          className="mt-1 lg:grid lg:grid-cols-2 lg:gap-x-12"
        >
          {charCtrl.visibleCharacters.length === 0 ? (
            <EmptyStateView
              totalCount={charCtrl.characters.length}
              search={charCtrl.search}
              filter={charCtrl.filter}
              activeTagName={activeTagName}
              onClearSearch={() => charCtrl.setSearch("")}
              onResetFilter={() => charCtrl.setFilter({ kind: "all" })}
              onAddCharacter={() => charCtrl.setAdding(true)}
            />
          ) : (
            charCtrl.visibleCharacters.map((c, index) => (
              <CharacterCardView
                key={c.id}
                character={c}
                tags={c.tagIds
                  .map((id) => tagCtrl.tagsById.get(id))
                  .filter((t): t is TagWithCount => t != null)}
                allTags={tagCtrl.tags}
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
                editing={charCtrl.editingId === c.id}
                onToggleEdit={() => {
                  charCtrl.setEditingId(
                    charCtrl.editingId === c.id ? null : c.id,
                  );
                  charCtrl.setDeletingId(null);
                }}
                deleting={charCtrl.deletingId === c.id}
                onToggleDeleteAsk={() =>
                  charCtrl.setDeletingId(
                    charCtrl.deletingId === c.id ? null : c.id,
                  )
                }
                onDeleteConfirm={() => charCtrl.deleteCharacter(c.id)}
                onSaveEdit={(values) => charCtrl.updateCharacter(c.id, values)}
              />
            ))
          )}
        </section>
      </main>

      <ToastView notice={notice} />

      {charCtrl.photoCharacter && (
        <PhotoEditorModalView
          name={charCtrl.photoCharacter.name}
          currentPhoto={getDisplayPhoto(charCtrl.photoCharacter)}
          canRestoreDefault={
            charCtrl.photoCharacter.hasDefaultPhoto &&
            (charCtrl.photoCharacter.photoDataUrl != null ||
              charCtrl.photoCharacter.photoHidden)
          }
          onClose={() => charCtrl.setPhotoEditingId(null)}
          onSavePhoto={(dataUrl) =>
            charCtrl.setCharacterPhoto(charCtrl.photoCharacter!.id, dataUrl)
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
