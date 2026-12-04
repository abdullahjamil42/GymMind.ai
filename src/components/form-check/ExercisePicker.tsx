'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { EXERCISES, GROUPS, getExercise } from '@/lib/pose/exercises';

interface Props {
  value: string;
  onChange: (id: string) => void;
}

/** Searchable, grouped exercise menu. Scales to any number of exercises. */
export default function ExercisePicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const current = getExercise(value);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter(
      (e) => !q || e.name.toLowerCase().includes(q) || e.group.toLowerCase().includes(q) || e.summary.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => setCursor(0), [query, open]);
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
    setQuery('');
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter' && results[cursor]) {
      e.preventDefault();
      pick(results[cursor].id);
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 min-w-[220px] items-center justify-between gap-3 rounded-[10px] border border-white/[0.08] bg-gray-800 px-4 text-left transition-colors duration-150 ease-out hover:border-white/[0.16]"
      >
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-medium text-gray-100">{current?.name ?? 'Choose exercise'}</span>
          {current && <span className="text-meta">{current.group}</span>}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-400 transition-transform duration-150 ease-out ${open ? 'rotate-180' : ''}`}
          strokeWidth={1.5}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-[min(360px,calc(100vw-3rem))] overflow-hidden rounded-xl border border-white/[0.1] bg-gray-900 shadow-[0_16px_48px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-2 border-b border-white/[0.08] px-3">
            <Search className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${EXERCISES.length} exercises`}
              aria-label="Search exercises"
              className="h-11 w-full bg-transparent text-sm text-gray-100 outline-none placeholder:text-gray-500"
            />
          </div>

          <ul role="listbox" aria-label="Exercises" className="max-h-[360px] overflow-y-auto p-1.5">
            {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-gray-400">No exercise matches</li>}
            {GROUPS.map((group) => {
              const items = results.filter((e) => e.group === group);
              if (items.length === 0) return null;
              return (
                <li key={group} role="presentation">
                  <p className="px-3 pb-1 pt-3 text-meta">{group}</p>
                  <ul role="presentation">
                    {items.map((e) => {
                      const active = results[cursor]?.id === e.id;
                      const selected = e.id === value;
                      return (
                        <li key={e.id} role="presentation">
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => pick(e.id)}
                            onMouseEnter={() => setCursor(results.findIndex((r) => r.id === e.id))}
                            className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-100 ${
                              active ? 'bg-gray-800' : ''
                            }`}
                          >
                            <span className="min-w-0">
                              <span className={`block text-sm ${selected ? 'text-primary-500' : 'text-gray-100'}`}>{e.name}</span>
                              <span className="block truncate text-xs text-gray-400">{e.summary}</span>
                            </span>
                            {e.hold && <span className="mt-0.5 flex-shrink-0 text-meta">Hold</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
