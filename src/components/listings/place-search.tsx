"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { TextInputField } from "@/components/ui/atoms/shadcn/TextInputField";
import { useLanguage } from "@/components/providers/language-provider";
import { usePlaceSearch, type PlaceSearchState } from "@/hooks/use-place-search";
import { formatMessage } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { isSearchableQuery, type PlaceResult } from "@/lib/geo/nominatim";

function statusMessage(state: PlaceSearchState, t: (key: string) => string): string | null {
  switch (state.status) {
    case "loading":
      return t("mapPlaceSearching");
    case "error":
      return t("mapPlaceSearchError");
    case "success":
      return state.results.length === 0
        ? t("mapPlaceNoResults")
        : formatMessage(t("mapPlaceResults"), { n: state.results.length });
    default:
      return null;
  }
}

/**
 * Address search (ARIA 1.2 combobox with an inline listbox). Arrow keys move
 * through results, Enter picks the highlighted (or first) one, Escape closes
 * the list. Enter never submits the surrounding form.
 */
export function PlaceSearch({ onSelect }: Readonly<{ onSelect: (place: PlaceResult) => void }>) {
  const { t, locale } = useLanguage();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const search = usePlaceSearch(query, locale, open);
  const baseId = useId();
  const listId = `${baseId}-results`;
  const statusId = `${baseId}-status`;
  const results = open ? search.results : [];
  const expanded = results.length > 0;
  const status = open && isSearchableQuery(query) ? statusMessage(search, t) : null;

  const select = (place: PlaceResult) => {
    setQuery(place.label);
    setOpen(false);
    setActiveIndex(-1);
    onSelect(place);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        if (!expanded) return;
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % results.length);
        return;
      case "ArrowUp":
        if (!expanded) return;
        event.preventDefault();
        setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
        return;
      case "Enter":
        event.preventDefault();
        if (expanded) select(results[Math.max(activeIndex, 0)]);
        return;
      case "Escape":
        if (!expanded) return;
        event.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
        return;
    }
  };

  return (
    <div className="space-y-1.5">
      <TextInputField
        label={t("mapPlaceSearch")}
        value={query}
        onChange={(next) => {
          setQuery(next);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
        type="search"
        role="combobox"
        autoComplete="off"
        enterKeyHint="search"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-describedby={statusId}
        helperText={t("mapPlaceSearchHint")}
        icon={<Search />}
      />
      <p id={statusId} aria-live="polite" className="min-h-5 px-1 app-text-caption text-muted-foreground">
        {status}
      </p>
      <ul
        id={listId}
        role="listbox"
        aria-label={t("mapPlaceSearch")}
        hidden={!expanded}
        className="overflow-hidden rounded-(--radius-control) border border-border bg-popover text-popover-foreground shadow-token-md"
      >
        {results.map((place, index) => (
          <li
            key={place.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // Keep focus in the input so the combobox stays the focus owner.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(place)}
            onMouseMove={() => setActiveIndex(index)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center border-b border-border/60 px-3 py-2 text-start app-text-body last:border-b-0",
              index === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-muted",
            )}
          >
            <span className="line-clamp-2 break-words">{place.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
