'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { getSectionMeta, SOLVERS } from '@/data/catalog';
import {
  AcademicStepCard,
  MetricCard,
  MetricGrid,
  PresetBar,
  SolverShell,
  SvgDiagramFrame,
} from '@/components/ui/SolverPrimitives';
import { createViewport, SvgArrowDefs, SvgMomentArc, SvgVector } from '@/components/statics/SvgHelpers';
import {
  COUPLES_PRESETS,
  CouplesMode,
  CouplesReductionState,
  solveCouplesSum,
  solveParallelForces,
  solvePoinsot,
} from '@/core/statics/couplesReduction';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'couples-reduction')!;
const sectionMeta = getSectionMeta('statics');

export default function CouplesReductionPage() {
  const [activePresetId, setActivePresetId] = useState(COUPLES_PRESETS[0].id);
  const [state, setState] = useState<CouplesReductionState>(() =>
    structuredClone(COUPLES_PRESETS[0].value)
  );
  const counterRef = useRef(20);

  const poinsotRes = useMemo(() => solvePoinsot(state.poinsot), [state.poinsot]);
  const parallelRes = useMemo(() => solveParallelForces(state.parallel), [state.parallel]);
  const couplesRes = useMemo(() => solveCouplesSum(state.couplesSum), [state.couplesSum]);

  const setMode = (mode: CouplesMode) => {
    setActivePresetId('');
    setState((prev) => ({ ...prev, mode }));
  };

  const parallelVp = useMemo(() => {
    const xs = [state.parallel.xA, state.parallel.xB];
    if (parallelRes.xC !== null) xs.push(parallelRes.xC);
    const minX = Math.min(...xs) - 1;
    const maxX = Math.max(...xs) + 1;
    return createViewport({ minX, maxX, minY: -2.5, maxY: 2.5 }, 540, 220, 36);
  }, [state.parallel, parallelRes]);

  const poinsot2DVp = useMemo(() => {
    const xs = [state.poinsot.center.x, ...state.poinsot.forces.map((f) => f.x)];
    const ys = [state.poinsot.center.y, ...state.poinsot.forces.map((f) => f.y)];
    if (poinsotRes.centralPoint && state.poinsot.dim === '2d') {
      xs.push(poinsotRes.centralPoint.x);
      ys.push(poinsotRes.centralPoint.y);
    }
    const minX = Math.min(...xs, -1);
    const maxX = Math.max(...xs, 4);
    const minY = Math.min(...ys, -1);
    const maxY = Math.max(...ys, 3);
    const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.3;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      540,
      280,
      40
    );
  }, [state.poinsot, poinsotRes]);

  const activeSteps =
    state.mode === 'poinsot'
      ? poinsotRes.steps
      : state.mode === 'parallel'
      ? parallelRes.steps
      : couplesRes.steps;

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-5"
    >
      <PresetBar
        presets={COUPLES_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setActivePresetId(p.id);
          setState(structuredClone(p.value));
        }}
      />

      {/* Переключатель 3 режимов */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'poinsot', label: 'Приведение к центру (5 случаев Пуансо)' },
            { id: 'parallel', label: 'Сложение параллельных сил' },
            { id: 'couples', label: 'Сложение пар сил (2D / 3D)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              state.mode === tab.id
                ? 'border-[#065F46] bg-[#065F46] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          ><MathText>
            {tab.label}
          </MathText></button>
        ))}
      </div>

      {state.mode === 'poinsot' && (
        <>
          <MetricGrid>
            <MetricCard
              label="Главный вектор |R*|"
              value={fmtNum(poinsotRes.RMag, 3)}
              unit="кН"
              accent="blue"
            />
            <MetricCard
              label="Главный момент |M_O*|"
              value={fmtNum(poinsotRes.MOMag, 3)}
              unit="кН·м"
              accent="indigo"
            />
            <MetricCard
              label="Инвариант I₂ = R*·M_O*"
              value={fmtNum(poinsotRes.I2, 3)}
              unit="кН²·м"
              accent={Math.abs(poinsotRes.I2) < 1e-3 ? 'emerald' : 'amber'}
            />
            <MetricCard
              label="Случай Пуансо"
              value={`№ ${poinsotRes.caseNumber}`}
              hint={poinsotRes.caseTitle.replace(/^Случай \d+:\s*/, '')}
              accent={poinsotRes.caseNumber === 1 ? 'emerald' : 'rose'}
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 print:hidden">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Силы и свободные пары</h2>
                <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                  {(['2d', '3d'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({ ...prev, poinsot: { ...prev.poinsot, dim: d } }))
                      }
                      className={`rounded-md px-2.5 py-1 ${
                        state.poinsot.dim === d ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      {d.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {state.poinsot.forces.map((f) => (
                  <div key={f.id} className="rounded-lg border border-slate-200 p-2 text-[11px]">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-bold text-slate-800"><MathText>{f.label}</MathText></span>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            poinsot: {
                              ...prev.poinsot,
                              forces: prev.poinsot.forces.filter((x) => x.id !== f.id),
                            },
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className={`grid gap-1.5 ${state.poinsot.dim === '3d' ? 'grid-cols-3' : 'grid-cols-4'}`}>
                      {((state.poinsot.dim === '3d'
                        ? ['x', 'y', 'z', 'px', 'py', 'pz']
                        : ['x', 'y', 'px', 'py']) as ('x' | 'y' | 'z' | 'px' | 'py' | 'pz')[]).map(
                        (field) => (
                          <label key={field}>
                            <span className="text-slate-500">{field}</span>
                            <NumberInput
                              type="number"
                              step="0.5"
                              value={f[field]}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0;
                                setState((prev) => ({
                                  ...prev,
                                  poinsot: {
                                    ...prev.poinsot,
                                    forces: prev.poinsot.forces.map((item) =>
                                      item.id === f.id ? { ...item, [field]: val } : item
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                            />
                          </label>
                        )
                      )}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    counterRef.current += 1;
                    setState((prev) => ({
                      ...prev,
                      poinsot: {
                        ...prev.poinsot,
                        forces: [
                          ...prev.poinsot.forces,
                          {
                            id: `rf-${counterRef.current}`,
                            label: `F${prev.poinsot.forces.length + 1}`,
                            x: 1,
                            y: 1,
                            z: 0,
                            px: 0,
                            py: 5,
                            pz: 0,
                          },
                        ],
                      },
                    }));
                  }}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Добавить силу
                </button>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-3">
                <div className="text-xs font-bold text-slate-700">Свободные пары сил (кН·м)</div>
                {state.poinsot.couples.map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-bold"><MathText>{c.label}</MathText></span>
                    {state.poinsot.dim === '3d' && (
                      <>
                        <NumberInput
                          type="number"
                          value={c.mx}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setState((prev) => ({
                              ...prev,
                              poinsot: {
                                ...prev.poinsot,
                                couples: prev.poinsot.couples.map((item) =>
                                  item.id === c.id ? { ...item, mx: val } : item
                                ),
                              },
                            }));
                          }}
                          className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono"
                          placeholder="Mx"
                        />
                        <NumberInput
                          type="number"
                          value={c.my}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setState((prev) => ({
                              ...prev,
                              poinsot: {
                                ...prev.poinsot,
                                couples: prev.poinsot.couples.map((item) =>
                                  item.id === c.id ? { ...item, my: val } : item
                                ),
                              },
                            }));
                          }}
                          className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono"
                          placeholder="My"
                        />
                      </>
                    )}
                    <NumberInput
                      type="number"
                      value={c.mz}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setState((prev) => ({
                          ...prev,
                          poinsot: {
                            ...prev.poinsot,
                            couples: prev.poinsot.couples.map((item) =>
                              item.id === c.id ? { ...item, mz: val } : item
                            ),
                          },
                        }));
                      }}
                      className="w-20 rounded border border-slate-200 px-1.5 py-1 font-mono"
                      placeholder="Mz"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          poinsot: {
                            ...prev.poinsot,
                            couples: prev.poinsot.couples.filter((item) => item.id !== c.id),
                          },
                        }))
                      }
                      className="ml-auto text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    counterRef.current += 1;
                    setState((prev) => ({
                      ...prev,
                      poinsot: {
                        ...prev.poinsot,
                        couples: [
                          ...prev.poinsot.couples,
                          {
                            id: `rc-${counterRef.current}`,
                            label: `M${prev.poinsot.couples.length + 1}`,
                            mx: 0,
                            my: 0,
                            mz: 10,
                          },
                        ],
                      },
                    }));
                  }}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Добавить пару
                </button>
              </div>
            </section>

            <div className="space-y-4 lg:col-span-7">
              <SvgDiagramFrame
                title="Результат приведения к центру O"
                subtitle={poinsotRes.caseTitle}
              >
                {state.poinsot.dim === '2d' ? (
                  <svg viewBox="0 0 540 280" className="w-full rounded-lg bg-slate-50">
                    <SvgArrowDefs prefix="pr-2d" />
                    <line x1={20} y1={poinsot2DVp.toSvgY(0)} x2={520} y2={poinsot2DVp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                    <line x1={poinsot2DVp.toSvgX(0)} y1={260} x2={poinsot2DVp.toSvgX(0)} y2={20} stroke="#CBD5E1" strokeWidth="1.2" />
                    {(() => {
                      const o = poinsot2DVp.toSvg(state.poinsot.center.x, state.poinsot.center.y);
                      const maxR = Math.max(poinsotRes.RMag, 1);
                      return (
                        <g>
                          <circle cx={o.x} cy={o.y} r="5" fill="#0F172A" />
                          <text x={o.x - 14} y={o.y + 16} fontSize="12" fontWeight="800" fill="#0F172A">O</text>
                          {poinsotRes.RMag > 1e-4 && (
                            <SvgVector
                              prefix="pr-2d"
                              x1={o.x}
                              y1={o.y}
                              x2={o.x + (poinsotRes.R.x / maxR) * 80}
                              y2={o.y - (poinsotRes.R.y / maxR) * 80}
                              color="rose"
                              strokeWidth={3}
                              label="R*"
                            />
                          )}
                          <SvgMomentArc
                            prefix="pr-2d"
                            cx={o.x}
                            cy={o.y}
                            radius={26}
                            value={poinsotRes.MO.z}
                            label={`M_O* = ${fmtNum(poinsotRes.MO.z, 1)}`}
                          />
                        </g>
                      );
                    })()}
                  </svg>
                ) : (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                    <div className="font-bold text-slate-800"><MathText>{poinsotRes.caseTitle}</MathText></div>
                    <p className="text-xs text-slate-600"><MathText>{poinsotRes.caseDescription}</MathText></p>
                    {poinsotRes.caseNumber === 5 && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <MetricCard label="Минимальный момент M_min" value={fmtNum(poinsotRes.mMin ?? 0, 3)} unit="кН·м" accent="amber" />
                        <MetricCard
                          label="Параметр винта p"
                          value={fmtNum(poinsotRes.pitch ?? 0, 3)}
                          unit="м"
                          hint={poinsotRes.wrenchHandedness === 'right' ? 'Правый винт' : 'Левый винт'}
                          accent="amber"
                        />
                      </div>
                    )}
                  </div>
                )}
              </SvgDiagramFrame>

              {/* Шпаргалка 5 случаев Пуансо */}
              <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-slate-200 bg-white p-3 text-xs sm:grid-cols-5">
                {[
                  { n: 1, t: 'Равновесие' },
                  { n: 2, t: 'Пара сил' },
                  { n: 3, t: 'R через O' },
                  { n: 4, t: 'R на плече d' },
                  { n: 5, t: 'Силовой винт' },
                ].map((c) => (
                  <div
                    key={c.n}
                    className={`rounded-lg border px-2 py-1.5 text-center font-semibold ${
                      poinsotRes.caseNumber === c.n
                        ? 'border-[#065F46] bg-emerald-50 text-[#065F46]'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {c.n}. {c.t}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {state.mode === 'parallel' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 print:hidden">
            <h2 className="text-sm font-bold text-slate-900">Две параллельные силы</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {(
                [
                  { k: 'p1', label: 'P₁ (кН)' },
                  { k: 'xA', label: 'x_A (м)' },
                  { k: 'p2', label: 'P₂ (кН)' },
                  { k: 'xB', label: 'x_B (м)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.label}</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.parallel[f.k]}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        parallel: { ...prev.parallel, [f.k]: Number(e.target.value) || 0 },
                      }))
                    }
                    className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 font-mono"
                  />
                </label>
              ))}
            </div>
          </section>

          <div className="lg:col-span-8">
            <SvgDiagramFrame
              title="Схема параллельных сил и равнодействующей R"
              subtitle={
                parallelRes.divisionType === 'internal'
                  ? 'Внутреннее деление отрезка AB'
                  : parallelRes.divisionType === 'external'
                  ? 'Внешнее деление отрезка AB'
                  : parallelRes.divisionType === 'couple'
                  ? 'Пара сил (R = 0)'
                  : 'Равновесие'
              }
            >
              <svg viewBox="0 0 540 220" className="w-full rounded-lg bg-slate-50">
                <SvgArrowDefs prefix="par" />
                <line x1={30} y1={110} x2={510} y2={110} stroke="#0F172A" strokeWidth="3" />
                {(() => {
                  const maxF = Math.max(Math.abs(state.parallel.p1), Math.abs(state.parallel.p2), Math.abs(parallelRes.R), 1);
                  const vecLen = (p: number) => (p / maxF) * 70;
                  const xA = parallelVp.toSvgX(state.parallel.xA);
                  const xB = parallelVp.toSvgX(state.parallel.xB);
                  return (
                    <g>
                      <SvgVector prefix="par" x1={xA} y1={110} x2={xA} y2={110 - vecLen(state.parallel.p1)} color="blue" label={`P₁=${state.parallel.p1}`} />
                      <SvgVector prefix="par" x1={xB} y1={110} x2={xB} y2={110 - vecLen(state.parallel.p2)} color="blue" label={`P₂=${state.parallel.p2}`} />
                      {parallelRes.xC !== null && (
                        <SvgVector
                          prefix="par"
                          x1={parallelVp.toSvgX(parallelRes.xC)}
                          y1={110}
                          x2={parallelVp.toSvgX(parallelRes.xC)}
                          y2={110 - vecLen(parallelRes.R)}
                          color="rose"
                          strokeWidth={3}
                          label={`R=${fmtNum(parallelRes.R, 1)}`}
                        />
                      )}
                    </g>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>
          </div>
        </div>
      )}

      {state.mode === 'couples' && (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Сложение пар сил (кН·м)</h2>
            <span className="font-mono text-sm font-bold text-indigo-700">
              |M| = {fmtNum(couplesRes.totalMag, 3)} кН·м
            </span>
          </div>
          <div className="space-y-2">
            {state.couplesSum.couples.map((c) => (
              <div key={c.id} className="grid grid-cols-5 items-center gap-2 text-xs">
                <span className="font-bold"><MathText>{c.label}</MathText></span>
                <NumberInput
                  type="number"
                  value={c.mx}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setState((prev) => ({
                      ...prev,
                      couplesSum: {
                        ...prev.couplesSum,
                        couples: prev.couplesSum.couples.map((item) =>
                          item.id === c.id ? { ...item, mx: val } : item
                        ),
                      },
                    }));
                  }}
                  className="rounded border border-slate-200 px-2 py-1 font-mono"
                />
                <NumberInput
                  type="number"
                  value={c.my}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setState((prev) => ({
                      ...prev,
                      couplesSum: {
                        ...prev.couplesSum,
                        couples: prev.couplesSum.couples.map((item) =>
                          item.id === c.id ? { ...item, my: val } : item
                        ),
                      },
                    }));
                  }}
                  className="rounded border border-slate-200 px-2 py-1 font-mono"
                />
                <NumberInput
                  type="number"
                  value={c.mz}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setState((prev) => ({
                      ...prev,
                      couplesSum: {
                        ...prev.couplesSum,
                        couples: prev.couplesSum.couples.map((item) =>
                          item.id === c.id ? { ...item, mz: val } : item
                        ),
                      },
                    }));
                  }}
                  className="rounded border border-slate-200 px-2 py-1 font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      couplesSum: {
                        ...prev.couplesSum,
                        couples: prev.couplesSum.couples.filter((item) => item.id !== c.id),
                      },
                    }))
                  }
                  className="justify-self-end text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              counterRef.current += 1;
              setState((prev) => ({
                ...prev,
                couplesSum: {
                  ...prev.couplesSum,
                  couples: [
                    ...prev.couplesSum.couples,
                    { id: `cs-${counterRef.current}`, label: `M${prev.couplesSum.couples.length + 1}`, mx: 5, my: 0, mz: 0 },
                  ],
                },
              }));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Plus className="h-3.5 w-3.5" /> Добавить пару
          </button>
        </section>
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
