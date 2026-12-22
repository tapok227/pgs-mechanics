import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { getSectionMeta, getSolversBySection } from '@/data/catalog';
import { MathText } from '@/components/ui/MathText';

export default function DynamicsHubPage() {
  const section = getSectionMeta('dynamics');
  const solvers = getSolversBySection('dynamics');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs md:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${section.badgeClass}`}>
            {section.code} · {section.pdfRange}
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {solvers.length} решебников
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl"><MathText>
          {section.title}
        </MathText></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600"><MathText>
          {section.description}
        </MathText></p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href="/theory#dyn-1"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#B45309] transition hover:bg-amber-100"
          >
            <span>Справочник по Динамике (§1–10)</span>
          </Link>
          <Link
            href="/theory/cheat-sheet"
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-[#4338CA] transition hover:bg-indigo-100"
          >
            <span>Шпаргалка A4</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {solvers.map((solver) => (
          <Link
            key={solver.id}
            href={solver.href}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#B45309] hover:shadow-md"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${section.badgeClass}`}>
                  {solver.number}
                </span>
                {solver.status === 'ready' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Готово
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {solver.stageLabel}
                  </span>
                )}
              </div>

              <h2 className="text-base font-bold text-slate-900 group-hover:text-[#B45309]"><MathText>
                {solver.title}
              </MathText></h2>
              <p className="text-xs leading-relaxed text-slate-600"><MathText>
                {solver.description}
              </MathText></p>

              <ul className="space-y-1 pt-1 text-[11px] text-slate-500">
                {solver.features.slice(0, 3).map((f) => (
                  <li key={f} className="truncate">
                    • {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="font-medium text-slate-400">PDF: {solver.pdfRef}</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#B45309]">
                <span>{solver.status === 'ready' ? 'Решать' : 'Подробнее'}</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
