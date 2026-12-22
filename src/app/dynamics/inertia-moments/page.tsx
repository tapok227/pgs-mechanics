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
import { createViewport } from '@/components/statics/SvgHelpers';
import { KatexFormula } from '@/components/ui/KatexFormula';
import {
  BODY_TYPES,
  BodyKind,
  INERTIA_PRESETS,
  InertiaBodyItem,
  InertiaState,
  solveInertiaMoments,
} from '@/core/dynamics/inertiaMoments';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, plainMath } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'inertia-moments')!;
const sectionMeta = getSectionMeta('dynamics');

export default function InertiaMomentsPage() {
  const scheme = useScheme<InertiaState>(
    'inertia-moments',
    () => structuredClone(INERTIA_PRESETS[0].value),
    INERTIA_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(INERTIA_PRESETS, state);

  const result = useMemo(() => solveInertiaMoments(state), [state]);

  const updateBody = <K extends keyof InertiaBodyItem>(
    id: string,
    key: K,
    val: InertiaBodyItem[K]
  ) => {
    setState((prev) => ({
      ...prev,
      bodies: prev.bodies.map((b) => (b.id === id ? { ...b, [key]: val } : b)),
    }));
  };

  const addBody = () => {
    const newItem: InertiaBodyItem = {
      id: `body-${Date.now()}`,
      name: `Тело ${state.bodies.length + 1}`,
      kind: 'disk',
      m: 2,
      x: 0.2,
      y: 0,
      R: 0.2,
      r: 0.1,
      l: 0.4,
      b: 0.2,
      angleDeg: 90,
    };
    setState((prev) => ({ ...prev, bodies: [...prev.bodies, newItem] }));
  };

  const removeBody = (id: string) => {
    setState((prev) => ({ ...prev, bodies: prev.bodies.filter((b) => b.id !== id) }));
  };

  const vp = useMemo(() => {
    if (!result.ok) return null;
    const xs = [state.axisX, result.centerMassX];
    const ys = [state.axisY, result.centerMassY];
    for (const r of result.rows) {
      const ext = Math.max(r.item.R, r.item.l / 2, r.item.b / 2, 0.1);
      xs.push(r.item.x - ext, r.item.x + ext);
      ys.push(r.item.y - ext, r.item.y + ext);
    }
    xs.push(state.axisX - result.rhoAxis, state.axisX + result.rhoAxis);
    ys.push(state.axisY - result.rhoAxis, state.axisY + result.rhoAxis);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY, 0.8);
    const pad = span * 0.22;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      360,
      32
    );
  }, [result, state.axisX, state.axisY]);

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-5"
    >
      <PresetBar
        presets={INERTIA_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Координаты оси z и редактор тел */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700"><MathText>Ось z: коорд. x_O (м)</MathText></span>
              <NumberInput
                type="number"
                step="0.1"
                value={state.axisX}
                onChange={(e) => {
                  setState((p) => ({ ...p, axisX: Number(e.target.value) }));
                }}
                className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm focus:border-[#B45309] focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700"><MathText>Ось z: коорд. y_O (м)</MathText></span>
              <NumberInput
                type="number"
                step="0.1"
                value={state.axisY}
                onChange={(e) => {
                  setState((p) => ({ ...p, axisY: Number(e.target.value) }));
                }}
                className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm focus:border-[#B45309] focus:outline-none"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={addBody}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Добавить тело</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <th className="py-2 pr-2">Название</th>
                <th className="py-2 pr-2">Тип тела</th>
                <th className="py-2 pr-2">m (кг)</th>
                <th className="py-2 pr-2"><MathText>x_C (м)</MathText></th>
                <th className="py-2 pr-2"><MathText>y_C (м)</MathText></th>
                <th className="py-2 pr-2">Размеры (м / °)</th>
                <th className="py-2 text-right">Удал.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.bodies.map((b) => {
                const meta = BODY_TYPES.find((t) => t.kind === b.kind)!;
                return (
                  <tr key={b.id}>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={b.name}
                        onChange={(e) => updateBody(b.id, 'name', e.target.value)}
                        className="w-32 rounded border border-slate-200 px-2 py-1 text-xs focus:border-[#B45309] focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        value={b.kind}
                        onChange={(e) => updateBody(b.id, 'kind', e.target.value as BodyKind)}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#B45309] focus:outline-none"
                      >
                        {BODY_TYPES.map((t) => (
                          <option key={t.kind} value={t.kind}>
                            {plainMath(t.label)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <NumberInput
                        type="number"
                        step="0.5"
                        value={b.m}
                        onChange={(e) => updateBody(b.id, 'm', Number(e.target.value))}
                        className="w-20 rounded border border-slate-200 px-2 py-1 font-mono text-xs focus:border-[#B45309] focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <NumberInput
                        type="number"
                        step="0.05"
                        value={b.x}
                        onChange={(e) => updateBody(b.id, 'x', Number(e.target.value))}
                        className="w-20 rounded border border-slate-200 px-2 py-1 font-mono text-xs focus:border-[#B45309] focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <NumberInput
                        type="number"
                        step="0.05"
                        value={b.y}
                        onChange={(e) => updateBody(b.id, 'y', Number(e.target.value))}
                        className="w-20 rounded border border-slate-200 px-2 py-1 font-mono text-xs focus:border-[#B45309] focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <div className="flex flex-wrap gap-1.5">
                        {meta.needsR && (
                          <label className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">R</span>
                            <NumberInput
                              type="number"
                              step="0.05"
                              min="0"
                              value={b.R}
                              onChange={(e) => updateBody(b.id, 'R', Number(e.target.value))}
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono text-xs"
                            />
                          </label>
                        )}
                        {meta.needsInnerR && (
                          <label className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">r</span>
                            <NumberInput
                              type="number"
                              step="0.05"
                              min="0"
                              value={b.r}
                              onChange={(e) => updateBody(b.id, 'r', Number(e.target.value))}
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono text-xs"
                            />
                          </label>
                        )}
                        {meta.needsL && (
                          <label className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">{b.kind === 'plate' ? 'a' : 'l'}</span>
                            <NumberInput
                              type="number"
                              step="0.05"
                              min="0"
                              value={b.l}
                              onChange={(e) => updateBody(b.id, 'l', Number(e.target.value))}
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono text-xs"
                            />
                          </label>
                        )}
                        {meta.needsB && (
                          <label className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">b</span>
                            <NumberInput
                              type="number"
                              step="0.05"
                              min="0"
                              value={b.b}
                              onChange={(e) => updateBody(b.id, 'b', Number(e.target.value))}
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono text-xs"
                            />
                          </label>
                        )}
                        {meta.needsAngle && (
                          <label className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">α°</span>
                            <NumberInput
                              type="number"
                              step="5"
                              value={b.angleDeg}
                              onChange={(e) => updateBody(b.id, 'angleDeg', Number(e.target.value))}
                              className="w-16 rounded border border-slate-200 px-1.5 py-1 font-mono text-xs"
                            />
                          </label>
                        )}
                        {b.kind === 'point' && <span className="text-[11px] text-slate-400">точечная масса</span>}
                      </div>
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeBody(b.id)}
                        className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Удалить тело"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500">
          Подсказка: для учёта отверстий и вырезов задавайте отрицательную массу (например, <code className="font-mono">-2</code> кг).
        </p>
      </div>

      {!result.ok && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {result.ok && vp && (
        <>
          <MetricGrid>
            <MetricCard label="Момент инерции J_z" value={fmtNum(result.jTotalAxis, 4)} unit="кг·м²" hint={`относительно оси O(${fmtNum(state.axisX, 2)}; ${fmtNum(state.axisY, 2)})`} accent="amber" />
            <MetricCard label="Центральный J_zC" value={fmtNum(result.jTotalCentroid, 4)} unit="кг·м²" hint={`d_OC = ${fmtNum(result.distOC, 3)} м`} accent="blue" />
            <MetricCard label="Радиус инерции ρ_z" value={fmtNum(result.rhoAxis, 4)} unit="м" hint={`ρ_zC = ${fmtNum(result.rhoCentroid, 4)} м`} accent="emerald" />
            <MetricCard label="Масса / Центр масс" value={fmtNum(result.totalMass, 3)} unit="кг" hint={`C(${fmtNum(result.centerMassX, 3)}; ${fmtNum(result.centerMassY, 3)}) м`} accent="indigo" />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SvgDiagramFrame
              title="Схема системы в плоскости xy (ось z ⊥ экрану)"
              subtitle="Показаны контуры тел, ось O, центр масс C и окружность радиуса инерции ρ_z"
              legend={
                <>
                  <span className="font-bold text-[#B45309]"><MathText>— ρ_z</MathText></span>
                  <span className="font-bold text-[#BE123C]">● Центр масс C</span>
                  <span className="font-bold text-[#0F172A]"><MathText>⊕ Ось z_O</MathText></span>
                </>
              }
            >
              <svg viewBox="0 0 560 360" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                {/* Оси координат */}
                <line x1={16} y1={vp.toSvgY(0)} x2={544} y2={vp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1" />
                <line x1={vp.toSvgX(0)} y1={16} x2={vp.toSvgX(0)} y2={344} stroke="#CBD5E1" strokeWidth="1" />

                {/* Тела */}
                {result.rows.map(({ item }) => {
                  const p = vp.toSvg(item.x, item.y);
                  const isNeg = item.m < 0;
                  const fill = isNeg ? '#FFFFFF' : '#FEF3C7';
                  const stroke = isNeg ? '#BE123C' : '#B45309';
                  const dash = isNeg ? '4 3' : undefined;

                  if (item.kind === 'disk' || item.kind === 'sphere') {
                    return (
                      <g key={item.id}>
                        <circle cx={p.x} cy={p.y} r={Math.max(4, item.R * vp.scale)} fill={fill} fillOpacity={isNeg ? 0.9 : 0.45} stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
                        <circle cx={p.x} cy={p.y} r="2.5" fill={stroke} />
                      </g>
                    );
                  }
                  if (item.kind === 'ring') {
                    return (
                      <circle key={item.id} cx={p.x} cy={p.y} r={Math.max(6, item.R * vp.scale)} fill="none" stroke={stroke} strokeWidth="5" strokeOpacity={0.75} />
                    );
                  }
                  if (item.kind === 'hollow-cylinder') {
                    return (
                      <g key={item.id}>
                        <circle cx={p.x} cy={p.y} r={Math.max(6, item.R * vp.scale)} fill={fill} fillOpacity={0.45} stroke={stroke} strokeWidth="2" />
                        <circle cx={p.x} cy={p.y} r={Math.max(2, item.r * vp.scale)} fill="#F8FAFC" stroke={stroke} strokeWidth="1.8" strokeDasharray="3 2" />
                      </g>
                    );
                  }
                  if (item.kind === 'plate') {
                    const w = Math.max(8, item.l * vp.scale);
                    const h = Math.max(8, item.b * vp.scale);
                    return (
                      <rect key={item.id} x={p.x - w / 2} y={p.y - h / 2} width={w} height={h} fill={fill} fillOpacity={0.45} stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
                    );
                  }
                  if (item.kind === 'rod-center' || item.kind === 'rod-end' || item.kind === 'rod-inclined') {
                    const len = Math.max(12, item.l * vp.scale);
                    return (
                      <line key={item.id} x1={p.x - len / 2} y1={p.y} x2={p.x + len / 2} y2={p.y} stroke="#334155" strokeWidth="5" strokeLinecap="round" />
                    );
                  }
                  return <circle key={item.id} cx={p.x} cy={p.y} r="6.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.8" />;
                })}

                {/* Окружность радиуса инерции ρ_z */}
                {(() => {
                  const o = vp.toSvg(state.axisX, state.axisY);
                  const c = vp.toSvg(result.centerMassX, result.centerMassY);
                  return (
                    <>
                      <circle cx={o.x} cy={o.y} r={Math.max(2, result.rhoAxis * vp.scale)} fill="none" stroke="#B45309" strokeWidth="1.8" strokeDasharray="6 4" />
                      <line x1={o.x} y1={o.y} x2={c.x} y2={c.y} stroke="#BE123C" strokeWidth="1.5" strokeDasharray="3 2" />
                      <circle cx={o.x} cy={o.y} r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                      <line x1={o.x - 7} y1={o.y} x2={o.x + 7} y2={o.y} stroke="#0F172A" strokeWidth="1.6" />
                      <line x1={o.x} y1={o.y - 7} x2={o.x} y2={o.y + 7} stroke="#0F172A" strokeWidth="1.6" />
                      <text x={o.x + 11} y={o.y - 11} fontSize="11" fontWeight="800" fill="#0F172A">O</text>
                      <circle cx={c.x} cy={c.y} r="5.5" fill="#BE123C" stroke="#FFFFFF" strokeWidth="1.8" />
                      <text x={c.x + 10} y={c.y + 14} fontSize="11" fontWeight="800" fill="#BE123C">C</text>
                    </>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>

            {/* Таблица расчёта + справка по классификации сил */}
            <div className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
                  <h3 className="text-sm font-bold text-slate-800">Расчётная таблица (теорема Гюйгенса—Штейнера)</h3>
                </div>
                <div className="overflow-x-auto p-3">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-500">
                        <th className="py-1.5 pr-2">Тело</th>
                        <th className="py-1.5 pr-2 text-right"><MathText>J_zC</MathText></th>
                        <th className="py-1.5 pr-2 text-right">d (м)</th>
                        <th className="py-1.5 pr-2 text-right">m·d²</th>
                        <th className="py-1.5 text-right"><MathText>J_z</MathText></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {result.rows.map((r) => (
                        <tr key={r.item.id}>
                          <td className="py-1.5 pr-2 font-sans font-semibold text-slate-700"><MathText>{r.item.name}</MathText></td>
                          <td className="py-1.5 pr-2 text-right">{fmtNum(r.jSelf, 4)}</td>
                          <td className="py-1.5 pr-2 text-right">{fmtNum(r.d, 3)}</td>
                          <td className="py-1.5 pr-2 text-right">{fmtNum(r.md2, 4)}</td>
                          <td className="py-1.5 text-right font-bold text-amber-900">{fmtNum(r.jAxis, 4)}</td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-slate-300 bg-amber-50/60 font-bold">
                        <td className="py-2 pr-2 font-sans">ИТОГО</td>
                        <td className="py-2 pr-2 text-right">—</td>
                        <td className="py-2 pr-2 text-right">—</td>
                        <td className="py-2 pr-2 text-right">—</td>
                        <td className="py-2 text-right text-amber-950">{fmtNum(result.jTotalAxis, 4)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs">
                <h3 className="font-bold text-indigo-950">Классификация сил механической системы (§5)</h3>
                <ul className="mt-2 space-y-1.5 text-slate-700">
                  <li><strong>Внешние силы</strong> (<KatexFormula math="\bar{P}_i^e" inline />) — действуют со стороны тел, не входящих в систему.</li>
                  <li><strong>Внутренние силы</strong> (<KatexFormula math="\bar{P}_i^j" inline />) — силы взаимодействия между точками самой системы.</li>
                  <li className="pt-1">
                    <strong>Два свойства внутренних сил:</strong>
                    <div className="mt-1">
                      <KatexFormula math="\sum \bar{P}_i^j = 0, \qquad \sum \bar{M}_O(\bar{P}_i^j) = 0" />
                    </div>
                  </li>
                </ul>
              </div>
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
        </>
      )}
    </SolverShell>
  );
}
