import type { FilterState } from "../../models/character.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";

interface FilterBarViewProps {
  totalCount: number;
  untaggedCount: number;
  tags: TagWithCount[];
  activeFilter: FilterState;
  onSelectFilter: (filter: FilterState) => void;
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Filter ${label}`}
      onClick={onClick}
      className={`num min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-[13px] ${
        active
          ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
          : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
      }`}
    >
      {label}
    </button>
  );
}

export function FilterBarView({
  totalCount,
  untaggedCount,
  tags,
  activeFilter,
  onSelectFilter,
}: FilterBarViewProps) {
  return (
    <section aria-label="Filter tag" className="mt-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <FilterChip
          label={`Semua ${totalCount}`}
          active={activeFilter.kind === "all"}
          onClick={() => onSelectFilter({ kind: "all" })}
        />
        <FilterChip
          label={`Tanpa tag ${untaggedCount}`}
          active={activeFilter.kind === "untagged"}
          onClick={() => onSelectFilter({ kind: "untagged" })}
        />
        {tags.map((tag) => {
          const preset = getTagColor(tag.color);
          const active =
            activeFilter.kind === "tag" && activeFilter.id === tag.id;
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={active}
              aria-label={`Filter tag ${tag.name}, ${tag.count} medal`}
              onClick={() => onSelectFilter({ kind: "tag", id: tag.id })}
              className={`num flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] ${
                active
                  ? "font-semibold"
                  : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
              }`}
              style={
                active ? { backgroundColor: preset.bg, color: preset.fg } : undefined
              }
            >
              <span
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: active ? preset.fg : preset.bg }}
              />
              {tag.name} {tag.count}
            </button>
          );
        })}
      </div>
    </section>
  );
}
