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
import { KatexFormula } from '@/components/ui/KatexFormula';
import { createViewport, SvgArrowDefs, SvgMomentArc, SvgVector } from '@/components/statics/SvgHelpers';
import {
  MomentForceItem,
  MOMENTS_PRESETS,
  MomentsVarignonState,
  solveMomentsVarignon,
} from '@/core/statics/momentsVarignon';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'moments-varignon')!;
const sectionMeta = getSectionMeta('statics');

export default function MomentsVarignonPage() {
  const scheme = useScheme<MomentsVarignonState>(
    'moments-varignon',
    () => structuredClone(MOMENTS_PRESETS[0].value),
    MOMENTS_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(MOMENTS_PRESETS, state);

  const result = useMemo(() => solveMomentsVarignon(state), [state]);
  const is3D = state.mode === '3d';

  const updateForce = (id: string, patch: Partial<MomentForceItem>) => {
    setState((prev) => ({
      ...prev,
      forces: prev.forces.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const addForce = () => {
    setState((prev) => ({
      ...prev,
      forces: [
        ...prev.forces,
        {
          id: `mf-${Date.now()}`,
          label: `F${prev.forces.length + 1}`,
          x: 2,
          y: 1,
          z: 0,
          px: 0,
          py: -8,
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

  const vp = useMemo(() => {
    const xs = [state.pole.x, ...state.forces.map((f) => f.x)];
    const ys = [state.pole.y, ...state.forces.map((f) => f.y)];
    if (result.resultantFoot) {
      xs.push(result.resultantFoot.x);
      ys.push(result.resultantFoot.y);
    }
    const minX = Math.min(...xs, -1);
    const maxX = Math.max(...xs, 4);
    const minY = Math.min(...ys, -1);
    const maxY = Math.max(...ys, 3);
    const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.28;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      360,
      44
    );
  }, [state, result]);

  const maxP = Math.max(
    1,
    ...state.forces.map((f) => Math.hypot(f.px, f.py)),
    Math.hypot(result.resultant.x, result.resultant.y)
  );
  const arrowLen = (px: number, py: number) => ({
    dx: (px / maxP) * 72,
    dy: (-py / maxP) * 72,
  });

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-3"
    >
      <PresetBar
        presets={MOMENTS_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <MetricGrid>
        <MetricCard
          label={is3D ? 'Модуль |M_O|' : 'Момент M_O'}
          value={
            is3D
              ? fmtNum(Math.hypot(result.totalMoment.x, result.totalMoment.y, result.totalMoment.z), 3)
              : fmtNum(result.totalMomentZ, 3)
          }
          unit="кН·м"
          accent="indigo"
          hint={!is3D ? (result.totalMomentZ >= 0 ? 'Против часовой (+)' : 'По часовой (−)') : 'Векторный момент'}
        />
        <MetricCard
          label="Равнодействующая |R|"
          value={fmtNum(result.resultantMag, 3)}
          unit="кН"
          accent="blue"
        />
        <MetricCard
          label="Кратчайшее плечо d_R"
          value={result.resultantArm !== null ? fmtNum(result.resultantArm, 3) : '—'}
          unit={result.resultantArm !== null ? 'м' : ''}
          accent="emerald"
        />
        <MetricCard
          label="Проверка Вариньона"
          value={is3D ? 'r × P' : fmtNum(result.varignonCheckDiff, 5)}
          unit={is3D ? '' : 'кН·м'}
          accent={result.varignonCheckDiff < 1e-3 ? 'emerald' : 'amber'}
        />
      </MetricGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 print:hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Полюс и силы</h2>
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              {(['2d', '3d'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setState((prev) => ({ ...prev, mode: m }));
                  }}
                  className={`rounded-md px-2.5 py-1 ${
                    state.mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">
              Координаты полюса O (м)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs">
                <span className="text-slate-500"><MathText>x_O</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.pole.x}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      pole: { ...prev.pole, x: Number(e.target.value) || 0 },
                    }))
                  }
                  className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                />
              </label>
              <label className="text-xs">
                <span className="text-slate-500"><MathText>y_O</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.pole.y}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      pole: { ...prev.pole, y: Number(e.target.value) || 0 },
                    }))
                  }
                  className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                />
              </label>
              {is3D && (
                <label className="text-xs">
                  <span className="text-slate-500"><MathText>z_O</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.pole.z}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        pole: { ...prev.pole, z: Number(e.target.value) || 0 },
                      }))
                    }
                    className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {state.forces.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-200 p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) => updateForce(f.id, { label: e.target.value })}
                    className="w-16 rounded border border-slate-200 px-2 py-0.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => removeForce(f.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className={`grid gap-1.5 text-[11px] ${is3D ? 'grid-cols-3' : 'grid-cols-4'}`}>
                  <label>
                    <span className="text-slate-500">x (м)</span>
                    <NumberInput
                      type="number"
                      step="0.5"
                      value={f.x}
                      onChange={(e) => updateForce(f.id, { x: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-slate-500">y (м)</span>
                    <NumberInput
                      type="number"
                      step="0.5"
                      value={f.y}
                      onChange={(e) => updateForce(f.id, { y: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                    />
                  </label>
                  {is3D && (
                    <label>
                      <span className="text-slate-500">z (м)</span>
                      <NumberInput
                        type="number"
                        step="0.5"
                        value={f.z}
                        onChange={(e) => updateForce(f.id, { z: Number(e.target.value) || 0 })}
                        className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                      />
                    </label>
                  )}
                  <label>
                    <span className="text-slate-500">Pₓ (кН)</span>
                    <NumberInput
                      type="number"
                      step="1"
                      value={f.px}
                      onChange={(e) => updateForce(f.id, { px: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-slate-500">Pᵧ (кН)</span>
                    <NumberInput
                      type="number"
                      step="1"
                      value={f.py}
                      onChange={(e) => updateForce(f.id, { py: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                    />
                  </label>
                  {is3D && (
                    <label>
                      <span className="text-slate-500"><MathText>P_z (кН)</MathText></span>
                      <NumberInput
                        type="number"
                        step="1"
                        value={f.pz}
                        onChange={(e) => updateForce(f.id, { pz: Number(e.target.value) || 0 })}
                        className="w-full rounded border border-slate-200 px-1.5 py-1 font-mono"
                      />
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addForce}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:border-[#065F46] hover:bg-emerald-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить силу
          </button>
        </section>

        <div className="space-y-4 lg:col-span-7">
          {!is3D ? (
            <SvgDiagramFrame
              title="Схема моментов, плеча d_R и линии действия R"
              subtitle="Основание перпендикуляра H из полюса O на линию действия равнодействующей"
              legend={
                <>
                  <span className="font-semibold text-[#1D4ED8]">● Силы</span>
                  <span className="font-semibold text-[#BE123C]">● Линия R</span>
                  <span className="font-semibold text-[#065F46]"><MathText>● Плечо d_R</MathText></span>
                </>
              }
            >
              <svg viewBox="0 0 560 360" className="w-full rounded-lg bg-slate-50">
                <SvgArrowDefs prefix="mv-2d" />
                {/* Оси */}
                <line x1={20} y1={vp.toSvgY(0)} x2={540} y2={vp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                <line x1={vp.toSvgX(0)} y1={340} x2={vp.toSvgX(0)} y2={20} stroke="#CBD5E1" strokeWidth="1.2" />

                {/* Плечо d_R и линия действия R */}
                {result.resultantFoot && result.resultantMag > 1e-6 && (() => {
                  const o = vp.toSvg(state.pole.x, state.pole.y);
                  const h = vp.toSvg(result.resultantFoot.x, result.resultantFoot.y);
                  const rLen = Math.hypot(result.resultant.x, result.resultant.y);
                  const ux = result.resultant.x / rLen;
                  const uy = result.resultant.y / rLen;
                  const l1 = vp.toSvg(result.resultantFoot.x - ux * 12, result.resultantFoot.y - uy * 12);
                  const l2 = vp.toSvg(result.resultantFoot.x + ux * 12, result.resultantFoot.y + uy * 12);
                  const arr = arrowLen(result.resultant.x, result.resultant.y);
                  return (
                    <g>
                      <line
                        x1={l1.x}
                        y1={l1.y}
                        x2={l2.x}
                        y2={l2.y}
                        stroke="#BE123C"
                        strokeWidth="1.4"
                        strokeDasharray="6 4"
                        opacity={0.65}
                      />
                      <line
                        x1={o.x}
                        y1={o.y}
                        x2={h.x}
                        y2={h.y}
                        stroke="#065F46"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <circle cx={h.x} cy={h.y} r="4" fill="#065F46" />
                      <text x={(o.x + h.x) / 2 + 8} y={(o.y + h.y) / 2 - 6} fontSize="11" fontWeight="700" fill="#065F46">
                        d = {fmtNum(result.resultantArm ?? 0, 2)} м
                      </text>
                      <SvgVector
                        prefix="mv-2d"
                        x1={h.x}
                        y1={h.y}
                        x2={h.x + arr.dx}
                        y2={h.y + arr.dy}
                        color="rose"
                        strokeWidth={3}
                        label="R"
                      />
                    </g>
                  );
                })()}

                {/* Исходные силы */}
                {state.forces.map((f) => {
                  const pt = vp.toSvg(f.x, f.y);
                  const arr = arrowLen(f.px, f.py);
                  return (
                    <g key={f.id}>
                      <circle cx={pt.x} cy={pt.y} r="3.5" fill="#1D4ED8" />
                      <SvgVector
                        prefix="mv-2d"
                        x1={pt.x}
                        y1={pt.y}
                        x2={pt.x + arr.dx}
                        y2={pt.y + arr.dy}
                        color="blue"
                        label={f.label}
                      />
                    </g>
                  );
                })}

                {/* Полюс O и дуга суммарного момента */}
                <circle cx={vp.toSvgX(state.pole.x)} cy={vp.toSvgY(state.pole.y)} r="5" fill="#0F172A" />
                <text
                  x={vp.toSvgX(state.pole.x) - 14}
                  y={vp.toSvgY(state.pole.y) + 16}
                  fontSize="12"
                  fontWeight="800"
                  fill="#0F172A"
                >
                  O
                </text>
                <SvgMomentArc
                  prefix="mv-2d"
                  cx={vp.toSvgX(state.pole.x)}
                  cy={vp.toSvgY(state.pole.y)}
                  value={result.totalMomentZ}
                  label={`M_O = ${fmtNum(result.totalMomentZ, 1)}`}
                />
              </svg>
            </SvgDiagramFrame>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-800">
                Проекции главного момента на оси координат (3D)
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <MetricCard label="Mₓ (относ. Ox)" value={fmtNum(result.totalMoment.x, 3)} unit="кН·м" accent="indigo" />
                <MetricCard label="Mᵧ (относ. Oy)" value={fmtNum(result.totalMoment.y, 3)} unit="кН·м" accent="indigo" />
                <MetricCard label="M_z (относ. Oz)" value={fmtNum(result.totalMoment.z, 3)} unit="кН·м" accent="indigo" />
              </div>
            </div>
          )}

          {!is3D && result.specialCase === 'resultant' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#065F46]">
                Уравнение линии действия равнодействующей
              </div>
              <KatexFormula math={result.lineEquationLatex} />
            </div>
          )}
        </div>
      </div>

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
