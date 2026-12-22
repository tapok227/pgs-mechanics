'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronsDownUp,
  ChevronsUpDown,
  FileSpreadsheet,
  Printer,
  Search,
} from 'lucide-react';
import { getSectionMeta, THEORY_CHAPTERS } from '@/data/catalog';
import { getTheoryContent } from '@/data/theoryContent';
import { TheoryChapterCard } from '@/components/theory/TheoryChapterCard';
import { MathText } from '@/components/ui/MathText';

type Filter = 'all' | 'statics' | 'kinematics' | 'dynamics';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Все главы (24)' },
  { id: 'statics', label: 'I. Статика (10)' },
  { id: 'kinematics', label: 'II. Кинематика (4)' },
  { id: 'dynamics', label: 'III. Динамика (10)' },
];

export default function TheoryHubPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['stat-1']));

  // Поддержка прямых ссылок /theory#stat-6, /theory#kin-3, /theory#dyn-8
  useEffect(() => {
    const openFromHash = () => {
      const raw = window.location.hash.replace('#', '').trim();
      if (!raw) return;
      const exists = THEORY_CHAPTERS.some((c) => c.id === raw);
      if (!exists) return;
      setFilter('all');
      setQuery('');
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(raw);
        return next;
      });
      window.setTimeout(() => {
        const el = document.getElementById(raw);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    };

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const visibleChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return THEORY_CHAPTERS.filter((ch) => {
      if (filter !== 'all' && ch.section !== filter) return false;
      if (!q) return true;
      const content = getTheoryContent(ch.id);
      const haystack = [
        ch.number,
        ch.title,
        ch.summary,
        ch.pdfPages,
        ...ch.keywords,
        ...(content
          ? [
              content.examTip,
              content.workedExample.title,
              content.workedExample.condition,
              ...content.definitions.flatMap((d) => [d.term, d.text]),
              ...content.theorems.flatMap((t) => [t.title, t.statement]),
              ...content.formulas.map((f) => f.label),
            ]
          : []),
      ]
        .join(' ')
        .toLowerCase();
      return q
        .split(/\s+/)
        .filter(Boolean)
        .every((word) => haystack.includes(word));
    });
  }, [filter, query]);

  const toggleChapter = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllVisible = () => {
    setExpandedIds(new Set(visibleChapters.map((c) => c.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const jumpToChapter = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    window.history.replaceState(null, '', `#${id}`);
    window.setTimeout(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const allExpanded =
    visibleChapters.length > 0 && visibleChapters.every((c) => expandedIds.has(c.id));

  return (
    <div className="space-y-5">
      {/* Шапка справочника */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs md:p-7 print:border-none print:p-0 print:shadow-none">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#4338CA]">
                <BookOpen className="h-3.5 w-3.5" />
                Справочник теории · PDF с. 6–118
              </span>
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#065F46]">
                24 полные главы · схемы · примеры
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
              Полный курс теории и формулы
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
              Определения, аксиомы, теоремы, ключевые формулы KaTeX, SVG-схемы и разобранные
              примеры по учебному пособию Р.Н. Букаткина, Д.В. Корнеева (КубГАУ, 2012) со
              сквозными переходами к решебникам.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
            <Link
              href="/theory/cheat-sheet"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4338CA] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-800"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Шпаргалка A4 для печати</span>
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              <span>Печать открытых</span>
            </button>
          </div>
        </div>

        {/* Фильтр, поиск и разворачивание */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                ><MathText>
                  {f.label}
                </MathText></button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 lg:w-72 lg:flex-none">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск: определения, теоремы, примеры..."
                className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={allExpanded ? collapseAll : expandAllVisible}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {allExpanded ? (
                <>
                  <ChevronsDownUp className="h-3.5 w-3.5" />
                  <span>Свернуть все</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="h-3.5 w-3.5" />
                  <span>Раскрыть все</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Быстрое оглавление-переход */}
        {visibleChapters.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3 print:hidden">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Быстрый переход к главе:
            </div>
            <div className="scrollbar-none -mx-1 flex flex-wrap gap-1.5 px-1">
              {visibleChapters.map((ch) => {
                const sec = getSectionMeta(ch.section);
                const isOpen = expandedIds.has(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(ch.id)}
                    title={ch.title}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                      isOpen
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : `${sec.badgeClass} hover:opacity-80`
                    }`}
                  >
                    {ch.number}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Список глав */}
      {visibleChapters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          По запросу «{query}» главы не найдены.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleChapters.map((ch) => {
            const isOpen = expandedIds.has(ch.id) || query.trim().length >= 2;
            return (
              <TheoryChapterCard
                key={ch.id}
                chapter={ch}
                content={getTheoryContent(ch.id)}
                expanded={isOpen}
                onToggle={() => toggleChapter(ch.id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
