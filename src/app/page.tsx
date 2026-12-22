'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Anchor,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Gauge,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getAllSearchItems,
  getSectionMeta,
  getSolversBySection,
  SECTIONS,
  SOLVERS,
  SOPROMAT_MODULES,
  THEORY_CHAPTERS,
} from '@/data/catalog';
import { MathText } from '@/components/ui/MathText';

const SECTION_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  statics: Anchor,
  kinematics: Activity,
  dynamics: Gauge,
  theory: BookOpen,
  sopromat: Layers,
};

export default function HomePage() {
  const [query, setQuery] = useState('');
  const allItems = useMemo(() => getAllSearchItems(), []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const words = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => words.every((w) => item.searchText.includes(w)))
      .slice(0, 8);
  }, [allItems, query]);

  const readyCount =
    SOLVERS.filter((s) => s.status === 'ready').length + SOPROMAT_MODULES.length;
  const totalCount = SOLVERS.length + SOPROMAT_MODULES.length;

  const mainSections = SECTIONS.filter((s) => s.id !== 'sopromat');

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero + мгновенный поиск */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-blue-100/50 blur-3xl" />

        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#065F46]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Интерактивный портал инженерной механики</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
            Решебник по теормеху, сопромату и справочник теории
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 md:text-base">
            Разбор всех типов задач по курсу лекций (<strong>Букаткин, Корнеев — 119 с.</strong>):
            пошаговые формулы в KaTeX, живые SVG-схемы, проверки равновесия и готовый модуль расчёта
            балок, рам, стержней и валов.
          </p>

          {/* Живой поиск */}
          <div className="relative pt-1">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 shadow-xs focus-within:border-[#065F46] focus-within:ring-2 focus-within:ring-[#065F46]/15">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Какую задачу решить? (ферма, Вариньон, МЦС, Кориолис, трение, колебания, балка...)"
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-700"
                >
                  Очистить
                </button>
              )}
            </div>

            {query.trim() && (
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-5 text-center text-sm text-slate-500">
                    По запросу «{query}» ничего не найдено.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {searchResults.map((item) => {
                      const sec = getSectionMeta(item.section);
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-slate-50"
                          >
                            <div className="min-w-0">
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
                            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Быстрые показатели */}
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-slate-600">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
              {readyCount} из {totalCount} решебников готово
            </span>
            <Link
              href="/theory"
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[#4338CA] transition hover:bg-indigo-100"
            >
              {THEORY_CHAPTERS.length} главы теории в справочнике
            </Link>
            <Link
              href="/theory/cheat-sheet"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[#065F46] transition hover:bg-emerald-100"
            >
              Шпаргалка A4 для печати →
            </Link>
          </div>
        </div>
      </section>

      {/* Выделенная карточка уже готового Сопромата */}
      <section>
        <Link
          href="/sopromat"
          className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-300 bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-sm transition hover:shadow-md md:flex-row md:items-center md:p-6"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Готово к работе · 5 модулей</span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight md:text-xl">
              Сопромат и Строительная механика (САПР ПГС)
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 md:text-sm">
              Балки с эпюрами N, Q, M и визиром сечений · Плоские рамы 2D с шарниром C ·
              Ступенчатые стержни · Кручение валов · Геометрические характеристики сечений ГОСТ.
            </p>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition group-hover:bg-emerald-50">
            <span>Открыть платформу</span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </div>
        </Link>
      </section>

      {/* 4 основных раздела курса */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900 md:text-lg">
            Разделы курса теоретической механики
          </h2>
          <span className="text-xs font-medium text-slate-500">По материалам PDF</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {mainSections.map((sec) => {
            const Icon = SECTION_ICON[sec.id] ?? Anchor;
            const items =
              sec.id === 'theory'
                ? THEORY_CHAPTERS
                : getSolversBySection(sec.id as Exclude<typeof sec.id, 'theory'>);
            const countLabel =
              sec.id === 'theory'
                ? `${items.length} главы`
                : `${items.length} ${items.length === 4 ? 'решебника' : 'решебников'}`;

            return (
              <Link
                key={sec.id}
                href={sec.href}
                className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md ${sec.borderClass} ${sec.hoverBorderClass}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${sec.bgSoftClass} ${sec.borderClass} ${sec.textAccentClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {sec.code} · {sec.pdfRange}
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900"><MathText>
                          {sec.title}
                        </MathText></h3>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold ${sec.badgeClass}`}
                    >
                      {countLabel}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 md:text-sm"><MathText>
                    {sec.description}
                  </MathText></p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  {sec.plannedChat ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Этап разработки: {sec.plannedChat}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Готово к работе</span>
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 font-bold transition group-hover:translate-x-0.5 ${sec.textAccentClass}`}
                  >
                    <span>Открыть</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Карта готовности этапов */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
          План разработки портала (6 этапов)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { stage: 'Чат 1', title: 'Каркас, мат-движок и Сопромат', status: 'Готово', done: true },
            { stage: 'Чат 2', title: 'Статика — 7 решебников', status: 'Готово', done: true },
            { stage: 'Чат 3', title: 'Кинематика — 4 решебника', status: 'Готово', done: true },
            { stage: 'Чат 4', title: 'Динамика ч.1 — 4 решебника', status: 'Готово', done: true },
            { stage: 'Чат 5', title: 'Динамика ч.2 — 3 решебника', status: 'Готово', done: true },
            { stage: 'Чат 6', title: 'Теория (24 главы) + печать A4', status: 'Готово', done: true },
          ].map((s) => (
            <div
              key={s.stage}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                s.done
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <div className="min-w-0">
                <span className="font-extrabold">{s.stage}:</span>{' '}
                <span className="font-medium"><MathText>{s.title}</MathText></span>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  s.done
                    ? 'bg-emerald-200/70 text-emerald-900'
                    : 'bg-slate-200/80 text-slate-600'
                }`}
              ><MathText>
                {s.status}
              </MathText></span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
