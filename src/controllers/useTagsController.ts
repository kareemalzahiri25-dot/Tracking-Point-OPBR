import { useMemo, type Dispatch, type SetStateAction } from "react";
import {
  saveDatabase,
  type AppDatabase,
} from "../models/storage.model";
import {
  validateTagName,
  type TagColor,
  type TagWithCount,
} from "../models/tag.model";

export function useTagsController(
  db: AppDatabase,
  setDb: Dispatch<SetStateAction<AppDatabase>>,
) {
  const tagsWithCount = useMemo<TagWithCount[]>(() => {
    const countMap = new Map<number, number>();
    for (const char of db.characters) {
      for (const tagId of char.tagIds) {
        countMap.set(tagId, (countMap.get(tagId) ?? 0) + 1);
      }
    }
    return db.tags.map((t) => ({
      ...t,
      count: countMap.get(t.id) ?? 0,
    }));
  }, [db.characters, db.tags]);

  const tagsById = useMemo(
    () => new Map(tagsWithCount.map((t) => [t.id, t])),
    [tagsWithCount],
  );

  const addTag = (name: string, color: TagColor) => {
    const error = validateTagName(name, db.tags);
    if (error) throw new Error(error);

    const next: AppDatabase = {
      ...db,
      tags: [
        ...db.tags,
        {
          id: db.nextTagId,
          name: name.trim(),
          color,
          createdAt: Date.now(),
        },
      ],
      nextTagId: db.nextTagId + 1,
    };
    saveDatabase(next);
    setDb(next);
  };

  const updateTag = (id: number, name: string, color: TagColor) => {
    const error = validateTagName(name, db.tags, id);
    if (error) throw new Error(error);

    const next: AppDatabase = {
      ...db,
      tags: db.tags.map((t) =>
        t.id === id ? { ...t, name: name.trim(), color } : t,
      ),
    };
    saveDatabase(next);
    setDb(next);
  };

  const deleteTag = (id: number) => {
    const next: AppDatabase = {
      ...db,
      tags: db.tags.filter((t) => t.id !== id),
      characters: db.characters.map((c) => ({
        ...c,
        tagIds: c.tagIds.filter((tagId) => tagId !== id),
      })),
    };
    saveDatabase(next);
    setDb(next);
  };

  return {
    tags: tagsWithCount,
    tagsById,
    addTag,
    updateTag,
    deleteTag,
  };
}
