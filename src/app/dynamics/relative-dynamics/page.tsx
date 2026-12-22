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
import { SvgRotationArc } from '@/components/kinematics/KinematicsCharts';
import { KatexFormula } from '@/components/ui/KatexFormula';
import {
  RELATIVE_CASES,
  RELATIVE_PRESETS,
  RelativeDynamicsState,
  solveRelativeDynamics,
} from '@/core/dynamics/relativeDynamics';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'relative-dynamics')!;
const sectionMeta = getSectionMeta('dynamics');

export default function RelativeDynamicsPage() {
  const scheme = useScheme<RelativeDynamicsState>(
    'relative-dynamics',
    () => structuredClone(RELATIVE_PRESETS[1].value),
    RELATIVE_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(RELATIVE_PRESETS, state);

  const result = useMemo(() => solveRelativeDynamics(state), [state]);

  const setField = <K extends keyof RelativeDynamicsState>(key: K, val: RelativeDynamicsState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  const isRotCase =
    state.caseId === 'rot-uniform-rest' ||
    state.caseId === 'rot-nonuniform-rest' ||
    state.caseId === 'rot-moving';

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-4"
    >
      <PresetBar
        presets={RELATIVE_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      {/* Переключатель 6 частных случаев */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          6 частных случаев переносного движения (§4, с. 92–95):
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {RELATIVE_CASES.map((c) => {
            const active = state.caseId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setField('caseId', c.id)}
                className={`rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? 'border-[#B45309] bg-amber-50 text-amber-950 shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold"><MathText>{c.shortLabel}</MathText></div>
                <div className="mt-0.5 text-[10px] text-slate-500"><MathText>{c.condition}</MathText></div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Параметры */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setField('mode', 'equilibrium')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                state.mode === 'equilibrium'
                  ? 'bg-[#B45309] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Режим относительного равновесия
            </button>
            <button
              type="button"
              onClick={() => setField('mode', 'motion')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                state.mode === 'motion'
                  ? 'bg-[#B45309] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Режим относительного движения
            </button>
          </div>

          {result.ok && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
              <KatexFormula math={result.caseMeta.equationLatex} inline />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
            <span className="font-bold text-slate-700">g (м/с²)</span>
            <NumberInput
              type="number"
              step="0.01"
              value={state.g}
              onChange={(e) => setField('g', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
            />
          </label>

          {state.caseId === 'rect-accel' && (
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700"><MathText>Ускорение a_e (м/с²)</MathText></span>
              <NumberInput
                type="number"
                step="0.5"
                value={state.aE}
                onChange={(e) => setField('aE', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
              />
            </label>
          )}

          {state.caseId === 'curv-transl' && (
            <>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Скорость v_e (м/с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.vE}
                  onChange={(e) => setField('vE', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Радиус ρ_e (м)</MathText></span>
                <NumberInput
                  type="number"
                  step="1"
                  min="0.1"
                  value={state.rhoE}
                  onChange={(e) => setField('rhoE', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Касат. ускор. a_e^τ (м/с²)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.aETau}
                  onChange={(e) => setField('aETau', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
            </>
          )}

          {isRotCase && (
            <>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Угл. скорость ω_e (рад/с)</MathText></span>
                <NumberInput
                  type="number"
                  step="0.5"
                  value={state.omegaE}
                  onChange={(e) => setField('omegaE', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Расстояние до оси h (м)</span>
                <NumberInput
                  type="number"
                  step="0.1"
                  min="0"
                  value={state.h}
                  onChange={(e) => setField('h', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                />
              </label>
              {(state.caseId === 'rot-nonuniform-rest' || state.caseId === 'rot-moving') && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>Угл. ускор. ε_e (рад/с²)</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.epsE}
                    onChange={(e) => setField('epsE', Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                  />
                </label>
              )}
              {state.caseId === 'rot-moving' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Отн. скорость v_r (м/с)</MathText></span>
                    <NumberInput
                      type="number"
                      step="0.5"
                      value={state.vR}
                      onChange={(e) => setField('vR', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Угол α(ω_e, v_r) (°)</MathText></span>
                    <NumberInput
                      type="number"
                      step="5"
                      min="0"
                      max="180"
                      value={state.alphaDeg}
                      onChange={(e) => setField('alphaDeg', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
                    />
                  </label>
                </>
              )}
            </>
          )}

          {state.mode === 'motion' && !isRotCase && (
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">Активная сила Pₓ (Н)</span>
              <NumberInput
                type="number"
                step="1"
                value={state.activeForceX}
                onChange={(e) => setField('activeForceX', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#B45309] focus:outline-none"
              />
            </label>
          )}
        </div>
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
            <MetricCard label="Переносная сила Φ_e" value={fmtNum(result.phiE, 3)} unit="Н" hint={`Φ_e^n=${fmtNum(result.phiEN, 2)}, Φ_e^τ=${fmtNum(result.phiETau, 2)}`} accent="rose" />
            <MetricCard label="Кориолисова Φ_k" value={fmtNum(result.phiK, 3)} unit="Н" hint="2·m·ω_e·v_r·sin α" accent="indigo" />
            {state.mode === 'equilibrium' ? (
              <>
                <MetricCard label="Мин. трение f_min" value={fmtNum(result.requiredFrictionF, 3)} hint={`N_min = ${fmtNum(result.requiredReactionN, 2)} Н`} accent="emerald" />
                <MetricCard label="Угол отвеса θ" value={fmtNum(result.tiltAngleDeg, 2)} unit="°" hint="arctg(Φ_e / mg)" accent="amber" />
              </>
            ) : (
              <>
                <MetricCard label="Отн. ускорение a_r" value={fmtNum(result.aR_horiz, 3)} unit="м/с²" hint="проекция на ось" accent="blue" />
                <MetricCard label="Вес тела G = mg" value={fmtNum(result.weightG, 2)} unit="Н" hint={`m = ${fmtNum(state.m, 2)} кг`} accent="amber" />
              </>
            )}
          </MetricGrid>

          <SvgDiagramFrame
            title={isRotCase ? 'Вид сверху: вращающаяся система и силы инерции' : 'Векторная схема неинерциальной системы отсчёта'}
            subtitle={result.caseMeta.title}
            legend={
              <>
                <span className="font-bold text-[#BE123C]"><MathText>— Φ_e (переносная)</MathText></span>
                <span className="font-bold text-[#4338CA]"><MathText>— Φ_k (Кориолиса)</MathText></span>
                <span className="font-bold text-[#1D4ED8]"><MathText>— a_e / v_r</MathText></span>
              </>
            }
          >
            {isRotCase ? (
              <svg viewBox="0 0 600 320" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                <SvgArrowDefs prefix="rel-rot" />
                {/* Диск */}
                <circle cx={300} cy={165} r={120} fill="#FEF3C7" fillOpacity={0.35} stroke="#B45309" strokeWidth="2" />
                <circle cx={300} cy={165} r={4} fill="#0F172A" />
                <text x={286} y={182} fontSize="11" fontWeight="800" fill="#0F172A">O</text>
                {/* Радиус h */}
                <line x1={300} y1={165} x2={400} y2={165} stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 3" />
                <text x={350} y={155} fontSize="11" fontWeight="700" fill="#475569" textAnchor="middle">h</text>
                {/* Дуги ω_e и ε_e */}
                <SvgRotationArc prefix="rel-rot" cx={300} cy={165} radius={58} value={state.omegaE} color="blue" label="ωe" startAngleDeg={120} sweepDeg={80} />
                {(state.caseId === 'rot-nonuniform-rest' || state.caseId === 'rot-moving') && Math.abs(state.epsE) > 1e-6 && (
                  <SvgRotationArc prefix="rel-rot" cx={300} cy={165} radius={78} value={state.epsE} color="amber" label="εe" startAngleDeg={135} sweepDeg={60} dashed />
                )}
                {/* Точка M и векторы сил инерции */}
                {(() => {
                  const mx = 400;
                  const my = 165;
                  const maxRef = Math.max(result.phiEN, Math.abs(result.phiETau), result.phiK, 1);
                  const fnLen = (result.phiEN / maxRef) * 90;
                  // В SVG: +CCW вверх в точке справа от оси → a_e^τ вверх при ε>0 → Φ_e^τ вниз
                  const ftDir = result.phiETau <= 0 ? 1 : -1;
                  const ftLen = (Math.abs(result.phiETau) / maxRef) * 80;
                  // Если v_r направлена наружу (+x), и ω_e > 0 (CCW), по правилу Жуковского a_k вверх (-y), значит Φ_k вниз (+y)
                  const fkDir = state.omegaE * state.vR >= 0 ? 1 : -1;
                  const fkLen = (result.phiK / maxRef) * 85;
                  return (
                    <>
                      <SvgVector prefix="rel-rot" x1={mx} y1={my} x2={mx + fnLen} y2={my} color="rose" strokeWidth={2.5} label="Φeⁿ" />
                      {Math.abs(result.phiETau) > 1e-6 && (
                        <SvgVector prefix="rel-rot" x1={mx} y1={my} x2={mx} y2={my + ftDir * ftLen} color="amber" strokeWidth={2.2} label="Φeτ" />
                      )}
                      {state.caseId === 'rot-moving' && Math.abs(state.vR) > 1e-6 && (
                        <SvgVector prefix="rel-rot" x1={mx} y1={my} x2={mx + 56 * Math.sign(state.vR)} y2={my - 28} color="blue" strokeWidth={2} dashed label="vr" />
                      )}
                      {result.phiK > 1e-6 && (
                        <SvgVector prefix="rel-rot" x1={mx} y1={my} x2={mx} y2={my + fkDir * fkLen} color="indigo" strokeWidth={2.6} label="Φk" labelOffset={{ dx: 22, dy: 0 }} />
                      )}
                      <circle cx={mx} cy={my} r="7" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                      <text x={mx} y={my - 14} fontSize="11" fontWeight="800" fill="#0F172A" textAnchor="middle">M</text>
                    </>
                  );
                })()}
              </svg>
            ) : (
              <svg viewBox="0 0 600 280" className="w-full rounded-lg border border-slate-100 bg-slate-50/60">
                <SvgArrowDefs prefix="rel-tr" />
                {/* Платформа / вагон */}
                <rect x={110} y={70} width={380} height={150} rx="12" fill="#F8FAFC" stroke="#334155" strokeWidth="2.2" />
                <circle cx={170} cy={234} r="14" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
                <circle cx={430} cy={234} r="14" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
                <line x1={60} y1={249} x2={540} y2={249} stroke="#0F172A" strokeWidth="2.2" />
                {/* Маятник (отвес) */}
                {(() => {
                  const px = 300;
                  const py = 70;
                  const angleRad = Math.min(0.65, (result.tiltAngleDeg * Math.PI) / 180) * (state.caseId === 'rect-accel' && state.aE < 0 ? -1 : 1);
                  const bobX = px - Math.sin(angleRad) * 95;
                  const bobY = py + Math.cos(angleRad) * 95;
                  return (
                    <>
                      <line x1={px} y1={py} x2={px} y2={py + 115} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
                      <line x1={px} y1={py} x2={bobX} y2={bobY} stroke="#0F172A" strokeWidth="2" />
                      <SvgVector prefix="rel-tr" x1={bobX} y1={bobY} x2={bobX} y2={bobY + 58} color="emerald" label="mg" />
                      {result.phiE > 1e-6 && (
                        <SvgVector
                          prefix="rel-tr"
                          x1={bobX}
                          y1={bobY}
                          x2={bobX + (state.caseId === 'rect-accel' && state.aE < 0 ? 75 : -75)}
                          y2={bobY}
                          color="rose"
                          strokeWidth={2.5}
                          label={`Φe=${fmtNum(result.phiE, 1)}`}
                        />
                      )}
                      {state.caseId === 'rect-accel' && Math.abs(state.aE) > 1e-6 && (
                        <SvgVector
                          prefix="rel-tr"
                          x1={250}
                          y1={42}
                          x2={250 + Math.sign(state.aE) * 95}
                          y2={42}
                          color="blue"
                          strokeWidth={2.6}
                          label={`ae=${fmtNum(state.aE, 1)}`}
                        />
                      )}
                      {state.caseId === 'rect-uniform' && (
                        <SvgVector prefix="rel-tr" x1={240} y1={42} x2={345} y2={42} color="blue" strokeWidth={2.6} label="ve=const" />
                      )}
                      {state.caseId === 'curv-transl' && (
                        <SvgVector prefix="rel-tr" x1={240} y1={42} x2={345} y2={42} color="blue" strokeWidth={2.6} label="ve, aeτ, aeⁿ" />
                      )}
                      <circle cx={bobX} cy={bobY} r="10" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.2" />
                      <text x={bobX} y={bobY} fontSize="10" fontWeight="800" fill="#78350F" textAnchor="middle" dominantBaseline="central">m</text>
                    </>
                  );
                })()}
              </svg>
            )}
          </SvgDiagramFrame>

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
