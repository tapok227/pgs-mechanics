'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  Calculator,
  ChevronDown,
  ChevronUp,
  Layers,
  Lightbulb,
} from 'lucide-react';
import {
  getSectionMeta,
  getSolversByTheoryId,
  TheoryChapterMeta,
} from '@/data/catalog';
import { TheoryChapterContent } from '@/data/theoryTypes';
import { KatexFormula } from '@/components/ui/KatexFormula';
import { TheorySvgDiagram } from './TheorySvgDiagram';
import { MathText } from '@/components/ui/MathText';

interface TheoryChapterCardProps {
  chapter: TheoryChapterMeta;
  content?: TheoryChapterContent;
  expanded: boolean;
  onToggle: () => void;
}

export const TheoryChapterCard: React.FC<TheoryChapterCardProps> = ({
  chapter,
  content,
  expanded,
  onToggle,
}) => {
  const sec = getSectionMeta(chapter.section);
  const relatedSolvers = getSolversByTheoryId(chapter.id);

  return (
    <article
      id={chapter.id}
      className={`scroll-mt-20 overflow-hidden rounded-2xl border bg-white shadow-xs transition break-inside-avoid ${
        expanded ? sec.borderClass : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Шапка главы (всегда видна, кликабельна) */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-3 p-4 text-left transition hover:bg-slate-50/70 md:p-5"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${sec.badgeClass}`}>
              {chapter.number} · {sec.shortTitle}
            </span>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              PDF {chapter.pdfPages}
            </span>
          </div>

          <h2 className="text-base font-extrabold tracking-tight text-slate-900 md:text-lg"><MathText>
            {chapter.title}
          </MathText></h2>
          <p className="text-xs leading-relaxed text-slate-600 md:text-sm"><MathText>
            {chapter.summary}
          </MathText></p>

          <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1.5">
            <KatexFormula math={chapter.formulaPreview} />
          </div>
        </div>

        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 print:hidden">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {/* Полный конспект главы */}
      {expanded && content && (
        <div className="space-y-5 border-t border-slate-200/80 bg-slate-50/30 p-4 md:p-6">
          {/* SVG-схема */}
          {content.diagramKind && (
            <TheorySvgDiagram kind={content.diagramKind} caption={content.diagramCaption} />
          )}

          {/* Определения */}
          {content.definitions.length > 0 && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <BookMarked className="h-3.5 w-3.5 text-indigo-600" />
                <span>Основные понятия и определения</span>
              </h3>
              <dl className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {content.definitions.map((d) => (
                  <div
                    key={d.term}
                    className="rounded-xl border border-slate-200 bg-white p-3 break-inside-avoid"
                  >
                    <dt className="text-xs font-bold text-slate-900"><MathText>{d.term}</MathText></dt>
                    <dd className="mt-1 text-xs leading-relaxed text-slate-600"><MathText>{d.text}</MathText></dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Аксиомы, теоремы, законы */}
          {content.theorems.length > 0 && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <AlertCircle className="h-3.5 w-3.5 text-emerald-700" />
                <span>Теоремы, аксиомы и законы</span>
              </h3>
              <div className="space-y-2">
                {content.theorems.map((t) => (
                  <div
                    key={t.title}
                    className="rounded-xl border border-slate-200 bg-white p-3 break-inside-avoid"
                  >
                    <div className="text-xs font-bold text-slate-900"><MathText>{t.title}</MathText></div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600"><MathText>{t.statement}</MathText></p>
                    {t.formula && (
                      <div className="mt-2 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1">
                        <KatexFormula math={t.formula} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Расчётные формулы */}
          {content.formulas.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Ключевые расчётные формулы
              </h3>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {content.formulas.map((f) => (
                  <div
                    key={f.label}
                    className="rounded-xl border border-indigo-200/70 bg-white p-3 break-inside-avoid"
                  >
                    <div className="text-[11px] font-bold text-indigo-900"><MathText>{f.label}</MathText></div>
                    <div className="mt-1">
                      <KatexFormula math={f.latex} />
                    </div>
                    {f.note && (
                      <div className="mt-1 text-[11px] text-slate-500"><MathText>{f.note}</MathText></div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Разобранный пример */}
          <section className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs break-inside-avoid">
            <div className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#065F46]">
              Разобранный пример
            </div>
            <h3 className="mt-1.5 text-sm font-bold text-slate-900"><MathText>
              {content.workedExample.title}
            </MathText></h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600"><MathText>
              <strong>Условие:</strong> {content.workedExample.condition}
            </MathText></p>
            <div className="mt-3 space-y-2">
              {content.workedExample.steps.map((s, idx) => (
                <div key={idx} className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                  {s.text && <p className="text-xs text-slate-700"><MathText>{s.text}</MathText></p>}
                  {s.formula && <KatexFormula math={s.formula} />}
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-950"><MathText>
              Ответ: {content.workedExample.answer}
            </MathText></div>
          </section>

          {/* Совет к экзамену */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950 break-inside-avoid">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold">На заметку / экзамен: </span>
              <span><MathText>{content.examTip}</MathText></span>
            </div>
          </div>
        </div>
      )}

      {/* Сквозные ссылки на все связанные решебники */}
      {relatedSolvers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3 md:px-5 print:hidden">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Решебники по теме:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {relatedSolvers.map((solver) => {
              const sSec = getSectionMeta(solver.section);
              const isSopromat = solver.section === 'sopromat';
              return (
                <Link
                  key={solver.id}
                  href={solver.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition hover:shadow-xs ${
                    isSopromat
                      ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                      : `${sSec.badgeClass} hover:opacity-90`
                  }`}
                >
                  {isSopromat ? (
                    <Layers className="h-3.5 w-3.5" />
                  ) : (
                    <Calculator className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {solver.number} {solver.shortTitle}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
};
