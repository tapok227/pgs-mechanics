'use client';

import React, { useMemo, useState } from 'react';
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
import { SvgRotationArc } from '@/components/kinematics/KinematicsCharts';
import {
  McsCase,
  PLANAR_MOTION_PRESETS,
  PlanarMotionState,
  solvePlanarMotion,
} from '@/core/kinematics/planarMotion';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'planar-motion')!;
const sectionMeta = getSectionMeta('kinematics');

export default function PlanarMotionPage() {
  const [activePresetId, setActivePresetId] = useState(PLANAR_MOTION_PRESETS[0].id);
  const [state, setState] = useState<PlanarMotionState>(() =>
    structuredClone(PLANAR_MOTION_PRESETS[0].value)
  );

  const result = useMemo(() => solvePlanarMotion(state), [state]);

  const setCase = (c: McsCase) => {
    setActivePresetId('');
    setState((prev) => ({ ...prev, mode: 'mcs', mcsCase: c }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#kin-3"
    >
      <PresetBar
        presets={PLANAR_MOTION_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setActivePresetId(p.id);
          setState(structuredClone(p.value));
        }}
      />

      <div className="flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          onClick={() => {
            setActivePresetId('');
            setState((p) => ({ ...p, mode: 'mcs' }));
          }}
          className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
            state.mode === 'mcs'
              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          МЦС (5 случаев)
        </button>
        <button
          type="button"
          onClick={() => {
            setActivePresetId('');
            setState((p) => ({ ...p, mode: 'mcu' }));
          }}
          className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
            state.mode === 'mcu'
              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Теорема об ускорениях и МЦУ
        </button>
      </div>

      {state.mode === 'mcs' && (
        <div className="flex flex-wrap gap-1.5 print:hidden">
          {(
            [
              { c: 1, l: '1. Непараллельные' },
              { c: 2, l: '2. Параллельные ≠' },
              { c: 3, l: '3. Равные (P→∞)' },
              { c: 4, l: '4. Колесо' },
              { c: 5, l: '5. Закон x_A, y_A, φ' },
            ] as const
          ).map((item) => (
            <button
              key={item.c}
              type="button"
              onClick={() => setCase(item.c)}
              className={`rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition ${
                state.mcsCase === item.c
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MathText>{item.l}</MathText>
            </button>
          ))}
        </div>
      )}

      {!result.ok && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div><MathText>{result.error}</MathText></div>
        </div>
      )}

      {result.ok && result.kind === 'case1' && (
        <MetricGrid>
          <MetricCard label="МЦС P" value={`(${fmtNum(result.P.x, 2)}; ${fmtNum(result.P.y, 2)})`} unit="м" accent="indigo" />
          <MetricCard label="Угловая скорость ω" value={fmtNum(result.omega, 3)} unit="рад/с" accent="blue" />
          <MetricCard label="v_B / v_C" value={`${fmtNum(result.vBMag, 2)} / ${fmtNum(result.vCMag, 2)}`} unit="м/с" accent="emerald" />
          <MetricCard label="Проверка проекций" value={fmtNum(result.projCheckDiff, 5)} unit="м/с" accent="emerald" />
        </MetricGrid>
      )}
      {result.ok && result.kind === 'case2' && (
        <MetricGrid>
          <MetricCard label="Расстояние AP" value={result.AP !== null ? fmtNum(result.AP, 3) : '∞'} unit={result.AP !== null ? 'м' : ''} accent="indigo" />
          <MetricCard label="Угловая скорость ω" value={fmtNum(result.omega, 3)} unit="рад/с" accent="blue" />
          <MetricCard label="v_C" value={fmtNum(result.vC, 3)} unit="м/с" accent="emerald" />
          <MetricCard label="Тип" value={result.isInstantTranslation ? 'P → ∞' : 'Вращ.'} accent="slate" />
        </MetricGrid>
      )}
      {result.ok && result.kind === 'case3' && (
        <MetricGrid>
          <MetricCard label="МЦС P" value="∞" accent="indigo" />
          <MetricCard label="ω" value="0" unit="рад/с" accent="emerald" />
          <MetricCard label="v_A = v_B = v_C" value={fmtNum(result.vMag, 3)} unit="м/с" accent="blue" />
          <MetricCard label="Угол" value={fmtNum(result.angleDeg, 1)} unit="°" accent="slate" />
        </MetricGrid>
      )}
      {result.ok && result.kind === 'case4' && (
        <MetricGrid>
          <MetricCard label="ω колеса" value={fmtNum(result.omega, 3)} unit="рад/с" accent="blue" />
          <MetricCard label="ε колеса" value={fmtNum(result.epsilon, 3)} unit="рад/с²" accent="amber" />
          <MetricCard label="v_B / v_M" value={`${fmtNum(result.vBMag, 2)} / ${fmtNum(result.vMMag, 2)}`} unit="м/с" accent="emerald" />
          <MetricCard label="МЦУ Q" value={result.Q ? `(${fmtNum(result.Q.x, 2)}; ${fmtNum(result.Q.y, 2)})` : '—'} unit="м" accent="indigo" />
        </MetricGrid>
      )}
      {result.ok && (result.kind === 'case5' || result.kind === 'mcu') && (
        <MetricGrid>
          <MetricCard label="МЦУ Q" value={result.Q ? `(${fmtNum(result.Q.x, 2)}; ${fmtNum(result.Q.y, 2)})` : '—'} unit="м" accent="indigo" />
          <MetricCard label="Угол μ = arctg(|ε|/ω²)" value={fmtNum(result.muDeg, 2)} unit="°" accent="amber" />
          <MetricCard
            label="Ускорение |a_B|"
            value={fmtNum(Math.hypot(result.aB.x, result.aB.y), 3)}
            unit="м/с²"
            accent="rose"
          />
          <MetricCard
            label={result.kind === 'case5' ? 'МЦС P' : 'Проверка a_B(Q)'}
            value={
              result.kind === 'case5'
                ? result.P
                  ? `(${fmtNum(result.P.x, 2)}; ${fmtNum(result.P.y, 2)})`
                  : '∞'
                : fmtNum(result.checkDiff, 5)
            }
            unit={result.kind === 'case5' ? 'м' : 'м/с²'}
            accent="emerald"
          />
        </MetricGrid>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Левая панель параметров */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-xs lg:col-span-4 print:hidden">
          <h2 className="text-sm font-bold text-slate-900">Параметры задачи</h2>

          {state.mode === 'mcs' && state.mcsCase === 1 && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { k: 'ax', l: 'x_A (м)' },
                  { k: 'ay', l: 'y_A (м)' },
                  { k: 'bx', l: 'x_B (м)' },
                  { k: 'by', l: 'y_B (м)' },
                  { k: 'cx', l: 'x_C (м)' },
                  { k: 'cy', l: 'y_C (м)' },
                  { k: 'vA', l: 'v_A (м/с)' },
                  { k: 'alphaADeg', l: '∠v_A (°)' },
                  { k: 'alphaBDeg', l: '∠v_B (°)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.case1[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        case1: { ...p.case1, [f.k]: Number(e.target.value) || 0 },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              ))}
            </div>
          )}

          {state.mode === 'mcs' && state.mcsCase === 2 && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { k: 'lengthL', l: 'Длина L (м)' },
                  { k: 'vA', l: 'v_A (м/с)' },
                  { k: 'vB', l: 'v_B (м/с)' },
                  { k: 'sC', l: 's_C от A (м)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.case2[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        case2: { ...p.case2, [f.k]: Number(e.target.value) || 0 },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              ))}
            </div>
          )}

          {state.mode === 'mcs' && state.mcsCase === 3 && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { k: 'lengthL', l: 'Длина L (м)' },
                  { k: 'vA', l: 'v_A = v_B (м/с)' },
                  { k: 'angleDeg', l: 'Угол (°)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <NumberInput
                    type="number"
                    step="1"
                    value={state.case3[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        case3: { ...p.case3, [f.k]: Number(e.target.value) || 0 },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              ))}
            </div>
          )}

          {state.mode === 'mcs' && state.mcsCase === 4 && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { k: 'wheelR', l: 'Радиус R (м)' },
                  { k: 'vO', l: 'v_O (м/с)' },
                  { k: 'aO', l: 'a_O (м/с²)' },
                  { k: 'thetaDeg', l: 'Угол M θ (°)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.case4[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        case4: { ...p.case4, [f.k]: Number(e.target.value) || 0 },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              ))}
            </div>
          )}

          {state.mode === 'mcs' && state.mcsCase === 5 && (
            <div className="space-y-2">
              {(
                [
                  { k: 'xAExpr', l: 'x_A(t) = (м)' },
                  { k: 'yAExpr', l: 'y_A(t) = (м)' },
                  { k: 'phiExpr', l: 'φ(t) = (рад)' },
                ] as const
              ).map((f) => (
                <label key={f.k} className="block">
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <input
                    type="text"
                    value={state.case5[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        case5: { ...p.case5, [f.k]: e.target.value },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono"
                  />
                </label>
              ))}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { k: 't', l: 't (с)' },
                    { k: 'bxLocal', l: 'x_B лок.' },
                    { k: 'byLocal', l: 'y_B лок.' },
                  ] as const
                ).map((f) => (
                  <label key={f.k}>
                    <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                    <NumberInput
                      type="number"
                      step="0.2"
                      value={state.case5[f.k]}
                      onChange={(e) => {
                        setActivePresetId('');
                        setState((p) => ({
                          ...p,
                          case5: { ...p.case5, [f.k]: Number(e.target.value) || 0 },
                        }));
                      }}
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {state.mode === 'mcu' && (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { k: 'ax', l: 'x_A (м)' },
                  { k: 'ay', l: 'y_A (м)' },
                  { k: 'aAx', l: 'a_Ax (м/с²)' },
                  { k: 'aAy', l: 'a_Ay (м/с²)' },
                  { k: 'bx', l: 'x_B (м)' },
                  { k: 'by', l: 'y_B (м)' },
                  { k: 'omega', l: 'ω (рад/с)' },
                  { k: 'epsilon', l: 'ε (рад/с²)' },
                ] as const
              ).map((f) => (
                <label key={f.k}>
                  <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                  <NumberInput
                    type="number"
                    step="0.5"
                    value={state.mcu[f.k]}
                    onChange={(e) => {
                      setActivePresetId('');
                      setState((p) => ({
                        ...p,
                        mcu: { ...p.mcu, [f.k]: Number(e.target.value) || 0 },
                      }));
                    }}
                    className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Правая панель SVG */}
        <div className="lg:col-span-8">
          {result.ok && result.kind === 'case1' && (() => {
            const pts = [result.A, result.B, result.C, result.P];
            const minX = Math.min(...pts.map((p) => p.x));
            const maxX = Math.max(...pts.map((p) => p.x));
            const minY = Math.min(...pts.map((p) => p.y));
            const maxY = Math.max(...pts.map((p) => p.y));
            const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.3;
            const vp = createViewport({ minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad }, 560, 340, 44);
            const pa = vp.toSvg(result.A.x, result.A.y);
            const pb = vp.toSvg(result.B.x, result.B.y);
            const pc = vp.toSvg(result.C.x, result.C.y);
            const pp = vp.toSvg(result.P.x, result.P.y);
            const maxV = Math.max(1, Math.hypot(result.vA.x, result.vA.y), result.vBMag, result.vCMag);
            const vs = 62 / maxV;
            return (
              <SvgDiagramFrame
                title="Случай 1: нахождение МЦС P пересечением перпендикуляров"
                subtitle="Пунктирные лучи проведены перпендикулярно векторам скоростей v_A и v_B"
              >
                <svg viewBox="0 0 560 340" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pl-c1" />
                  <line x1={pa.x} y1={pa.y} x2={pp.x} y2={pp.y} stroke="#6366F1" strokeWidth="1.3" strokeDasharray="5 4" />
                  <line x1={pb.x} y1={pb.y} x2={pp.x} y2={pp.y} stroke="#6366F1" strokeWidth="1.3" strokeDasharray="5 4" />
                  <line x1={pc.x} y1={pc.y} x2={pp.x} y2={pp.y} stroke="#065F46" strokeWidth="1.2" strokeDasharray="3 4" />
                  <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                  <SvgRotationArc prefix="pl-c1" cx={pp.x} cy={pp.y} radius={28} value={result.omega} color="indigo" label="ω" />
                  <SvgVector prefix="pl-c1" x1={pa.x} y1={pa.y} x2={pa.x + result.vA.x * vs} y2={pa.y - result.vA.y * vs} color="blue" label="vA" />
                  <SvgVector prefix="pl-c1" x1={pb.x} y1={pb.y} x2={pb.x + result.vB.x * vs} y2={pb.y - result.vB.y * vs} color="blue" label="vB" />
                  <SvgVector prefix="pl-c1" x1={pc.x} y1={pc.y} x2={pc.x + result.vC.x * vs} y2={pc.y - result.vC.y * vs} color="emerald" label="vC" />
                  <circle cx={pp.x} cy={pp.y} r="5.5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
                  <text x={pp.x + 12} y={pp.y - 10} fontSize="12" fontWeight="800" fill="#4338CA">P (МЦС)</text>
                  {([['A', pa], ['B', pb], ['C', pc]] as const).map(([lbl, pt]) => (
                    <g key={lbl}>
                      <circle cx={pt.x} cy={pt.y} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                      <text x={pt.x - 12} y={pt.y + 14} fontSize="11.5" fontWeight="800" fill="#0F172A">{lbl}</text>
                    </g>
                  ))}
                </svg>
              </SvgDiagramFrame>
            );
          })()}

          {result.ok && (result.kind === 'case2' || result.kind === 'case3') && (
            <SvgDiagramFrame
              title={result.kind === 'case2' ? 'Случай 2: параллельные скорости' : 'Случай 3: мгновенно-поступательное движение (P → ∞)'}
              subtitle="Линейное распределение скоростей вдоль отрезка AB"
            >
              <svg viewBox="0 0 560 300" className="w-full rounded-lg bg-slate-50">
                <SvgArrowDefs prefix="pl-c2" />
                {(() => {
                  const ax = 120;
                  const bx = 440;
                  const y0 = 155;
                  const L = result.L;
                  const toX = (s: number) => ax + (s / L) * (bx - ax);
                  if (result.kind === 'case3') {
                    const rad = (result.angleDeg * Math.PI) / 180;
                    const dx = 65 * Math.cos(rad);
                    const dy = -65 * Math.sin(rad);
                    return (
                      <g>
                        <line x1={ax} y1={y0} x2={bx} y2={y0} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                        <SvgVector prefix="pl-c2" x1={ax} y1={y0} x2={ax + dx} y2={y0 + dy} color="blue" label="vA" />
                        <SvgVector prefix="pl-c2" x1={(ax + bx) / 2} y1={y0} x2={(ax + bx) / 2 + dx} y2={y0 + dy} color="emerald" label="vC" />
                        <SvgVector prefix="pl-c2" x1={bx} y1={y0} x2={bx + dx} y2={y0 + dy} color="blue" label="vB" />
                        <text x={280} y={245} fontSize="13" fontWeight="700" fill="#4338CA" textAnchor="middle">P → ∞ (ω = 0)</text>
                      </g>
                    );
                  }
                  const maxV = Math.max(1, Math.abs(result.vA), Math.abs(result.vB), Math.abs(result.vC));
                  const vs = 85 / maxV;
                  const cx = toX(Math.max(0, Math.min(L, result.sC)));
                  const px = result.AP !== null ? toX(result.AP) : null;
                  return (
                    <g>
                      <line x1={60} y1={y0} x2={500} y2={y0} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="4 3" />
                      <line x1={ax} y1={y0} x2={bx} y2={y0} stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                      <line x1={ax} y1={y0 - result.vA * vs} x2={bx} y2={y0 - result.vB * vs} stroke="#6366F1" strokeWidth="1.6" strokeDasharray="5 3" />
                      <SvgVector prefix="pl-c2" x1={ax} y1={y0} x2={ax} y2={y0 - result.vA * vs} color="blue" label="vA" />
                      <SvgVector prefix="pl-c2" x1={bx} y1={y0} x2={bx} y2={y0 - result.vB * vs} color="blue" label="vB" />
                      <SvgVector prefix="pl-c2" x1={cx} y1={y0} x2={cx} y2={y0 - result.vC * vs} color="emerald" label="vC" />
                      {px !== null && px >= 30 && px <= 530 && (
                        <g>
                          <circle cx={px} cy={y0} r="5.5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
                          <text x={px} y={y0 + 22} fontSize="11.5" fontWeight="800" fill="#4338CA" textAnchor="middle">P (МЦС)</text>
                        </g>
                      )}
                      <circle cx={ax} cy={y0} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                      <circle cx={bx} cy={y0} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                      <text x={ax - 12} y={y0 + 16} fontSize="11.5" fontWeight="800" fill="#0F172A">A</text>
                      <text x={bx + 12} y={y0 + 16} fontSize="11.5" fontWeight="800" fill="#0F172A">B</text>
                    </g>
                  );
                })()}
              </svg>
            </SvgDiagramFrame>
          )}

          {result.ok && result.kind === 'case4' && (() => {
            const R = result.R;
            const vp = createViewport({ minX: -R * 2.2, maxX: R * 2.4, minY: -R * 0.5, maxY: R * 2.6 }, 560, 350, 34);
            const pP = vp.toSvg(0, 0);
            const pO = vp.toSvg(0, R);
            const pB = vp.toSvg(0, 2 * R);
            const pD = vp.toSvg(R, R);
            const pM = vp.toSvg(result.M.x, result.M.y);
            const rPx = R * vp.scale;
            const vs = 52 / Math.max(1, Math.abs(result.vO) * 2);
            return (
              <SvgDiagramFrame
                title="Случай 4: качение колеса без скольжения"
                subtitle="МЦС P — точка касания с дорогой; скорости пропорциональны расстоянию до P"
              >
                <svg viewBox="0 0 560 350" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pl-c4" />
                  <line x1={30} y1={pP.y} x2={530} y2={pP.y} stroke="#0F172A" strokeWidth="2.4" />
                  <circle cx={pO.x} cy={pO.y} r={rPx} fill="#FFFFFF" stroke="#334155" strokeWidth="2.4" />
                  <line x1={pP.x} y1={pP.y} x2={pB.x} y2={pB.y} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 3" />
                  <line x1={pP.x} y1={pP.y} x2={pD.x} y2={pD.y} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
                  <line x1={pP.x} y1={pP.y} x2={pM.x} y2={pM.y} stroke="#065F46" strokeWidth="1.3" strokeDasharray="4 3" />
                  <SvgVector prefix="pl-c4" x1={pO.x} y1={pO.y} x2={pO.x + result.vO * 2 * vs} y2={pO.y} color="blue" label="vO" />
                  <SvgVector prefix="pl-c4" x1={pB.x} y1={pB.y} x2={pB.x + result.vB.x * vs} y2={pB.y - result.vB.y * vs} color="blue" label="vB=2vO" />
                  <SvgVector prefix="pl-c4" x1={pD.x} y1={pD.y} x2={pD.x + result.vD.x * vs} y2={pD.y - result.vD.y * vs} color="indigo" label="vD" />
                  <SvgVector prefix="pl-c4" x1={pM.x} y1={pM.y} x2={pM.x + result.vM.x * vs} y2={pM.y - result.vM.y * vs} color="emerald" label="vM" />
                  <SvgVector prefix="pl-c4" x1={pP.x} y1={pP.y} x2={pP.x} y2={pP.y - 36} color="rose" label="aP" />
                  <SvgRotationArc prefix="pl-c4" cx={pO.x} cy={pO.y} radius={rPx * 0.42} value={result.omega} color="blue" label="ω" />
                  {result.Q && Math.abs(result.Q.x) < R * 3 && Math.abs(result.Q.y) < R * 3 && (
                    <g>
                      <circle cx={vp.toSvgX(result.Q.x)} cy={vp.toSvgY(result.Q.y)} r="5" fill="#BE123C" stroke="#FFFFFF" strokeWidth="1.5" />
                      <text x={vp.toSvgX(result.Q.x) + 10} y={vp.toSvgY(result.Q.y) - 8} fontSize="11" fontWeight="800" fill="#BE123C">Q</text>
                    </g>
                  )}
                  <circle cx={pP.x} cy={pP.y} r="5.5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
                  <text x={pP.x} y={pP.y + 18} fontSize="11.5" fontWeight="800" fill="#4338CA" textAnchor="middle">P (МЦС)</text>
                  <circle cx={pO.x} cy={pO.y} r="4" fill="#0F172A" />
                  <circle cx={pB.x} cy={pB.y} r="4" fill="#0F172A" />
                  <circle cx={pD.x} cy={pD.y} r="4" fill="#0F172A" />
                  <circle cx={pM.x} cy={pM.y} r="4.5" fill="#065F46" />
                </svg>
              </SvgDiagramFrame>
            );
          })()}

          {result.ok && (result.kind === 'case5' || result.kind === 'mcu') && (() => {
            const pts = [result.A, result.B];
            if (result.Q) pts.push(result.Q);
            if (result.kind === 'case5' && result.P) pts.push(result.P);
            const minX = Math.min(...pts.map((p) => p.x));
            const maxX = Math.max(...pts.map((p) => p.x));
            const minY = Math.min(...pts.map((p) => p.y));
            const maxY = Math.max(...pts.map((p) => p.y));
            const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.35;
            const vp = createViewport({ minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad }, 560, 350, 44);
            const pa = vp.toSvg(result.A.x, result.A.y);
            const pb = vp.toSvg(result.B.x, result.B.y);
            const maxA = Math.max(1, Math.hypot(result.aA.x, result.aA.y), Math.hypot(result.aB.x, result.aB.y));
            const aS = 68 / maxA;
            return (
              <SvgDiagramFrame
                title={result.kind === 'mcu' ? 'Теорема об ускорениях и МЦУ Q' : 'Аналитическое плоское движение: МЦС P и МЦУ Q'}
                subtitle={`Угол отклонения ускорения μ = ${fmtNum(result.muDeg, 2)}°`}
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]"><MathText>● a_A</MathText></span>
                    <span className="font-semibold text-[#BE123C]"><MathText>● a_B</MathText></span>
                    <span className="font-semibold text-[#4338CA]">● Q (МЦУ)</span>
                  </>
                }
              >
                <svg viewBox="0 0 560 350" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="pl-mcu" />
                  {result.Q && (() => {
                    const pq = vp.toSvg(result.Q.x, result.Q.y);
                    return (
                      <g>
                        <line x1={pq.x} y1={pq.y} x2={pa.x} y2={pa.y} stroke="#4338CA" strokeWidth="1.3" strokeDasharray="5 4" />
                        <line x1={pq.x} y1={pq.y} x2={pb.x} y2={pb.y} stroke="#4338CA" strokeWidth="1.3" strokeDasharray="5 4" />
                        <circle cx={pq.x} cy={pq.y} r="5.5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={pq.x + 12} y={pq.y - 10} fontSize="11.5" fontWeight="800" fill="#4338CA">Q (МЦУ)</text>
                      </g>
                    );
                  })()}
                  {result.kind === 'case5' && result.P && (() => {
                    const pp = vp.toSvg(result.P.x, result.P.y);
                    return (
                      <g>
                        <circle cx={pp.x} cy={pp.y} r="5" fill="#065F46" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={pp.x - 12} y={pp.y - 10} fontSize="11.5" fontWeight="800" fill="#065F46">P (МЦС)</text>
                      </g>
                    );
                  })()}
                  <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
                  <SvgVector prefix="pl-mcu" x1={pa.x} y1={pa.y} x2={pa.x + result.aA.x * aS} y2={pa.y - result.aA.y * aS} color="blue" label="aA" />
                  {result.kind === 'mcu' && (
                    <>
                      <SvgVector prefix="pl-mcu" x1={pb.x} y1={pb.y} x2={pb.x + result.aBAn.x * aS} y2={pb.y - result.aBAn.y * aS} color="emerald" label="aBAn" dashed strokeWidth={1.8} />
                      <SvgVector prefix="pl-mcu" x1={pb.x} y1={pb.y} x2={pb.x + result.aBAt.x * aS} y2={pb.y - result.aBAt.y * aS} color="amber" label="aBAτ" dashed strokeWidth={1.8} />
                    </>
                  )}
                  <SvgVector prefix="pl-mcu" x1={pb.x} y1={pb.y} x2={pb.x + result.aB.x * aS} y2={pb.y - result.aB.y * aS} color="rose" label="aB" strokeWidth={2.6} />
                  <circle cx={pa.x} cy={pa.y} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                  <circle cx={pb.x} cy={pb.y} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                  <text x={pa.x - 14} y={pa.y + 16} fontSize="11.5" fontWeight="800" fill="#0F172A">A</text>
                  <text x={pb.x + 14} y={pb.y + 16} fontSize="11.5" fontWeight="800" fill="#0F172A">B</text>
                </svg>
              </SvgDiagramFrame>
            );
          })()}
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
