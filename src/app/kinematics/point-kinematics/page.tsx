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
import {
  createViewport,
  projectIso3D,
  SvgArrowDefs,
  SvgIsometricAxes,
  SvgVector,
} from '@/components/statics/SvgHelpers';
import { SvgTimePlot } from '@/components/kinematics/KinematicsCharts';
import {
  POINT_KINEMATICS_PRESETS,
  PointKinematicsState,
  solvePointKinematics,
} from '@/core/kinematics/pointKinematics';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, SvgMathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'point-kinematics')!;
const sectionMeta = getSectionMeta('kinematics');

export default function PointKinematicsPage() {
  const scheme = useScheme<PointKinematicsState>(
    'point-kinematics',
    () => structuredClone(POINT_KINEMATICS_PRESETS[0].value),
    POINT_KINEMATICS_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(POINT_KINEMATICS_PRESETS, state);

  const result = useMemo(() => solvePointKinematics(state), [state]);

  const setField = <K extends keyof PointKinematicsState>(key: K, val: PointKinematicsState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
  const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;

  // Viewport для 2D траектории
  const trajVp = useMemo(() => {
    if (!result.ok || result.mode !== 'coord2d') return null;
    const xs = result.trajectory.map((p) => p.x).concat(result.r.x, 0);
    const ys = result.trajectory.map((p) => p.y).concat(result.r.y, 0);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY, 2);
    const pad = span * 0.25;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      340,
      40
    );
  }, [result]);

  // Viewport для годографа скорости (2D)
  const hodoVp = useMemo(() => {
    if (!result.ok || result.mode !== 'coord2d') return null;
    const xs = result.hodograph.map((p) => p.x).concat(result.v.x, 0);
    const ys = result.hodograph.map((p) => p.y).concat(result.v.y, 0);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY, 2);
    const pad = span * 0.28;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      320,
      40
    );
  }, [result]);

  // Масштаб для 3D аксонометрии
  const iso3D = useMemo(() => {
    if (!result.ok || result.mode !== 'coord3d') return null;
    const all = result.trajectory.concat(result.r, { x: 0, y: 0, z: 0 });
    const maxExtent = Math.max(
      1,
      ...all.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)))
    );
    const scale = 120 / maxExtent;
    return { originX: 280, originY: 250, scale, axisLen: maxExtent * 1.15 };
  }, [result]);

  const scaleVec = (vx: number, vy: number, maxLen: number, refMag: number) => {
    const m = Math.hypot(vx, vy);
    if (m < 1e-9 || refMag < 1e-9) return { dx: 0, dy: 0 };
    const s = maxLen / refMag;
    return { dx: vx * s, dy: -vy * s };
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#kin-1"
    >
      <PresetBar
        presets={POINT_KINEMATICS_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Переключатель режимов */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'coord2d', label: '2D координатный x(t), y(t)' },
            { id: 'coord3d', label: '3D координатный x(t), y(t), z(t)' },
            { id: 'natural', label: 'Естественный s(t), ρ' },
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

      {result.ok ? (
        <MetricGrid>
          <MetricCard
            label="Скорость v"
            value={fmtNum(result.vMag, 3)}
            unit="м/с"
            accent="blue"
            hint={result.motionKind}
          />
          <MetricCard
            label="Полное ускорение a"
            value={fmtNum(result.aMag, 3)}
            unit="м/с²"
            accent="rose"
          />
          <MetricCard
            label="a_τ / a_n"
            value={
              result.mode === 'natural'
                ? `${fmtNum(result.aTauProj, 2)} / ${fmtNum(result.aN, 2)}`
                : `${fmtNum(result.aTau, 2)} / ${fmtNum(result.aN, 2)}`
            }
            unit="м/с²"
            accent="amber"
            hint="Касательное / нормальное"
          />
          <MetricCard
            label="Радиус кривизны ρ"
            value={result.rho !== null ? fmtNum(result.rho, 3) : '∞'}
            unit={result.rho !== null ? 'м' : ''}
            accent="emerald"
            hint={result.rho === null ? 'Прямая или точка перегиба' : 'v² / a_n'}
          />
        </MetricGrid>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <div className="font-bold">Проверьте формулу</div>
            <div className="mt-0.5"><MathText>{result.error}</MathText></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Левая панель ввода */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 print:hidden">
          <h2 className="text-sm font-bold text-slate-900">Закон движения точки</h2>

          {state.mode !== 'natural' ? (
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">x(t) = (м)</span>
                <input
                  type="text"
                  value={state.xExpr}
                  onChange={(e) => setField('xExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">y(t) = (м)</span>
                <input
                  type="text"
                  value={state.yExpr}
                  onChange={(e) => setField('yExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
              {state.mode === 'coord3d' && (
                <label className="block">
                  <span className="font-semibold text-slate-600">z(t) = (м)</span>
                  <input
                    type="text"
                    value={state.zExpr}
                    onChange={(e) => setField('zExpr', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </label>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">Дуговая координата s(t) = (м)</span>
                <input
                  type="text"
                  value={state.sExpr}
                  onChange={(e) => setField('sExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Радиус кривизны ρ(t) = (м)</span>
                <input
                  type="text"
                  value={state.rhoExpr}
                  onChange={(e) => setField('rhoExpr', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          )}

          <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500">
            Функции: <code className="font-mono text-slate-700">sin, cos, tg, ctg, sqrt, exp, ln, abs, pi, e, ^</code>.
            Умножение можно опускать: <code className="font-mono text-slate-700">2t, 4cos(t)</code>.
          </p>

          {/* Время и слайдер */}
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

        {/* Правая панель визуализации */}
        <div className="space-y-4 lg:col-span-8">
          {result.ok && result.mode === 'coord2d' && trajVp && hodoVp && (
            <>
              <SvgDiagramFrame
                title="Траектория точки M(t) и векторы v, a_τ, a_n, a"
                subtitle="Соприкасающаяся окружность строится пунктиром при умеренном радиусе кривизны ρ"
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● v</span>
                    <span className="font-semibold text-[#B45309]"><MathText>● a_τ</MathText></span>
                    <span className="font-semibold text-[#065F46]"><MathText>● a_n</MathText></span>
                    <span className="font-semibold text-[#BE123C]">● a</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 340" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pk-tr" />
                  {/* Оси */}
                  <line x1={20} y1={trajVp.toSvgY(0)} x2={540} y2={trajVp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1={trajVp.toSvgX(0)} y1={320} x2={trajVp.toSvgX(0)} y2={20} stroke="#CBD5E1" strokeWidth="1.2" />
                  <text x={534} y={trajVp.toSvgY(0) - 6} fontSize="10" fontWeight="700" fill="#64748B" textAnchor="end">x</text>
                  <text x={trajVp.toSvgX(0) + 6} y={26} fontSize="10" fontWeight="700" fill="#64748B">y</text>

                  {/* Соприкасающаяся окружность */}
                  {result.rho !== null && result.centerOfCurvature && result.rho * trajVp.scale < 520 && (
                    <g opacity={0.45}>
                      <circle
                        cx={trajVp.toSvgX(result.centerOfCurvature.x)}
                        cy={trajVp.toSvgY(result.centerOfCurvature.y)}
                        r={result.rho * trajVp.scale}
                        fill="none"
                        stroke="#065F46"
                        strokeWidth="1.2"
                        strokeDasharray="5 4"
                      />
                      <circle
                        cx={trajVp.toSvgX(result.centerOfCurvature.x)}
                        cy={trajVp.toSvgY(result.centerOfCurvature.y)}
                        r="3"
                        fill="#065F46"
                      />
                    </g>
                  )}

                  {/* Траектория */}
                  {result.trajectory.length > 1 && (
                    <path
                      d={result.trajectory
                        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${trajVp.toSvgX(p.x).toFixed(2)} ${trajVp.toSvgY(p.y).toFixed(2)}`)
                        .join(' ')}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="2.2"
                    />
                  )}

                  {/* Векторы в точке M */}
                  {(() => {
                    const m = trajVp.toSvg(result.r.x, result.r.y);
                    const vArr = scaleVec(result.v.x, result.v.y, 70, Math.max(result.vMag, 1e-6));
                    const maxA = Math.max(result.aMag, 1e-6);
                    const aArr = scaleVec(result.a.x, result.a.y, 64, maxA);
                    const aTauArr = scaleVec(result.aTauVec.x, result.aTauVec.y, 64, maxA);
                    const aNArr = scaleVec(result.aNVec.x, result.aNVec.y, 64, maxA);
                    return (
                      <g>
                        <SvgVector prefix="pk-tr" x1={m.x} y1={m.y} x2={m.x + vArr.dx} y2={m.y + vArr.dy} color="blue" label="v" strokeWidth={2.5} />
                        <SvgVector prefix="pk-tr" x1={m.x} y1={m.y} x2={m.x + aTauArr.dx} y2={m.y + aTauArr.dy} color="amber" label="aτ" dashed strokeWidth={1.9} />
                        <SvgVector prefix="pk-tr" x1={m.x} y1={m.y} x2={m.x + aNArr.dx} y2={m.y + aNArr.dy} color="emerald" label="an" dashed strokeWidth={1.9} />
                        <SvgVector prefix="pk-tr" x1={m.x} y1={m.y} x2={m.x + aArr.dx} y2={m.y + aArr.dy} color="rose" label="a" strokeWidth={2.4} />
                        <circle cx={m.x} cy={m.y} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={m.x - 14} y={m.y - 12} fontSize="11.5" fontWeight="800" fill="#0F172A">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <SvgDiagramFrame
                title="Годограф скорости (v_x, v_y)"
                subtitle="Полюс O₁ в начале координат; вектор ускорения a(t) касателен к годографу в конце вектора v(t)"
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● v(t)</span>
                    <span className="font-semibold text-[#BE123C]">● a(t)</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 320" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pk-hd" />
                  <line x1={20} y1={hodoVp.toSvgY(0)} x2={540} y2={hodoVp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1={hodoVp.toSvgX(0)} y1={300} x2={hodoVp.toSvgX(0)} y2={20} stroke="#CBD5E1" strokeWidth="1.2" />
                  <text x={534} y={hodoVp.toSvgY(0) - 6} fontSize="10" fontWeight="700" fill="#64748B" textAnchor="end"><SvgMathText>v_x</SvgMathText></text>
                  <text x={hodoVp.toSvgX(0) + 6} y={26} fontSize="10" fontWeight="700" fill="#64748B"><SvgMathText>v_y</SvgMathText></text>

                  {result.hodograph.length > 1 && (
                    <path
                      d={result.hodograph
                        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${hodoVp.toSvgX(p.x).toFixed(2)} ${hodoVp.toSvgY(p.y).toFixed(2)}`)
                        .join(' ')}
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="2.2"
                    />
                  )}

                  {(() => {
                    const o1 = hodoVp.toSvg(0, 0);
                    const ve = hodoVp.toSvg(result.v.x, result.v.y);
                    const aArr = scaleVec(result.a.x, result.a.y, 60, Math.max(result.aMag, 1e-6));
                    return (
                      <g>
                        <SvgVector prefix="pk-hd" x1={o1.x} y1={o1.y} x2={ve.x} y2={ve.y} color="blue" label="v(t)" strokeWidth={2.4} />
                        <SvgVector prefix="pk-hd" x1={ve.x} y1={ve.y} x2={ve.x + aArr.dx} y2={ve.y + aArr.dy} color="rose" label="a(t)" strokeWidth={2.4} />
                        <circle cx={o1.x} cy={o1.y} r="4" fill="#0F172A" />
                        <text x={o1.x - 12} y={o1.y + 14} fontSize="11" fontWeight="800" fill="#0F172A">O₁</text>
                        <circle cx={ve.x} cy={ve.y} r="4.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>
            </>
          )}

          {result.ok && result.mode === 'coord3d' && iso3D && (
            <>
              <SvgDiagramFrame
                title="Пространственная траектория 3D (аксонометрия)"
                subtitle="Векторы скорости v и ускорения a приложены в текущей точке M(t)"
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● v</span>
                    <span className="font-semibold text-[#BE123C]">● a</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 360" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pk-3d" />
                  <SvgIsometricAxes
                    prefix="pk-3d"
                    originX={iso3D.originX}
                    originY={iso3D.originY}
                    axisLen={iso3D.axisLen}
                    scale={iso3D.scale}
                  />
                  {result.trajectory.length > 1 && (
                    <path
                      d={result.trajectory
                        .map((p, idx) => {
                          const s = projectIso3D(p.x, p.y, p.z, iso3D.originX, iso3D.originY, iso3D.scale);
                          return `${idx === 0 ? 'M' : 'L'} ${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
                        })
                        .join(' ')}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="2.2"
                    />
                  )}
                  {(() => {
                    const m = projectIso3D(result.r.x, result.r.y, result.r.z, iso3D.originX, iso3D.originY, iso3D.scale);
                    const vScale = result.vMag > 1e-9 ? 1.0 / result.vMag : 0;
                    const aScale = result.aMag > 1e-9 ? 0.85 / result.aMag : 0;
                    const vEnd = projectIso3D(
                      result.r.x + result.v.x * vScale * iso3D.axisLen * 0.45,
                      result.r.y + result.v.y * vScale * iso3D.axisLen * 0.45,
                      result.r.z + result.v.z * vScale * iso3D.axisLen * 0.45,
                      iso3D.originX,
                      iso3D.originY,
                      iso3D.scale
                    );
                    const aEnd = projectIso3D(
                      result.r.x + result.a.x * aScale * iso3D.axisLen * 0.45,
                      result.r.y + result.a.y * aScale * iso3D.axisLen * 0.45,
                      result.r.z + result.a.z * aScale * iso3D.axisLen * 0.45,
                      iso3D.originX,
                      iso3D.originY,
                      iso3D.scale
                    );
                    return (
                      <g>
                        <SvgVector prefix="pk-3d" x1={m.x} y1={m.y} x2={vEnd.x} y2={vEnd.y} color="blue" label="v" />
                        <SvgVector prefix="pk-3d" x1={m.x} y1={m.y} x2={aEnd.x} y2={aEnd.y} color="rose" label="a" />
                        <circle cx={m.x} cy={m.y} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={m.x - 14} y={m.y - 10} fontSize="11.5" fontWeight="800" fill="#0F172A">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 text-xs">
                  <div className="font-bold text-[#1D4ED8]">Направляющие косинусы скорости v</div>
                  <div className="mt-1.5 font-mono text-slate-700">
                    cos α = {fmtNum(result.vCosines.cosAlpha, 3)} ({fmtNum(result.vCosines.alphaDeg, 1)}°) ·
                    cos β = {fmtNum(result.vCosines.cosBeta, 3)} ({fmtNum(result.vCosines.betaDeg, 1)}°) ·
                    cos γ = {fmtNum(result.vCosines.cosGamma, 3)} ({fmtNum(result.vCosines.gammaDeg, 1)}°)
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 text-xs">
                  <div className="font-bold text-[#BE123C]">Направляющие косинусы ускорения a</div>
                  <div className="mt-1.5 font-mono text-slate-700">
                    cos α = {fmtNum(result.aCosines.cosAlpha, 3)} ({fmtNum(result.aCosines.alphaDeg, 1)}°) ·
                    cos β = {fmtNum(result.aCosines.cosBeta, 3)} ({fmtNum(result.aCosines.betaDeg, 1)}°) ·
                    cos γ = {fmtNum(result.aCosines.cosGamma, 3)} ({fmtNum(result.aCosines.gammaDeg, 1)}°)
                  </div>
                </div>
              </div>
            </>
          )}

          {result.ok && result.mode === 'natural' && (
            <>
              <SvgDiagramFrame
                title="Естественные оси (τ, n) на дуге кривой"
                subtitle={`Угол между полным ускорением a и касательной: θ = ${fmtNum(result.thetaDeg, 2)}°`}
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]">● v</span>
                    <span className="font-semibold text-[#B45309]"><MathText>● a_τ</MathText></span>
                    <span className="font-semibold text-[#065F46]"><MathText>● a_n</MathText></span>
                    <span className="font-semibold text-[#BE123C]">● a</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 220" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pk-nat" />
                  {/* Дуга траектории */}
                  <path d="M 80 120 A 260 260 0 0 1 480 120" fill="none" stroke="#334155" strokeWidth="2.5" />
                  {/* Точка M в верхней части дуги */}
                  {(() => {
                    const mx = 280;
                    const my = 46;
                    const maxA = Math.max(result.aMag, 1e-6);
                    const tauDir = result.aTauProj >= 0 ? 1 : -1;
                    const vDir = result.vSigned >= 0 ? 1 : -1;
                    const aTauPx = (Math.abs(result.aTauProj) / maxA) * 90 * tauDir;
                    const aNPx = (result.aN / maxA) * 90;
                    return (
                      <g>
                        {/* Пунктирная нормаль и касательная */}
                        <line x1={mx - 120} y1={my} x2={mx + 120} y2={my} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 4" />
                        <line x1={mx} y1={my} x2={mx} y2={my + 130} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 4" />
                        <text x={mx + 126} y={my + 3} fontSize="11" fontWeight="700" fill="#64748B">τ</text>
                        <text x={mx + 8} y={my + 132} fontSize="11" fontWeight="700" fill="#64748B">n (к C)</text>

                        {/* Прямоугольник разложения */}
                        <line x1={mx + aTauPx} y1={my} x2={mx + aTauPx} y2={my + aNPx} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 3" />
                        <line x1={mx} y1={my + aNPx} x2={mx + aTauPx} y2={my + aNPx} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 3" />

                        <SvgVector prefix="pk-nat" x1={mx} y1={my} x2={mx + vDir * 78} y2={my - 2} color="blue" label="v" />
                        <SvgVector prefix="pk-nat" x1={mx} y1={my} x2={mx + aTauPx} y2={my} color="amber" label="aτ" labelOffset={{ dy: -14 }} />
                        <SvgVector prefix="pk-nat" x1={mx} y1={my} x2={mx} y2={my + aNPx} color="emerald" label="an" labelOffset={{ dx: -16 }} />
                        <SvgVector prefix="pk-nat" x1={mx} y1={my} x2={mx + aTauPx} y2={my + aNPx} color="rose" label="a" strokeWidth={2.6} />

                        <circle cx={mx} cy={my} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={mx - 14} y={my - 14} fontSize="11.5" fontWeight="800" fill="#0F172A">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <SvgTimePlot
                  title="Дуговая координата s(t)"
                  unit="м"
                  color="#334155"
                  points={result.sPlot}
                  currentT={state.t}
                  currentY={result.s}
                />
                <SvgTimePlot
                  title="Скорость v_τ(t) = s′(t)"
                  unit="м/с"
                  color="#1D4ED8"
                  points={result.vPlot}
                  currentT={state.t}
                  currentY={result.vSigned}
                />
              </div>
              <SvgTimePlot
                title="Касательное ускорение a_τ(t) = s″(t)"
                unit="м/с²"
                color="#B45309"
                points={result.aTauPlot}
                currentT={state.t}
                currentY={result.aTauProj}
              />
            </>
          )}
        </div>
      </div>

      {/* Пошаговое решение */}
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
