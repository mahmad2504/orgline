"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { JobTitle } from "@/lib/types";

function findExactTitle(options: JobTitle[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return undefined;
  return options.find((title) => title.name.toLowerCase() === normalized);
}

function filterTitles(options: JobTitle[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return options;
  return options.filter((title) => title.name.toLowerCase().includes(normalized));
}

export function TitleAutocomplete({
  titles,
  updaterOnly = false,
  defaultTitleId,
  compact = false,
  disabled = false,
  required = true,
  onSelect,
}: {
  titles: JobTitle[];
  updaterOnly?: boolean;
  defaultTitleId?: string;
  compact?: boolean;
  disabled?: boolean;
  required?: boolean;
  onSelect?: (titleId: string) => void;
}) {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const options = useMemo(
    () => (updaterOnly ? titles.filter((title) => title.canUpdateSubtree) : titles),
    [titles, updaterOnly],
  );
  const defaultTitle = options.find((title) => title.id === defaultTitleId) ?? null;

  const [value, setValue] = useState(defaultTitle?.name ?? "");
  const [dirty, setDirty] = useState(false);
  const [syncedDefaultId, setSyncedDefaultId] = useState(defaultTitle?.id ?? "");
  const [results, setResults] = useState<JobTitle[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  if ((defaultTitle?.id ?? "") !== syncedDefaultId) {
    setSyncedDefaultId(defaultTitle?.id ?? "");
    setValue(defaultTitle?.name ?? "");
    setDirty(false);
    setResults([]);
    setOpen(false);
    setSearching(false);
    setSearched(false);
    setActiveIndex(-1);
  }

  const trimmed = value.trim();
  const selectedTitle = findExactTitle(options, trimmed) ?? null;
  const selectedId = selectedTitle?.id ?? "";

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (!required) {
      input.setCustomValidity("");
      return;
    }
    input.setCustomValidity(
      selectedId ? "" : "Choose a job title from the configured list.",
    );
  }, [required, selectedId, value]);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;

    function onReset() {
      setValue(defaultTitle?.name ?? "");
      setDirty(false);
      setResults([]);
      setOpen(false);
      setSearching(false);
      setSearched(false);
      setActiveIndex(-1);
    }

    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultTitle?.id, defaultTitle?.name]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (disabled || !dirty) return;

    let cancelled = false;
    const handle = window.setTimeout(() => {
      if (cancelled) return;
      setSearching(true);
      setResults(filterTitles(options, trimmed));
      setOpen(true);
      setSearched(true);
      setActiveIndex(-1);
      setSearching(false);
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [dirty, disabled, options, trimmed]);

  function showCatalog() {
    if (disabled) return;
    const browsingSavedTitle = Boolean(findExactTitle(options, trimmed));
    setResults(filterTitles(options, browsingSavedTitle ? "" : trimmed));
    setOpen(true);
    setSearched(true);
    setSearching(false);
    setActiveIndex(-1);
  }

  function choose(title: JobTitle) {
    const changed = title.id !== selectedId;
    setValue(title.name);
    setDirty(false);
    setResults([]);
    setOpen(false);
    setSearched(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
    if (changed) onSelect?.(title.id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (event.key === "ArrowDown" && !open) {
      event.preventDefault();
      showCatalog();
      return;
    }

    if (!open || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % results.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? results.length - 1 : current - 1));
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  const showList = open && (searching || searched);

  return (
    <div className={`relative ${compact ? "max-w-full" : ""}`} ref={wrapRef}>
      <input type="hidden" name="jobTitleId" value={selectedId} />
      <input
        ref={inputRef}
        type="text"
        required={required}
        disabled={disabled}
        value={value}
        autoComplete="off"
        placeholder="Job title"
        aria-label="Job title"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
        }
        onChange={(event) => {
          const nextValue = event.target.value;
          setValue(nextValue);
          setDirty(true);
          if (!nextValue.trim()) {
            setResults(options);
            setOpen(true);
            setSearching(false);
            setSearched(true);
            setActiveIndex(-1);
          }
        }}
        onFocus={() => {
          showCatalog();
        }}
        onClick={() => {
          showCatalog();
        }}
        onBlur={() => {
          const exact = findExactTitle(options, value);
          if (exact) {
            setValue(exact.name);
            setDirty(false);
            setOpen(false);
            setActiveIndex(-1);
            if (exact.id !== defaultTitleId) onSelect?.(exact.id);
            return;
          }
          setValue(defaultTitle?.name ?? "");
          setDirty(false);
          setResults([]);
          setOpen(false);
          setSearched(false);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
        className={
          compact
            ? "max-w-full rounded-md border border-[var(--line)] px-2 py-1 text-sm"
            : "w-full rounded-md border border-[var(--line)] px-3 py-2"
        }
      />
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full min-w-48 overflow-auto rounded-md border border-[var(--line)] bg-white py-1 shadow-sm"
        >
          {searching && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--muted)]">Searching...</li>
          ) : null}
          {!searching && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--muted)]">
              No job titles match.
            </li>
          ) : null}
          {results.map((title, index) => (
            <li key={title.id} role="presentation">
              <button
                type="button"
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(title)}
                className={`flex w-full px-3 py-2 text-left text-sm ${
                  index === activeIndex
                    ? "bg-[var(--accent-soft)]"
                    : "hover:bg-[var(--background)]"
                }`}
              >
                {title.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
