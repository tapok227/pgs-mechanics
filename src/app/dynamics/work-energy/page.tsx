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
import { KatexFormula } from '@/components/ui/KatexFormula';
import {
  KineticBodyMotion,
  TheoremBodyInput,
  TheoremSolveGoal,
  WORK_ENERGY_PRESETS,
  WORK_KINDS,
  WorkEnergyMode,
  WorkEnergyState,
  WorkItemInput,
  WorkItemKind,
  solveWorkEnergy,
} from '@/core/dynamics/workEnergy';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, plainMath } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'work-energy')!;
const sectionMeta = getSectionMeta('dynamics');

const MODES: { id: WorkEnergyMode; label: string }[] = [
  { id: 'work_power', label: 'Работа и мощность (A, N)' },
  { id: 'kinetic_energy', label: 'Кинетическая энергия (T)' },
  { id: 'theorem', label: 'Теорема T₁ − T₀ = ΣA' },
];

function createDefaultWorkItem(id: string): WorkItemInput {
  return {
    id,
    name: 'Новая сила',
    kind: 'constant_force',
    f: 100,
    s: 3,
    angleDeg: 0,
    m: 10,
    h: 1,
    c: 500,
    lambda0: 0.2,
    lambda1: 0,
    torque: 20,
    dPhi: 3.14,
    mu: 0.15,
    normalN: 100,
  };
}

function WorkItemsEditor({
  items,
  onChange,
}: {
  items: WorkItemInput[];
  onChange: (next: WorkItemInput[]) => void;
}) {
  const update = <K extends keyof WorkItemInput>(id: string, key: K, val: WorkItemInput[K]) => {
    onChange(items.map((it) => (it.id === id ? { ...it, [key]: val } : it)));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">Источники работы (силы, пружины, моменты)</span>
        <button
          type="button"
          onClick={() => onChange([...items, createDefaultWorkItem(`w-${Date.now()}`)])}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" /> Добавить
        </button>
      </div>
      {items.map((it) => (
        <div key={it.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={it.name}
              onChange={(e) => update(it.id, 'name', e.target.value)}
              className="w-40 rounded border border-slate-200 bg-white px-2 py-1 font-semibold"
            />
            <select
              value={it.kind}
              onChange={(e) => update(it.id, 'kind', e.target.value as WorkItemKind)}
              className="rounded border border-slate-200 bg-white px-2 py-1"
            >
              {WORK_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {plainMath(k.label)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onChange(items.filter((x) => x.id !== it.id))}
              className="ml-auto rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            {it.kind === 'constant_force' && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">P (Н)</span>
                  <NumberInput type="number" step="any" value={it.f} onChange={(e) => update(it.id, 'f', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">s (м)</span>
                  <NumberInput type="number" step="any" value={it.s} onChange={(e) => update(it.id, 's', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">α (°)</span>
                  <NumberInput type="number" step="any" value={it.angleDeg} onChange={(e) => update(it.id, 'angleDeg', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
              </>
            )}
            {it.kind === 'gravity' && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">m (кг)</span>
                  <NumberInput type="number" step="any" value={it.m} onChange={(e) => update(it.id, 'm', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">h (м, +вниз / −вверх)</span>
                  <NumberInput type="number" step="any" value={it.h} onChange={(e) => update(it.id, 'h', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
              </>
            )}
            {it.kind === 'spring' && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">c (Н/м)</span>
                  <NumberInput type="number" step="any" value={it.c} onChange={(e) => update(it.id, 'c', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">λ₀ (м)</span>
                  <NumberInput type="number" step="any" value={it.lambda0} onChange={(e) => update(it.id, 'lambda0', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">λ₁ (м)</span>
                  <NumberInput type="number" step="any" value={it.lambda1} onChange={(e) => update(it.id, 'lambda1', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
              </>
            )}
            {it.kind === 'moment' && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">M (Н·м)</span>
                  <NumberInput type="number" step="any" value={it.torque} onChange={(e) => update(it.id, 'torque', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">Δφ (рад)</span>
                  <NumberInput type="number" step="any" value={it.dPhi} onChange={(e) => update(it.id, 'dPhi', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
              </>
            )}
            {it.kind === 'friction' && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">f</span>
                  <NumberInput type="number" step="any" value={it.mu} onChange={(e) => update(it.id, 'mu', Number(e.target.value))} className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">N (Н)</span>
                  <NumberInput type="number" step="any" value={it.normalN} onChange={(e) => update(it.id, 'normalN', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">s (м)</span>
                  <NumberInput type="number" step="any" value={it.s} onChange={(e) => update(it.id, 's', Number(e.target.value))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                </label>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function WorkEnergyPage() {
  const scheme = useScheme<WorkEnergyState>(
    'work-energy',
    () => structuredClone(WORK_ENERGY_PRESETS[0].value),
    WORK_ENERGY_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(WORK_ENERGY_PRESETS, state);

  const result = useMemo(() => solveWorkEnergy(state), [state]);

  const patch = <K extends keyof WorkEnergyState>(key: K, val: WorkEnergyState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-7"
    >
      <PresetBar
        presets={WORK_ENERGY_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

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

      {/* Inputs */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5 print:hidden">
        {state.mode === 'work_power' && (
          <div className="space-y-4">
            <WorkItemsEditor items={state.workItems} onChange={(next) => patch('workItems', next)} />

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 lg:grid-cols-6">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Время Δt (с)</span>
                <NumberInput type="number" min={0.01} step="any" value={state.workTime} onChange={(e) => patch('workTime', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>P (Н) для N_пост</MathText></span>
                <NumberInput type="number" step="any" value={state.powerForce} onChange={(e) => patch('powerForce', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">v (м/с)</span>
                <NumberInput type="number" step="any" value={state.powerVel} onChange={(e) => patch('powerVel', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">α (°)</span>
                <NumberInput type="number" step="any" value={state.powerAngleDeg} onChange={(e) => patch('powerAngleDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>M (Н·м) для N_вр</MathText></span>
                <NumberInput type="number" step="any" value={state.powerTorque} onChange={(e) => patch('powerTorque', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">n (об/мин)</span>
                <NumberInput type="number" step="any" value={state.powerRpm} onChange={(e) => patch('powerRpm', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono" />
              </label>
            </div>
          </div>
        )}

        {state.mode === 'kinetic_energy' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Тела механической системы</span>
              <button
                type="button"
                onClick={() =>
                  patch('keBodies', [
                    ...state.keBodies,
                    {
                      id: `ke-${Date.now()}`,
                      name: `Тело ${state.keBodies.length + 1}`,
                      motion: 'transl',
                      m: 10,
                      v: 3,
                      jc: 0.5,
                      omega: 5,
                      rollLinked: false,
                      radius: 0.3,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Добавить тело
              </button>
            </div>
            {state.keBodies.map((b) => (
              <div key={b.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={b.name}
                    onChange={(e) =>
                      patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)))
                    }
                    className="w-44 rounded border border-slate-200 bg-white px-2 py-1 font-semibold"
                  />
                  <select
                    value={b.motion}
                    onChange={(e) =>
                      patch(
                        'keBodies',
                        state.keBodies.map((x) =>
                          x.id === b.id ? { ...x, motion: e.target.value as KineticBodyMotion } : x
                        )
                      )
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-1"
                  >
                    <option value="transl">Поступательное (mv²/2)</option>
                    <option value="rot">Вращательное (Jω²/2)</option>
                    <option value="planar">Плоское (mv²/2 + Jω²/2)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => patch('keBodies', state.keBodies.filter((x) => x.id !== b.id))}
                    className="ml-auto rounded p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {b.motion !== 'rot' && (
                    <>
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500">m (кг)</span>
                        <NumberInput type="number" step="any" value={b.m} onChange={(e) => patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, m: Number(e.target.value) } : x)))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                      </label>
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500"><MathText>v_C (м/с)</MathText></span>
                        <NumberInput type="number" step="any" value={b.v} onChange={(e) => patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, v: Number(e.target.value) } : x)))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                      </label>
                    </>
                  )}
                  {b.motion !== 'transl' && (
                    <>
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500">J (кг·м²)</span>
                        <NumberInput type="number" step="any" value={b.jc} onChange={(e) => patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, jc: Number(e.target.value) } : x)))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                      </label>
                      {b.motion === 'planar' && (
                        <label className="inline-flex items-center gap-1.5 text-slate-700">
                          <input
                            type="checkbox"
                            checked={b.rollLinked}
                            onChange={(e) =>
                              patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, rollLinked: e.target.checked } : x)))
                            }
                          />
                          <span><MathText>ω = v_C / R</MathText></span>
                        </label>
                      )}
                      {b.motion === 'planar' && b.rollLinked ? (
                        <label className="flex items-center gap-1">
                          <span className="text-slate-500">R (м)</span>
                          <NumberInput type="number" step="any" value={b.radius} onChange={(e) => patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, radius: Number(e.target.value) } : x)))} className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                        </label>
                      ) : (
                        <label className="flex items-center gap-1">
                          <span className="text-slate-500">ω (рад/с)</span>
                          <NumberInput type="number" step="any" value={b.omega} onChange={(e) => patch('keBodies', state.keBodies.map((x) => (x.id === b.id ? { ...x, omega: Number(e.target.value) } : x)))} className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                        </label>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {state.mode === 'theorem' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'final_v', label: 'Найти конечную скорость v₁' },
                { id: 'stopping_dist', label: 'Найти тормозной путь s_торм' },
                { id: 'verify', label: 'Проверить баланс T₁ − T₀ = ΣA' },
              ] as { id: TheoremSolveGoal; label: string }[]).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => patch('theoremGoal', g.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    state.theoremGoal === g.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                ><MathText>
                  {g.label}
                </MathText></button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:max-w-lg">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Начальная скорость v₀ (м/с)</span>
                <NumberInput type="number" min={0} step="any" value={state.thV0} onChange={(e) => patch('thV0', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              {state.theoremGoal === 'stopping_dist' && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>Сила сопротивления F_сопр (Н)</MathText></span>
                  <NumberInput type="number" min={0.01} step="any" value={state.thResistForce} onChange={(e) => patch('thResistForce', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                </label>
              )}
              {state.theoremGoal === 'verify' && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700">Конечная скорость v₁ (м/с)</span>
                  <NumberInput type="number" min={0} step="any" value={state.thV1Verify} onChange={(e) => patch('thV1Verify', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                </label>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">Тела системы (через скорость v)</span>
                <button
                  type="button"
                  onClick={() =>
                    patch('thBodies', [
                      ...state.thBodies,
                      { id: `tb-${Date.now()}`, name: `Тело ${state.thBodies.length + 1}`, kind: 'transl', m: 5, radius: 0.3, jCustom: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Добавить тело
                </button>
              </div>
              {state.thBodies.map((tb) => (
                <div key={tb.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs">
                  <input
                    value={tb.name}
                    onChange={(e) => patch('thBodies', state.thBodies.map((x) => (x.id === tb.id ? { ...x, name: e.target.value } : x)))}
                    className="w-36 rounded border border-slate-200 bg-white px-2 py-1"
                  />
                  <select
                    value={tb.kind}
                    onChange={(e) =>
                      patch('thBodies', state.thBodies.map((x) => (x.id === tb.id ? { ...x, kind: e.target.value as TheoremBodyInput['kind'] } : x)))
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-1"
                  >
                    <option value="transl">Поступат. груз (m)</option>
                    <option value="rot_linked">Вращающийся диск/барабан (ω=v/R)</option>
                    <option value="rolling_disk">Качение диска (1.5 m)</option>
                    <option value="rolling_ring">Качение кольца (2.0 m)</option>
                    <option value="rolling_sphere">Качение шара (1.4 m)</option>
                  </select>
                  <label className="flex items-center gap-1">
                    <span className="text-slate-500">m (кг)</span>
                    <NumberInput type="number" step="any" value={tb.m} onChange={(e) => patch('thBodies', state.thBodies.map((x) => (x.id === tb.id ? { ...x, m: Number(e.target.value) } : x)))} className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                  </label>
                  {tb.kind === 'rot_linked' && (
                    <>
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500">R (м)</span>
                        <NumberInput type="number" step="any" value={tb.radius} onChange={(e) => patch('thBodies', state.thBodies.map((x) => (x.id === tb.id ? { ...x, radius: Number(e.target.value) } : x)))} className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                      </label>
                      <label className="flex items-center gap-1">
                        <span className="text-slate-500">J (опц.)</span>
                        <NumberInput type="number" step="any" value={tb.jCustom} onChange={(e) => patch('thBodies', state.thBodies.map((x) => (x.id === tb.id ? { ...x, jCustom: Number(e.target.value) } : x)))} className="w-16 rounded border border-slate-200 bg-white px-2 py-1 font-mono" />
                      </label>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => patch('thBodies', state.thBodies.filter((x) => x.id !== tb.id))}
                    className="ml-auto rounded p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {state.theoremGoal !== 'stopping_dist' && (
              <div className="border-t border-slate-100 pt-3">
                <WorkItemsEditor items={state.thWorkItems} onChange={(next) => patch('thWorkItems', next)} />
              </div>
            )}
          </div>
        )}
      </div>

      {!result.ok && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {result.ok && result.mode === 'work_power' && (
        <>
          <MetricGrid>
            <MetricCard label="Полная работа ΣA" value={fmtNum(result.totalWork, 2)} unit="Дж" accent="amber" />
            <MetricCard label="Средняя мощность N_ср" value={fmtNum(result.avgPower, 1)} unit="Вт" hint={`${fmtNum(result.avgPower / 1000, 3)} кВт`} accent="emerald" />
            <MetricCard label="N_пост = Pv cos α" value={fmtNum(result.instPowerTransl, 1)} unit="Вт" accent="blue" />
            <MetricCard label="N_вр = Mω" value={fmtNum(result.instPowerRot, 1)} unit="Вт" hint={`ω = ${fmtNum(result.omegaFromRpm, 2)} рад/с`} accent="indigo" />
          </MetricGrid>

          <SvgDiagramFrame title="Вклад положительных и отрицательных работ (Дж)" subtitle="Зелёный — движущие силы, красный — силы сопротивления">
            <div className="space-y-2 py-1">
              {result.rows.map((r) => {
                const maxAbs = Math.max(...result.rows.map((x) => Math.abs(x.work)), 1);
                const pct = Math.min(100, (Math.abs(r.work) / maxAbs) * 100);
                return (
                  <div key={r.item.id} className="grid grid-cols-[140px_1fr_80px] items-center gap-3 text-xs">
                    <span className="truncate font-semibold text-slate-700"><MathText>{r.item.name}</MathText></span>
                    <div className="h-4 overflow-hidden rounded bg-slate-100">
                      <div
                        className={`h-full rounded ${r.work >= 0 ? 'bg-emerald-600' : 'bg-rose-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-right font-mono font-bold text-slate-800">{fmtNum(r.work, 1)} Дж</span>
                  </div>
                );
              })}
            </div>
          </SvgDiagramFrame>
        </>
      )}

      {result.ok && result.mode === 'kinetic_energy' && (
        <>
          <MetricGrid>
            <MetricCard label="Суммарная энергия T" value={fmtNum(result.totalEnergy, 3)} unit="Дж" accent="amber" />
            <MetricCard label="Поступательная часть" value={fmtNum(result.totalTransl, 3)} unit="Дж" accent="blue" />
            <MetricCard label="Вращательная часть" value={fmtNum(result.totalRot, 3)} unit="Дж" accent="indigo" />
            <MetricCard label="Число тел" value={String(result.rows.length)} accent="slate" />
          </MetricGrid>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <tr>
                  <th className="py-1.5 pr-2">Тело</th>
                  <th className="py-1.5 pr-2 text-right"><MathText>mv_C²/2 (Дж)</MathText></th>
                  <th className="py-1.5 pr-2 text-right"><MathText>J_Cω²/2 (Дж)</MathText></th>
                  <th className="py-1.5 text-right">T (Дж)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {result.rows.map((r) => (
                  <tr key={r.item.id}>
                    <td className="py-1.5 pr-2 font-sans font-semibold text-slate-700"><MathText>{r.item.name}</MathText></td>
                    <td className="py-1.5 pr-2 text-right">{fmtNum(r.tTransl, 3)}</td>
                    <td className="py-1.5 pr-2 text-right">{fmtNum(r.tRot, 3)}</td>
                    <td className="py-1.5 text-right font-bold text-amber-900">{fmtNum(r.tTotal, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {result.ok && result.mode === 'theorem' && (
        <MetricGrid>
          <MetricCard label="Привед. масса m_экв" value={fmtNum(result.mEq, 3)} unit="кг" accent="slate" />
          <MetricCard label="T₀" value={fmtNum(result.t0, 2)} unit="Дж" accent="blue" />
          {result.goal === 'stopping_dist' ? (
            <>
              <MetricCard label="Тормозной путь s_торм" value={fmtNum(result.stopDistance, 3)} unit="м" accent="emerald" />
              <MetricCard label="F_сопр" value={fmtNum(state.thResistForce, 1)} unit="Н" accent="rose" />
            </>
          ) : (
            <>
              <MetricCard label="ΣA" value={fmtNum(result.totalWork, 2)} unit="Дж" accent="amber" />
              <MetricCard
                label={result.goal === 'final_v' ? 'Конечная скорость v₁' : 'Невязка ΔT − ΣA'}
                value={result.goal === 'final_v' ? fmtNum(result.v1, 3) : fmtNum(result.balanceDiff, 3)}
                unit={result.goal === 'final_v' ? 'м/с' : 'Дж'}
                hint={result.impossibleStop ? 'Остановка раньше!' : `T₁ = ${fmtNum(result.t1, 2)} Дж`}
                accent={result.impossibleStop ? 'rose' : 'emerald'}
              />
            </>
          )}
        </MetricGrid>
      )}

      {result.ok && (
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs text-slate-700">
            <span className="font-bold text-amber-950">Базовая формула (§7): </span>
            <KatexFormula math="T_1 - T_0 = \sum A_i^e + \sum A_i^j" inline />
          </div>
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
