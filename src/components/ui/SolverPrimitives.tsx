'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Printer,
  Sparkles,
} from 'lucide-react';
import { getTheoryForSolverNumber, SectionMeta, SolverMeta } from '@/data/catalog';
import { KatexFormula } from './KatexFormula';
import { MathText, plainMath } from '@/components/ui/MathText';
import { useTidyLabels } from '@/components/ui/useTidyLabels';

interface SolverShellProps {
  section: SectionMeta;
  title: string;
  number?: string;
  pdfRef?: string;
  description?: string;
  theoryHref?: string;
  children: React.ReactNode;
}

export const SolverShell: React.FC<SolverShellProps> = ({
  section,
  title,
  number,
  pdfRef,
  description,
  theoryHref,
  children,
}) => {
  const relatedChapters = number ? getTheoryForSolverNumber(number) : [];

  return (
    <div className="space-y-5">
      {/* Хлебные крошки */}
      <nav
        aria-label="Навигационная цепочка"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 print:hidden"
      >
        <Link href="/" className="hover:text-slate-900">
          Главная
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link href={section.href} className="hover:text-slate-900"><MathText>
          {section.code}: {section.title}
        </MathText></Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800"><MathText>{title}</MathText></span>
      </nav>

      {/* Заголовок модуля */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-6 print:border-none print:p-0 print:shadow-none">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${section.badgeClass}`}
              >
                {section.code}
                {number ? ` · ${number}` : ''}
              </span>
              {pdfRef && (
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  PDF: {pdfRef}
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 md:text-2xl">
              <MathText>{title}</MathText>
            </h1>
            {description && (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
                <MathText>{description}</MathText>
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
            {theoryHref && (
              <Link
                href={theoryHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Теория</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Печать / PDF</span>
            </button>
          </div>
        </div>

        {/* Сквозные ссылки на все связанные главы теории и шпаргалку A4 */}
        {(relatedChapters.length > 0 || theoryHref) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 print:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Главы теории:
              </span>
              {relatedChapters.length > 0 ? (
                relatedChapters.map((ch) => (
                  <Link
                    key={ch.id}
                    href={`/theory#${ch.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 text-[11px] font-bold text-[#4338CA] transition hover:bg-indigo-100"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span><MathText>
                      {ch.number} {ch.title}
                    </MathText></span>
                  </Link>
                ))
              ) : (
                theoryHref && (
                  <Link
                    href={theoryHref}
                    className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-0.5 text-[11px] font-bold text-[#4338CA] transition hover:bg-indigo-100"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>Открыть теорию</span>
                  </Link>
                )
              )}
            </div>
            <Link
              href="/theory/cheat-sheet"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4338CA]"
            >
              <FileSpreadsheet className="h-3 w-3" />
              <span>Шпаргалка A4</span>
            </Link>
          </div>
        )}
      </div>

      {children}
    </div>
  );
};

export interface PresetItem<T> {
  id: string;
  label: string;
  badge?: string;
  description?: string;
  value: T;
}

interface PresetBarProps<T> {
  title?: string;
  presets: PresetItem<T>[];
  activeId?: string;
  onSelect: (preset: PresetItem<T>) => void;
}

export function PresetBar<T>({
  title = 'Типовые примеры:',
  presets,
  activeId,
  onSelect,
}: PresetBarProps<T>) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs md:flex-row md:flex-wrap md:items-center md:justify-between md:px-4 print:hidden">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <Sparkles className="h-3.5 w-3.5" />
        <MathText>{title}</MathText>
      </span>
      <div className="scrollbar-none -mx-3 flex gap-2 overflow-x-auto whitespace-nowrap px-3 pb-0.5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:whitespace-normal">
        {presets.map((preset) => {
          const isActive = activeId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              title={preset.description && plainMath(preset.description)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
              }`}
            ><MathText>
              {preset.badge && (
                <span
                  className={`mr-1.5 rounded px-1 py-0.5 text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  <MathText>{preset.badge}</MathText>
                </span>
              )}
              {preset.label}
            </MathText></button>
          );
        })}
      </div>
    </div>
  );
}

interface SvgDiagramFrameProps {
  title: string;
  subtitle?: string;
  legend?: React.ReactNode;
  children: React.ReactNode;
}

export const SvgDiagramFrame: React.FC<SvgDiagramFrameProps> = ({
  title,
  subtitle,
  legend,
  children,
}) => {
  const diagramRef = useTidyLabels();

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <div>
          <h3 className="text-sm font-bold text-slate-800"><MathText>{title}</MathText></h3>
          {subtitle && <p className="text-[11px] text-slate-500"><MathText>{subtitle}</MathText></p>}
        </div>
        {legend && <div className="flex flex-wrap items-center gap-3 text-[11px]">{legend}</div>}
      </div>
      <div ref={diagramRef} className="p-1.5 md:p-4">{children}</div>
    </section>
  );
};

interface AcademicStepCardProps {
  step: number;
  title: string;
  explanation?: string;
  formula?: string;
  formulas?: string[];
  result?: string;
  status?: 'default' | 'verified';
  children?: React.ReactNode;
}

export const AcademicStepCard: React.FC<AcademicStepCardProps> = ({
  step,
  title,
  explanation,
  formula,
  formulas,
  result,
  status = 'default',
  children,
}) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs break-inside-avoid">
    <div className="flex items-start gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
        {step}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900"><MathText>{title}</MathText></h4>
          {status === 'verified' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Проверено
            </span>
          )}
        </div>
        {explanation && (
          <p className="text-xs leading-relaxed text-slate-600"><MathText>{explanation}</MathText></p>
        )}
        {formula && (
          <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2">
            <KatexFormula math={formula} />
          </div>
        )}
        {formulas && formulas.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2">
            {formulas.map((f, idx) => (
              <KatexFormula key={idx} math={f} />
            ))}
          </div>
        )}
        {children}
        {result && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900">
            <MathText>{result}</MathText>
          </div>
        )}
      </div>
    </div>
  </div>
);

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  accent?: 'slate' | 'emerald' | 'blue' | 'amber' | 'rose' | 'indigo';
}

const ACCENT_MAP: Record<NonNullable<MetricCardProps['accent']>, string> = {
  slate: 'border-slate-200 bg-white text-slate-900',
  emerald: 'border-emerald-200 bg-emerald-50/60 text-emerald-950',
  blue: 'border-blue-200 bg-blue-50/60 text-blue-950',
  amber: 'border-amber-200 bg-amber-50/60 text-amber-950',
  rose: 'border-rose-200 bg-rose-50/60 text-rose-950',
  indigo: 'border-indigo-200 bg-indigo-50/60 text-indigo-950',
};

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  hint,
  accent = 'slate',
}) => (
  <div className={`rounded-xl border p-3.5 shadow-xs ${ACCENT_MAP[accent]}`}>
    <div className="text-[11px] font-semibold text-slate-500">
      <MathText>{label}</MathText>
    </div>
    <div className="mt-1 flex items-baseline gap-1.5">
      <span className="font-mono text-lg font-extrabold tracking-tight md:text-xl">
        <MathText>{value}</MathText>
      </span>
      {unit && <span className="text-xs font-semibold text-slate-500"><MathText>{unit}</MathText></span>}
    </div>
    {hint && <div className="mt-1 text-[11px] text-slate-500"><MathText>{hint}</MathText></div>}
  </div>
);

export const MetricGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
);

interface PlannedSolverNoticeProps {
  solver: SolverMeta;
  section: SectionMeta;
}

export const PlannedSolverNotice: React.FC<PlannedSolverNoticeProps> = ({
  solver,
  section,
}) => (
  <SolverShell
    section={section}
    title={solver.title}
    number={solver.number}
    pdfRef={solver.pdfRef}
    description={solver.description}
    theoryHref={
      solver.relatedTheoryIds[0] ? `/theory#${solver.relatedTheoryIds[0]}` : '/theory'
    }
  >
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-xs md:p-10">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Clock className="h-6 w-6" />
      </div>
      <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700">
        Запланирован на {solver.stageLabel}
      </div>
      <h2 className="mt-3 text-lg font-bold text-slate-900">
        Интерактивный решебник готовится к запуску
      </h2>
      <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600">
        В этом модуле будут доступны:
      </p>
      <ul className="mx-auto mt-4 grid max-w-xl grid-cols-1 gap-2 text-left text-xs sm:grid-cols-2">
        {solver.features.map((f) => (
          <li
            key={f}
            className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={section.href}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span><MathText>Назад к разделу «{section.title}»</MathText></span>
        </Link>
        <Link
          href="/sopromat"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <span>Открыть готовый Сопромат</span>
        </Link>
      </div>
    </div>
  </SolverShell>
);
