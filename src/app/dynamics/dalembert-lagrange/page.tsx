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
  SvgArrowDefs,
  SvgMomentArc,
  SvgVector,
} from '@/components/statics/SvgHelpers';
import { KatexFormula } from '@/components/ui/KatexFormula';
import {
  DALEMBERT_LAGRANGE_PRESETS,
  DalembertLagrangeMode,
  DalembertLagrangeState,
  DalembertMotionKind,
  GeneralEqSystemKind,
  VirtualMechanismKind,
  solveDalembertLagrange,
} from '@/core/dynamics/dalembertLagrange';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'dalembert-lagrange')!;
const sectionMeta = getSectionMeta('dynamics');

const MODES: { id: DalembertLagrangeMode; label: string }[] = [
  { id: 'dalembert', label: 'Принцип д’Аламбера (§8)' },
  { id: 'virtual_work', label: 'Возможные перемещения (§9)' },
  { id: 'general_equation', label: 'Общее уравнение (§10)' },
];

export default function DalembertLagrangePage() {
  const scheme = useScheme<DalembertLagrangeState>(
    'dalembert-lagrange',
    () => structuredClone(DALEMBERT_LAGRANGE_PRESETS[0].value),
    DALEMBERT_LAGRANGE_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(DALEMBERT_LAGRANGE_PRESETS, state);

  const result = useMemo(() => solveDalembertLagrange(state), [state]);

  const patch = <K extends keyof DalembertLagrangeState>(
    key: K,
    val: DalembertLagrangeState[K]
  ) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#dyn-8"
    >
      <PresetBar
        presets={DALEMBERT_LAGRANGE_PRESETS}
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
        {state.mode === 'dalembert' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'transl', label: 'Поступательное движение' },
                { id: 'rot', label: 'Вращение вокруг оси O' },
                { id: 'planar', label: 'Плоское движение' },
              ] as { id: DalembertMotionKind; label: string }[]).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => patch('daKind', k.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    state.daKind === k.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                ><MathText>
                  {k.label}
                </MathText></button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Масса m (кг)</span>
                <NumberInput type="number" step="any" value={state.daMass} onChange={(e) => patch('daMass', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>

              {state.daKind !== 'rot' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Ускорение a_C (м/с²)</MathText></span>
                    <NumberInput type="number" step="any" value={state.daAc} onChange={(e) => patch('daAc', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Угол a_C к X (°)</MathText></span>
                    <NumberInput type="number" step="any" value={state.daAcAngleDeg} onChange={(e) => patch('daAcAngleDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}

              {state.daKind !== 'transl' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>J_C (кг·м²)</MathText></span>
                    <NumberInput type="number" step="any" value={state.daJc} onChange={(e) => patch('daJc', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угловое ε (рад/с²)</span>
                    <NumberInput type="number" step="any" value={state.daEpsilon} onChange={(e) => patch('daEpsilon', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}

              {state.daKind === 'rot' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700"><MathText>Эксцентриситет r_C (м)</MathText></span>
                    <NumberInput type="number" step="any" value={state.daRc} onChange={(e) => patch('daRc', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угловая ω (рад/с)</span>
                    <NumberInput type="number" step="any" value={state.daOmega} onChange={(e) => patch('daOmega', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угол луча OC (°)</span>
                    <NumberInput type="number" step="any" value={state.daPhiAngleDeg} onChange={(e) => patch('daPhiAngleDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}

              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Активная ΣP_x (Н)</MathText></span>
                <NumberInput type="number" step="any" value={state.daActiveFx} onChange={(e) => patch('daActiveFx', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>Активная ΣP_y (Н)</MathText></span>
                <NumberInput type="number" step="any" value={state.daActiveFy} onChange={(e) => patch('daActiveFy', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              {state.daKind !== 'transl' && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700"><MathText>Активный ΣM^a (Н·м)</MathText></span>
                  <NumberInput type="number" step="any" value={state.daActiveMc} onChange={(e) => patch('daActiveMc', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                </label>
              )}
            </div>
          </div>
        )}

        {state.mode === 'virtual_work' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'lever', label: 'Рычаг' },
                { id: 'wedge', label: 'Клин / наклонная плоскость' },
                { id: 'pulley', label: 'Полиспаст' },
              ] as { id: VirtualMechanismKind; label: string }[]).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => patch('vwKind', k.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    state.vwKind === k.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                ><MathText>
                  {k.label}
                </MathText></button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Груз G (Н)</span>
                <NumberInput type="number" step="any" value={state.vwLoadG} onChange={(e) => patch('vwLoadG', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>

              {state.vwKind === 'lever' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Плечо груза a (м)</span>
                    <NumberInput type="number" step="any" value={state.vwArmA} onChange={(e) => patch('vwArmA', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Плечо силы b (м)</span>
                    <NumberInput type="number" step="any" value={state.vwArmB} onChange={(e) => patch('vwArmB', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угол силы P (°)</span>
                    <NumberInput type="number" step="any" value={state.vwEffortAngleDeg} onChange={(e) => patch('vwEffortAngleDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}

              {state.vwKind === 'wedge' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угол клина α (°)</span>
                    <NumberInput type="number" step="any" value={state.vwSlopeDeg} onChange={(e) => patch('vwSlopeDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="font-bold text-slate-700">Направление силы P</span>
                    <select
                      value={state.vwWedgeForceDir}
                      onChange={(e) => patch('vwWedgeForceDir', e.target.value as 'horizontal' | 'along_slope')}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      <option value="horizontal">Горизонтально (P = G·tg α)</option>
                      <option value="along_slope">Вдоль плоскости (P = G·sin α)</option>
                    </select>
                  </label>
                </>
              )}

              {state.vwKind === 'pulley' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Кратность k</span>
                    <NumberInput type="number" min={1} max={12} step={1} value={state.vwPulleyK} onChange={(e) => patch('vwPulleyK', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">КПД η (0.1–1)</span>
                    <NumberInput type="number" min={0.1} max={1} step={0.05} value={state.vwPulleyEta} onChange={(e) => patch('vwPulleyEta', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}
            </div>
          </div>
        )}

        {state.mode === 'general_equation' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'atwood', label: 'Машина Атвуда + блок' },
                { id: 'rolling_slope', label: 'Качение по склону' },
                { id: 'incline_drum', label: 'Груз + склон + блок' },
              ] as { id: GeneralEqSystemKind; label: string }[]).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => patch('geKind', k.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    state.geKind === k.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                ><MathText>
                  {k.label}
                </MathText></button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {state.geKind !== 'rolling_slope' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Масса m₁ (кг)</span>
                    <NumberInput type="number" step="any" value={state.geM1} onChange={(e) => patch('geM1', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Масса m₂ (кг)</span>
                    <NumberInput type="number" step="any" value={state.geM2} onChange={(e) => patch('geM2', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700"><MathText>
                  {state.geKind === 'rolling_slope' ? 'Масса катка m (кг)' : 'Масса блока m_б (кг)'}
                </MathText></span>
                <NumberInput type="number" step="any" value={state.geMDrum} onChange={(e) => patch('geMDrum', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-bold text-slate-700">Радиус R (м)</span>
                <NumberInput type="number" step="any" value={state.geRadius} onChange={(e) => patch('geRadius', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              {state.geKind !== 'atwood' && (
                <>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Угол склона α (°)</span>
                    <NumberInput type="number" step="any" value={state.geSlopeDeg} onChange={(e) => patch('geSlopeDeg', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-700">Коэф. трения f</span>
                    <NumberInput type="number" step="0.01" value={state.geFriction} onChange={(e) => patch('geFriction', Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono" />
                  </label>
                </>
              )}
              {state.geKind === 'rolling_slope' && (
                <label className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700">Форма тела</span>
                  <select
                    value={state.geRollShape}
                    onChange={(e) => patch('geRollShape', e.target.value as 'disk' | 'ring' | 'sphere')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  >
                    <option value="disk">Диск / цилиндр (c=0.5)</option>
                    <option value="ring">Кольцо / труба (c=1.0)</option>
                    <option value="sphere">Шар (c=0.4)</option>
                  </select>
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {!result.ok && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><MathText>{result.error}</MathText></span>
        </div>
      )}

      {result.ok && result.mode === 'dalembert' && (
        <>
          <MetricGrid>
            <MetricCard label="Сила инерции |Φ|" value={fmtNum(result.phiMag, 2)} unit="Н" accent="rose" />
            <MetricCard label="Момент M_C^Φ" value={fmtNum(result.mPhi, 2)} unit="Н·м" accent="indigo" />
            <MetricCard label="Реакция связи |R|" value={fmtNum(result.rReacMag, 2)} unit="Н" hint={`(${fmtNum(result.rxReac, 1)}; ${fmtNum(result.ryReac, 1)})`} accent="emerald" />
            <MetricCard
              label={result.kind === 'rot' ? 'J_O = J_C + mr_C²' : 'M_связи'}
              value={result.kind === 'rot' ? fmtNum(result.jo, 4) : fmtNum(result.mReac, 2)}
              unit={result.kind === 'rot' ? 'кг·м²' : 'Н·м'}
              accent="amber"
            />
          </MetricGrid>

          <SvgDiagramFrame
            title="Кинетостатическая расчётная схема (принцип д’Аламбера)"
            subtitle="Активные силы — синим, условные силы и моменты инерции — красным пунктиром, реакция — зелёным"
          >
            <svg viewBox="0 0 420 220" className="mx-auto h-auto w-full max-w-[440px]">
              <SvgArrowDefs prefix="dl-da" />
              {result.kind === 'rot' ? (
                <>
                  <circle cx="210" cy="110" r="6" fill="#0F172A" />
                  <text x="196" y="106" fontSize="12" fontWeight="800" fill="#0F172A">O</text>
                  <line x1="210" y1="110" x2="290" y2="70" stroke="#475569" strokeWidth="3" />
                  <circle cx="290" cy="70" r="10" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.2" />
                  <text x="290" y="52" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">C</text>
                  <SvgVector prefix="dl-da" x1={290} y1={70} x2={355} y2={38} color="rose" dashed label="Φⁿ" />
                  <SvgVector prefix="dl-da" x1={290} y1={70} x2={265} y2={125} color="rose" dashed label="Φᵗ" />
                  <SvgMomentArc prefix="dl-da" cx={210} cy={110} radius={34} value={result.mOPhi} color="rose" label="M_O^Φ" />
                  <SvgVector prefix="dl-da" x1={210} y1={110} x2={160} y2={150} color="emerald" label="R_O" />
                </>
              ) : (
                <>
                  <rect x="155" y="75" width="110" height="70" rx="10" fill="#FEF3C7" fillOpacity="0.6" stroke="#B45309" strokeWidth="2.2" />
                  <circle cx="210" cy="110" r="4" fill="#0F172A" />
                  <text x="210" y="99" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">C</text>
                  {(() => {
                    const pLen = result.phiMag > 1e-6 ? 70 : 0;
                    const ux = result.phiX / Math.max(result.phiMag, 1e-6);
                    const uy = result.phiY / Math.max(result.phiMag, 1e-6);
                    return (
                      <>
                        {pLen > 0 && (
                          <SvgVector prefix="dl-da" x1={210} y1={110} x2={210 + ux * pLen} y2={110 - uy * pLen} color="rose" dashed label="Φ" />
                        )}
                        <SvgVector prefix="dl-da" x1={210} y1={110} x2={210 - ux * 55} y2={110 + uy * 55} color="blue" label="a_C" />
                        {result.kind === 'planar' && (
                          <SvgMomentArc prefix="dl-da" cx={210} cy={110} radius={36} value={result.mPhi} color="rose" label="M^Φ" />
                        )}
                      </>
                    );
                  })()}
                </>
              )}
            </svg>
          </SvgDiagramFrame>
        </>
      )}

      {result.ok && result.mode === 'virtual_work' && (
        <>
          <MetricGrid>
            <MetricCard label="Уравновешивающая сила P" value={fmtNum(result.effortP, 2)} unit="Н" accent="emerald" />
            <MetricCard label="Выигрыш в силе G/P" value={fmtNum(result.mechAdvantage, 2)} unit="×" accent="amber" />
            <MetricCard label={result.kind === 'pulley' ? 'С учётом КПД P_реал' : 'Реакция связи'} value={fmtNum(result.kind === 'pulley' ? result.effortPReal : result.reactionR, 2)} unit="Н" accent="blue" />
            <MetricCard label="Проверка ΣδA^a" value={fmtNum(result.virtualWorkCheck, 5)} unit="Дж" accent="slate" />
          </MetricGrid>

          <SvgDiagramFrame title="Схема механизма и виртуальные перемещения" subtitle="δs_A и δs_B связаны геометрической связью">
            <svg viewBox="0 0 420 175" className="mx-auto h-auto w-full max-w-[440px]">
              <SvgArrowDefs prefix="dl-vw" />
              {result.kind === 'lever' && (
                <>
                  <line x1="70" y1="88" x2="350" y2="88" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
                  <polygon points="165,88 150,120 180,120" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                  <text x="165" y="138" textAnchor="middle" fontSize="11" fontWeight="800">O</text>
                  <SvgVector prefix="dl-vw" x1={70} y1={88} x2={70} y2={148} color="amber" label={`G=${state.vwLoadG} Н`} />
                  <SvgVector prefix="dl-vw" x1={350} y1={88} x2={350} y2={142} color="emerald" label={`P=${fmtNum(result.effortP, 1)} Н`} />
                  <text x="118" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">a = {state.vwArmA} м</text>
                  <text x="258" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">b = {state.vwArmB} м</text>
                </>
              )}
              {result.kind === 'wedge' && (() => {
                const clampedDeg = Math.min(40, Math.max(8, state.vwSlopeDeg));
                const rad = (clampedDeg * Math.PI) / 180;
                const x0 = 60;
                const x1 = 340;
                const yBase = 148;
                const h = Math.min(110, (x1 - x0) * Math.tan(rad));
                const yTop = yBase - h;
                const midX = (x0 + x1) * 0.52;
                const midY = yBase - ((midX - x0) / (x1 - x0)) * h;
                const bw = 44;
                const bh = 28;
                return (
                  <>
                    <polygon points={`${x0},${yBase} ${x1},${yBase} ${x1},${yTop}`} fill="#F1F5F9" stroke="#334155" strokeWidth="2" />
                    <g transform={`translate(${midX}, ${midY}) rotate(${-Math.atan2(h, x1 - x0) * 180 / Math.PI})`}>
                      <rect x={-bw / 2} y={-bh} width={bw} height={bh} rx="4" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
                    </g>
                    <SvgVector prefix="dl-vw" x1={midX} y1={midY - 14} x2={midX} y2={Math.min(168, midY + 42)} color="amber" label="G" />
                    <SvgVector prefix="dl-vw" x1={midX - 58} y1={midY - 14} x2={midX - 10} y2={midY - 14} color="emerald" label={`P=${fmtNum(result.effortP, 1)} Н`} />
                    <text x={x0 + 48} y={yBase - 8} fontSize="11" fontWeight="700" fill="#334155">α = {state.vwSlopeDeg}°</text>
                  </>
                );
              })()}
              {result.kind === 'pulley' && (
                <>
                  <line x1="120" y1="22" x2="300" y2="22" stroke="#0F172A" strokeWidth="4" />
                  <circle cx="200" cy="52" r="18" fill="#F8FAFC" stroke="#334155" strokeWidth="2" />
                  <circle cx="200" cy="108" r="18" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
                  <line x1="182" y1="52" x2="182" y2="108" stroke="#475569" strokeWidth="2" />
                  <line x1="218" y1="52" x2="218" y2="108" stroke="#475569" strokeWidth="2" />
                  <SvgVector prefix="dl-vw" x1={200} y1={126} x2={200} y2={162} color="amber" label={`G=${state.vwLoadG} Н`} />
                  <SvgVector prefix="dl-vw" x1={262} y1={52} x2={262} y2={108} color="emerald" label={`P=${fmtNum(result.effortP, 1)} Н`} />
                  <text x="200" y="112" textAnchor="middle" fontSize="10" fontWeight="800" fill="#B45309">k={state.vwPulleyK}</text>
                </>
              )}
            </svg>
          </SvgDiagramFrame>
        </>
      )}

      {result.ok && result.mode === 'general_equation' && (
        <MetricGrid>
          <MetricCard label="Ускорение a" value={fmtNum(result.accel, 3)} unit="м/с²" accent="amber" />
          <MetricCard label="Угловое ε = a/R" value={fmtNum(result.epsilon, 3)} unit="рад/с²" accent="indigo" />
          {result.kind === 'rolling_slope' ? (
            <>
              <MetricCard label="Сила трения F_тр" value={fmtNum(result.frictionForce, 2)} unit="Н" accent="blue" />
              <MetricCard
                label="Мин. трение f_min"
                value={fmtNum(result.minFrictionNoSlip, 3)}
                hint={state.geFriction >= result.minFrictionNoSlip ? 'Без скольжения' : 'Скользит!'}
                accent={state.geFriction >= result.minFrictionNoSlip ? 'emerald' : 'rose'}
              />
            </>
          ) : (
            <>
              <MetricCard label="Натяжение T₁" value={fmtNum(result.tension1, 2)} unit="Н" accent="blue" />
              <MetricCard label="Натяжение T₂" value={fmtNum(result.tension2, 2)} unit="Н" accent="emerald" />
            </>
          )}
        </MetricGrid>
      )}

      {result.ok && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 text-xs text-slate-700">
              <div className="font-bold text-amber-950">Общее уравнение динамики (§10)</div>
              <div className="mt-1">
                <KatexFormula math="\sum \delta A_i^a + \sum \delta A_i^\Phi = 0" />
              </div>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-xs text-slate-700">
              <div className="font-bold text-indigo-950">Классификация связей (§9)</div>
              <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
                <span>• Стационарные / нестационарные</span>
                <span>• Идеальные / неидеальные</span>
                <span>• Удерживающие / неудерживающие</span>
                <span>• Голономные / неголономные</span>
              </div>
            </div>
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
