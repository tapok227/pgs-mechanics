'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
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
import {
  FRICTION_PRESETS,
  FrictionState,
  solveInclineFriction,
  solveRollingFriction,
  solveTippingFriction,
} from '@/core/statics/friction';
import { fmtNum } from '@/core/math';
import { RangeField } from '@/components/ui/RangeField';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'friction')!;
const sectionMeta = getSectionMeta('statics');

export default function FrictionPage() {
  const scheme = useScheme<FrictionState>(
    'friction',
    () => structuredClone(FRICTION_PRESETS[0].value),
    FRICTION_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(FRICTION_PRESETS, state);

  const inclineRes = useMemo(() => solveInclineFriction(state.incline), [state.incline]);
  const tippingRes = useMemo(() => solveTippingFriction(state.tipping), [state.tipping]);
  const rollingRes = useMemo(() => solveRollingFriction(state.rolling), [state.rolling]);

  const activeSteps =
    state.mode === 'incline'
      ? inclineRes.steps
      : state.mode === 'tipping'
      ? tippingRes.steps
      : rollingRes.steps;

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-9"
    >
      <PresetBar
        presets={FRICTION_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'incline', label: 'Наклонная плоскость (закон Кулона)' },
            { id: 'tipping', label: 'Сдвиг vs опрокидывание блока' },
            { id: 'rolling', label: 'Трение качения (каток / колесо)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setState((prev) => ({ ...prev, mode: tab.id }));
            }}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              state.mode === tab.id
                ? 'border-[#065F46] bg-[#065F46] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          ><MathText>
            {tab.label}
          </MathText></button>
        ))}
      </div>

      {state.mode === 'incline' && (
        <>
          <MetricGrid>
            <MetricCard label="Нормальная реакция N" value={fmtNum(inclineRes.N, 2)} unit="Н" accent="blue" />
            <MetricCard label="Угол трения φ" value={fmtNum(inclineRes.phiDeg, 2)} unit="°" accent="indigo" />
            <MetricCard label="F_тр^max = fN" value={fmtNum(inclineRes.fMax, 2)} unit="Н" accent="amber" />
            <MetricCard
              label="Состояние"
              value={
                inclineRes.status === 'rest'
                  ? 'Покой'
                  : inclineRes.status === 'liftoff'
                  ? 'Отрыв'
                  : 'Скольжение'
              }
              accent={inclineRes.status === 'rest' ? 'emerald' : 'rose'}
            />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="grid grid-cols-2 content-start gap-3 self-start rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-xs lg:col-span-5 print:hidden">
              {(
                [
                  { k: 'mass', l: 'Масса m (кг)', step: 1, min: 0.1, max: 100000 },
                  { k: 'alphaDeg', l: 'Уклон α (°)', step: 1, min: 0, max: 89 },
                  { k: 'pullP', l: 'Тяга P (Н)', step: 5, min: 0, max: 1000000 },
                  { k: 'betaDeg', l: 'Угол тяги β (°)', step: 1, min: -90, max: 90 },
                  { k: 'fStatic', l: 'f (покоя)', step: 0.05, min: 0, max: 2 },
                  { k: 'fKinetic', l: 'f_ск (скольж.)', step: 0.05, min: 0, max: 2 },
                ] as const
              ).map((f) => (
                <RangeField
                  key={f.k}
                  label={f.l}
                  step={f.step}
                  min={f.min}
                  max={f.max}
                  value={state.incline[f.k]}
                  onValue={(v) => setState((prev) => ({ ...prev, incline: { ...prev.incline, [f.k]: v } }))}
                />
              ))}
              {state.incline.fKinetic > state.incline.fStatic && (
                <p className="col-span-2 font-semibold text-rose-600">
                  <MathText>f_ск не может быть больше f покоя — в расчете принято f_ск = f.</MathText>
                </p>
              )}
            </section>

            <div className="lg:col-span-7">
              <SvgDiagramFrame title="Схема тела на наклонной плоскости" subtitle={`α = ${state.incline.alphaDeg}°, φ = ${inclineRes.phiDeg}°`}>
                <svg viewBox="0 0 540 260" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="fr-inc" />
                  {(() => {
                    const ang = state.incline.alphaDeg;
                    const rad = (ang * Math.PI) / 180;
                    const x0 = 90;
                    const y0 = 225;
                    // крутой склон укорачиваем, чтобы он не выходил за верх чертежа
                    const len = Math.min(340, 190 / Math.max(Math.sin(rad), 1e-6));
                    const friction = inclineRes.fActual < 0 ? -1 : 1;
                    const x1 = x0 + Math.cos(rad) * len;
                    const y1 = y0 - Math.sin(rad) * len;
                    const midX = (x0 + x1) / 2;
                    const midY = (y0 + y1) / 2;
                    return (
                      <g>
                        <polygon points={`${x0},${y0} ${x1},${y0} ${x1},${y1}`} fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
                        <g transform={`translate(${midX}, ${midY}) rotate(${-ang})`}>
                          <rect x={-32} y={-40} width={64} height={40} rx={4} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                          <text x={0} y={-20} fontSize="11" fontWeight="700" fill="#0F172A" textAnchor="middle" dominantBaseline="central">
                            {state.incline.mass} кг
                          </text>
                        </g>
                        <SvgVector prefix="fr-inc" x1={midX} y1={midY - 22} x2={midX} y2={midY + 42} color="rose" label="G" />
                        <SvgVector
                          prefix="fr-inc"
                          x1={midX}
                          y1={midY - 12}
                          x2={midX - Math.sin(rad) * 58}
                          y2={midY - 12 - Math.cos(rad) * 58}
                          color="blue"
                          label="N"
                        />
                        {Math.abs(inclineRes.fActual) > 1e-6 && (
                          <SvgVector
                            prefix="fr-inc"
                            x1={midX}
                            y1={midY}
                            x2={midX + friction * Math.cos(rad) * 58}
                            y2={midY - friction * Math.sin(rad) * 58}
                            color="emerald"
                            label="F_тр"
                          />
                        )}
                        {state.incline.pullP > 0 && (
                          <SvgVector
                            prefix="fr-inc"
                            x1={midX}
                            y1={midY - 30}
                            x2={midX + Math.cos(((ang + state.incline.betaDeg) * Math.PI) / 180) * 72}
                            y2={midY - 30 - Math.sin(((ang + state.incline.betaDeg) * Math.PI) / 180) * 72}
                            color="amber"
                            label="P"
                          />
                        )}
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>
            </div>
          </div>
        </>
      )}

      {state.mode === 'tipping' && (
        <>
          <MetricGrid>
            <MetricCard label="P_сдв = fG" value={fmtNum(tippingRes.pSlide, 1)} unit="Н" accent="blue" />
            <MetricCard label="P_опр = Gb/(2h)" value={fmtNum(tippingRes.pTip, 1)} unit="Н" accent="amber" />
            <MetricCard label="Критич. высота h_кр" value={fmtNum(tippingRes.hCrit, 3)} unit="м" accent="indigo" />
            <MetricCard
              label="Вердикт"
              value={
                tippingRes.verdict === 'rest'
                  ? 'Покой'
                  : tippingRes.verdict === 'slide'
                  ? 'Сдвиг'
                  : 'Опрокид.'
              }
              accent={tippingRes.verdict === 'rest' ? 'emerald' : 'rose'}
            />
          </MetricGrid>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-6 print:hidden">
            {(
              [
                { k: 'weightG', l: 'Вес G (Н)', step: 20, min: 1, max: 10000000 },
                { k: 'widthB', l: 'Ширина b (м)', step: 0.1, min: 0.01, max: 100 },
                { k: 'heightH', l: 'Высота H (м)', step: 0.1, min: 0.01, max: 100 },
                { k: 'forceP', l: 'Сила P (Н)', step: 10, min: 0, max: 10000000 },
                { k: 'armH', l: 'Плечо h (м)', step: 0.1, min: 0.01, max: state.tipping.heightH },
                { k: 'fStatic', l: 'Коэфф. f', step: 0.05, min: 0, max: 2 },
              ] as const
            ).map((f) => (
              <RangeField
                key={f.k}
                label={f.l}
                step={f.step}
                min={f.min}
                max={f.max}
                value={state.tipping[f.k]}
                onValue={(v) =>
                  setState((prev) => {
                    const tipping = { ...prev.tipping, [f.k]: v };
                    // сила не может быть приложена выше верха блока
                    tipping.armH = Math.min(tipping.armH, tipping.heightH);
                    return { ...prev, tipping };
                  })
                }
              />
            ))}
          </div>
        </>
      )}

      {state.mode === 'rolling' && (
        <>
          <MetricGrid>
            <MetricCard label="δ / R" value={fmtNum(rollingRes.fRollRatio, 5)} accent="emerald" hint={`сравни с f = ${state.rolling.fStatic}`} />
            <MetricCard label="P_кач" value={fmtNum(rollingRes.pRoll, 2)} unit="Н" accent="blue" />
            <MetricCard label="P_ск" value={fmtNum(rollingRes.pSlide, 2)} unit="Н" accent="amber" />
            <MetricCard
              label="Режим"
              value={
                rollingRes.state === 'rest'
                  ? 'Покой'
                  : rollingRes.state === 'roll'
                  ? 'Качение'
                  : 'Скольжение'
              }
              accent={rollingRes.state === 'rest' ? 'emerald' : 'indigo'}
            />
          </MetricGrid>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-6 print:hidden">
            {(
              [
                { k: 'weightG', l: 'Вес G (Н)', step: 100, min: 1, max: 10000000 },
                { k: 'radiusR', l: 'Радиус R (м)', step: 0.05, min: 0.01, max: 100 },
                { k: 'deltaMm', l: 'δ (мм)', step: 0.05, min: 0, max: 10 },
                { k: 'fStatic', l: 'f (скольж.)', step: 0.05, min: 0, max: 2 },
                { k: 'alphaDeg', l: 'Уклон α (°)', step: 1, min: 0, max: 89 },
                { k: 'pullP', l: 'Тяга P (Н)', step: 1, min: 0, max: 10000000 },
              ] as const
            ).map((f) => (
              <RangeField
                key={f.k}
                label={f.l}
                step={f.step}
                min={f.min}
                max={f.max}
                value={state.rolling[f.k]}
                onValue={(v) => setState((prev) => ({ ...prev, rolling: { ...prev.rolling, [f.k]: v } }))}
              />
            ))}
          </div>
        </>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Пошаговое решение</h2>
        {activeSteps.map((s, idx) => (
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
