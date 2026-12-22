'use client';

import React, { useState, useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { useScheme } from '@/hooks/useScheme';
import {
  ProblemType,
  BeamProblemInput,
  SteppedRodProblemInput,
  TorsionShaftProblemInput,
} from '@/types/mechanics';
import { FrameProblemInput } from '@/types/frame';
import { solveBeamProblem } from '@/core/solver/beamSolver';
import {
  solveSteppedRod,
  solveTorsionShaft,
} from '@/core/solver/rodAndShaftSolver';
import {
  generateSteppedRodAcademicSteps,
  generateTorsionAcademicSteps,
} from '@/core/academic/solutionGenerator';
import {
  BEAM_PRESETS,
  DEFAULT_STEPPED_ROD_PRESET,
  DEFAULT_TORSION_PRESET,
  TEXTBOOK_TORSION_PRESET,
  DEFAULT_FRAME_PRESET,
  FRAME_PRESETS,
} from '@/data/presets';
import { InteractiveBeamCanvas } from '@/components/editor/InteractiveBeamCanvas';
import { QuickTableForm } from '@/components/editor/QuickTableForm';
import { BeamDiagramsRenderer } from '@/components/diagrams/BeamDiagramsRenderer';
import {
  AcademicSolutionView,
  KatexBlock,
} from '@/components/academic/AcademicSolutionView';
import { SteppedRodCanvas } from '@/components/stepped-rod/SteppedRodCanvas';
import { SteppedRodTableForm } from '@/components/stepped-rod/SteppedRodTableForm';
import { SteppedRodDiagramsRenderer } from '@/components/stepped-rod/SteppedRodDiagramsRenderer';
import { FrameWorkspace } from '@/components/frame/FrameWorkspace';
import { TorsionShaftForm } from '@/components/torsion/TorsionShaftForm';
import { TorsionShaftDiagrams } from '@/components/torsion/TorsionShaftDiagrams';
import { SectionBuilder } from '@/components/sections/SectionBuilder';
import { SECTION_PRESETS, SectionPart } from '@/core/sections/profiles';
import { MetricCard, MetricGrid } from '@/components/ui/SolverPrimitives';
import { fmtNum } from '@/core/math';
import {
  Compass,
  Layers,
  RotateCw,
  Maximize2,
  Sliders,
  GitBranch,
} from 'lucide-react';
import { MathText } from '@/components/ui/MathText';
import { useTidyLabels } from '@/components/ui/useTidyLabels';

type ExtendedModuleType = ProblemType | 'frame';

// Готовые схемы каждого модуля — образец для проверки ссылок и сохраненных схем
const BEAM_EXAMPLES = BEAM_PRESETS.map((p) => p.data);
const FRAME_EXAMPLES = [DEFAULT_FRAME_PRESET, ...FRAME_PRESETS.map((p) => p.data)];
const ROD_EXAMPLES = [DEFAULT_STEPPED_ROD_PRESET];
const SHAFT_EXAMPLES = [DEFAULT_TORSION_PRESET, TEXTBOOK_TORSION_PRESET];
const SECTION_EXAMPLES = SECTION_PRESETS.map((p) => p.parts);

const MODULE_TABS: Array<{
  id: ExtendedModuleType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  ringClass: string;
  idleClass: string;
}> = [
  {
    id: 'beam',
    label: '1. Балки (N, Q, M)',
    icon: Sliders,
    activeClass: 'bg-[#1F2937]',
    ringClass: 'ring-[#1F2937]/30',
    idleClass: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  },
  {
    id: 'frame',
    label: '2. Плоские рамы 2D (с шарниром C)',
    icon: GitBranch,
    activeClass: 'bg-[#065F46]',
    ringClass: 'ring-[#065F46]/30',
    idleClass: 'bg-emerald-50 text-[#065F46] hover:bg-emerald-100',
  },
  {
    id: 'stepped_rod',
    label: '3. Ступенчатые стержни',
    icon: Maximize2,
    activeClass: 'bg-[#1F2937]',
    ringClass: 'ring-[#1F2937]/30',
    idleClass: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  },
  {
    id: 'torsion_shaft',
    label: '4. Кручение валов',
    icon: RotateCw,
    activeClass: 'bg-[#1F2937]',
    ringClass: 'ring-[#1F2937]/30',
    idleClass: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  },
  {
    id: 'cross_section',
    label: '5. Сечения (ГОСТ)',
    icon: Layers,
    activeClass: 'bg-[#1F2937]',
    ringClass: 'ring-[#1F2937]/30',
    idleClass: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  },
];

export const SopromatPlatform: React.FC = () => {
  const [activeModule, setActiveModule] = useState<ExtendedModuleType>('beam');

  // у каждого модуля своя история отмены; kind совпадает с id вкладки
  const beam = useScheme<BeamProblemInput>('beam', BEAM_PRESETS[0].data, BEAM_EXAMPLES);
  const frame = useScheme<FrameProblemInput>('frame', DEFAULT_FRAME_PRESET, FRAME_EXAMPLES);
  const rod = useScheme<SteppedRodProblemInput>('stepped_rod', DEFAULT_STEPPED_ROD_PRESET, ROD_EXAMPLES);
  const shaft = useScheme<TorsionShaftProblemInput>('torsion_shaft', DEFAULT_TORSION_PRESET, SHAFT_EXAMPLES);
  const section = useScheme<SectionPart[]>('cross_section', SECTION_PRESETS[0].parts, SECTION_EXAMPLES);

  const { data: beamInput, set: setBeamInput } = beam;
  const { data: frameInput, set: setFrameInput } = frame;
  const { data: rodInput, set: setRodInput } = rod;
  const { data: shaftInput, set: setShaftInput } = shaft;
  const { data: sectionParts, set: setSectionParts } = section;

  const schemes = { beam, frame, stepped_rod: rod, torsion_shaft: shaft, cross_section: section };

  const beamOutput = useMemo(() => solveBeamProblem(beamInput), [beamInput]);
  const rodOutput = useMemo(() => solveSteppedRod(rodInput), [rodInput]);
  const shaftOutput = useMemo(() => solveTorsionShaft(shaftInput), [shaftInput]);

  // общий порядок в подписях всех схем платформы
  const diagramsRef = useTidyLabels();

  const rodSteps = useMemo(
    () => generateSteppedRodAcademicSteps(rodInput, rodOutput),
    [rodInput, rodOutput]
  );
  const shaftSteps = useMemo(
    () => generateTorsionAcademicSteps(shaftInput, shaftOutput),
    [shaftInput, shaftOutput]
  );

  return (
    <div ref={diagramsRef} className="space-y-4 md:space-y-6">
      {/* Панель переключения 5 модулей Сопромата и Строймеха */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs md:p-4 print:hidden">
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#065F46] md:text-xs">
              <Compass className="h-4 w-4 shrink-0" />
              <span className="truncate">Интерактивный САПР-конструктор • Кафедра ПГС</span>
            </div>
            <h1 className="text-base font-extrabold leading-tight tracking-tight text-[#1F2937] md:text-lg">
              Статика, Сопротивление материалов и Строительная механика
            </h1>
          </div>

          <nav
            aria-label="Модули Сопромата"
            className="scrollbar-none -mx-3 flex snap-x gap-2 overflow-x-auto whitespace-nowrap px-3 py-1 md:mx-0 md:flex-wrap md:gap-1.5 md:overflow-visible md:px-0 md:whitespace-normal [&>button]:shrink-0 [&>button]:snap-start"
          >
            {MODULE_TABS.map((tab) => {
              const isActive = activeModule === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveModule(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2.5 text-xs font-bold transition md:px-3 md:py-2 ${
                    isActive
                      ? `${tab.activeClass} text-white shadow-md ring-2 ring-offset-1 ${tab.ringClass}`
                      : tab.idleClass
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span><MathText>{tab.label}</MathText></span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <SchemeToolbar
        scheme={schemes[activeModule] as typeof beam}
        targets={Object.values(schemes)}
        onOpenKind={(kind) => setActiveModule(kind as ExtendedModuleType)}
      />

      {activeModule === 'beam' && (
        <>
          <div className="flex flex-col gap-2 rounded-lg border border-gray-300 bg-white p-3 shadow-xs md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 md:p-3.5 print:hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600 md:text-xs">
              Типовые расчетные схемы из задачников и РГР:
            </span>
            <div className="scrollbar-none -mx-3 flex gap-2 overflow-x-auto whitespace-nowrap px-3 pb-0.5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:whitespace-normal">
              {BEAM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBeamInput(preset.data)}
                  className="shrink-0 rounded border border-gray-300 bg-[#F8F9FA] px-3 py-2 text-xs font-semibold text-[#1F2937] transition hover:border-[#065F46] hover:bg-[#065F46]/5 active:bg-[#065F46]/10 md:py-1.5"
                  title={preset.sourceNote}
                ><MathText>
                  {preset.title}
                </MathText></button>
              ))}
            </div>
          </div>

          <div className="print:hidden">
            <InteractiveBeamCanvas input={beamInput} onChange={setBeamInput} />
          </div>

          <div className="print:hidden">
            <QuickTableForm input={beamInput} onChange={setBeamInput} />
          </div>

          <BeamDiagramsRenderer input={beamInput} solverOutput={beamOutput} />

          <AcademicSolutionView input={beamInput} solverOutput={beamOutput} />
        </>
      )}

      {activeModule === 'frame' && (
        <FrameWorkspace input={frameInput} onChange={setFrameInput} />
      )}

      {activeModule === 'stepped_rod' && (
        <div className="space-y-6">
          <div className="print:hidden">
            <SteppedRodCanvas
              input={rodInput}
              output={rodOutput}
              onChange={setRodInput}
            />
          </div>

          <div className="print:hidden">
            <SteppedRodTableForm input={rodInput} onChange={setRodInput} />
          </div>

          <SteppedRodDiagramsRenderer input={rodInput} output={rodOutput} />

          <div className="rounded-lg border border-gray-300 bg-white p-3 shadow-sm md:p-6">
            <h2 className="mb-4 border-b border-gray-200 pb-2 text-base font-bold text-[#1F2937] md:text-lg">
              Расчетно-пояснительная записка: Растяжение-сжатие ступенчатого стержня
            </h2>
            <div className="space-y-3">
              {rodSteps.map((s, idx) => (
                <div key={idx} className="rounded border border-gray-200 bg-[#F8F9FA] p-3.5">
                  {s.label && (
                    <div className="mb-1 text-sm font-semibold text-gray-800"><MathText>{s.label}</MathText></div>
                  )}
                  <KatexBlock math={s.katex} />
                  {s.note && (
                    <div className="mt-2 text-xs font-bold text-[#065F46]"><MathText>{s.note}</MathText></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeModule === 'torsion_shaft' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-lg border border-gray-300 bg-white p-3 shadow-xs print:hidden">
            <span className="w-full text-[11px] font-bold uppercase tracking-wider text-gray-600 md:w-auto md:self-center">
              Примеры:
            </span>
            {[
              { label: 'Ступенчатый вал (квадрат, круг, кольцо)', data: DEFAULT_TORSION_PRESET },
              { label: 'Круглый вал из учебника (§4.7)', data: TEXTBOOK_TORSION_PRESET },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setShaftInput(preset.data)}
                className="rounded border border-gray-300 bg-[#F8F9FA] px-3 py-2 text-xs font-semibold hover:border-[#065F46] md:py-1.5"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="print:hidden">
            <TorsionShaftForm input={shaftInput} onChange={setShaftInput} />
          </div>

          <TorsionShaftDiagrams input={shaftInput} output={shaftOutput} />

          <MetricGrid>
            <MetricCard label="Момент в заделке" value={fmtNum(shaftOutput.reactionMomentWall_kNm, 2)} unit="кН·м" accent="slate" />
            <MetricCard
              label="Прочность: τ_max"
              value={fmtNum(shaftOutput.maxShearStress_MPa, 1)}
              unit="МПа"
              hint={`${shaftOutput.isStrengthOk ? 'Обеспечена' : 'НЕ обеспечена'}: [τ] = ${shaftInput.allowableShearStress_MPa} МПа`}
              accent={shaftOutput.isStrengthOk ? 'emerald' : 'rose'}
            />
            <MetricCard
              label="Жесткость: θ_max"
              value={fmtNum(shaftOutput.maxThetaDegPerM, 3)}
              unit="град/м"
              hint={`${shaftOutput.isStiffnessOk ? 'Обеспечена' : 'НЕ обеспечена'}: [θ] = ${shaftInput.allowableTwistDegPerMeter} град/м`}
              accent={shaftOutput.isStiffnessOk ? 'emerald' : 'rose'}
            />
            <MetricCard label="Наибольший угол поворота" value={fmtNum(shaftOutput.maxTwistAngleAbs_deg, 3)} unit="°" accent="indigo" />
          </MetricGrid>

          <div className="rounded-lg border border-gray-300 bg-white p-3 shadow-sm md:p-6">
            <h2 className="mb-4 border-b border-gray-200 pb-2 text-base font-bold md:text-lg">
              Расчетно-пояснительная записка: Кручение ступенчатого вала
            </h2>
            <div className="space-y-3">
              {shaftSteps.map((s, idx) => (
                <div key={idx} className="rounded border border-gray-200 bg-[#F8F9FA] p-3">
                  {s.label && <div className="text-sm font-semibold"><MathText>{s.label}</MathText></div>}
                  <KatexBlock math={s.katex} />
                  {s.note && (
                    <div className="mt-2 text-xs font-bold text-[#065F46]"><MathText>{s.note}</MathText></div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeModule === 'cross_section' && (
        <SectionBuilder parts={sectionParts} onChange={setSectionParts} />
      )}
    </div>
  );
};
