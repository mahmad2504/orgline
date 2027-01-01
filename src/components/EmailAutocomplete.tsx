"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export function EmailAutocomplete() {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedRef = useRef<string | null>(null);
  const [value, setValue] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmed = value.trim();

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;

    function onReset() {
      selectedRef.current = null;
      setValue("");
      setResults([]);
      setOpen(false);
      setSearching(false);
      setSearched(false);
      setActiveIndex(-1);
    }

    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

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
    if (!trimmed) {
      selectedRef.current = null;
      return;
    }

    if (selectedRef.current === trimmed) {
      return;
    }
    selectedRef.current = null;

    let cancelled = false;
    const handle = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/emails/available?q=${encodeURIComponent(trimmed)}`);
        if (!response.ok) throw new Error("Search failed.");
        const data = (await response.json()) as { results: string[] };
        if (cancelled) return;
        setResults(data.results);
        setOpen(true);
        setSearched(true);
        setActiveIndex(-1);
      } catch {
        if (cancelled) return;
        setResults([]);
        setOpen(false);
        setSearched(false);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [trimmed]);

  function choose(email: string) {
    selectedRef.current = email;
    setValue(email);
    setResults([]);
    setOpen(false);
    setSearched(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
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

  const showList = open && trimmed.length > 0 && (searching || searched);

  return (
    <div className="relative" ref={wrapRef}>
      <input
        ref={inputRef}
        name="email"
        type="email"
        required
        value={value}
        autoComplete="off"
        placeholder="Email"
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
          if (!nextValue.trim()) {
            setResults([]);
            setOpen(false);
            setSearching(false);
            setSearched(false);
            setActiveIndex(-1);
          }
        }}
        onFocus={() => {
          if (trimmed && (results.length > 0 || searched)) setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="w-full rounded-md border border-[var(--line)] px-3 py-2"
      />
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-[var(--line)] bg-white py-1 shadow-sm"
        >
          {searching && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--muted)]">Searching...</li>
          ) : null}
          {!searching && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--muted)]">
              No unused approved emails match.
            </li>
          ) : null}
          {results.map((email, index) => (
            <li key={email} role="presentation">
              <button
                type="button"
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(email)}
                className={`flex w-full px-3 py-2 text-left text-sm ${
                  index === activeIndex
                    ? "bg-[var(--accent-soft)]"
                    : "hover:bg-[var(--background)]"
                }`}
              >
                {email}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
