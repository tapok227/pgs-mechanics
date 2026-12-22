'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
import { Info } from 'lucide-react';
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
import { SvgRotationArc } from '@/components/kinematics/KinematicsCharts';
import {
  COMPOUND_MOTION_PRESETS,
  CompoundMotionState,
  solveCompoundMotion,
} from '@/core/kinematics/compoundMotion';
import { fmtNum, Vec3 } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'compound-motion')!;
const sectionMeta = getSectionMeta('kinematics');

export default function CompoundMotionPage() {
  const scheme = useScheme<CompoundMotionState>(
    'compound-motion',
    () => structuredClone(COMPOUND_MOTION_PRESETS[0].value),
    COMPOUND_MOTION_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(COMPOUND_MOTION_PRESETS, state);

  const result = useMemo(() => solveCompoundMotion(state), [state]);

  const setPlanar = <K extends keyof CompoundMotionState['planar']>(
    k: K,
    v: CompoundMotionState['planar'][K]
  ) => {
    setState((p) => ({ ...p, planar: { ...p.planar, [k]: v } }));
  };

  const setSpatial = (vecKey: keyof CompoundMotionState['spatial'], axis: keyof Vec3, v: number) => {
    setState((p) => ({
      ...p,
      spatial: { ...p.spatial, [vecKey]: { ...p.spatial[vecKey], [axis]: v } },
    }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#kin-4"
    >
      <PresetBar
        presets={COMPOUND_MOTION_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'planar', label: 'Плоская задача (правило Жуковского)' },
            { id: 'spatial3d', label: '3D векторная (2·ω_e × v_r)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setState((p) => ({ ...p, mode: tab.id }));
            }}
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

      <MetricGrid>
        <MetricCard label="Абс. скорость |v_a|" value={fmtNum(result.vaMag, 3)} unit="м/с" accent="blue" />
        <MetricCard
          label="Кориолисово |a_k|"
          value={fmtNum(result.akMag, 3)}
          unit="м/с²"
          accent={result.akMag < 1e-6 ? 'amber' : 'indigo'}
          hint={result.akMag < 1e-6 ? 'a_k = 0' : '2·ω_e·v_r·sin α'}
        />
        <MetricCard label="Абс. ускорение |a_a|" value={fmtNum(result.aaMag, 3)} unit="м/с²" accent="rose" />
        <MetricCard
          label="Угол ∠(ω_e, v_r)"
          value={fmtNum(result.alphaDeg, 1)}
          unit="°"
          accent="emerald"
          hint={`sin α = ${fmtNum(result.sinAlpha, 3)}`}
        />
      </MetricGrid>

      {result.zeroCoriolisReasons.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-bold"><MathText>Почему ускорение Кориолиса a_k = 0: </MathText></span>
            <MathText>{result.zeroCoriolisReasons.join('; ')}</MathText>.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Левая панель ввода */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-xs lg:col-span-5 print:hidden">
          <h2 className="text-sm font-bold text-slate-900">Исходные параметры</h2>

          {state.mode === 'planar' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { k: 'mx', l: 'x_M (м)', step: 0.25 },
                    { k: 'my', l: 'y_M (м)', step: 0.25 },
                    { k: 'omegaE', l: 'ω_e (рад/с)', step: 0.5 },
                    { k: 'epsilonE', l: 'ε_e (рад/с²)', step: 0.5 },
                    { k: 'vrMag', l: 'v_r (м/с)', step: 0.5 },
                    { k: 'vrAngleDeg', l: '∠v_r (°)', step: 5 },
                    { k: 'arTau', l: 'a_r^τ (м/с²)', step: 0.5 },
                    { k: 'rhoR', l: 'ρ_r (м, 0=прям.)', step: 0.2 },
                  ] as const
                ).map((f) => (
                  <label key={f.k}>
                    <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                    <NumberInput
                      type="number"
                      step={f.step}
                      value={state.planar[f.k]}
                      onChange={(e) => setPlanar(f.k, Number(e.target.value) || 0)}
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                ))}
              </div>
              {state.planar.rhoR > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                  <span className="text-slate-600"><MathText>Сторона центра кривизны ρ_r:</MathText></span>
                  <div className="flex gap-1">
                    {([1, -1] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPlanar('arNormalSide', s)}
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          state.planar.arNormalSide === s
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      ><MathText>
                        {s === 1 ? 'Влево от v_r' : 'Вправо'}
                      </MathText></button>
                    ))}
                  </div>
                </div>
              )}
              <div className="border-t border-slate-100 pt-2.5">
                <div className="mb-1.5 text-[11px] font-bold text-slate-400">
                  Поступательная добавка (опц.)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { k: 've0x', l: 'v_e0x' },
                      { k: 've0y', l: 'v_e0y' },
                      { k: 'ae0x', l: 'a_e0x' },
                      { k: 'ae0y', l: 'a_e0y' },
                    ] as const
                  ).map((f) => (
                    <label key={f.k}>
                      <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                      <NumberInput
                        type="number"
                        step="0.5"
                        value={state.planar[f.k]}
                        onChange={(e) => setPlanar(f.k, Number(e.target.value) || 0)}
                        className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 font-mono"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {(
                [
                  { k: 'omegaE', l: 'ω_e (рад/с)' },
                  { k: 'vr', l: 'v_r (м/с)' },
                  { k: 've', l: 'v_e (м/с)' },
                  { k: 'ar', l: 'a_r (м/с²)' },
                  { k: 'ae', l: 'a_e (м/с²)' },
                ] as const
              ).map((vec) => (
                <div key={vec.k} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <div className="mb-1 font-bold text-slate-700"><MathText>{vec.l}</MathText></div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['x', 'y', 'z'] as const).map((axis) => (
                      <label key={axis}>
                        <span className="text-slate-400">{axis}</span>
                        <NumberInput
                          type="number"
                          step="0.5"
                          value={state.spatial[vec.k][axis]}
                          onChange={(e) => setSpatial(vec.k, axis, Number(e.target.value) || 0)}
                          className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Правая панель SVG */}
        <div className="space-y-4 lg:col-span-7">
          {state.mode === 'planar' ? (
            <>
              <SvgDiagramFrame
                title="Параллелограмм скоростей: v_a = v_r + v_e"
                subtitle="Стержень OM вращается вокруг оси O с угловой скоростью ω_e"
                legend={
                  <>
                    <span className="font-semibold text-[#065F46]"><MathText>● v_r</MathText></span>
                    <span className="font-semibold text-[#B45309]"><MathText>● v_e</MathText></span>
                    <span className="font-semibold text-[#1D4ED8]"><MathText>● v_a</MathText></span>
                  </>
                }
              >
                <svg viewBox="0 0 560 280" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cm-v" />
                  {(() => {
                    const p = state.planar;
                    const vp = createViewport(
                      {
                        minX: Math.min(0, p.mx) - 2,
                        maxX: Math.max(0, p.mx) + 2,
                        minY: Math.min(0, p.my) - 1.6,
                        maxY: Math.max(0, p.my) + 1.6,
                      },
                      560,
                      280,
                      36
                    );
                    const o = vp.toSvg(0, 0);
                    const m = vp.toSvg(p.mx, p.my);
                    const maxV = Math.max(1, result.vrMag, result.veMag, result.vaMag);
                    const vs = 80 / maxV;
                    return (
                      <g>
                        <line x1={o.x} y1={o.y} x2={m.x} y2={m.y} stroke="#334155" strokeWidth="4" strokeLinecap="round" />
                        <SvgRotationArc prefix="cm-v" cx={o.x} cy={o.y} radius={26} value={p.omegaE} color="indigo" label="ωe" />
                        {/* Параллелограмм */}
                        <line x1={m.x + result.vr.x * vs} y1={m.y - result.vr.y * vs} x2={m.x + result.va.x * vs} y2={m.y - result.va.y * vs} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 3" />
                        <line x1={m.x + result.ve.x * vs} y1={m.y - result.ve.y * vs} x2={m.x + result.va.x * vs} y2={m.y - result.va.y * vs} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 3" />
                        <SvgVector prefix="cm-v" x1={m.x} y1={m.y} x2={m.x + result.vr.x * vs} y2={m.y - result.vr.y * vs} color="emerald" label="vr" />
                        <SvgVector prefix="cm-v" x1={m.x} y1={m.y} x2={m.x + result.ve.x * vs} y2={m.y - result.ve.y * vs} color="amber" label="ve" />
                        <SvgVector prefix="cm-v" x1={m.x} y1={m.y} x2={m.x + result.va.x * vs} y2={m.y - result.va.y * vs} color="blue" label="va" strokeWidth={2.6} />
                        <circle cx={o.x} cy={o.y} r="4.5" fill="#0F172A" />
                        <text x={o.x - 12} y={o.y + 14} fontSize="11.5" fontWeight="800" fill="#0F172A">O</text>
                        <circle cx={m.x} cy={m.y} r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                        <text x={m.x - 12} y={m.y - 10} fontSize="11.5" fontWeight="800" fill="#0F172A">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <SvgDiagramFrame
                title="Диаграмма ускорений и правило Жуковского (a_a = a_r + a_e + a_k)"
                subtitle="Вектор a_k направлен под углом 90° к v_r в сторону вращения ω_e"
                legend={
                  <>
                    <span className="font-semibold text-[#065F46]"><MathText>● a_r</MathText></span>
                    <span className="font-semibold text-[#B45309]"><MathText>● a_e</MathText></span>
                    <span className="font-semibold text-[#4338CA]"><MathText>● a_k</MathText></span>
                    <span className="font-semibold text-[#BE123C]"><MathText>● a_a</MathText></span>
                  </>
                }
              >
                <svg viewBox="0 0 560 300" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cm-a" />
                  {(() => {
                    const cx = 280;
                    const cy = 155;
                    const maxA = Math.max(1, result.arMag, result.aeMag, result.akMag, result.aaMag);
                    const aS = 95 / maxA;
                    const vrUnitScale = result.vrMag > 1e-6 ? 56 / result.vrMag : 0;
                    return (
                      <g>
                        {/* Ориентир направления v_r */}
                        {result.vrMag > 1e-6 && (
                          <SvgVector
                            prefix="cm-a"
                            x1={cx}
                            y1={cy}
                            x2={cx + result.vr.x * vrUnitScale}
                            y2={cy - result.vr.y * vrUnitScale}
                            color="slate"
                            dashed
                            strokeWidth={1.5}
                            label="vr"
                          />
                        )}
                        <SvgVector prefix="cm-a" x1={cx} y1={cy} x2={cx + result.ar.x * aS} y2={cy - result.ar.y * aS} color="emerald" label="ar" />
                        <SvgVector prefix="cm-a" x1={cx} y1={cy} x2={cx + result.ae.x * aS} y2={cy - result.ae.y * aS} color="amber" label="ae" />
                        <SvgVector prefix="cm-a" x1={cx} y1={cy} x2={cx + result.ak.x * aS} y2={cy - result.ak.y * aS} color="indigo" label="ak" strokeWidth={2.8} />
                        <SvgVector prefix="cm-a" x1={cx} y1={cy} x2={cx + result.aa.x * aS} y2={cy - result.aa.y * aS} color="rose" label="aa" strokeWidth={2.8} />
                        <circle cx={cx} cy={cy} r="5.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={cx - 12} y={cy + 16} fontSize="11.5" fontWeight="800" fill="#0F172A">M</text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>
            </>
          ) : (
            <>
              <SvgDiagramFrame
                title="3D векторное произведение a_k = 2(ω_e × v_r)"
                subtitle="Аксонометрическая схема взаимного расположения ω_e, v_r и a_k"
                legend={
                  <>
                    <span className="font-semibold text-[#1D4ED8]"><MathText>● ω_e</MathText></span>
                    <span className="font-semibold text-[#065F46]"><MathText>● v_r</MathText></span>
                    <span className="font-semibold text-[#4338CA]"><MathText>● a_k</MathText></span>
                  </>
                }
              >
                <svg viewBox="0 0 560 340" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cm-3d" />
                  <SvgIsometricAxes prefix="cm-3d" originX={280} originY={200} axisLen={3} scale={34} />
                  {(() => {
                    const o = projectIso3D(0, 0, 0, 280, 200, 34);
                    const unitProj = (v: Vec3, len: number) => {
                      const m = Math.hypot(v.x, v.y, v.z);
                      if (m < 1e-9) return o;
                      return projectIso3D((v.x / m) * len, (v.y / m) * len, (v.z / m) * len, 280, 200, 34);
                    };
                    const pW = unitProj(result.omegaE, 2.4);
                    const pVr = unitProj(result.vr, 2.3);
                    const pAk = unitProj(result.ak, 2.7);
                    return (
                      <g>
                        <SvgVector prefix="cm-3d" x1={o.x} y1={o.y} x2={pW.x} y2={pW.y} color="blue" label="ωe" />
                        <SvgVector prefix="cm-3d" x1={o.x} y1={o.y} x2={pVr.x} y2={pVr.y} color="emerald" label="vr" />
                        {result.akMag > 1e-6 && (
                          <SvgVector prefix="cm-3d" x1={o.x} y1={o.y} x2={pAk.x} y2={pAk.y} color="indigo" label="ak" strokeWidth={2.8} />
                        )}
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 text-xs">
                  <div className="font-bold text-[#1D4ED8]"><MathText>v_a = ({fmtNum(result.va.x, 3)}; {fmtNum(result.va.y, 3)}; {fmtNum(result.va.z, 3)}) м/с</MathText></div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 text-xs">
                  <div className="font-bold text-[#BE123C]"><MathText>a_a = ({fmtNum(result.aa.x, 3)}; {fmtNum(result.aa.y, 3)}; {fmtNum(result.aa.z, 3)}) м/с²</MathText></div>
                </div>
              </div>
            </>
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
