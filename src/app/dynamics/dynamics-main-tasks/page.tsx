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
  DYNAMICS_MAIN_PRESETS,
  DynamicsMainMode,
  DynamicsMainState,
  InverseCase,
  PhasePoint,
  solveDynamicsMainTasks,
} from '@/core/dynamics/dynamicsMainTasks';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, SvgMathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'dynamics-main-tasks')!;
const sectionMeta = getSectionMeta('dynamics');

const MODE_TABS: Array<{ id: DynamicsMainMode; label: string }> = [
  { id: 'direct_coord', label: '1-я задача (координатная)' },
  { id: 'direct_natural', label: '1-я задача (естественная)' },
  { id: 'inverse_1d', label: '2-я задача (4 случая)' },
];

const INVERSE_CASES: Array<{ id: InverseCase; label: string; hint: string }> = [
  { id: 'const', label: 'Rₓ = const', hint: 'Постоянная сила' },
  { id: 'f_t', label: 'Rₓ = P(t)', hint: 'Зависит от времени t' },
  { id: 'f_x', label: 'Rₓ = P(x)', hint: 'Зависит от координаты x' },
  { id: 'f_v', label: 'Rₓ = P(v)', hint: 'Зависит от скорости v' },
];

const PhasePortraitSvg: React.FC<{
  points: PhasePoint[];
  curX: number;
  curV: number;
  title?: string;
}> = ({ points, curX, curV, title = 'Фазовый портрет v(x)' }) => {
  const width = 560;
  const height = 220;
  const padL = 56;
  const padR = 24;
  const padT = 28;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const valid = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.v));
  const xs = valid.map((p) => p.x);
  const vs = valid.map((p) => p.v);
  if (Number.isFinite(curX)) xs.push(curX);
  if (Number.isFinite(curV)) vs.push(curV);

  let xMin = xs.length ? Math.min(...xs) : -1;
  let xMax = xs.length ? Math.max(...xs) : 1;
  let vMin = vs.length ? Math.min(...vs) : -1;
  let vMax = vs.length ? Math.max(...vs) : 1;
  if (Math.abs(xMax - xMin) < 1e-6) { xMin -= 1; xMax += 1; }
  if (Math.abs(vMax - vMin) < 1e-6) { vMin -= 1; vMax += 1; }
  const xPad = (xMax - xMin) * 0.14;
  const vPad = (vMax - vMin) * 0.14;
  xMin -= xPad; xMax += xPad; vMin -= vPad; vMax += vPad;

  const toX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (v: number) => padT + (1 - (v - vMin) / (vMax - vMin)) * plotH;

  const d = valid
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(2)} ${toY(p.v).toFixed(2)}`)
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-lg border border-slate-100 bg-slate-50/70">
      <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#CBD5E1" strokeWidth="1" />
      {xMin <= 0 && xMax >= 0 && (
        <line x1={toX(0)} y1={padT} x2={toX(0)} y2={height - padB} stroke="#94A3B8" strokeWidth="1.2" />
      )}
      {vMin <= 0 && vMax >= 0 && (
        <line x1={padL} y1={toY(0)} x2={width - padR} y2={toY(0)} stroke="#94A3B8" strokeWidth="1.2" />
      )}
      {d && <path d={d} fill="none" stroke="#B45309" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />}
      {valid.length > 0 && (
        <circle cx={toX(valid[0].x)} cy={toY(valid[0].v)} r="4" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
      )}
      {Number.isFinite(curX) && Number.isFinite(curV) && (
        <circle cx={toX(curX)} cy={toY(curV)} r="5" fill="#BE123C" stroke="#FFFFFF" strokeWidth="2" />
      )}
      <text x={padL} y={16} fontSize="11.5" fontWeight="700" fill="#1E293B">
        <SvgMathText>{title}</SvgMathText>
      </text>
      <text x={padL - 8} y={padT + 4} fontSize="10" fill="#64748B" textAnchor="end" className="font-mono">
        {fmtNum(vMax, 2)}
      </text>
      <text x={padL - 8} y={height - padB} fontSize="10" fill="#64748B" textAnchor="end" className="font-mono">
        {fmtNum(vMin, 2)}
      </text>
      <text x={padL} y={height - 14} fontSize="10" fill="#64748B" className="font-mono">
        {fmtNum(xMin, 2)}
      </text>
      <text x={width - padR} y={height - 14} fontSize="10" fill="#64748B" textAnchor="end" className="font-mono">
        {fmtNum(xMax, 2)}
      </text>
      <text x={width / 2} y={height - 4} fontSize="10" fontWeight="600" fill="#475569" textAnchor="middle">
        x (м)
      </text>
      <text x={14} y={height / 2} fontSize="10" fontWeight="600" fill="#475569" textAnchor="middle" transform={`rotate(-90 14 ${height / 2})`}>
        v (м/с)
      </text>
    </svg>
  );
};

export default function DynamicsMainTasksPage() {
  const scheme = useScheme<DynamicsMainState>(
    'dynamics-main-tasks',
    () => structuredClone(DYNAMICS_MAIN_PRESETS[0].value),
    DYNAMICS_MAIN_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(DYNAMICS_MAIN_PRESETS, state);

  const result = useMemo(() => solveDynamicsMainTasks(state), [state]);

  const setField = <K extends keyof DynamicsMainState>(key: K, val: DynamicsMainState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  const trajVp = useMemo(() => {
    if (!result.ok || result.mode !== 'direct_coord' || result.is3D) return null;
    const valid = result.trajectory.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    const xs = valid.map((p) => p.x).concat(result.r.x, 0);
    const ys = valid.map((p) => p.y).concat(result.r.y, 0);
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

  const iso3D = useMemo(() => {
    if (!result.ok || result.mode !== 'direct_coord' || !result.is3D) return null;
    const valid = result.trajectory.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
    const all = valid.concat(result.r, { x: 0, y: 0, z: 0 });
    const maxExtent = Math.max(1, ...all.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))));
    return { originX: 280, originY: 255, scale: 115 / maxExtent, axisLen: maxExtent * 1.15 };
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
      theoryHref="/theory#dyn-2"
    >
      <PresetBar
        presets={DYNAMICS_MAIN_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Переключатель режимов */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
        {MODE_TABS.map((tab) => {
          const active = state.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setField('mode', tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#B45309] text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            ><MathText>
              {tab.label}
            </MathText></button>
          );
        })}
      </div>

      {/* Панель ввода */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Масса m (кг)</span>
            <NumberInput
              type="number"
              step="0.5"
              min="0.01"
              value={state.m}
              onChange={(e) => setField('m', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>

          {state.mode === 'direct_coord' && (
            <>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">x(t) (м)</span>
                <input
                  type="text"
                  value={state.xExpr}
                  onChange={(e) => setField('xExpr', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">y(t) (м)</span>
                <input
                  type="text"
                  value={state.yExpr}
                  onChange={(e) => setField('yExpr', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">z(t) (м)</span>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={state.is3D}
                      onChange={(e) => setField('is3D', e.target.checked)}
                    />
                    3D
                  </label>
                </div>
                <input
                  type="text"
                  disabled={!state.is3D}
                  value={state.zExpr}
                  onChange={(e) => setField('zExpr', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#B45309] focus:outline-none"
                />
              </div>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Момент t (с)</span>
                <NumberInput
                  type="number"
                  step="0.1"
                  value={state.t}
                  onChange={(e) => setField('t', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Интервал от t_min (с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMin}
                  onChange={(e) => setField('tMin', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>до t_max (с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMax}
                  onChange={(e) => setField('tMax', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
            </>
          )}

          {state.mode === 'direct_natural' && (
            <>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-bold text-slate-700">Дуговая координата s(t) (м)</span>
                <input
                  type="text"
                  value={state.sExpr}
                  onChange={(e) => setField('sExpr', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Радиус кривизны ρ (м)</span>
                <input
                  type="text"
                  value={state.rhoExpr}
                  onChange={(e) => setField('rhoExpr', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Момент t (с)</span>
                <NumberInput
                  type="number"
                  step="0.1"
                  value={state.t}
                  onChange={(e) => setField('t', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>t_min (с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMin}
                  onChange={(e) => setField('tMin', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>t_max (с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.tMax}
                  onChange={(e) => setField('tMax', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
            </>
          )}

          {state.mode === 'inverse_1d' && (
            <>
              <div className="space-y-1 text-xs lg:col-span-3">
                <span className="font-bold text-slate-700">Частный случай интегрирования ОДУ</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {INVERSE_CASES.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => {
                        setField('inverseCase', ic.id);
                        if (ic.id === 'f_t') setState((p) => ({ ...p, inverseCase: ic.id, forceExpr: '12*cos(2*t)' }));
                        if (ic.id === 'f_x') setState((p) => ({ ...p, inverseCase: ic.id, forceExpr: '-16*x', x0: p.x0 === 0 ? 1 : p.x0 }));
                        if (ic.id === 'f_v') setState((p) => ({ ...p, inverseCase: ic.id, forceExpr: '-2*v', v0: p.v0 === 0 ? 10 : p.v0 }));
                      }}
                      className={`rounded-lg border px-2.5 py-2 text-left transition ${
                        state.inverseCase === ic.id
                          ? 'border-[#B45309] bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold"><MathText>{ic.label}</MathText></div>
                      <div className="text-[10px] text-slate-500"><MathText>{ic.hint}</MathText></div>
                    </button>
                  ))}
                </div>
              </div>

              {state.inverseCase === 'const' ? (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700">Постоянная сила Rₓ (Н)</span>
                  <NumberInput
                    type="number"
                    step="1"
                    value={state.forceConst}
                    onChange={(e) => setField('forceConst', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </label>
              ) : (
                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-bold text-slate-700">
                    Закон силы Rₓ ({state.inverseCase === 'f_t' ? 'переменная t' : state.inverseCase === 'f_x' ? 'переменная x' : 'переменная v'}) (Н)
                  </span>
                  <input
                    type="text"
                    value={state.forceExpr}
                    onChange={(e) => setField('forceExpr', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </label>
              )}

              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Нач. координата x₀ (м)</span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.x0}
                  onChange={(e) => setField('x0', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Нач. скорость v₀ (м/с)</span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.v0}
                  onChange={(e) => setField('v0', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Интервал [0; t_end] (с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  min="0.2"
                  value={state.tEnd}
                  onChange={(e) => setField('tEnd', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Расчётный момент t* (с)</span>
                <NumberInput
                  type="number"
                  step="0.1"
                  min="0"
                  max={state.tEnd}
                  value={state.tQuery}
                  onChange={(e) => setField('tQuery', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
            </>
          )}
        </div>
      </div>

      {!result.ok && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {/* Результаты: Прямая координатная */}
      {result.ok && result.mode === 'direct_coord' && (
        <>
          <MetricGrid>
            <MetricCard
              label="Сила R"
              value={fmtNum(result.forceMag, 3)}
              unit="Н"
              hint={`(${fmtNum(result.force.x, 2)}; ${fmtNum(result.force.y, 2)}${result.is3D ? `; ${fmtNum(result.force.z, 2)}` : ''})`}
              accent="amber"
            />
            <MetricCard label="R_τ (касательная)" value={fmtNum(result.fTau, 3)} unit="Н" hint={`a_τ = ${fmtNum(result.aTau, 3)} м/с²`} accent="blue" />
            <MetricCard label="R_n (нормальная)" value={fmtNum(result.fN, 3)} unit="Н" hint={`a_n = ${fmtNum(result.aN, 3)} м/с²`} accent="rose" />
            <MetricCard
              label="Радиус кривизны ρ"
              value={result.rho !== null ? fmtNum(result.rho, 3) : '∞'}
              unit={result.rho !== null ? 'м' : undefined}
              hint={`v = ${fmtNum(result.vMag, 3)} м/с`}
              accent="emerald"
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SvgDiagramFrame
              title={result.is3D ? 'Пространственная траектория и сила R (3D)' : 'Траектория точки, скорость v и сила R'}
              subtitle={`Момент времени t = ${fmtNum(state.t, 2)} с`}
              legend={
                <>
                  <span className="font-bold text-[#1D4ED8]">— v</span>
                  <span className="font-bold text-[#B45309]">— R = ma</span>
                  <span className="font-bold text-[#BE123C]"><MathText>— R_n</MathText></span>
                </>
              }
            >
              {!result.is3D && trajVp ? (
                <svg viewBox="0 0 560 340" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                  <SvgArrowDefs prefix="dyn-main-2d" />
                  {/* Оси */}
                  <line x1={20} y1={trajVp.toSvgY(0)} x2={540} y2={trajVp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1={trajVp.toSvgX(0)} y1={16} x2={trajVp.toSvgX(0)} y2={324} stroke="#CBD5E1" strokeWidth="1.2" />
                  {/* Траектория */}
                  <path
                    d={result.trajectory
                      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
                      .map((p, i) => {
                        const s = trajVp.toSvg(p.x, p.y);
                        return `${i === 0 ? 'M' : 'L'} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                  />
                  {(() => {
                    const mPt = trajVp.toSvg(result.r.x, result.r.y);
                    const vVec = scaleVec(result.v.x, result.v.y, 70, Math.max(result.vMag, 1e-6));
                    const fVec = scaleVec(result.force.x, result.force.y, 85, Math.max(result.forceMag, 1e-6));
                    const fnVec = scaleVec(result.fNVec.x, result.fNVec.y, 85, Math.max(result.forceMag, 1e-6));
                    const ftVec = scaleVec(result.fTauVec.x, result.fTauVec.y, 85, Math.max(result.forceMag, 1e-6));
                    return (
                      <>
                        <SvgVector prefix="dyn-main-2d" x1={mPt.x} y1={mPt.y} x2={mPt.x + vVec.dx} y2={mPt.y + vVec.dy} color="blue" label="v" />
                        <SvgVector prefix="dyn-main-2d" x1={mPt.x} y1={mPt.y} x2={mPt.x + ftVec.dx} y2={mPt.y + ftVec.dy} color="emerald" strokeWidth={1.8} dashed label="Rτ" />
                        <SvgVector prefix="dyn-main-2d" x1={mPt.x} y1={mPt.y} x2={mPt.x + fnVec.dx} y2={mPt.y + fnVec.dy} color="rose" strokeWidth={1.8} dashed label="Rn" />
                        <SvgVector prefix="dyn-main-2d" x1={mPt.x} y1={mPt.y} x2={mPt.x + fVec.dx} y2={mPt.y + fVec.dy} color="amber" strokeWidth={2.8} label="R" />
                        <circle cx={mPt.x} cy={mPt.y} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={mPt.x + 10} y={mPt.y - 10} fontSize="12" fontWeight="800" fill="#0F172A">
                          M
                        </text>
                      </>
                    );
                  })()}
                </svg>
              ) : iso3D ? (
                <svg viewBox="0 0 560 340" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                  <SvgArrowDefs prefix="dyn-main-3d" />
                  <SvgIsometricAxes
                    prefix="dyn-main-3d"
                    originX={iso3D.originX}
                    originY={iso3D.originY}
                    axisLen={iso3D.axisLen}
                    scale={iso3D.scale}
                  />
                  <path
                    d={result.trajectory
                      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z))
                      .map((p, i) => {
                        const s = projectIso3D(p.x, p.y, p.z, iso3D.originX, iso3D.originY, iso3D.scale);
                        return `${i === 0 ? 'M' : 'L'} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="2"
                  />
                  {(() => {
                    const mPt = projectIso3D(result.r.x, result.r.y, result.r.z, iso3D.originX, iso3D.originY, iso3D.scale);
                    const fScale = 65 / Math.max(result.forceMag, 1e-6);
                    const fEnd = projectIso3D(
                      result.r.x + (result.force.x * fScale) / iso3D.scale,
                      result.r.y + (result.force.y * fScale) / iso3D.scale,
                      result.r.z + (result.force.z * fScale) / iso3D.scale,
                      iso3D.originX,
                      iso3D.originY,
                      iso3D.scale
                    );
                    const vScale = 55 / Math.max(result.vMag, 1e-6);
                    const vEnd = projectIso3D(
                      result.r.x + (result.v.x * vScale) / iso3D.scale,
                      result.r.y + (result.v.y * vScale) / iso3D.scale,
                      result.r.z + (result.v.z * vScale) / iso3D.scale,
                      iso3D.originX,
                      iso3D.originY,
                      iso3D.scale
                    );
                    return (
                      <>
                        <SvgVector prefix="dyn-main-3d" x1={mPt.x} y1={mPt.y} x2={vEnd.x} y2={vEnd.y} color="blue" label="v" />
                        <SvgVector prefix="dyn-main-3d" x1={mPt.x} y1={mPt.y} x2={fEnd.x} y2={fEnd.y} color="amber" strokeWidth={2.8} label="R" />
                        <circle cx={mPt.x} cy={mPt.y} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                      </>
                    );
                  })()}
                </svg>
              ) : null}
            </SvgDiagramFrame>

            <SvgDiagramFrame title="Графики модуля силы R(t) и скорости v(t)">
              <div className="space-y-3">
                <SvgTimePlot title="Модуль силы R(t)" unit="Н" color="#B45309" points={result.forcePlot} currentT={state.t} currentY={result.forceMag} />
                <SvgTimePlot title="Модуль скорости v(t)" unit="м/с" color="#1D4ED8" points={result.speedPlot} currentT={state.t} currentY={result.vMag} />
              </div>
            </SvgDiagramFrame>
          </div>
        </>
      )}

      {/* Результаты: Прямая естественная */}
      {result.ok && result.mode === 'direct_natural' && (
        <>
          <MetricGrid>
            <MetricCard label="Полная сила R" value={fmtNum(result.forceMag, 3)} unit="Н" hint={`θ = ${fmtNum(result.thetaDeg, 1)}° к оси τ`} accent="amber" />
            <MetricCard label="Касательная R_τ" value={fmtNum(result.fTauProj, 3)} unit="Н" hint={`a_τ = ${fmtNum(result.aTauProj, 3)} м/с²`} accent="blue" />
            <MetricCard label="Нормальная R_n" value={fmtNum(result.fN, 3)} unit="Н" hint={`a_n = ${fmtNum(result.aN, 3)} м/с²`} accent="rose" />
            <MetricCard label="Скорость v" value={fmtNum(result.vSigned, 3)} unit="м/с" hint={`s = ${fmtNum(result.s, 3)} м, ρ = ${fmtNum(result.rho, 2)} м`} accent="emerald" />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SvgDiagramFrame title="Естественный трёхгранник (τ, n) и разложение силы R">
              <svg viewBox="0 0 560 280" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                <SvgArrowDefs prefix="dyn-nat" />
                <path d="M 60 215 Q 280 55 500 215" fill="none" stroke="#64748B" strokeWidth="2.5" strokeDasharray="6 4" />
                <line x1={120} y1={135} x2={440} y2={135} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 3" />
                <line x1={280} y1={135} x2={280} y2={260} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 3" />
                <text x={448} y={135} fontSize="12" fontWeight="700" fill="#475569" dominantBaseline="central">τ</text>
                <text x={280} y={272} fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">n</text>
                {(() => {
                  const maxF = Math.max(result.forceMag, 1e-6);
                  const ftDx = (result.fTauProj / maxF) * 105;
                  const fnDy = (result.fN / maxF) * 105;
                  return (
                    <>
                      <line x1={280 + ftDx} y1={135} x2={280 + ftDx} y2={135 + fnDy} stroke="#94A3B8" strokeDasharray="3 3" />
                      <line x1={280} y1={135 + fnDy} x2={280 + ftDx} y2={135 + fnDy} stroke="#94A3B8" strokeDasharray="3 3" />
                      <SvgVector prefix="dyn-nat" x1={280} y1={135} x2={280 + ftDx} y2={135} color="blue" label={`Rτ=${fmtNum(result.fTauProj, 1)}`} />
                      <SvgVector prefix="dyn-nat" x1={280} y1={135} x2={280} y2={135 + fnDy} color="rose" label={`Rn=${fmtNum(result.fN, 1)}`} labelOffset={{ dx: 42, dy: 0 }} />
                      <SvgVector prefix="dyn-nat" x1={280} y1={135} x2={280 + ftDx} y2={135 + fnDy} color="amber" strokeWidth={2.8} label={`R=${fmtNum(result.forceMag, 1)}`} />
                      <circle cx={280} cy={135} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                    </>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>

            <SvgDiagramFrame title="Графики проекций силы R_τ(t) и R_n(t)">
              <div className="space-y-3">
                <SvgTimePlot title="R_τ(t)" unit="Н" color="#1D4ED8" points={result.fTauPlot} currentT={state.t} currentY={result.fTauProj} />
                <SvgTimePlot title="R_n(t)" unit="Н" color="#BE123C" points={result.fNPlot} currentT={state.t} currentY={result.fN} />
              </div>
            </SvgDiagramFrame>
          </div>
        </>
      )}

      {/* Результаты: Обратная задача */}
      {result.ok && result.mode === 'inverse_1d' && (
        <>
          <MetricGrid>
            <MetricCard label={`x(${fmtNum(result.tQuery, 2)} с)`} value={fmtNum(result.xAtT, 3)} unit="м" hint={`в конце: ${fmtNum(result.xEnd, 3)} м`} accent="blue" />
            <MetricCard label={`v(${fmtNum(result.tQuery, 2)} с)`} value={fmtNum(result.vAtT, 3)} unit="м/с" hint={result.stopTime !== null ? `остановка: ${fmtNum(result.stopTime, 2)} с` : `в конце: ${fmtNum(result.vEnd, 2)} м/с`} accent="emerald" />
            <MetricCard label={`a(${fmtNum(result.tQuery, 2)} с)`} value={fmtNum(result.aAtT, 3)} unit="м/с²" hint={`Rₓ = ${fmtNum(result.fAtT, 2)} Н`} accent="amber" />
            <MetricCard
              label="Проверка точности"
              value={result.verificationDiff !== null ? fmtNum(result.verificationDiff, 4) : 'RK4'}
              hint={result.verificationLabel ?? 'Численное интегрирование'}
              accent="indigo"
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SvgDiagramFrame title="Графики x(t) и v(t)">
              <div className="space-y-3">
                <SvgTimePlot title="Координата x(t)" unit="м" color="#1D4ED8" points={result.xPlot} currentT={result.tQuery} currentY={result.xAtT} />
                <SvgTimePlot
                  title="Скорость v(t)"
                  unit="м/с"
                  color="#065F46"
                  points={result.vPlot}
                  currentT={result.tQuery}
                  currentY={result.vAtT}
                  markers={result.stopTime !== null ? [{ t: result.stopTime, label: 'v=0' }] : []}
                />
              </div>
            </SvgDiagramFrame>

            <SvgDiagramFrame title="Сила Rₓ(t) и фазовый портрет v(x)">
              <div className="space-y-3">
                <SvgTimePlot title="Сила Rₓ(t)" unit="Н" color="#B45309" points={result.fPlot} currentT={result.tQuery} currentY={result.fAtT} />
                <PhasePortraitSvg points={result.phasePlot} curX={result.xAtT} curV={result.vAtT} />
              </div>
            </SvgDiagramFrame>
          </div>
        </>
      )}

      {/* Пошаговое решение */}
      {result.ok && (
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">Пошаговый академический расчёт</h2>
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
