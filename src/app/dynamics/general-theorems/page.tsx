'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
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
  SvgMomentArc,
  SvgVector,
  createViewport,
} from '@/components/statics/SvgHelpers';
import { SvgTimePlot } from '@/components/kinematics/KinematicsCharts';
import { KatexFormula } from '@/components/ui/KatexFormula';
import {
  GENERAL_THEOREMS_PRESETS,
  GeneralTheoremMode,
  GeneralTheoremsState,
  ROTATION_SHAPES,
  RotationBodyShape,
  solveGeneralTheorems,
} from '@/core/dynamics/generalTheorems';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, SvgMathText, plainMath } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'general-theorems')!;
const sectionMeta = getSectionMeta('dynamics');

const MODES: { id: GeneralTheoremMode; label: string }[] = [
  { id: 'center_of_mass', label: 'Движение центра масс' },
  { id: 'momentum', label: 'Количество движения (Q)' },
  { id: 'kinetic_moment', label: 'Кинетический момент (K)' },
  { id: 'rotation', label: 'Вращение тела (J·ε = ΣM)' },
];

export default function GeneralTheoremsPage() {
  const scheme = useScheme<GeneralTheoremsState>(
    'general-theorems',
    () => structuredClone(GENERAL_THEOREMS_PRESETS[0].value),
    GENERAL_THEOREMS_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(GENERAL_THEOREMS_PRESETS, state);

  const result = useMemo(() => solveGeneralTheorems(state), [state]);

  const patch = <K extends keyof GeneralTheoremsState>(key: K, val: GeneralTheoremsState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  // Viewport for Center of Mass diagram
  const cmVp = useMemo(() => {
    if (!result.ok || result.mode !== 'center_of_mass') return null;
    const xs = [result.cx0, result.cx1, ...state.cmBodies.map((b) => b.x)];
    const ys = [result.cy0, result.cy1, ...state.cmBodies.map((b) => b.y)];
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY, 2);
    const pad = span * 0.3;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      300,
      32
    );
  }, [result, state.cmBodies]);

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-6"
    >
      <PresetBar
        presets={GENERAL_THEOREMS_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Mode tabs */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => patch('mode', m.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              state.mode === m.id
                ? 'border-[#B45309] bg-[#B45309] text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50'
            }`}
          ><MathText>
            {m.label}
          </MathText></button>
        ))}
      </div>

      {/* Inputs panel */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5 print:hidden">
        {state.mode === 'center_of_mass' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-800"><MathText>Тела системы (m_i, x_i, y_i, v_xi, v_yi)</MathText></h3>
              <button
                type="button"
                onClick={() =>
                  patch('cmBodies', [
                    ...state.cmBodies,
                    {
                      id: `p-${Date.now()}`,
                      name: `Тело ${state.cmBodies.length + 1}`,
                      m: 2,
                      x: 1,
                      y: 1,
                      vx: 0,
                      vy: 0,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Добавить тело
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                  <tr>
                    <th className="py-1.5 pr-2">Имя</th>
                    <th className="py-1.5 pr-2">m (кг)</th>
                    <th className="py-1.5 pr-2">x₀ (м)</th>
                    <th className="py-1.5 pr-2">y₀ (м)</th>
                    <th className="py-1.5 pr-2"><MathText>v_x0 (м/с)</MathText></th>
                    <th className="py-1.5 pr-2"><MathText>v_y0 (м/с)</MathText></th>
                    <th className="py-1.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.cmBodies.map((b) => (
                    <tr key={b.id}>
                      <td className="py-1.5 pr-2">
                        <input
                          value={b.name}
                          onChange={(e) =>
                            patch(
                              'cmBodies',
                              state.cmBodies.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x))
                            )
                          }
                          className="w-24 rounded border border-slate-200 px-2 py-1"
                        />
                      </td>
                      {(['m', 'x', 'y', 'vx', 'vy'] as const).map((field) => (
                        <td key={field} className="py-1.5 pr-2">
                          <NumberInput
                            type="number"
                            step="any"
                            value={b[field]}
                            onChange={(e) =>
                              patch(
                                'cmBodies',
                                state.cmBodies.map((x) =>
                                  x.id === b.id ? { ...x, [field]: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="w-20 rounded border border-slate-200 px-2 py-1 font-mono"
                          />
                        </td>
                      ))}
                      <td className="py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => patch('cmBodies', state.cmBodies.filter((x) => x.id !== b.id))}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Удалить"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <h3 className="text-sm font-bold text-slate-800"><MathText>Внешние силы P_k^e (Н)</MathText></h3>
              <button
                type="button"
                onClick={() =>
                  patch('cmForces', [
                    ...state.cmForces,
                    { id: `f-${Date.now()}`, name: `P${state.cmForces.length + 1}`, fx: 0, fy: 0 },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" /> Добавить силу
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {state.cmForces.map((f) => (
                <div key={f.id} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2 text-xs">
                  <input
                    value={f.name}
                    onChange={(e) =>
                      patch(
                        'cmForces',
                        state.cmForces.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x))
                      )
                    }
                    className="w-12 rounded border border-slate-200 bg-white px-1.5 py-1 font-bold"
                  />
                  <label className="flex items-center gap-1">
                    <span className="text-slate-500"><MathText>F_x</MathText></span>
                    <NumberInput
                      type="number"
                      step="any"
                      value={f.fx}
                      onChange={(e) =>
                        patch(
                          'cmForces',
                          state.cmForces.map((x) =>
                            x.id === f.id ? { ...x, fx: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="w-16 rounded border border-slate-200 bg-white px-1.5 py-1 font-mono"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-slate-500"><MathText>F_y</MathText></span>
                    <NumberInput
                      type="number"
                      step="any"
                      value={f.fy}
                      onChange={(e) =>
                        patch(
                          'cmForces',
                          state.cmForces.map((x) =>
                            x.id === f.id ? { ...x, fy: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="w-16 rounded border border-slate-200 bg-white px-1.5 py-1 font-mono"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => patch('cmForces', state.cmForces.filter((x) => x.id !== f.id))}
                    className="ml-auto rounded p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Время наблюдения t (с)</span>
                <NumberInput
                  type="number"
                  min={0}
                  step="any"
                  value={state.cmTime}
                  onChange={(e) => patch('cmTime', Number(e.target.value))}
                  className="block w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
            </div>
          </div>
        )}

        {state.mode === 'momentum' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Масса m (кг)</span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.momMass}
                  onChange={(e) => patch('momMass', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>v_0x (м/с)</MathText></span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.momV0x}
                  onChange={(e) => patch('momV0x', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>v_0y (м/с)</MathText></span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.momV0y}
                  onChange={(e) => patch('momV0y', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">t₀ (с)</span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.momT0}
                  onChange={(e) => patch('momT0', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">t₁ (с)</span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.momT1}
                  onChange={(e) => patch('momT1', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['const', 'expr'] as const).map((fm) => (
                <button
                  key={fm}
                  type="button"
                  onClick={() => patch('momForceMode', fm)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    state.momForceMode === fm
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                ><MathText>
                  {fm === 'const' ? 'Постоянная сила (F_x, F_y)' : 'Переменная сила F_x(t), F_y(t)'}
                </MathText></button>
              ))}
            </div>

            {state.momForceMode === 'const' ? (
              <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>F_x (Н)</MathText></span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.momFx}
                    onChange={(e) => patch('momFx', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>F_y (Н)</MathText></span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.momFy}
                    onChange={(e) => patch('momFy', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-xl">
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>F_x(t) (Н)</MathText></span>
                  <input
                    type="text"
                    value={state.momFxExpr}
                    onChange={(e) => patch('momFxExpr', e.target.value)}
                    placeholder="например: 6*t"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>F_y(t) (Н)</MathText></span>
                  <input
                    type="text"
                    value={state.momFyExpr}
                    onChange={(e) => patch('momFyExpr', e.target.value)}
                    placeholder="например: 4 - t"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {state.mode === 'kinetic_moment' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => patch('kmSubMode', 'particles')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  state.kmSubMode === 'particles'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              ><MathText>
                Система точек (K_z = Σm(xv_y − yv_x))
              </MathText></button>
              <button
                type="button"
                onClick={() => patch('kmSubMode', 'conservation')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  state.kmSubMode === 'conservation'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              ><MathText>
                Сохранение K_z (J₀ω₀ = J₁ω₁)
              </MathText></button>
            </div>

            {state.kmSubMode === 'particles' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">Точки системы</span>
                  <button
                    type="button"
                    onClick={() =>
                      patch('kmParticles', [
                        ...state.kmParticles,
                        {
                          id: `k-${Date.now()}`,
                          name: `M${state.kmParticles.length + 1}`,
                          m: 1,
                          x: 1,
                          y: 0,
                          vx: 0,
                          vy: 2,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Добавить точку
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                      <tr>
                        <th className="py-1.5 pr-2">Точка</th>
                        <th className="py-1.5 pr-2">m (кг)</th>
                        <th className="py-1.5 pr-2">x (м)</th>
                        <th className="py-1.5 pr-2">y (м)</th>
                        <th className="py-1.5 pr-2"><MathText>v_x (м/с)</MathText></th>
                        <th className="py-1.5 pr-2"><MathText>v_y (м/с)</MathText></th>
                        <th />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.kmParticles.map((p) => (
                        <tr key={p.id}>
                          <td className="py-1.5 pr-2">
                            <input
                              value={p.name}
                              onChange={(e) =>
                                patch(
                                  'kmParticles',
                                  state.kmParticles.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x))
                                )
                              }
                              className="w-20 rounded border border-slate-200 px-2 py-1"
                            />
                          </td>
                          {(['m', 'x', 'y', 'vx', 'vy'] as const).map((field) => (
                            <td key={field} className="py-1.5 pr-2">
                              <NumberInput
                                type="number"
                                step="any"
                                value={p[field]}
                                onChange={(e) =>
                                  patch(
                                    'kmParticles',
                                    state.kmParticles.map((x) =>
                                      x.id === p.id ? { ...x, [field]: Number(e.target.value) } : x
                                    )
                                  )
                                }
                                className="w-20 rounded border border-slate-200 px-2 py-1 font-mono"
                              />
                            </td>
                          ))}
                          <td className="py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() => patch('kmParticles', state.kmParticles.filter((x) => x.id !== p.id))}
                              className="rounded p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:max-w-md pt-2">
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Внешний момент ΣM_z^e (Н·м)</MathText></span>
                    <NumberInput
                      type="number"
                      step="any"
                      value={state.kmExternalMz}
                      onChange={(e) => patch('kmExternalMz', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Интервал Δt (с)</span>
                    <NumberInput
                      type="number"
                      min={0}
                      step="any"
                      value={state.kmDt}
                      onChange={(e) => patch('kmDt', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:max-w-xl">
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>J_z0 (кг·м²)</MathText></span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.kmJ0}
                    onChange={(e) => patch('kmJ0', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700">ω₀ (рад/с)</span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.kmOmega0}
                    onChange={(e) => patch('kmOmega0', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>J_z1 (кг·м²)</MathText></span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.kmJ1}
                    onChange={(e) => patch('kmJ1', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {state.mode === 'rotation' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-bold text-slate-700"><MathText>Форма тела (осевой момент J_z)</MathText></span>
                <select
                  value={state.rotShape}
                  onChange={(e) => patch('rotShape', e.target.value as RotationBodyShape)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                >
                  {ROTATION_SHAPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {plainMath(s.label)}
                    </option>
                  ))}
                </select>
              </label>

              {state.rotShape === 'custom' ? (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>J_z (кг·м²)</MathText></span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.rotJCustom}
                    onChange={(e) => patch('rotJCustom', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
              ) : (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Масса m (кг)</span>
                    <NumberInput
                      type="number"
                      step="any"
                      value={state.rotMass}
                      onChange={(e) => patch('rotMass', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  {state.rotShape === 'rod-center' || state.rotShape === 'rod-end' ? (
                    <label className="space-y-1 text-xs">
                      <span className="font-bold text-slate-700">Длина l (м)</span>
                      <NumberInput
                        type="number"
                        step="any"
                        value={state.rotL}
                        onChange={(e) => patch('rotL', Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                      />
                    </label>
                  ) : (
                    <label className="space-y-1 text-xs">
                      <span className="font-bold text-slate-700">Внешн. радиус R (м)</span>
                      <NumberInput
                        type="number"
                        step="any"
                        value={state.rotR}
                        onChange={(e) => patch('rotR', Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                      />
                    </label>
                  )}
                </>
              )}
              {state.rotShape === 'hollow-cylinder' && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700">Внутр. радиус r (м)</span>
                  <NumberInput
                    type="number"
                    step="any"
                    value={state.rotInnerR}
                    onChange={(e) => patch('rotInnerR', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">ω₀ (рад/с)</span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.rotOmega0}
                  onChange={(e) => patch('rotOmega0', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">φ₀ (рад)</span>
                <NumberInput
                  type="number"
                  step="any"
                  value={state.rotPhi0}
                  onChange={(e) => patch('rotPhi0', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Время t (с)</span>
                <NumberInput
                  type="number"
                  min={0}
                  step="any"
                  value={state.rotTime}
                  onChange={(e) => patch('rotTime', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">Внешние моменты и касательные силы (+ CCW)</span>
                <button
                  type="button"
                  onClick={() =>
                    patch('rotTorques', [
                      ...state.rotTorques,
                      {
                        id: `t-${Date.now()}`,
                        name: `Момент ${state.rotTorques.length + 1}`,
                        kind: 'moment',
                        value: 5,
                        radius: state.rotR,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Добавить
                </button>
              </div>
              <div className="space-y-2">
                {state.rotTorques.map((tItem) => (
                  <div
                    key={tItem.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs"
                  >
                    <input
                      value={tItem.name}
                      onChange={(e) =>
                        patch(
                          'rotTorques',
                          state.rotTorques.map((x) => (x.id === tItem.id ? { ...x, name: e.target.value } : x))
                        )
                      }
                      className="w-32 rounded border border-slate-200 bg-white px-2 py-1"
                    />
                    <select
                      value={tItem.kind}
                      onChange={(e) =>
                        patch(
                          'rotTorques',
                          state.rotTorques.map((x) =>
                            x.id === tItem.id
                              ? { ...x, kind: e.target.value as 'moment' | 'tangential_force' }
                              : x
                          )
                        )
                      }
                      className="rounded border border-slate-200 bg-white px-2 py-1"
                    >
                      <option value="moment">Момент M (Н·м)</option>
                      <option value="tangential_force">Касат. сила F (Н)</option>
                    </select>
                    <NumberInput
                      type="number"
                      step="any"
                      value={tItem.value}
                      onChange={(e) =>
                        patch(
                          'rotTorques',
                          state.rotTorques.map((x) =>
                            x.id === tItem.id ? { ...x, value: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                    />
                    {tItem.kind === 'tangential_force' && (
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500">r (м):</span>
                        <NumberInput
                          type="number"
                          step="any"
                          value={tItem.radius}
                          onChange={(e) =>
                            patch(
                              'rotTorques',
                              state.rotTorques.map((x) =>
                                x.id === tItem.id ? { ...x, radius: Number(e.target.value) } : x
                              )
                            )
                          }
                          className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => patch('rotTorques', state.rotTorques.filter((x) => x.id !== tItem.id))}
                      className="ml-auto rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error */}
      {!result.ok && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {/* Results */}
      {result.ok && result.mode === 'center_of_mass' && (
        <>
          <MetricGrid>
            <MetricCard label="Суммарная масса M" value={fmtNum(result.totalMass, 3)} unit="кг" accent="slate" />
            <MetricCard label="Главный вектор |R^e|" value={fmtNum(result.rMag, 3)} unit="Н" accent="blue" />
            <MetricCard label="Ускорение |a_C|" value={fmtNum(result.acMag, 3)} unit="м/с²" accent="amber" />
            <MetricCard
              label="Конечная |v_C1|"
              value={fmtNum(result.vc1Mag, 3)}
              unit="м/с"
              hint={`C₁(${fmtNum(result.cx1, 2)}; ${fmtNum(result.cy1, 2)}) м`}
              accent="emerald"
            />
          </MetricGrid>

          {cmVp && (
            <SvgDiagramFrame
              title="Схема системы тел и перемещения центра масс"
              subtitle="C₀ — начальное положение центра масс, C₁ — через время t"
              legend={
                <>
                  <span className="font-semibold text-[#B45309]">● C₀ → C₁</span>
                  <span className="font-semibold text-[#1D4ED8]"><MathText>→ R^e</MathText></span>
                </>
              }
            >
              <svg viewBox={`0 0 ${cmVp.width} ${cmVp.height}`} className="mx-auto h-auto w-full max-w-[600px]">
                <SvgArrowDefs prefix="gt-cm" />
                <line x1={0} y1={cmVp.toSvgY(0)} x2={cmVp.width} y2={cmVp.toSvgY(0)} stroke="#E2E8F0" strokeWidth="1" />
                <line x1={cmVp.toSvgX(0)} y1={0} x2={cmVp.toSvgX(0)} y2={cmVp.height} stroke="#E2E8F0" strokeWidth="1" />
                {state.cmBodies.map((b) => {
                  const p = cmVp.toSvg(b.x, b.y);
                  return (
                    <g key={b.id}>
                      <circle cx={p.x} cy={p.y} r={Math.min(20, 7 + Math.sqrt(b.m) * 3)} fill="#F1F5F9" stroke="#334155" strokeWidth="2" />
                      <text x={p.x} y={p.y - 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A"><SvgMathText>
                        {b.name} ({b.m} кг)
                      </SvgMathText></text>
                    </g>
                  );
                })}
                {(() => {
                  const c0 = cmVp.toSvg(result.cx0, result.cy0);
                  const c1 = cmVp.toSvg(result.cx1, result.cy1);
                  const rLen = result.rMag > 1e-6 ? 56 : 0;
                  const rxEnd = c0.x + (result.rx / Math.max(result.rMag, 1e-6)) * rLen;
                  const ryEnd = c0.y - (result.ry / Math.max(result.rMag, 1e-6)) * rLen;
                  return (
                    <>
                      <line x1={c0.x} y1={c0.y} x2={c1.x} y2={c1.y} stroke="#B45309" strokeWidth="2" strokeDasharray="5 4" />
                      {rLen > 0 && (
                        <SvgVector prefix="gt-cm" x1={c0.x} y1={c0.y} x2={rxEnd} y2={ryEnd} color="blue" label="R^e" />
                      )}
                      <circle cx={c0.x} cy={c0.y} r="6" fill="#B45309" stroke="#FFFFFF" strokeWidth="2" />
                      <text x={c0.x} y={c0.y + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">C₀</text>
                      <circle cx={c1.x} cy={c1.y} r="6" fill="#065F46" stroke="#FFFFFF" strokeWidth="2" />
                      <text x={c1.x} y={c1.y + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#065F46">C₁</text>
                    </>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>
          )}
        </>
      )}

      {result.ok && result.mode === 'momentum' && (
        <>
          <MetricGrid>
            <MetricCard label="Начальный |Q₀|" value={fmtNum(result.q0Mag, 3)} unit="кг·м/с" accent="slate" />
            <MetricCard label="Импульс |S|" value={fmtNum(result.sMag, 3)} unit="Н·с" accent="amber" />
            <MetricCard label="Конечный |Q₁|" value={fmtNum(result.q1Mag, 3)} unit="кг·м/с" accent="blue" />
            <MetricCard
              label="Конечная скорость |v₁|"
              value={fmtNum(result.v1Mag, 3)}
              unit="м/с"
              hint={`(${fmtNum(result.v1x, 2)}; ${fmtNum(result.v1y, 2)})`}
              accent="emerald"
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SvgDiagramFrame title="Импульс силы F_x(t)" subtitle={`S_x = ${fmtNum(result.sx, 3)} Н·с`}>
              <SvgTimePlot
                title="F_x(t)"
                unit="Н"
                color="#1D4ED8"
                points={result.fxPoints}
                currentT={state.momT1}
                currentY={result.fxPoints[result.fxPoints.length - 1]?.y ?? 0}
              />
            </SvgDiagramFrame>
            <SvgDiagramFrame title="Импульс силы F_y(t)" subtitle={`S_y = ${fmtNum(result.sy, 3)} Н·с`}>
              <SvgTimePlot
                title="F_y(t)"
                unit="Н"
                color="#B45309"
                points={result.fyPoints}
                currentT={state.momT1}
                currentY={result.fyPoints[result.fyPoints.length - 1]?.y ?? 0}
              />
            </SvgDiagramFrame>
          </div>
        </>
      )}

      {result.ok && result.mode === 'kinetic_moment' && (
        <MetricGrid>
          <MetricCard label="Начальный K_z0" value={fmtNum(result.kz0, 3)} unit="кг·м²/с" accent="slate" />
          <MetricCard label="Конечный K_z1" value={fmtNum(result.kz1, 3)} unit="кг·м²/с" accent="amber" />
          {result.subMode === 'particles' ? (
            <>
              <MetricCard label="Изменение ΔK_z" value={fmtNum(result.dkz, 3)} unit="кг·м²/с" accent="blue" />
              <MetricCard
                label="Закон сохранения"
                value={result.conserved ? 'Да' : 'Нет'}
                hint={result.conserved ? 'ΣM_z^e = 0' : `ΣM_z^e = ${fmtNum(state.kmExternalMz, 2)} Н·м`}
                accent={result.conserved ? 'emerald' : 'slate'}
              />
            </>
          ) : (
            <>
              <MetricCard label="Новая ω₁" value={fmtNum(result.omega1, 3)} unit="рад/с" accent="emerald" />
              <MetricCard
                label="ΔT (внутр. работа)"
                value={fmtNum(result.kineticT1 - result.kineticT0, 2)}
                unit="Дж"
                hint={`T₀=${fmtNum(result.kineticT0, 1)} → T₁=${fmtNum(result.kineticT1, 1)}`}
                accent="indigo"
              />
            </>
          )}
        </MetricGrid>
      )}

      {result.ok && result.mode === 'rotation' && (
        <>
          <MetricGrid>
            <MetricCard label="Момент инерции J_z" value={fmtNum(result.jz, 4)} unit="кг·м²" accent="slate" />
            <MetricCard label="ΣM_z^e" value={fmtNum(result.sumMz, 3)} unit="Н·м" accent="blue" />
            <MetricCard label="Угловое ускорение ε" value={fmtNum(result.epsilon, 4)} unit="рад/с²" accent="amber" />
            <MetricCard
              label="Конечная ω(t)"
              value={fmtNum(result.omega1, 3)}
              unit="рад/с"
              hint={`φ = ${fmtNum(result.turns, 2)} об.`}
              accent="emerald"
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SvgDiagramFrame title="Схема вращения тела" subtitle="Ось O, суммарный момент и ускорение ε">
              <svg viewBox="0 0 260 220" className="mx-auto h-auto w-full max-w-[260px]">
                <SvgArrowDefs prefix="gt-rot" />
                <circle cx="130" cy="110" r="64" fill="#FEF3C7" fillOpacity="0.45" stroke="#B45309" strokeWidth="2.5" />
                <circle cx="130" cy="110" r="5" fill="#0F172A" />
                <line x1="130" y1="110" x2="194" y2="110" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 3" />
                <text x="162" y="103" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">R</text>
                <SvgMomentArc
                  prefix="gt-rot"
                  cx={130}
                  cy={110}
                  radius={34}
                  value={result.sumMz}
                  color="indigo"
                  label={`ΣM=${fmtNum(result.sumMz, 1)} Н·м`}
                />
                <SvgMomentArc
                  prefix="gt-rot"
                  cx={130}
                  cy={110}
                  radius={80}
                  value={result.epsilon}
                  color="emerald"
                  label={`ε=${fmtNum(result.epsilon, 2)} рад/с²`}
                />
              </svg>
              <div className="mt-2 text-center text-xs text-slate-600">
                <KatexFormula math="J_z \varepsilon = \sum M_z^e" inline />
              </div>
            </SvgDiagramFrame>

            <SvgDiagramFrame title="Угловая скорость ω(t)" subtitle="Линейная зависимость при ε = const">
              <SvgTimePlot
                title="ω(t)"
                unit="рад/с"
                color="#B45309"
                points={result.omegaPoints}
                currentT={state.rotTime}
                currentY={result.omega1}
              />
            </SvgDiagramFrame>

            <SvgDiagramFrame title="Угол поворота φ(t)" subtitle={`${fmtNum(result.phi1Deg, 1)}°`}>
              <SvgTimePlot
                title="φ(t)"
                unit="рад"
                color="#065F46"
                points={result.phiPoints}
                currentT={state.rotTime}
                currentY={result.phi1}
              />
            </SvgDiagramFrame>
          </div>
        </>
      )}

      {result.ok && (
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
      )}
    </SolverShell>
  );
}
