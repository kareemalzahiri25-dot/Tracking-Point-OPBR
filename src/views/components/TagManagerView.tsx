import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  getTagColor,
  MAX_TAG_NAME_LENGTH,
  type TagColor,
  type TagWithCount,
} from "../../models/tag.model";
import { ColorPickerView } from "./ColorPickerView";

interface TagManagerViewProps {
  tags: TagWithCount[];
  onAddTag: (name: string, color: TagColor) => void;
  onUpdateTag: (id: number, name: string, color: TagColor) => void;
  onDeleteTag: (id: number) => void;
  onNotice: (msg: string) => void;
}

export function TagManagerView({
  tags,
  onAddTag,
  onUpdateTag,
  onDeleteTag,
  onNotice,
}: TagManagerViewProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<TagColor>("oranye");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<TagColor>("oranye");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState<{
    where: "new" | "edit";
    msg: string;
  } | null>(null);

  const runAction = (fn: () => void) => {
    setError("");
    try {
      fn();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan tag. Coba lagi.",
      );
    }
  };

  return (
    <div
      aria-label="Atur tag"
      className="mt-3 max-w-xl rounded-[14px] bg-[var(--surface)] p-4"
    >
      <h2 className="text-sm font-semibold">Atur tag</h2>

      {tags.length === 0 ? (
        <p className="mt-1 text-[13px] text-[var(--dim)]">Belum ada tag.</p>
      ) : (
        <ul className="mt-2 flex flex-col">
          {tags.map((tag) => {
            const preset = getTagColor(tag.color);
            return (
              <li
                key={tag.id}
                className="border-b border-[var(--border)] py-1 last:border-b-0"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: preset.bg }}
                  />
                  <span className="num min-w-0 truncate text-sm font-medium">
                    {tag.name}
                    <span className="text-[var(--dim)]">
                      {" "}
                      · {tag.count} medal
                    </span>
                  </span>
                  <span className="flex-1" />
                  <button
                    type="button"
                    aria-expanded={editingId === tag.id}
                    aria-label={`Edit tag ${tag.name}`}
                    onClick={() => {
                      setEditingId(editingId === tag.id ? null : tag.id);
                      setEditName(tag.name);
                      setEditColor(tag.color);
                      setDeletingId(null);
                      setError("");
                    }}
                    className="flex items-center gap-1 px-2 text-[13px] font-medium text-[var(--accent)]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden /> Edit
                  </button>
                  <button
                    type="button"
                    aria-expanded={deletingId === tag.id}
                    aria-label={`Hapus tag ${tag.name}`}
                    onClick={() => {
                      setDeletingId(deletingId === tag.id ? null : tag.id);
                      setEditingId(null);
                      setError("");
                    }}
                    className="flex items-center gap-1 px-2 text-[13px] font-medium text-[var(--danger)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden /> Hapus
                  </button>
                </div>

                {editingId === tag.id && (
                  <form
                    noValidate
                    aria-label={`Edit tag ${tag.name}`}
                    className="flex flex-col gap-2 pb-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editName.trim()) {
                        setFieldError({
                          where: "edit",
                          msg: "Nama tag tidak boleh kosong.",
                        });
                        return;
                      }
                      setFieldError(null);
                      runAction(() => {
                        onUpdateTag(tag.id, editName.trim(), editColor);
                        setEditingId(null);
                        onNotice(`Tag ${editName.trim()} tersimpan.`);
                      });
                    }}
                  >
                    <label className="block">
                      <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
                        Nama tag
                      </span>
                      <input
                        aria-label={`Nama tag ${tag.name}`}
                        maxLength={MAX_TAG_NAME_LENGTH}
                        value={editName}
                        aria-invalid={fieldError?.where === "edit"}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (fieldError?.where === "edit") setFieldError(null);
                        }}
                        className="min-h-11 w-full rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
                      />
                      {fieldError?.where === "edit" && (
                        <span
                          role="alert"
                          className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]"
                        >
                          {fieldError.msg}
                        </span>
                      )}
                    </label>
                    <ColorPickerView
                      value={editColor}
                      onChange={setEditColor}
                      label={`Warna tag ${tag.name}`}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2 text-sm font-medium text-[var(--dim)]"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-2 text-sm font-semibold text-[var(--accent)]"
                      >
                        Simpan tag
                      </button>
                    </div>
                  </form>
                )}

                {deletingId === tag.id && (
                  <div className="pb-2">
                    <p className="text-[13px]">
                      Hapus tag {tag.name}? Lepas dari {tag.count} medal,
                      karakternya tetap ada.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        aria-label={`Ya, hapus tag ${tag.name}`}
                        onClick={() =>
                          runAction(() => {
                            onDeleteTag(tag.id);
                            setDeletingId(null);
                            onNotice(`Tag ${tag.name} dihapus.`);
                          })
                        }
                        className="px-1 text-[13px] font-semibold text-[var(--danger)]"
                      >
                        Ya, hapus tag
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="px-1 text-[13px] font-medium text-[var(--dim)]"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        noValidate
        aria-label="Tambah tag baru"
        className="mt-3 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newName.trim()) {
            setFieldError({
              where: "new",
              msg: "Nama tag tidak boleh kosong.",
            });
            return;
          }
          setFieldError(null);
          runAction(() => {
            onAddTag(newName.trim(), newColor);
            onNotice(`Tag ${newName.trim()} ditambahkan.`);
            setNewName("");
          });
        }}
      >
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
            Tag baru
          </span>
          <input
            aria-label="Nama tag baru"
            maxLength={MAX_TAG_NAME_LENGTH}
            value={newName}
            aria-invalid={fieldError?.where === "new"}
            onChange={(e) => {
              setNewName(e.target.value);
              if (fieldError?.where === "new") setFieldError(null);
            }}
            placeholder="cth. Push sekarang"
            className="min-h-11 w-full rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
          />
          {fieldError?.where === "new" && (
            <span
              role="alert"
              className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]"
            >
              {fieldError.msg}
            </span>
          )}
        </label>
        <ColorPickerView
          value={newColor}
          onChange={setNewColor}
          label="Warna tag baru"
        />
        {error && (
          <p
            role="alert"
            className="text-[13px] font-medium text-[var(--danger)]"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="flex items-center gap-1 self-start px-1 text-sm font-semibold text-[var(--accent)]"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Tambah tag
        </button>
      </form>
    </div>
  );
}
