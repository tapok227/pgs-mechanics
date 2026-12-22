'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Calculator, Layers, Search, X } from 'lucide-react';
import { getAllSearchItems, getSectionMeta, SearchItem } from '@/data/catalog';
import { MathText } from '@/components/ui/MathText';

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

export const CommandSearch: React.FC<CommandSearchProps> = ({ open, onClose }) => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo(() => getAllSearchItems(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    const words = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => words.every((w) => item.searchText.includes(w)))
      .slice(0, 16);
  }, [allItems, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((idx) =>
          filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        router.push(filtered[activeIndex].href);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, router, onClose]);

  if (!open) return null;

  const renderIcon = (item: SearchItem) => {
    if (item.kind === 'theory') return <BookOpen className="h-4 w-4 text-indigo-600" />;
    if (item.kind === 'sopromat') return <Layers className="h-4 w-4 text-slate-700" />;
    return <Calculator className="h-4 w-4 text-emerald-700" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-3 pt-16 backdrop-blur-[2px] md:pt-24 print:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Поиск по задачам и теории"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Поиск задачи, теоремы или формулы (например: Вариньон, МЦС, ферма, Кориолис)..."
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть поиск"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              Ничего не найдено по запросу «{query}».
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, idx) => {
                const sec = getSectionMeta(item.section);
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        router.push(item.href);
                        onClose();
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white">
                        {renderIcon(item)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${sec.badgeClass}`}
                          >
                            {item.code}
                          </span>
                          <span className="truncate text-sm font-semibold text-slate-900"><MathText>
                            {item.title}
                          </MathText></span>
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-500"><MathText>
                          {item.subtitle}
                        </MathText></div>
                      </div>
                      <span className="hidden shrink-0 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 sm:inline-block">
                        {item.kind === 'theory'
                          ? 'Теория'
                          : item.kind === 'sopromat'
                            ? 'Сопромат'
                            : 'Решебник'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <span>↑↓ навигация · Enter перейти · Esc закрыть</span>
          <span>Найдено: {filtered.length}</span>
        </div>
      </div>
    </div>
  );
};
