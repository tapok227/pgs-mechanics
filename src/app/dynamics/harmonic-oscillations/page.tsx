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
import { SvgArrowDefs, SvgVector } from '@/components/statics/SvgHelpers';
import { SvgTimePlot } from '@/components/kinematics/KinematicsCharts';
import {
  HARMONIC_OSC_PRESETS,
  HarmonicOscState,
  solveHarmonicOscillations,
} from '@/core/dynamics/harmonicOscillations';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, SvgMathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'harmonic-oscillations')!;
const sectionMeta = getSectionMeta('dynamics');

function buildCoilPathHorizontal(x1: number, x2: number, y: number, coils = 8, amp = 11): string {
  const lead = 14;
  const start = x1 + lead;
  const end = x2 - lead;
  const span = Math.max(end - start, 10);
  const parts = [`M ${x1} ${y}`, `L ${start} ${y}`];
  for (let i = 0; i < coils; i++) {
    const t1 = start + ((i + 0.25) / coils) * span;
    const t2 = start + ((i + 0.75) / coils) * span;
    parts.push(`L ${t1.toFixed(1)} ${(y - amp).toFixed(1)}`);
    parts.push(`L ${t2.toFixed(1)} ${(y + amp).toFixed(1)}`);
  }
  parts.push(`L ${end} ${y}`, `L ${x2} ${y}`);
  return parts.join(' ');
}

function buildCoilPathVertical(y1: number, y2: number, x: number, coils = 8, amp = 11): string {
  const lead = 14;
  const start = y1 + lead;
  const end = y2 - lead;
  const span = Math.max(end - start, 10);
  const parts = [`M ${x} ${y1}`, `L ${x} ${start}`];
  for (let i = 0; i < coils; i++) {
    const t1 = start + ((i + 0.25) / coils) * span;
    const t2 = start + ((i + 0.75) / coils) * span;
    parts.push(`L ${(x - amp).toFixed(1)} ${t1.toFixed(1)}`);
    parts.push(`L ${(x + amp).toFixed(1)} ${t2.toFixed(1)}`);
  }
  parts.push(`L ${x} ${end}`, `L ${x} ${y2}`);
  return parts.join(' ');
}

export default function HarmonicOscillationsPage() {
  const scheme = useScheme<HarmonicOscState>(
    'harmonic-oscillations',
    () => structuredClone(HARMONIC_OSC_PRESETS[0].value),
    HARMONIC_OSC_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(HARMONIC_OSC_PRESETS, state);

  const result = useMemo(() => solveHarmonicOscillations(state), [state]);

  const setField = <K extends keyof HarmonicOscState>(key: K, val: HarmonicOscState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-3"
    >
      <PresetBar
        presets={HARMONIC_OSC_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Параметры */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setField('orientation', 'horizontal')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              state.orientation === 'horizontal'
                ? 'bg-[#B45309] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Горизонтальная пружина
          </button>
          <button
            type="button"
            onClick={() => setField('orientation', 'vertical')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              state.orientation === 'vertical'
                ? 'bg-[#B45309] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          ><MathText>
            Вертикальный подвес (λ_ст = mg/c)
          </MathText></button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Масса m (кг)</span>
            <NumberInput
              type="number"
              step="0.5"
              min="0.05"
              value={state.m}
              onChange={(e) => setField('m', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Жёсткость c (Н/м)</span>
            <NumberInput
              type="number"
              step="5"
              min="0.1"
              value={state.c}
              onChange={(e) => setField('c', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Нач. смещение x₀ (м)</span>
            <NumberInput
              type="number"
              step="0.01"
              value={state.x0}
              onChange={(e) => setField('x0', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Нач. скорость v₀ (м/с)</span>
            <NumberInput
              type="number"
              step="0.1"
              value={state.v0}
              onChange={(e) => setField('v0', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Периодов на графике</span>
            <NumberInput
              type="number"
              step="0.5"
              min="1"
              max="8"
              value={state.periodsShown}
              onChange={(e) => setField('periodsShown', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold text-slate-700">Момент t (с)</span>
            <NumberInput
              type="number"
              step="0.05"
              min="0"
              value={state.t}
              onChange={(e) => setField('t', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>
        </div>

        {result.ok && (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2">
            <span className="shrink-0 text-xs font-bold text-amber-900">Слайдер времени t:</span>
            <input
              type="range"
              min={0}
              max={result.tMaxPlot}
              step={result.tMaxPlot / 200}
              value={result.tClamped}
              onChange={(e) => setField('t', Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-[#B45309]"
            />
            <span className="w-16 text-right font-mono text-xs font-bold text-slate-800">
              {fmtNum(result.tClamped, 3)} с
            </span>
          </div>
        )}
      </div>

      {!result.ok && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {result.ok && (
        <>
          <MetricGrid>
            <MetricCard label="Частота k" value={fmtNum(result.k, 3)} unit="рад/с" hint={`ν = ${fmtNum(result.freqHz, 3)} Гц`} accent="amber" />
            <MetricCard label="Период T" value={fmtNum(result.T, 4)} unit="с" hint={`2π√(m/c)`} accent="blue" />
            <MetricCard label="Амплитуда A" value={fmtNum(result.A, 4)} unit="м" hint={`v_max = ${fmtNum(result.vMax, 3)} м/с`} accent="emerald" />
            <MetricCard label="Нач. фаза β" value={fmtNum(result.betaDeg, 1)} unit="°" hint={`${fmtNum(result.betaRad, 3)} рад (A·sin)`} accent="indigo" />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* SVG схема пружинного маятника */}
            <SvgDiagramFrame
              title="Расчётная схема пружинного осциллятора"
              subtitle={`Положение при t = ${fmtNum(result.tClamped, 3)} с (x = ${fmtNum(result.xAtT, 4)} м)`}
              legend={
                <>
                  <span className="font-bold text-[#1D4ED8]">— v</span>
                  <span className="font-bold text-[#BE123C]"><MathText>— F_упр = −cx</MathText></span>
                </>
              }
            >
              {state.orientation === 'horizontal' ? (
                <svg viewBox="0 0 560 220" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                  <SvgArrowDefs prefix="osc-h" />
                  {/* Пол и стена */}
                  <line x1={50} y1={142} x2={520} y2={142} stroke="#0F172A" strokeWidth="2.5" />
                  <line x1={50} y1={60} x2={50} y2={142} stroke="#0F172A" strokeWidth="3.5" />
                  {[66, 80, 94, 108, 122, 136].map((y) => (
                    <line key={y} x1={50} y1={y} x2={38} y2={y + 8} stroke="#64748B" strokeWidth="1.4" />
                  ))}
                  {/* Равновесие O */}
                  <line x1={290} y1={45} x2={290} y2={175} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 3" />
                  <text x={290} y={190} fontSize="11" fontWeight="700" fill="#475569" textAnchor="middle">
                    O (x = 0)
                  </text>
                  {/* Границы ±A */}
                  <line x1={180} y1={62} x2={180} y2={142} stroke="#CBD5E1" strokeDasharray="3 3" />
                  <line x1={400} y1={62} x2={400} y2={142} stroke="#CBD5E1" strokeDasharray="3 3" />
                  <text x={180} y={54} fontSize="10" fill="#64748B" textAnchor="middle">−A</text>
                  <text x={400} y={54} fontSize="10" fill="#64748B" textAnchor="middle">+A</text>
                  {(() => {
                    const normX = result.A > 1e-9 ? result.xAtT / result.A : 0;
                    const blockCx = 290 + normX * 110;
                    const blockW = 60;
                    const blockH = 44;
                    const vLen = result.vMax > 1e-9 ? (result.vAtT / result.vMax) * 65 : 0;
                    const fLen = result.A > 1e-9 ? (-result.xAtT / result.A) * 65 : 0;
                    return (
                      <>
                        <path
                          d={buildCoilPathHorizontal(50, blockCx - blockW / 2, 118, 9, 11)}
                          fill="none"
                          stroke="#334155"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                        <rect
                          x={blockCx - blockW / 2}
                          y={142 - blockH}
                          width={blockW}
                          height={blockH}
                          rx="6"
                          fill="#FEF3C7"
                          stroke="#B45309"
                          strokeWidth="2.2"
                        />
                        <text x={blockCx} y={121} fontSize="12" fontWeight="800" fill="#78350F" textAnchor="middle" dominantBaseline="central">
                          m
                        </text>
                        <SvgVector prefix="osc-h" x1={blockCx} y1={84} x2={blockCx + vLen} y2={84} color="blue" label="v" />
                        <SvgVector prefix="osc-h" x1={blockCx} y1={160} x2={blockCx + fLen} y2={160} color="rose" label="Fупр" />
                      </>
                    );
                  })()}
                </svg>
              ) : (
                <svg viewBox="0 0 560 250" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                  <SvgArrowDefs prefix="osc-v" />
                  {/* Потолок */}
                  <line x1={180} y1={22} x2={380} y2={22} stroke="#0F172A" strokeWidth="3.5" />
                  {[190, 215, 240, 265, 290, 315, 340, 365].map((x) => (
                    <line key={x} x1={x} y1={22} x2={x + 8} y2={12} stroke="#64748B" strokeWidth="1.4" />
                  ))}
                  {/* Ось равновесия O */}
                  <line x1={150} y1={140} x2={410} y2={140} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 3" />
                  <text x={144} y={140} fontSize="11" fontWeight="700" fill="#475569" textAnchor="end" dominantBaseline="central"><SvgMathText>
                    O (λ_ст={fmtNum(result.lambdaSt, 3)}м)
                  </SvgMathText></text>
                  {(() => {
                    const normX = result.A > 1e-9 ? result.xAtT / result.A : 0;
                    const blockCy = 140 + normX * 52;
                    const fLen = result.A > 1e-9 ? (-result.xAtT / result.A) * 48 : 0;
                    const vLen = result.vMax > 1e-9 ? (result.vAtT / result.vMax) * 48 : 0;
                    return (
                      <>
                        <path
                          d={buildCoilPathVertical(22, blockCy - 22, 280, 9, 12)}
                          fill="none"
                          stroke="#334155"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                        <rect x={248} y={blockCy - 22} width={64} height={44} rx="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.2" />
                        <text x={280} y={blockCy} fontSize="12" fontWeight="800" fill="#78350F" textAnchor="middle" dominantBaseline="central">
                          m
                        </text>
                        <SvgVector prefix="osc-v" x1={334} y1={blockCy} x2={334} y2={blockCy + vLen} color="blue" label="v" />
                        <SvgVector prefix="osc-v" x1={226} y1={blockCy} x2={226} y2={blockCy + fLen} color="rose" label="Fупр" />
                      </>
                    );
                  })()}
                </svg>
              )}

              {/* Анализ влияния m и c + энергии */}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <div className="font-bold text-slate-700">Влияние массы m и жёсткости c:</div>
                  <div className="mt-1 space-y-0.5 text-slate-600">
                    <div>При 2m: T = <strong className="font-mono">{fmtNum(result.T_doubleM, 3)} с</strong> (×√2)</div>
                    <div>При 2c: T = <strong className="font-mono">{fmtNum(result.T_doubleC, 3)} с</strong> (÷√2)</div>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>Баланс энергии</span>
                    <span className="font-mono">E = {fmtNum(result.totalE, 3)} Дж</span>
                  </div>
                  <div className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="bg-blue-600 transition-all"
                      style={{ width: `${result.totalE > 1e-12 ? (result.kineticE / result.totalE) * 100 : 0}%` }}
                    />
                    <div
                      className="bg-amber-600 transition-all"
                      style={{ width: `${result.totalE > 1e-12 ? (result.potentialE / result.totalE) * 100 : 0}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-slate-600">
                    <span><MathText>E_k: {fmtNum(result.kineticE, 3)} Дж</MathText></span>
                    <span>Π: {fmtNum(result.potentialE, 3)} Дж</span>
                  </div>
                </div>
              </div>
            </SvgDiagramFrame>

            {/* Графики колебаний */}
            <SvgDiagramFrame title="Графики x(t) и v(t)">
              <div className="space-y-3">
                <SvgTimePlot
                  title="Смещение x(t)"
                  unit="м"
                  color="#B45309"
                  points={result.xPlot}
                  currentT={result.tClamped}
                  currentY={result.xAtT}
                  markers={[{ t: result.T, label: 'T' }, { t: 2 * result.T, label: '2T' }]}
                />
                <SvgTimePlot
                  title="Скорость v(t)"
                  unit="м/с"
                  color="#1D4ED8"
                  points={result.vPlot}
                  currentT={result.tClamped}
                  currentY={result.vAtT}
                />
              </div>
            </SvgDiagramFrame>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">Пошаговый вывод через ОДУ</h2>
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
