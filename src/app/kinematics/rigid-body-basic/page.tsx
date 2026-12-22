'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
import { AlertTriangle } from 'lucide-react';
import { getSectionMeta, SOLVERS } from '@/data/catalog';
import {
  AcademicStepCard,
  MetricCard,
  MetricGrid,
  PresetBar,
  SolverShell,
  SvgDiagramFrame,
} from '@/components/ui/SolverPrimitives';
import { createViewport, SvgArrowDefs, SvgVector } from '@/components/statics/SvgHelpers';
import { SvgRotationArc, SvgTimePlot } from '@/components/kinematics/KinematicsCharts';
import {
  RIGID_BODY_PRESETS,
  RigidBodyBasicState,
  solveRigidBodyBasic,
} from '@/core/kinematics/rigidBodyBasic';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'rigid-body-basic')!;
const sectionMeta = getSectionMeta('kinematics');

export default function RigidBodyBasicPage() {
  const scheme = useScheme<RigidBodyBasicState>(
    'rigid-body-basic',
    () => structuredClone(RIGID_BODY_PRESETS[0].value),
    RIGID_BODY_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(RIGID_BODY_PRESETS, state);

  const result = useMemo(() => solveRigidBodyBasic(state), [state]);

  const setField = <K extends keyof RigidBodyBasicState>(key: K, val: RigidBodyBasicState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
  const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;

  const transVp = useMemo(() => {
    if (!result.ok || result.mode !== 'translation') return null;
    const pts = [...result.trajA, ...result.trajB, result.posA, result.posB];
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.22;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      340,
      36
    );
  }, [result]);

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#kin-2"
    >
      <PresetBar
        presets={RIGID_BODY_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'rotation', label: 'Вращение вокруг неподвижной оси' },
            { id: 'translation', label: 'Поступательное движение тела' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setField('mode', tab.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              state.mode === tab.id
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          ><MathText>
            {tab.label}
          </MathText></button>
        ))}
      </div>

      {result.ok && result.mode === 'rotation' && (
        <MetricGrid>
          <MetricCard
            label="Угол поворота φ"
            value={fmtNum(result.phi, 3)}
            unit="рад"
            accent="slate"
            hint={`${fmtNum(result.phiDeg, 1)}° · ${fmtNum(result.turns, 2)} об.`}
          />
          <MetricCard
            label="Угловая скорость ω"
            value={fmtNum(result.omega, 3)}
            unit="рад/с"
            accent="blue"
            hint={`${fmtNum(result.rpm, 1)} об/мин`}
          />
          <MetricCard
            label="Угловое ускорение ε"
            value={fmtNum(result.epsilon, 3)}
            unit="рад/с²"
            accent={result.motionType === 'accelerated' ? 'emerald' : result.motionType === 'decelerated' ? 'amber' : 'indigo'}
            hint={result.motionLabel}
          />
          <MetricCard
            label="v / a точки M"
            value={`${fmtNum(result.v, 2)} / ${fmtNum(result.a, 2)}`}
            unit="м/с, м/с²"
            accent="rose"
            hint={`μ = ${fmtNum(result.muDeg, 1)}°`}
          />
        </MetricGrid>
      )}

      {result.ok && result.mode === 'translation' && (
        <MetricGrid>
          <MetricCard label="Скорость |v_A| = |v_B|" value={fmtNum(result.vMag, 3)} unit="м/с" accent="blue" />
          <MetricCard label="Ускорение |a_A| = |a_B|" value={fmtNum(result.aMag, 3)} unit="м/с²" accent="rose" />
          <MetricCard label="Угловая скорость ω" value="0" unit="рад/с" accent="emerald" />
          <MetricCard label="Угловое ускорение ε" value="0" unit="рад/с²" accent="emerald" />
        </MetricGrid>
      )}

      {!result.ok && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <div className="font-bold">Проверьте формулу</div>
            <div className="mt-0.5"><MathText>{result.error}</MathText></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 print:hidden">
          <h2 className="text-sm font-bold text-slate-900">Исходные данные</h2>

          {state.mode === 'rotation' ? (
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">Закон вращения φ(t) = (рад)</span>
                <input
                  type="text"
                  value={state.phiExpr}
                  onChange={(e) => setField('phiExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Расстояние от оси R (м)</span>
                <NumberInput
                  type="number"
                  step="0.05"
                  min="0"
                  value={state.radius}
                  onChange={(e) => setField('radius', Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600"><MathText>x_A(t) = (м)</MathText></span>
                <input
                  type="text"
                  value={state.xExpr}
                  onChange={(e) => setField('xExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600"><MathText>y_A(t) = (м)</MathText></span>
                <input
                  type="text"
                  value={state.yExpr}
                  onChange={(e) => setField('yExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-slate-500">Δx (A→B), м</span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.dx}
                    onChange={(e) => setField('dx', Number(e.target.value) || 0)}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
                <label>
                  <span className="text-slate-500">Δy (A→B), м</span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.dy}
                    onChange={(e) => setField('dy', Number(e.target.value) || 0)}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="space-y-2.5 rounded-lg border border-blue-100 bg-blue-50/50 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1D4ED8]">Момент времени t</span>
              <span className="font-mono font-extrabold text-slate-900">{fmtNum(state.t, 2)} с</span>
            </div>
            <input
              type="range"
              min={tMin}
              max={tMax}
              step={Math.max((tMax - tMin) / 200, 0.01)}
              value={Math.max(tMin, Math.min(tMax, state.t))}
              onChange={(e) => setField('t', Number(e.target.value))}
              className="w-full accent-[#1D4ED8]"
            />
            <div className="grid grid-cols-3 gap-2">
              <label>
                <span className="text-slate-500"><MathText>t_min</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMin}
                  onChange={(e) => setField('tMin', Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                />
              </label>
              <label>
                <span className="text-slate-500">t (с)</span>
                <NumberInput
                  type="number"
                  step="0.1"
                  value={state.t}
                  onChange={(e) => setField('t', Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-blue-300 bg-white px-2 py-1 font-mono font-bold"
                />
              </label>
              <label>
                <span className="text-slate-500"><MathText>t_max</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMax}
                  onChange={(e) => setField('tMax', Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                />
              </label>
            </div>
          </div>
        </section>

        <div className="space-y-4 lg:col-span-8">
          {result.ok && result.mode === 'rotation' && (
            <>
              <SvgDiagramFrame
                title="Диск радиуса R и кинематические векторы точки M"
                subtitle={result.motionLabel}
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● ω / v</span>
                    <span className="font-semibold text-[#B45309]"><MathText>● ε / a_τ</MathText></span>
                    <span className="font-semibold text-[#065F46]"><MathText>● a_n</MathText></span>
                    <span className="font-semibold text-[#BE123C]">● a</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 340" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="rb-rot" />
                  {(() => {
                    const cx = 280;
                    const cy = 170;
                    const rPx = 96;
                    // Матем. угол φ -> SVG угол -φ
                    const mx = cx + rPx * Math.cos(result.phi);
                    const my = cy - rPx * Math.sin(result.phi);
                    // Касательный единичный вектор в сторону +ω (CCW)
                    const tx = -Math.sin(result.phi);
                    const ty = -Math.cos(result.phi);
                    // Нормальный единичный вектор (к центру O)
                    const nx = -Math.cos(result.phi);
                    const ny = Math.sin(result.phi);

                    const vDir = result.omega >= 0 ? 1 : -1;
                    const eDir = result.epsilon >= 0 ? 1 : -1;
                    const maxA = Math.max(result.a, 1e-6);
                    const aTauPx = (result.aTau / maxA) * 76 * eDir;
                    const aNPx = (result.aN / maxA) * 76;
                    const vPx = Math.abs(result.omega) > 1e-6 ? 70 : 0;

                    return (
                      <g>
                        {/* Базовая горизонталь отсчёта угла φ */}
                        <line x1={cx} y1={cy} x2={cx + rPx + 24} y2={cy} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="4 3" />
                        {/* Диск */}
                        <circle cx={cx} cy={cy} r={rPx} fill="#FFFFFF" stroke="#334155" strokeWidth="2.4" />
                        <circle cx={cx} cy={cy} r={rPx - 10} fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 4" />
                        {/* Спица OM */}
                        <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#0F172A" strokeWidth="2.2" />

                        {/* Дуги ω и ε */}
                        <SvgRotationArc prefix="rb-rot" cx={cx} cy={cy} radius={38} value={result.omega} color="blue" label="ω" startAngleDeg={-40} sweepDeg={80} />
                        <SvgRotationArc prefix="rb-rot" cx={cx} cy={cy} radius={58} value={result.epsilon} color="amber" label="ε" startAngleDeg={135} sweepDeg={75} dashed />

                        {/* Векторы в точке M */}
                        <line
                          x1={mx + tx * aTauPx}
                          y1={my + ty * aTauPx}
                          x2={mx + tx * aTauPx + nx * aNPx}
                          y2={my + ty * aTauPx + ny * aNPx}
                          stroke="#CBD5E1"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1={mx + nx * aNPx}
                          y1={my + ny * aNPx}
                          x2={mx + tx * aTauPx + nx * aNPx}
                          y2={my + ty * aTauPx + ny * aNPx}
                          stroke="#CBD5E1"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                        <SvgVector prefix="rb-rot" x1={mx} y1={my} x2={mx + tx * vPx * vDir} y2={my + ty * vPx * vDir} color="blue" label="v" />
                        <SvgVector prefix="rb-rot" x1={mx} y1={my} x2={mx + tx * aTauPx} y2={my + ty * aTauPx} color="amber" label="aτ" dashed strokeWidth={2} />
                        <SvgVector prefix="rb-rot" x1={mx} y1={my} x2={mx + nx * aNPx} y2={my + ny * aNPx} color="emerald" label="an" dashed strokeWidth={2} />
                        <SvgVector prefix="rb-rot" x1={mx} y1={my} x2={mx + tx * aTauPx + nx * aNPx} y2={my + ty * aTauPx + ny * aNPx} color="rose" label="a" strokeWidth={2.5} />

                        {/* Центры и метки */}
                        <circle cx={cx} cy={cy} r="5" fill="#0F172A" />
                        <text x={cx - 14} y={cy + 14} fontSize="12" fontWeight="800" fill="#0F172A">O</text>
                        <circle cx={mx} cy={my} r="5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.8" />
                        <text x={mx + Math.cos(result.phi) * 16} y={my - Math.sin(result.phi) * 16} fontSize="12" fontWeight="800" fill="#0F172A" textAnchor="middle" dominantBaseline="central">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <SvgTimePlot
                title="Угол поворота φ(t)"
                unit="рад"
                color="#334155"
                points={result.phiPlot}
                currentT={state.t}
                currentY={result.phi}
              />
              <SvgTimePlot
                title="Угловая скорость ω(t)"
                unit="рад/с"
                color="#1D4ED8"
                points={result.omegaPlot}
                currentT={state.t}
                currentY={result.omega}
                markers={result.stopTimes.map((st) => ({ t: st, label: `ω=0 (${fmtNum(st, 2)}с)` }))}
              />
              <SvgTimePlot
                title="Угловое ускорение ε(t)"
                unit="рад/с²"
                color="#B45309"
                points={result.epsilonPlot}
                currentT={state.t}
                currentY={result.epsilon}
              />
            </>
          )}

          {result.ok && result.mode === 'translation' && transVp && (
            <SvgDiagramFrame
              title="Криволинейное поступательное движение стержня AB"
              subtitle="Траектории точек A и B конгруэнтны, векторы v_A = v_B и a_A = a_B равны в любой момент времени"
              legend={
                <>
                  <span className="font-semibold text-[#1D4ED8]"><MathText>● v_A = v_B</MathText></span>
                  <span className="font-semibold text-[#BE123C]"><MathText>● a_A = a_B</MathText></span>
                </>
              }
            >
              <svg viewBox="0 0 560 340" className="w-full rounded-lg bg-slate-50">
                <SvgArrowDefs prefix="rb-tr" />
                {result.trajA.length > 1 && (
                  <path
                    d={result.trajA
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${transVp.toSvgX(p.x).toFixed(2)} ${transVp.toSvgY(p.y).toFixed(2)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                )}
                {result.trajB.length > 1 && (
                  <path
                    d={result.trajB
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${transVp.toSvgX(p.x).toFixed(2)} ${transVp.toSvgY(p.y).toFixed(2)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                )}
                {result.ghostPositions.map((g, i) => {
                  const pa = transVp.toSvg(g.a.x, g.a.y);
                  const pb = transVp.toSvg(g.b.x, g.b.y);
                  return (
                    <line key={i} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" opacity={0.45} />
                  );
                })}
                {(() => {
                  const pa = transVp.toSvg(result.posA.x, result.posA.y);
                  const pb = transVp.toSvg(result.posB.x, result.posB.y);
                  const vS = result.vMag > 1e-6 ? 56 / result.vMag : 0;
                  const aS = result.aMag > 1e-6 ? 48 / result.aMag : 0;
                  return (
                    <g>
                      <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
                      <SvgVector prefix="rb-tr" x1={pa.x} y1={pa.y} x2={pa.x + result.v.x * vS} y2={pa.y - result.v.y * vS} color="blue" label="vA" />
                      <SvgVector prefix="rb-tr" x1={pb.x} y1={pb.y} x2={pb.x + result.v.x * vS} y2={pb.y - result.v.y * vS} color="blue" label="vB" />
                      <SvgVector prefix="rb-tr" x1={pa.x} y1={pa.y} x2={pa.x + result.a.x * aS} y2={pa.y - result.a.y * aS} color="rose" label="aA" />
                      <SvgVector prefix="rb-tr" x1={pb.x} y1={pb.y} x2={pb.x + result.a.x * aS} y2={pb.y - result.a.y * aS} color="rose" label="aB" />
                      <circle cx={pa.x} cy={pa.y} r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                      <circle cx={pb.x} cy={pb.y} r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                      <text x={pa.x - 14} y={pa.y + 16} fontSize="12" fontWeight="800" fill="#0F172A">A</text>
                      <text x={pb.x + 14} y={pb.y + 16} fontSize="12" fontWeight="800" fill="#0F172A">B</text>
                    </g>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>
          )}
        </div>
      </div>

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
