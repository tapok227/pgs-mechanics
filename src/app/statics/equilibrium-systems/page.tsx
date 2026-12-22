'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getSectionMeta, SOLVERS } from '@/data/catalog';
import {
  AcademicStepCard,
  MetricCard,
  MetricGrid,
  PresetBar,
  SolverShell,
  SvgDiagramFrame,
} from '@/components/ui/SolverPrimitives';
import {
  SvgArrowDefs,
  SvgFixedSupport,
  SvgMomentArc,
  SvgPinSupport,
  SvgRollerSupport,
  SvgVector,
} from '@/components/statics/SvgHelpers';
import {
  EQUILIBRIUM_PRESETS,
  EquilibriumState,
  solveBeamEquilibrium,
  solveCompound,
  solveCrane,
  SimpleBeamState,
  solveLever,
} from '@/core/statics/equilibriumSystems';
import { BeamLoadsEditor } from '@/components/statics/BeamLoadsEditor';
import { RangeField } from '@/components/ui/RangeField';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'equilibrium-systems')!;
const sectionMeta = getSectionMeta('statics');

/** После изменения длины опоры и нагрузки не должны оказаться за пределами балки */
function fitToLength(beam: SimpleBeamState, L: number): SimpleBeamState {
  const clamp = (x: number) => Math.min(L, Math.max(0, x));
  const xB = clamp(beam.xB);
  const xA = Math.min(clamp(beam.xA), Number((L - 0.1).toFixed(4)));
  return {
    ...beam,
    L,
    xA,
    xB: beam.kind === 'simple' && Math.abs(xB - xA) < 0.1 ? L : xB,
    pointLoads: beam.pointLoads.map((p) => ({ ...p, x: clamp(p.x) })),
    moments: beam.moments.map((m) => ({ ...m, x: clamp(m.x) })),
    distLoads: beam.distLoads.map((d) => {
      const x1 = Math.min(d.x1, Number((L - 0.1).toFixed(4)));
      return { ...d, x1, x2: Math.min(L, d.x2) };
    }),
  };
}

export default function EquilibriumSystemsPage() {
  const scheme = useScheme<EquilibriumState>(
    'equilibrium-systems',
    () => structuredClone(EQUILIBRIUM_PRESETS[0].value),
    EQUILIBRIUM_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(EQUILIBRIUM_PRESETS, state);

  const beamRes = useMemo(() => solveBeamEquilibrium(state.beam), [state.beam]);
  const compRes = useMemo(() => solveCompound(state.compound), [state.compound]);
  const craneRes = useMemo(() => solveCrane(state.crane), [state.crane]);
  const leverRes = useMemo(() => solveLever(state.lever), [state.lever]);

  const activeSteps =
    state.mode === 'beam'
      ? beamRes.steps
      : state.mode === 'compound'
      ? compRes.steps
      : state.stabilityKind === 'crane'
      ? craneRes.steps
      : leverRes.steps;

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-6"
    >
      <PresetBar
        presets={EQUILIBRIUM_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'beam', label: 'Балка (3 формы проверки)' },
              { id: 'compound', label: 'Составная конструкция (шарнир C)' },
              { id: 'stability', label: 'Опрокидывание и рычаг' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setState((prev) => ({ ...prev, mode: t.id }));
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                state.mode === t.id
                  ? 'border-[#065F46] bg-[#065F46] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            ><MathText>
              {t.label}
            </MathText></button>
          ))}
        </div>

        <Link
          href="/sopromat"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <span>Расширенный редактор балок/рам</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* РЕЖИМ 1: БАЛКА */}
      {state.mode === 'beam' && (
        <>
          <MetricGrid>
            <MetricCard label="X_A" value={fmtNum(beamRes.XA, 3)} unit="кН" accent="blue" />
            <MetricCard label="Y_A" value={fmtNum(beamRes.YA, 3)} unit="кН" accent="emerald" />
            {state.beam.kind === 'simple' ? (
              <MetricCard label="R_B" value={fmtNum(beamRes.YB, 3)} unit="кН" accent="emerald" />
            ) : (
              <MetricCard label="M_A" value={fmtNum(beamRes.MA, 3)} unit="кН·м" accent="indigo" />
            )}
            <MetricCard
              label="Проверка 3 форм"
              value={beamRes.checks.every((c) => c.ok) ? 'OK' : 'Ошибка'}
              accent={beamRes.checks.every((c) => c.ok) ? 'emerald' : 'rose'}
            />
          </MetricGrid>

          <SvgDiagramFrame
            title={state.beam.kind === 'simple' ? 'Двухопорная балка' : 'Консольная балка'}
            subtitle="Расчётная схема с заданными нагрузками"
          >
            <svg viewBox="0 0 640 200" className="w-full rounded-lg bg-slate-50">
              <SvgArrowDefs prefix="eq-beam" />
              {(() => {
                const mapX = (x: number) => 60 + (x / Math.max(state.beam.L, 1)) * 520;
                const y0 = 110;
                return (
                  <g>
                    <line x1={mapX(0)} y1={y0} x2={mapX(state.beam.L)} y2={y0} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                    {state.beam.kind === 'simple' ? (
                      <>
                        <SvgPinSupport x={mapX(state.beam.xA)} y={y0} label="A" />
                        <SvgRollerSupport x={mapX(state.beam.xB)} y={y0} label="B" />
                      </>
                    ) : (
                      <SvgFixedSupport x={mapX(state.beam.xA)} y={y0} label="A" />
                    )}

                    {/* Распределённые нагрузки */}
                    {state.beam.distLoads.map((d) => {
                      const x1 = mapX(d.x1);
                      const x2 = mapX(d.x2);
                      const h = Math.min(44, Math.max(18, Math.abs(d.q) * 4));
                      // q > 0 давит сверху вниз, q < 0 — снизу вверх
                      const top = d.q >= 0 ? y0 - h : y0 + h;
                      const pts =
                        d.shape === 'uniform'
                          ? `${x1},${top} ${x2},${top} ${x2},${y0} ${x1},${y0}`
                          : d.shape === 'tri-asc'
                          ? `${x1},${y0} ${x2},${top} ${x2},${y0}`
                          : `${x1},${top} ${x2},${y0} ${x1},${y0}`;
                      const count = Math.max(1, Math.round((x2 - x1) / 40));
                      return (
                        <g key={d.id}>
                          <polygon points={pts} fill="#1D4ED8" fillOpacity={0.14} stroke="#1D4ED8" strokeWidth="1.4" />
                          {Array.from({ length: count + 1 }, (_, i) => {
                            const t = i / count;
                            const k = d.shape === 'uniform' ? 1 : d.shape === 'tri-asc' ? t : 1 - t;
                            const x = x1 + (x2 - x1) * t;
                            return (
                              <SvgVector
                                key={i}
                                prefix="eq-beam"
                                x1={x}
                                y1={y0 + (top - y0) * k}
                                x2={x}
                                y2={y0}
                                color="blue"
                                strokeWidth={1.2}
                              />
                            );
                          })}
                          <text x={(x1 + x2) / 2} y={d.q >= 0 ? top - 6 : top + 14} fontSize="11" fontWeight="700" fill="#1D4ED8" textAnchor="middle">
                            q={d.q}
                          </text>
                        </g>
                      );
                    })}

                    {state.beam.moments.map((m) => (
                      <SvgMomentArc
                        key={m.id}
                        prefix="eq-beam"
                        cx={mapX(m.x)}
                        cy={y0}
                        value={m.M}
                        label={`M=${Math.abs(m.M)}`}
                      />
                    ))}

                    {/* Сосредоточенные силы */}
                    {state.beam.pointLoads.map((pl) => {
                      const px = mapX(pl.x);
                      const rad = (pl.angleDeg * Math.PI) / 180;
                      return (
                        <SvgVector
                          key={pl.id}
                          prefix="eq-beam"
                          x1={px - Math.cos(rad) * 48}
                          y1={y0 + Math.sin(rad) * 48}
                          x2={px}
                          y2={y0}
                          color="rose"
                          label={`P=${pl.P}`}
                        />
                      );
                    })}
                  </g>
                );
              })()}
            </svg>
          </SvgDiagramFrame>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-4 print:hidden">
            <label>
              <span className="text-slate-500">Схема балки</span>
              <select
                value={state.beam.kind}
                onChange={(e) => {
                  const kind = e.target.value as SimpleBeamState['kind'];
                  setState((prev) => ({
                    ...prev,
                    beam: fitToLength(
                      { ...prev.beam, kind, xA: kind === 'cantilever' ? 0 : prev.beam.xA },
                      prev.beam.L
                    ),
                  }));
                }}
                className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5"
              >
                <option value="simple">Двухопорная (A + B)</option>
                <option value="cantilever">Консоль (заделка A слева)</option>
              </select>
            </label>
            <RangeField
              label="Длина L (м)"
              value={state.beam.L}
              min={1}
              max={1000}
              step={0.5}
              onValue={(L) => setState((prev) => ({ ...prev, beam: fitToLength(prev.beam, L) }))}
            />
            {state.beam.kind === 'simple' && (
              <>
                <RangeField
                  label="Координата A (м)"
                  value={state.beam.xA}
                  min={0}
                  max={Number((state.beam.xB - 0.1).toFixed(4))}
                  step={0.5}
                  onValue={(xA) => setState((prev) => ({ ...prev, beam: { ...prev.beam, xA } }))}
                />
                <RangeField
                  label="Координата B (м)"
                  value={state.beam.xB}
                  min={Number((state.beam.xA + 0.1).toFixed(4))}
                  max={state.beam.L}
                  step={0.5}
                  onValue={(xB) => setState((prev) => ({ ...prev, beam: { ...prev.beam, xB } }))}
                />
              </>
            )}
          </div>

          <BeamLoadsEditor
            beam={state.beam}
            onChange={(beam) => {
              setState((prev) => ({ ...prev, beam }));
            }}
          />
        </>
      )}

      {/* РЕЖИМ 2: СОСТАВНЫЕ КОНСТРУКЦИИ */}
      {state.mode === 'compound' && (
        <>
          <MetricGrid>
            <MetricCard label="Y_A" value={fmtNum(compRes.YA, 3)} unit="кН" accent="emerald" />
            <MetricCard
              label={state.compound.kind === 'gerber' ? 'M_A' : 'X_A'}
              value={fmtNum(state.compound.kind === 'gerber' ? compRes.MA : compRes.XA, 3)}
              unit={state.compound.kind === 'gerber' ? 'кН·м' : 'кН'}
              accent="indigo"
            />
            <MetricCard label="Y_B" value={fmtNum(compRes.YB, 3)} unit="кН" accent="emerald" />
            <MetricCard
              label="Шарнир C (X_C; Y_C)"
              value={`${fmtNum(compRes.XC, 1)}; ${fmtNum(compRes.YC, 1)}`}
              unit="кН"
              accent="amber"
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 text-xs print:hidden">
              <select
                value={state.compound.kind}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    compound: { ...prev.compound, kind: e.target.value as 'gerber' | 'arch3' },
                  }))
                }
                className="w-full rounded border border-slate-200 px-2 py-1.5 font-semibold"
              >
                <option value="gerber">Балка Гербера (заделка A — шарнир C — опора B)</option>
                <option value="arch3">Трёхшарнирная рама A–C–B</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { k: 'xC', label: 'x_C (м)' },
                    { k: 'xB', label: 'x_B / L (м)' },
                    { k: 'pLeft', label: 'P на AC (кН)' },
                    { k: 'xPLeft', label: 'x_P (м)' },
                    { k: 'qRight', label: 'q на CB (кН/м)' },
                    ...(state.compound.kind === 'arch3'
                      ? [
                          { k: 'hC' as const, label: 'h_C (м)' },
                          { k: 'pHorizLeft' as const, label: 'P_гор (кН)' },
                        ]
                      : []),
                  ] as const
                ).map((f) => (
                  <label key={f.k}>
                    <span className="text-slate-500"><MathText>{f.label}</MathText></span>
                    <NumberInput
                      type="number"
                      step="0.5"
                      value={state.compound[f.k]}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          compound: { ...prev.compound, [f.k]: Number(e.target.value) || 0 },
                        }))
                      }
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                ))}
              </div>
              {compRes.error && (
                <div className="rounded bg-rose-50 p-2 text-rose-700">{compRes.error}</div>
              )}
            </section>

            <div className="lg:col-span-8">
              <SvgDiagramFrame title="Схема составной конструкции" subtitle="Внутренний шарнир C показан кружком">
                <svg viewBox="0 0 560 220" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="eq-comp" />
                  {state.compound.kind === 'gerber' ? (
                    <g>
                      <line x1={70} y1={115} x2={490} y2={115} stroke="#0F172A" strokeWidth="5" />
                      <SvgFixedSupport x={70} y={115} label="A" />
                      <SvgRollerSupport x={490} y={115} label="B" />
                      {(() => {
                        const xc = 70 + (state.compound.xC / Math.max(state.compound.xB, 1)) * 420;
                        return (
                          <g>
                            <circle cx={xc} cy={115} r="6.5" fill="#FFFFFF" stroke="#B45309" strokeWidth="2.5" />
                            <text x={xc} y={96} fontSize="12" fontWeight="800" fill="#B45309" textAnchor="middle">C</text>
                          </g>
                        );
                      })()}
                    </g>
                  ) : (
                    <g>
                      <polyline
                        points="90,175 90,55 280,55 470,55 470,175"
                        fill="none"
                        stroke="#0F172A"
                        strokeWidth="5"
                        strokeLinejoin="round"
                      />
                      <SvgPinSupport x={90} y={175} label="A" />
                      <SvgPinSupport x={470} y={175} label="B" />
                      <circle cx={280} cy={55} r="6.5" fill="#FFFFFF" stroke="#B45309" strokeWidth="2.5" />
                      <text x={280} y={36} fontSize="12" fontWeight="800" fill="#B45309" textAnchor="middle">C</text>
                    </g>
                  )}
                </svg>
              </SvgDiagramFrame>
            </div>
          </div>
        </>
      )}

      {/* РЕЖИМ 3: УСТОЙЧИВОСТЬ / РЫЧАГ */}
      {state.mode === 'stability' && (
        <div className="space-y-4">
          <div className="flex gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, stabilityKind: 'crane' }))}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                state.stabilityKind === 'crane'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Устойчивость крана (опрокидывание)
            </button>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, stabilityKind: 'lever' }))}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                state.stabilityKind === 'lever'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Рычаг первого рода
            </button>
          </div>

          {state.stabilityKind === 'crane' ? (
            <>
              <MetricGrid>
                <MetricCard
                  label="Коэфф. устойчивости k"
                  value={fmtNum(craneRes.k, 3)}
                  accent={craneRes.isStable ? 'emerald' : 'rose'}
                  hint={`Норма [k] ≥ ${state.crane.kReq}`}
                />
                <MetricCard label="M_уд" value={fmtNum(craneRes.mHold, 1)} unit="кН·м" accent="emerald" />
                <MetricCard label="M_опр" value={fmtNum(craneRes.mTip, 1)} unit="кН·м" accent="rose" />
                <MetricCard label="Q_п,min" value={fmtNum(craneRes.qMin, 1)} unit="кН" accent="amber" />
              </MetricGrid>
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-5 print:hidden">
                {(
                  [
                    { k: 'baseB', l: 'База b (м)' },
                    { k: 'weightG', l: 'Вес G (кН)' },
                    { k: 'counterQ', l: 'Противовес Q (кН)' },
                    { k: 'loadP', l: 'Груз P (кН)' },
                    { k: 'xP', l: 'Вылет x_P (м)' },
                    { k: 'windW', l: 'Ветер W (кН)' },
                    { k: 'hW', l: 'Высота h_W (м)' },
                    { k: 'kReq', l: 'Норма [k]' },
                  ] as const
                ).map((f) => (
                  <label key={f.k}>
                    <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                    <NumberInput
                      type="number"
                      step="0.5"
                      value={state.crane[f.k]}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          crane: { ...prev.crane, [f.k]: Number(e.target.value) || 0 },
                        }))
                      }
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <MetricGrid>
                <MetricCard label="Уравнов. сила F₂" value={fmtNum(leverRes.forceF2, 3)} unit="кН" accent="emerald" />
                <MetricCard label="Выигрыш в силе" value={`${fmtNum(leverRes.advantage, 2)}×`} accent="blue" />
                <MetricCard label="Реакция опоры R_O" value={fmtNum(leverRes.RO, 3)} unit="кН" accent="indigo" />
                <MetricCard label="Нагрузка F₁" value={fmtNum(state.lever.forceF1, 2)} unit="кН" accent="slate" />
              </MetricGrid>
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs print:hidden">
                <label>
                  <span className="text-slate-500">Плечо a (м)</span>
                  <NumberInput
                    type="number"
                    step="0.1"
                    value={state.lever.armA}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, lever: { ...prev.lever, armA: Number(e.target.value) || 0.1 } }))
                    }
                    className="mt-1 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
                <label>
                  <span className="text-slate-500">Плечо b (м)</span>
                  <NumberInput
                    type="number"
                    step="0.1"
                    value={state.lever.armB}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, lever: { ...prev.lever, armB: Number(e.target.value) || 0.1 } }))
                    }
                    className="mt-1 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
                <label>
                  <span className="text-slate-500">Сила F₁ (кН)</span>
                  <NumberInput
                    type="number"
                    step="1"
                    value={state.lever.forceF1}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, lever: { ...prev.lever, forceF1: Number(e.target.value) || 0 } }))
                    }
                    className="mt-1 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Пошаговое решение</h2>
        {activeSteps.map((s, idx) => (
          <AcademicStepCard
            key={idx}
            step={idx + 1}
            title={s.title}
            explanation={s.explanation}
            formulas={s.formulas}
            result={s.result}
            status={s.status}
          />
        ))}
      </div>
    </SolverShell>
  );
}
