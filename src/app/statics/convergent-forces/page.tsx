'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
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
import {
  createViewport,
  projectIso3D,
  SvgArrowDefs,
  SvgIsometricAxes,
  SvgVector,
} from '@/components/statics/SvgHelpers';
import {
  CONVERGENT_PRESETS,
  ConvergentForceItem,
  ConvergentForcesState,
  solveConvergentForces,
} from '@/core/statics/convergentForces';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'convergent-forces')!;
const sectionMeta = getSectionMeta('statics');

export default function ConvergentForcesPage() {
  const scheme = useScheme<ConvergentForcesState>(
    'convergent-forces',
    () => structuredClone(CONVERGENT_PRESETS[0].value),
    CONVERGENT_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(CONVERGENT_PRESETS, state);

  const result = useMemo(() => solveConvergentForces(state), [state]);
  const is3D = state.mode === '3d';
  const usePolar = !is3D && state.inputMode === 'polar';

  const updateForce = (id: string, patch: Partial<ConvergentForceItem>) => {
    setState((prev) => ({
      ...prev,
      forces: prev.forces.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const addForce = () => {
    const idx = Date.now();
    setState((prev) => ({
      ...prev,
      forces: [
        ...prev.forces,
        {
          id: `f-${idx}`,
          label: `F${prev.forces.length + 1}`,
          magnitude: 10,
          angleDeg: 45,
          px: 5,
          py: 5,
          pz: 0,
        },
      ],
    }));
  };

  const removeForce = (id: string) => {
    setState((prev) => ({
      ...prev,
      forces: prev.forces.length > 1 ? prev.forces.filter((f) => f.id !== id) : prev.forces,
    }));
  };

  // Данные для 2D схемы сходящихся сил и силового многоугольника
  const diagram2D = useMemo(() => {
    const maxMag = Math.max(
      1,
      ...result.resolved.map((f) => Math.hypot(f.px, f.py)),
      Math.hypot(result.resultant.x, result.resultant.y)
    );
    const vp = createViewport(
      { minX: -maxMag * 1.15, maxX: maxMag * 1.15, minY: -maxMag * 1.15, maxY: maxMag * 1.15 },
      360,
      300,
      40
    );
    return vp;
  }, [result]);

  const polyVp = useMemo(() => {
    const xs = result.polygonVertices.map((v) => v.x);
    const ys = result.polygonVertices.map((v) => v.y);
    const minX = Math.min(0, ...xs);
    const maxX = Math.max(0, ...xs);
    const minY = Math.min(0, ...ys);
    const maxY = Math.max(0, ...ys);
    const pad = Math.max(maxX - minX, maxY - minY, 1) * 0.2;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      360,
      300,
      38
    );
  }, [result]);

  const isoScale = useMemo(() => {
    const maxCoord = Math.max(
      1,
      ...result.resolved.map((f) => Math.max(Math.abs(f.px), Math.abs(f.py), Math.abs(f.pz))),
      Math.max(
        Math.abs(result.resultant.x),
        Math.abs(result.resultant.y),
        Math.abs(result.resultant.z)
      )
    );
    return 100 / maxCoord;
  }, [result]);

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-2"
    >
      <PresetBar
        presets={CONVERGENT_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <MetricGrid>
        <MetricCard
          label="Равнодействующая |R|"
          value={fmtNum(result.resultantMag, 3)}
          unit="кН"
          accent={result.isEquilibrium ? 'emerald' : 'rose'}
          hint={result.isEquilibrium ? 'Система в равновесии' : 'Система не уравновешена'}
        />
        <MetricCard
          label="Проекция Rₓ"
          value={fmtNum(result.resultant.x, 3)}
          unit="кН"
          accent="blue"
        />
        <MetricCard
          label="Проекция Rᵧ"
          value={fmtNum(result.resultant.y, 3)}
          unit="кН"
          accent="blue"
        />
        {is3D ? (
          <MetricCard
            label="Проекция R_z"
            value={fmtNum(result.resultant.z, 3)}
            unit="кН"
            accent="amber"
          />
        ) : (
          <MetricCard
            label="Угол вектора R"
            value={result.resultantMag < 1e-6 ? '—' : fmtNum(result.resultantAngleDeg, 2)}
            unit={result.resultantMag < 1e-6 ? '' : '°'}
            accent="emerald"
            hint={`cos α = ${fmtNum(result.cosines.cosAlpha, 3)}`}
          />
        )}
      </MetricGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Левая колонка: ввод сил */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Исходные силы (кН)</h2>
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              {(['2d', '3d'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setState((prev) => ({
                      ...prev,
                      mode: m,
                      inputMode: m === '3d' ? 'components' : prev.inputMode,
                    }));
                  }}
                  className={`rounded-md px-2.5 py-1 transition ${
                    state.mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {!is3D && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Способ задания:</span>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, inputMode: 'polar' }))}
                className={`rounded-md border px-2.5 py-1 font-semibold ${
                  usePolar
                    ? 'border-[#065F46] bg-emerald-50 text-[#065F46]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Модуль и угол
              </button>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, inputMode: 'components' }))}
                className={`rounded-md border px-2.5 py-1 font-semibold ${
                  !usePolar
                    ? 'border-[#065F46] bg-emerald-50 text-[#065F46]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Проекции (Pₓ, Pᵧ)
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="py-1.5 pr-1">Имя</th>
                  {usePolar ? (
                    <>
                      <th className="py-1.5 px-1">P (кН)</th>
                      <th className="py-1.5 px-1">α (°)</th>
                    </>
                  ) : (
                    <>
                      <th className="py-1.5 px-1">Pₓ</th>
                      <th className="py-1.5 px-1">Pᵧ</th>
                      {is3D && <th className="py-1.5 px-1"><MathText>P_z</MathText></th>}
                    </>
                  )}
                  <th className="py-1.5 pl-1 text-right">×</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.forces.map((f) => (
                  <tr key={f.id}>
                    <td className="py-1.5 pr-1">
                      <input
                        type="text"
                        value={f.label}
                        onChange={(e) => updateForce(f.id, { label: e.target.value })}
                        className="w-12 rounded border border-slate-200 px-1.5 py-1 font-semibold text-slate-800"
                      />
                    </td>
                    {usePolar ? (
                      <>
                        <td className="py-1.5 px-1">
                          <NumberInput
                            type="number"
                            step="0.5"
                            value={f.magnitude}
                            onChange={(e) =>
                              updateForce(f.id, { magnitude: Number(e.target.value) || 0 })
                            }
                            className="w-20 rounded border border-slate-200 px-2 py-1 font-mono"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <NumberInput
                            type="number"
                            step="5"
                            value={f.angleDeg}
                            onChange={(e) =>
                              updateForce(f.id, { angleDeg: Number(e.target.value) || 0 })
                            }
                            className="w-20 rounded border border-slate-200 px-2 py-1 font-mono"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-1.5 px-1">
                          <NumberInput
                            type="number"
                            step="0.5"
                            value={f.px}
                            onChange={(e) =>
                              updateForce(f.id, { px: Number(e.target.value) || 0 })
                            }
                            className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <NumberInput
                            type="number"
                            step="0.5"
                            value={f.py}
                            onChange={(e) =>
                              updateForce(f.id, { py: Number(e.target.value) || 0 })
                            }
                            className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono"
                          />
                        </td>
                        {is3D && (
                          <td className="py-1.5 px-1">
                            <NumberInput
                              type="number"
                              step="0.5"
                              value={f.pz}
                              onChange={(e) =>
                                updateForce(f.id, { pz: Number(e.target.value) || 0 })
                              }
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono"
                            />
                          </td>
                        )}
                      </>
                    )}
                    <td className="py-1.5 pl-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeForce(f.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Удалить силу"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={addForce}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#065F46] hover:bg-emerald-50 hover:text-[#065F46]"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить силу
          </button>
        </section>

        {/* Правая колонка: SVG-схемы */}
        <div className="space-y-4 lg:col-span-7">
          {!is3D ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SvgDiagramFrame
                title="Схема сходящихся сил"
                subtitle="Все силы приложены в узле O"
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● Силы</span>
                    <span className="font-semibold text-[#BE123C]">● R</span>
                  </>
                }
              >
                <svg viewBox="0 0 360 300" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cf-main" />
                  {/* Оси */}
                  <line x1={18} y1={150} x2={342} y2={150} stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1={180} y1={282} x2={180} y2={18} stroke="#CBD5E1" strokeWidth="1.2" />
                  <text x={338} y={142} fontSize="11" fill="#64748B" textAnchor="end">x</text>
                  <text x={188} y={24} fontSize="11" fill="#64748B">y</text>

                  {result.resolved.map((f) => {
                    const end = diagram2D.toSvg(f.px, f.py);
                    return (
                      <SvgVector
                        key={f.id}
                        prefix="cf-main"
                        x1={diagram2D.toSvgX(0)}
                        y1={diagram2D.toSvgY(0)}
                        x2={end.x}
                        y2={end.y}
                        color="blue"
                        label={f.label}
                      />
                    );
                  })}

                  {result.resultantMag > 1e-4 && (
                    <SvgVector
                      prefix="cf-main"
                      x1={diagram2D.toSvgX(0)}
                      y1={diagram2D.toSvgY(0)}
                      x2={diagram2D.toSvgX(result.resultant.x)}
                      y2={diagram2D.toSvgY(result.resultant.y)}
                      color="rose"
                      strokeWidth={3}
                      label="R"
                    />
                  )}
                  <circle cx={diagram2D.toSvgX(0)} cy={diagram2D.toSvgY(0)} r="4" fill="#0F172A" />
                </svg>
              </SvgDiagramFrame>

              <SvgDiagramFrame
                title="Силовой многоугольник"
                subtitle="Правило замыкания: R = ΣP_i"
                legend={
                  <>
                    <span className="font-semibold text-[#065F46]">● Цепочка</span>
                    <span className="font-semibold text-[#BE123C]">● R</span>
                  </>
                }
              >
                <svg viewBox="0 0 360 300" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cf-poly" />
                  {result.resolved.map((f, i) => {
                    const p1 = polyVp.toSvg(
                      result.polygonVertices[i].x,
                      result.polygonVertices[i].y
                    );
                    const p2 = polyVp.toSvg(
                      result.polygonVertices[i + 1].x,
                      result.polygonVertices[i + 1].y
                    );
                    return (
                      <SvgVector
                        key={f.id}
                        prefix="cf-poly"
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        color="emerald"
                        label={f.label}
                        labelAt="mid"
                      />
                    );
                  })}
                  {result.resultantMag > 1e-4 && (
                    <SvgVector
                      prefix="cf-poly"
                      x1={polyVp.toSvgX(0)}
                      y1={polyVp.toSvgY(0)}
                      x2={polyVp.toSvgX(result.resultant.x)}
                      y2={polyVp.toSvgY(result.resultant.y)}
                      color="rose"
                      strokeWidth={3}
                      dashed
                      label="R"
                      labelAt="mid"
                    />
                  )}
                  <circle cx={polyVp.toSvgX(0)} cy={polyVp.toSvgY(0)} r="4" fill="#0F172A" />
                </svg>
              </SvgDiagramFrame>
            </div>
          ) : (
            <SvgDiagramFrame
              title="Аксонометрия 3D-системы сил"
              subtitle="Проекция векторов на оси x, y, z"
              legend={
                <>
                  <span className="font-semibold text-[#1D4ED8]">● Силы</span>
                  <span className="font-semibold text-[#BE123C]">● R</span>
                </>
              }
            >
              <svg viewBox="0 0 560 320" className="w-full rounded-lg bg-slate-50">
                <SvgArrowDefs prefix="cf-3d" />
                <SvgIsometricAxes
                  prefix="cf-3d"
                  originX={280}
                  originY={180}
                  axisLen={120 / isoScale}
                  scale={isoScale}
                />
                {result.resolved.map((f) => {
                  const end = projectIso3D(f.px, f.py, f.pz, 280, 180, isoScale);
                  return (
                    <SvgVector
                      key={f.id}
                      prefix="cf-3d"
                      x1={280}
                      y1={180}
                      x2={end.x}
                      y2={end.y}
                      color="blue"
                      label={f.label}
                    />
                  );
                })}
                {result.resultantMag > 1e-4 && (() => {
                  const rEnd = projectIso3D(
                    result.resultant.x,
                    result.resultant.y,
                    result.resultant.z,
                    280,
                    180,
                    isoScale
                  );
                  return (
                    <SvgVector
                      prefix="cf-3d"
                      x1={280}
                      y1={180}
                      x2={rEnd.x}
                      y2={rEnd.y}
                      color="rose"
                      strokeWidth={3}
                      label="R"
                    />
                  );
                })()}
              </svg>
            </SvgDiagramFrame>
          )}
        </div>
      </div>

      {/* Таблица проекций */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800">
          Сводная таблица проекций сил
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                <th className="px-4 py-2">Сила</th>
                <th className="px-4 py-2">Модуль, кН</th>
                {!is3D && <th className="px-4 py-2">Угол α, °</th>}
                <th className="px-4 py-2">Pₓ, кН</th>
                <th className="px-4 py-2">Pᵧ, кН</th>
                {is3D && <th className="px-4 py-2"><MathText>P_z, кН</MathText></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {result.resolved.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-2 font-sans font-bold text-slate-800"><MathText>{f.label}</MathText></td>
                  <td className="px-4 py-2">{fmtNum(f.magnitude, 3)}</td>
                  {!is3D && <td className="px-4 py-2">{fmtNum(f.angleDeg, 2)}</td>}
                  <td className="px-4 py-2">{fmtNum(f.px, 3)}</td>
                  <td className="px-4 py-2">{fmtNum(f.py, 3)}</td>
                  {is3D && <td className="px-4 py-2">{fmtNum(f.pz, 3)}</td>}
                </tr>
              ))}
              <tr className="bg-emerald-50/60 font-bold text-emerald-950">
                <td className="px-4 py-2 font-sans">Σ = R</td>
                <td className="px-4 py-2">{fmtNum(result.resultantMag, 3)}</td>
                {!is3D && <td className="px-4 py-2">{fmtNum(result.resultantAngleDeg, 2)}</td>}
                <td className="px-4 py-2">{fmtNum(result.resultant.x, 3)}</td>
                <td className="px-4 py-2">{fmtNum(result.resultant.y, 3)}</td>
                {is3D && <td className="px-4 py-2">{fmtNum(result.resultant.z, 3)}</td>}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Пошаговое решение */}
      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Пошаговое решение</h2>
        {result.steps.map((s, idx) => (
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
