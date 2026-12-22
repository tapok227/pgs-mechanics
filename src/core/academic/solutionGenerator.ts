import {
  BeamProblemInput,
  BeamSolverOutput,
  BeamSegmentAnalysis,
  SteppedRodProblemInput,
  TorsionShaftProblemInput,
} from '../../types/mechanics';
import {
  SteppedRodSolverOutput,
  TorsionSolverOutput,
  computeTorsionSectionProps,
} from '../solver/rodAndShaftSolver';
import { FrameProblemInput, FrameSolverOutput } from '../../types/frame';
import { GOST_8239_IBEAMS } from '../solver/beamSolver';
import { texSym } from '../math/katexFormat';

// ============================================================================
// СТРУКТУРА АКАДЕМИЧЕСКОГО ДОКУМЕНТА (РАСЧЕТНО-ПОЯСНИТЕЛЬНОЙ ЗАПИСКИ)
// ============================================================================

export interface AcademicFormulaStep {
  label?: string;       // Пояснение перед формулой
  katex: string;        // Строка LaTeX/KaTeX (display mode)
  note?: string;        // Вывод после формулы (например, о растянутых волокнах)
}

export interface AcademicSegmentBlock {
  segmentIndex: number;
  intervalTitle: string;
  boundsKatex: string;
  segmentData: BeamSegmentAnalysis;
  steps: AcademicFormulaStep[];
}

export interface AcademicSolutionDocument {
  title: string;
  subtitle: string;
  fbdSection: {
    description: string;
    steps: AcademicFormulaStep[];
  };
  staticsSection: {
    steps: AcademicFormulaStep[];
    verificationStep: AcademicFormulaStep;
    isVerified: boolean;
  };
  sectionsMethod: {
    introText: string;
    segmentBlocks: AcademicSegmentBlock[];
  };
  strengthSection: {
    steps: AcademicFormulaStep[];
    isStrengthOk: boolean;
    conclusionText: string;
  };
}

// ============================================================================
// ВСПОМОГАТЕЛЬНЫЕ ФОРМАТТЕРЫ ДЛЯ АКАДЕМИЧЕСКОЙ ЗАПИСИ В KATEX
// ============================================================================

function fmtNum(n: number, decimals = 2): string {
  const clean = Math.abs(n) < 1e-7 ? 0 : Number(n.toFixed(decimals));
  return clean.toString();
}

/**
 * Форматирует слагаемое со знаком для цепочки подстановки: "+ 15 \cdot 4" или "- 10 \cdot 2"
 */
function fmtSignedTerm(coeff: number, expr: string, isFirst: boolean): string {
  if (Math.abs(coeff) < 1e-6) return '';
  const sign = coeff >= 0 ? (isFirst ? '' : ' + ') : isFirst ? '-' : ' - ';
  return `${sign}${expr}`;
}

function fiberDescriptionRu(M: number): string {
  if (Math.abs(M) < 1e-4) return 'изгибающий момент равен нулю';
  return M > 0
    ? 'растянуты нижние волокна (ордината эпюры M откладывается вниз)'
    : 'растянуты верхние волокна (ордината эпюры M откладывается вверх)';
}

// ============================================================================
// 1. ГЕНЕРАТОР АКАДЕМИЧЕСКОГО РЕШЕНИЯ ДЛЯ БАЛКИ (ИЗГИБ И МЕТОД СЕЧЕНИЙ)
// ============================================================================

export function generateBeamAcademicSolution(
  input: BeamProblemInput,
  output: BeamSolverOutput
): AcademicSolutionDocument {
  const fbdSteps: AcademicFormulaStep[] = [];

  // 1. Разложение наклонных сосредоточенных сил и замена распределенных нагрузок
  for (const load of input.loads) {
    if (load.kind === 'point_force') {
      const rad = (load.angleDeg * Math.PI) / 180;
      const Fx = load.magnitude * Math.cos(rad);
      const Fy = load.magnitude * Math.sin(rad);
      const absAngle = Math.abs(load.angleDeg);

      if (Math.abs(absAngle - 90) > 1e-3 && Math.abs(absAngle) > 1e-3) {
        fbdSteps.push({
          label: `Раскладываем сосредоточенную силу ${load.label} = ${load.magnitude} кН (при x = ${load.x} м, угол α = ${load.angleDeg}°) на координатные оси Ox и Oy:`,
          katex: `\\begin{aligned}
            ${texSym(load.label, 'x')} &= ${texSym(load.label)} \\cdot \\cos(${load.angleDeg}^\\circ) = ${load.magnitude} \\cdot ${fmtNum(Math.cos(rad), 4)} = ${fmtNum(Fx)}\\text{ кН}; \\\\
            ${texSym(load.label, 'y')} &= ${texSym(load.label)} \\cdot \\sin(${load.angleDeg}^\\circ) = ${load.magnitude} \\cdot ${fmtNum(Math.sin(rad), 4)} = ${fmtNum(Fy)}\\text{ кН}.
          \\end{aligned}`,
        });
      } else {
        fbdSteps.push({
          label: `Сосредоточенная сила ${load.label} в сечении x = ${load.x} м:`,
          katex: `${texSym(load.label, 'x')} = ${fmtNum(Fx)}\\text{ кН}, \\quad ${texSym(load.label, 'y')} = ${fmtNum(Fy)}\\text{ кН}.`,
        });
      }
    } else if (load.kind === 'distributed') {
      const L_q = Number((load.xEnd - load.xStart).toFixed(4));
      if (Math.abs(load.qStart - load.qEnd) < 1e-5) {
        // Равномерно распределенная нагрузка
        const Q_val = load.qStart * L_q;
        const x_c = load.xStart + L_q / 2;
        fbdSteps.push({
          label: `Заменяем равномерно распределенную нагрузку ${load.label} = ${load.qStart} кН/м на участке [${load.xStart}; ${load.xEnd}] м (длиной l = ${L_q} м) сосредоточенной равнодействующей силой Q_${load.label}, приложенной в середине участка:`,
          katex: `Q_{${texSym(load.label)}} = q \\cdot l = ${load.qStart} \\cdot ${L_q} = ${fmtNum(Q_val)}\\text{ кН}, \\quad x_C = ${load.xStart} + \\frac{${L_q}}{2} = ${fmtNum(x_c)}\\text{ м}.`,
        });
      } else if (Math.abs(load.qStart) < 1e-5 || Math.abs(load.qEnd) < 1e-5) {
        // Треугольная нагрузка
        const q_max = Math.max(Math.abs(load.qStart), Math.abs(load.qEnd));
        const Q_val = 0.5 * q_max * L_q;
        const isIncreasing = Math.abs(load.qEnd) > Math.abs(load.qStart);
        const x_c = isIncreasing
          ? load.xStart + (2 / 3) * L_q
          : load.xStart + (1 / 3) * L_q;
        fbdSteps.push({
          label: `Заменяем линейно распределенную (треугольную) нагрузку ${load.label} на участке [${load.xStart}; ${load.xEnd}] м равнодействующей силой Q_${load.label} на расстоянии 1/3 длины участка от максимальной ординаты q_max:`,
          katex: `Q_{${texSym(load.label)}} = \\frac{1}{2} q_{\\max} \\cdot l = \\frac{1}{2} \\cdot ${q_max} \\cdot ${L_q} = ${fmtNum(Q_val)}\\text{ кН}, \\quad x_C = ${fmtNum(x_c)}\\text{ м}.`,
        });
      } else {
        // Трапециевидная нагрузка
        const Q_val = 0.5 * (load.qStart + load.qEnd) * L_q;
        const x_c =
          load.xStart +
          (L_q * (load.qStart + 2 * load.qEnd)) / (3 * (load.qStart + load.qEnd));
        fbdSteps.push({
          label: `Заменяем трапециевидную нагрузку ${load.label} на участке [${load.xStart}; ${load.xEnd}] м равнодействующей Q_${load.label}:`,
          katex: `Q_{${texSym(load.label)}} = \\frac{q_{\\min} + q_{\\max}}{2} \\cdot l = \\frac{${load.qStart} + ${load.qEnd}}{2} \\cdot ${L_q} = ${fmtNum(Q_val)}\\text{ кН}, \\quad x_C = ${fmtNum(x_c)}\\text{ м}.`,
        });
      }
    } else if (load.kind === 'point_moment') {
      fbdSteps.push({
        label: `Сосредоточенная пара сил (момент) ${load.label} в сечении x = ${load.x} м:`,
        katex: `${texSym(load.label)} = ${load.magnitude}\\text{ кН}\\cdot\\text{м} \\; (${
          load.direction === 'ccw' ? '\\text{против хода часовой стрелки, } +' : '\\text{по ходу часовой стрелки, } -'
        }).`,
      });
    }
  }

  // 2. Составление развернутых уравнений статики с числовой подстановкой
  const staticsSteps: AcademicFormulaStep[] = [];
  const primarySupport = input.supports.find((s) => s.type !== 'internal_hinge') ?? {
    id: 'A',
    label: 'A',
    x: 0,
    type: 'fixed',
  };

  // А) Уравнение проекций на ось Ox: \sum F_x = 0
  const symFxTerms: string[] = [];
  const numFxTerms: string[] = [];

  output.reactions.forEach((r) => {
    const sup = input.supports.find((s) => s.id === r.supportId);
    if (sup?.type === 'fixed' || sup?.type === 'pinned') {
      symFxTerms.push(symFxTerms.length === 0 ? `R_{${r.supportLabel}x}` : ` + R_{${r.supportLabel}x}`);
      numFxTerms.push( fmtSignedTerm(1, `R_{${r.supportLabel}x}`, numFxTerms.length === 0) );
    } else if (sup?.type === 'roller' && Math.abs(sup.surfaceAngleDeg ?? 0) > 1e-3) {
      symFxTerms.push(symFxTerms.length === 0 ? `R_{${r.supportLabel}x}` : ` + R_{${r.supportLabel}x}`);
      numFxTerms.push( fmtSignedTerm(1, fmtNum(r.Rx_kN), numFxTerms.length === 0) );
    }
  });

  input.loads.forEach((l) => {
    if (l.kind === 'point_force') {
      const Fx = l.magnitude * Math.cos((l.angleDeg * Math.PI) / 180);
      if (Math.abs(Fx) > 1e-4) {
        symFxTerms.push(fmtSignedTerm(Fx, texSym(l.label, 'x'), symFxTerms.length === 0));
        numFxTerms.push(fmtSignedTerm(Fx, fmtNum(Math.abs(Fx)), numFxTerms.length === 0));
      }
    }
  });

  const rxSummary = output.reactions
    .map((r) => `R_{${r.supportLabel}x} = ${fmtNum(r.Rx_kN)}\\text{ кН}`)
    .join(', \\; ');

  staticsSteps.push({
    label: '1. Сумма проекций всех сил на горизонтальную ось Ox:',
    katex: `\\sum F_x = 0: \\quad ${symFxTerms.join('') || '0'} = 0 \\implies ${numFxTerms.join('') || '0'} = 0 \\implies ${rxSummary}.`,
  });

  // Б) Уравнение моментов относительно опоры A: \sum M_A = 0
  const xA = primarySupport.x;
  const symMTerms: string[] = [];
  const numMTerms: string[] = [];

  output.reactions.forEach((r) => {
    const sup = input.supports.find((s) => s.id === r.supportId);
    if (sup?.type === 'fixed' || sup?.type === 'guided') {
      symMTerms.push(symMTerms.length === 0 ? `M_{${r.supportLabel}}` : ` + M_{${r.supportLabel}}`);
      numMTerms.push(numMTerms.length === 0 ? `M_{${r.supportLabel}}` : ` + M_{${r.supportLabel}}`);
    }
    const arm = Number((r.x - xA).toFixed(4));
    if (Math.abs(arm) > 1e-4) {
      const sign = arm > 0 ? 1 : -1;
      symMTerms.push(fmtSignedTerm(sign, `R_{${r.supportLabel}y} \\cdot ${Math.abs(arm)}`, symMTerms.length === 0));
      numMTerms.push(fmtSignedTerm(sign, `R_{${r.supportLabel}y} \\cdot ${Math.abs(arm)}`, numMTerms.length === 0));
    }
  });

  input.loads.forEach((l) => {
    if (l.kind === 'point_force') {
      const Fy = l.magnitude * Math.sin((l.angleDeg * Math.PI) / 180);
      const arm = Number((l.x - xA).toFixed(4));
      const momentVal = Fy * arm;
      if (Math.abs(momentVal) > 1e-4) {
        symMTerms.push(
          fmtSignedTerm(momentVal, `${texSym(l.label, 'y')} \\cdot ${fmtNum(Math.abs(arm))}`, symMTerms.length === 0)
        );
        numMTerms.push(
          fmtSignedTerm(
            momentVal,
            `${fmtNum(Math.abs(Fy))} \\cdot ${fmtNum(Math.abs(arm))}`,
            numMTerms.length === 0
          )
        );
      }
    } else if (l.kind === 'point_moment') {
      const mVal = l.direction === 'ccw' ? l.magnitude : -l.magnitude;
      symMTerms.push(fmtSignedTerm(mVal, texSym(l.label), symMTerms.length === 0));
      numMTerms.push(fmtSignedTerm(mVal, fmtNum(l.magnitude), numMTerms.length === 0));
    } else if (l.kind === 'distributed') {
      const L_q = l.xEnd - l.xStart;
      const Q_val = 0.5 * (l.qStart + l.qEnd) * L_q;
      const x_c =
        Math.abs(l.qStart + l.qEnd) > 1e-5
          ? l.xStart + (L_q * (l.qStart + 2 * l.qEnd)) / (3 * (l.qStart + l.qEnd))
          : l.xStart + L_q / 2;
      const arm = Number((x_c - xA).toFixed(4));
      const momentVal = -Q_val * arm; // q > 0 давит вниз (Fy = -Q_val)
      if (Math.abs(momentVal) > 1e-4) {
        symMTerms.push(
          fmtSignedTerm(momentVal, `Q_{${texSym(l.label)}} \\cdot ${fmtNum(Math.abs(arm))}`, symMTerms.length === 0)
        );
        numMTerms.push(
          fmtSignedTerm(
            momentVal,
            `${fmtNum(Math.abs(Q_val))} \\cdot ${fmtNum(Math.abs(arm))}`,
            numMTerms.length === 0
          )
        );
      }
    }
  });

  staticsSteps.push({
    label: `2. Сумма моментов всех сил относительно точки ${primarySupport.label} (x = ${xA} м):`,
    katex: `\\begin{aligned}
      \\sum M_{${primarySupport.label}} = 0: \\quad & ${symMTerms.join('') || '0'} = 0 \\\\
      & ${numMTerms.join('') || '0'} = 0.
    \\end{aligned}`,
  });

  // В) Уравнение проекций на ось Oy: \sum F_y = 0
  const symFyTerms: string[] = [];
  const numFyTerms: string[] = [];

  output.reactions.forEach((r) => {
    symFyTerms.push(symFyTerms.length === 0 ? `R_{${r.supportLabel}y}` : ` + R_{${r.supportLabel}y}`);
    numFyTerms.push(fmtSignedTerm(1, `R_{${r.supportLabel}y}`, numFyTerms.length === 0));
  });

  input.loads.forEach((l) => {
    if (l.kind === 'point_force') {
      const Fy = l.magnitude * Math.sin((l.angleDeg * Math.PI) / 180);
      if (Math.abs(Fy) > 1e-4) {
        symFyTerms.push(fmtSignedTerm(Fy, texSym(l.label, 'y'), symFyTerms.length === 0));
        numFyTerms.push(fmtSignedTerm(Fy, fmtNum(Math.abs(Fy)), numFyTerms.length === 0));
      }
    } else if (l.kind === 'distributed') {
      const Q_val = 0.5 * (l.qStart + l.qEnd) * (l.xEnd - l.xStart);
      symFyTerms.push(fmtSignedTerm(-Q_val, `Q_{${texSym(l.label)}}`, symFyTerms.length === 0));
      numFyTerms.push(fmtSignedTerm(-Q_val, fmtNum(Math.abs(Q_val)), numFyTerms.length === 0));
    }
  });

  const rySummary = output.reactions
    .map((r) => {
      const mStr =
        Math.abs(r.M_kNm) > 1e-4 ? `, \\; M_{${r.supportLabel}} = ${fmtNum(r.M_kNm)}\\text{ кН}\\cdot\\text{м}` : '';
      return `R_{${r.supportLabel}y} = ${fmtNum(r.Ry_kN)}\\text{ кН}${mStr}`;
    })
    .join('; \\quad ');

  staticsSteps.push({
    label: '3. Сумма проекций всех сил на вертикальную ось Oy и найденные опорные реакции:',
    katex: `\\begin{aligned}
      \\sum F_y = 0: \\quad & ${symFyTerms.join('') || '0'} = 0 \\implies ${numFyTerms.join('') || '0'} = 0 \\\\
      \\implies & \\mathbf{${rySummary}}.
    \\end{aligned}`,
  });

  // Г) Уравнение проверки равновесия относительно альтернативной точки B (или правого конца балки)
  const checkPointX =
    output.reactions.length > 1
      ? output.reactions[output.reactions.length - 1].x
      : input.length;
  const checkPointLabel =
    output.reactions.length > 1
      ? output.reactions[output.reactions.length - 1].supportLabel
      : 'K';

  const checkNumTerms: string[] = [];
  output.reactions.forEach((r) => {
    if (Math.abs(r.M_kNm) > 1e-4) {
      checkNumTerms.push(fmtSignedTerm(r.M_kNm, fmtNum(Math.abs(r.M_kNm)), checkNumTerms.length === 0));
    }
    const arm = Number((r.x - checkPointX).toFixed(4));
    const mVal = r.Ry_kN * arm;
    if (Math.abs(mVal) > 1e-4) {
      checkNumTerms.push(
        fmtSignedTerm(
          mVal,
          `${fmtNum(Math.abs(r.Ry_kN))} \\cdot ${fmtNum(Math.abs(arm))}`,
          checkNumTerms.length === 0
        )
      );
    }
  });

  input.loads.forEach((l) => {
    if (l.kind === 'point_force') {
      const Fy = l.magnitude * Math.sin((l.angleDeg * Math.PI) / 180);
      const arm = Number((l.x - checkPointX).toFixed(4));
      const mVal = Fy * arm;
      if (Math.abs(mVal) > 1e-4) {
        checkNumTerms.push(
          fmtSignedTerm(
            mVal,
            `${fmtNum(Math.abs(Fy))} \\cdot ${fmtNum(Math.abs(arm))}`,
            checkNumTerms.length === 0
          )
        );
      }
    } else if (l.kind === 'point_moment') {
      const mVal = l.direction === 'ccw' ? l.magnitude : -l.magnitude;
      checkNumTerms.push(fmtSignedTerm(mVal, fmtNum(l.magnitude), checkNumTerms.length === 0));
    } else if (l.kind === 'distributed') {
      const L_q = l.xEnd - l.xStart;
      const Q_val = 0.5 * (l.qStart + l.qEnd) * L_q;
      const x_c =
        Math.abs(l.qStart + l.qEnd) > 1e-5
          ? l.xStart + (L_q * (l.qStart + 2 * l.qEnd)) / (3 * (l.qStart + l.qEnd))
          : l.xStart + L_q / 2;
      const arm = Number((x_c - checkPointX).toFixed(4));
      const mVal = -Q_val * arm;
      if (Math.abs(mVal) > 1e-4) {
        checkNumTerms.push(
          fmtSignedTerm(
            mVal,
            `${fmtNum(Math.abs(Q_val))} \\cdot ${fmtNum(Math.abs(arm))}`,
            checkNumTerms.length === 0
          )
        );
      }
    }
  });

  const verificationStep: AcademicFormulaStep = {
    label: `Проверка правильности определения опорных реакций (сумма моментов всех сил относительно точки ${checkPointLabel}, x = ${checkPointX} м):`,
    katex: `\\sum M_{${checkPointLabel}} = ${checkNumTerms.join('') || '0'} = ${fmtNum(
      output.staticsLog.verificationResidual,
      4
    )} \\equiv 0 \\quad (\\text{условие равновесия выполняется верно}).`,
  };

  // 3. Метод сечений (РОРО) по каждому силовому участку
  const segmentBlocks: AcademicSegmentBlock[] = output.segments.map((seg) => {
    const idx = seg.index;
    const varName = `x_${idx}`;
    const steps: AcademicFormulaStep[] = [];

    if (output.extremaAndMax.N_max_abs > 1e-3) {
      steps.push({
        label: `Уравнение продольных сил N(${varName}):`,
        katex: `${seg.N_formulaKatex} \\implies N(0) = ${fmtNum(seg.N_start)}\\text{ кН}, \\; N(${fmtNum(
          seg.length
        )}) = ${fmtNum(seg.N_end)}\\text{ кН}.`,
      });
    }

    steps.push({
      label: `Аналитическое выражение поперечной силы Q(${varName}) и значения на границах участка:`,
      katex: `\\begin{aligned}
        & ${seg.Q_formulaKatex}; \\\\
        & \\text{при } ${varName} = 0\\text{ м}: \\quad Q(0) = ${fmtNum(seg.Q_start)}\\text{ кН}; \\\\
        & \\text{при } ${varName} = ${fmtNum(seg.length)}\\text{ м}: \\quad Q(${fmtNum(seg.length)}) = ${fmtNum(seg.Q_end)}\\text{ кН}.
      \\end{aligned}`,
    });

    steps.push({
      label: `Аналитическое выражение изгибающего момента M(${varName}) и граничные ординаты:`,
      katex: `\\begin{aligned}
        & ${seg.M_formulaKatex}; \\\\
        & \\text{при } ${varName} = 0\\text{ м}: \\quad M(0) = ${fmtNum(seg.M_start)}\\text{ кН}\\cdot\\text{м} \\; (\\text{${fiberDescriptionRu(seg.M_start)}}); \\\\
        & \\text{при } ${varName} = ${fmtNum(seg.length)}\\text{ м}: \\quad M(${fmtNum(seg.length)}) = ${fmtNum(seg.M_end)}\\text{ кН}\\cdot\\text{м} \\; (\\text{${fiberDescriptionRu(seg.M_end)}}).
      \\end{aligned}`,
    });

    // Если на участке есть локальный экстремум (Q(x_0) = 0)
    for (const ext of seg.localExtrema) {
      steps.push({
        label: `На участке №${idx} поперечная сила меняет знак. Находим координату экстремума изгибающего момента из теоремы Журавского:`,
        katex: `\\begin{aligned}
          & \\frac{dM(${varName})}{d${varName}} = Q(${varName}) = 0 \\implies x_{${idx},0} = ${fmtNum(
            ext.xLocal,
            3
          )}\\text{ м} \\; (x_{\\text{глоб}} = ${fmtNum(ext.xGlobal, 3)}\\text{ м}); \\\\
          & M_{\\text{экстр}} = M(${fmtNum(ext.xLocal, 3)}) = \\mathbf{${fmtNum(
            ext.M_value
          )}\\text{ кН}\\cdot\\text{м}} \\; (\\text{${fiberDescriptionRu(ext.M_value)}}).
        \\end{aligned}`,
      });
    }

    return {
      segmentIndex: idx,
      intervalTitle: `Участок №${idx} (глобальная координата x ∈ [${fmtNum(seg.xStart)}; ${fmtNum(
        seg.xEnd
      )}] м)`,
      boundsKatex: `0 \\le x_${idx} \\le ${fmtNum(seg.length)}\\text{ м}`,
      segmentData: seg,
      steps,
    };
  });

  // 4. Расчет на прочность и подбор сечения по ГОСТ 8239-89
  const sd = output.sectionDesign;
  const isIBeamOk = sd.selectedIBeam.actualStress_MPa <= input.allowableStress_MPa;
  const strengthSteps: AcademicFormulaStep[] = [
    {
      label: 'По эпюре изгибающих моментов определяем опасное сечение балки:',
      katex: `|M_{\\max}| = ${fmtNum(sd.M_max_abs_kNm)}\\text{ кН}\\cdot\\text{м} = ${fmtNum(
        sd.M_max_abs_kNm * 1e6,
        0
      )}\\text{ Н}\\cdot\\text{мм} \\quad (\\text{при } x = ${fmtNum(sd.x_dangerous_m)}\\text{ м}), \\quad |Q_{\\max}| = ${fmtNum(
        sd.Q_max_abs_kN
      )}\\text{ кН}.`,
    },
    {
      label: `Из условия прочности при изгибе определяем требуемый осевой момент сопротивления (при [σ] = ${input.allowableStress_MPa} МПа):`,
      katex: `\\sigma_{\\max} = \\frac{|M_{\\max}|}{W_z} \\le [\\sigma] \\implies W_{z,\\text{треб}} = \\frac{|M_{\\max}|}{[\\sigma]} = \\frac{${fmtNum(
        sd.M_max_abs_kNm
      )} \\cdot 10^3}{${input.allowableStress_MPa}} = \\mathbf{${fmtNum(sd.Wz_required_cm3)}\\text{ см}^3}.`,
    },
    {
      label: 'По сортаменту ГОСТ 8239-89 подбираем ближайший стальной двутавр:',
      katex: `\\text{Двутавр №${sd.selectedIBeam.profileNumber}}: \\quad W_z = ${sd.selectedIBeam.Wz_cm3}\\text{ см}^3, \\quad I_z = ${sd.selectedIBeam.Iz_cm4}\\text{ см}^4, \\quad A = ${sd.selectedIBeam.A_cm2}\\text{ см}^2.`,
    },
    {
      label: 'Выполняем проверочный расчет нормальных напряжений для принятого двутавра:',
      katex: `\\sigma_{\\text{факт}} = \\frac{|M_{\\max}|}{W_z} = \\frac{${fmtNum(
        sd.M_max_abs_kNm
      )} \\cdot 10^3}{${sd.selectedIBeam.Wz_cm3}} = \\mathbf{${fmtNum(
        sd.selectedIBeam.actualStress_MPa
      )}\\text{ МПа}} ${isIBeamOk ? '\\le' : '>'} [\\sigma] = ${input.allowableStress_MPa}\\text{ МПа}.`,
      note: isIBeamOk
        ? `Недогруз сечения составляет ${fmtNum(
            sd.selectedIBeam.overstressPercent
          )}% (коэффициент использования сечения ${fmtNum(sd.selectedIBeam.utilizationPercent)}%).`
        : `Условие прочности не выполняется: перегрузка ${fmtNum(
            -sd.selectedIBeam.overstressPercent
          )}%. Даже самый крупный двутавр сортамента (№${sd.selectedIBeam.profileNumber}) не проходит.`,
    },
    {
      label: 'Подбор эквивалентного сплошного круглого сечения диаметром d:',
      katex: `W_z = \\frac{\\pi d^3}{32} \\ge W_{z,\\text{треб}} \\implies d \\ge \\sqrt[3]{\\frac{32 \\cdot ${fmtNum(
        sd.Wz_required_cm3
      )}}{\\pi}} \\implies \\text{принимаем } d = \\mathbf{${
        sd.selectedCircle.diameter_mm
      }\\text{ мм}} \\; (W_z = ${fmtNum(sd.selectedCircle.Wz_cm3)}\\text{ см}^3, \\; \\sigma = ${fmtNum(
        sd.selectedCircle.actualStress_MPa
      )}\\text{ МПа}).`,
    },
  ];

  return {
    title: 'РАСЧЕТНО-ПОЯСНИТЕЛЬНАЯ ЗАПИСКА',
    subtitle: 'Определение опорных реакций, построение эпюр внутренних усилий и подбор сечения балки',
    fbdSection: {
      description:
        'Освобождаем балку от связей, заменяем опоры реактивными силами и моментами, раскладываем наклонные силы на оси координат и заменяем распределенные нагрузки их равнодействующими.',
      steps: fbdSteps,
    },
    staticsSection: {
      steps: staticsSteps,
      verificationStep,
      isVerified: Math.abs(output.staticsLog.verificationResidual) < 1e-4,
    },
    sectionsMethod: {
      introText:
        'Применяем метод сечений (РОРО) на каждом силовом участке. Эпюра изгибающих моментов M строится строго со стороны растянутых волокон (без постановки знаков), а параболические участки направлены навстречу распределенной нагрузке q.',
      segmentBlocks,
    },
    strengthSection: {
      steps: strengthSteps,
      isStrengthOk: isIBeamOk,
      conclusionText: isIBeamOk
        ? `Прочность балки обеспечена при применении прокатного двутавра №${sd.selectedIBeam.profileNumber} (ГОСТ 8239-89) или круглого сплошного сечения диаметром d = ${sd.selectedCircle.diameter_mm} мм.`
        : `Ни один прокатный двутавр сортамента не обеспечивает прочность. Требуется составное или сварное сечение, круглое сплошное диаметром d = ${sd.selectedCircle.diameter_mm} мм либо уменьшение нагрузок и пролетов.`,
    },
  };
}

// ============================================================================
// 2. ГЕНЕРАТОР АКАДЕМИЧЕСКОГО РЕШЕНИЯ ДЛЯ СТУПЕНЧАТОГО СТЕРЖНЯ И ВАЛА
// ============================================================================

export function generateSteppedRodAcademicSteps(
  input: SteppedRodProblemInput,
  output: SteppedRodSolverOutput
): AcademicFormulaStep[] {
  const steps: AcademicFormulaStep[] = [
    {
      label: '1. Реакция жесткой заделки из уравнения равновесия продольных сил ∑F_x = 0:',
      katex: `\\sum F_x = 0 \\implies R_{\\text{зад}} = ${fmtNum(output.reactionWall_kN)}\\text{ кН}.`,
    },
  ];

  output.segments.forEach((seg, idx) => {
    const i = idx + 1;
    steps.push({
      label: `2.${i}. Силовой участок №${i} (x ∈ [${fmtNum(seg.xStart_m)}; ${fmtNum(
        seg.xEnd_m
      )}] м, длина l_${i} = ${fmtNum(seg.length_m)} м, площадь A_${i} = ${fmtNum(
        seg.area_mm2
      )} мм²):`,
      katex: `\\begin{aligned}
        N_${i} &= ${fmtNum(seg.N_kN)}\\text{ кН} \\; (${
          seg.N_kN >= 0 ? '\\text{растяжение}' : '\\text{сжатие}'
        }); \\\\
        \\sigma_${i} &= \\frac{N_${i}}{A_${i}} = \\frac{${fmtNum(seg.N_kN)} \\cdot 10^3\\text{ Н}}{${fmtNum(
          seg.area_mm2
        )}\\text{ мм}^2} = \\mathbf{${fmtNum(seg.sigma_MPa)}\\text{ МПа}}; \\\\
        \\Delta l_${i} &= \\frac{N_${i} \\cdot l_${i}}{E \\cdot A_${i}} = \\frac{${fmtNum(
          seg.N_kN * 1000
        )} \\cdot ${fmtNum(seg.length_m * 1000)}}{2 \\cdot 10^5 \\cdot ${fmtNum(
          seg.area_mm2
        )}} = \\mathbf{${fmtNum(seg.deltaL_mm, 4)}\\text{ мм}}.
      \\end{aligned}`,
    });
  });

  steps.push({
    label: '3. Полная деформация стержня и проверка условий прочности и жесткости:',
    katex: `\\begin{aligned}
      \\Delta l_{\\Sigma} &= \\sum_{i=1}^{${output.segments.length}} \\Delta l_i = \\mathbf{${fmtNum(
        output.totalElongation_mm,
        4
      )}\\text{ мм}}; \\\\
      |\\sigma_{\\max}| &= ${fmtNum(output.maxStressAbs_MPa)}\\text{ МПа} ${
        output.isStrengthOk ? '\\le' : '>'
      } [\\sigma] = ${input.allowableStress_MPa}\\text{ МПа}; \\\\
      |\\Delta l_{\\max}| &= ${fmtNum(output.maxDisplacementAbs_mm, 4)}\\text{ мм} ${
        output.isStiffnessOk ? '\\le' : '>'
      } [\\Delta l] = ${input.allowableElongation_mm}\\text{ мм}.
    \\end{aligned}`,
    note: output.recalculatedBaseArea_mm2
      ? `Требуется перерасчет площади сечения! Минимально необходимая базовая площадь: A_треб = ${output.recalculatedBaseArea_mm2} мм².`
      : 'Условия прочности и жесткости ступенчатого стержня полностью выполняются.',
  });

  return steps;
}

export function generateTorsionAcademicSteps(
  input: TorsionShaftProblemInput,
  output: TorsionSolverOutput
): AcademicFormulaStep[] {
  const steps: AcademicFormulaStep[] = [
    {
      label: '1. Реактивный момент в жесткой заделке из условия равновесия ∑M_x = 0:',
      katex: `\\sum M_x = 0 \\implies M_{\\text{зад}} = -\\sum M_i = ${fmtNum(
        output.reactionMomentWall_kNm
      )}\\text{ кН}\\cdot\\text{м}.`,
      note: `Положительный внешний момент направлен против часовой стрелки, если смотреть на вал с правого торца. На участке ${
        input.fixedEnd === 'left'
          ? 'M_к равен сумме моментов правее сечения (со стороны свободного конца).'
          : 'M_к равен сумме моментов левее сечения (со стороны свободного конца), взятой с обратным знаком.'
      }`,
    },
  ];

  output.segments.forEach((seg, idx) => {
    const i = idx + 1;
    const section = input.segments[seg.sourceIndex].section;
    const props = computeTorsionSectionProps(section);
    let geometry: string;
    if (section.type === 'solid_circle') {
      const d = fmtNum(section.D_mm / 10);
      geometry = `I_{p,${i}} &= \\frac{\\pi D^4}{32} = \\frac{\\pi\\cdot ${d}^4}{32} = ${fmtNum(seg.Ip_cm4)}\\text{ см}^4; \\quad W_{p,${i}} = \\frac{\\pi D^3}{16} = ${fmtNum(seg.Wp_cm3)}\\text{ см}^3`;
    } else if (section.type === 'hollow_circle') {
      const c = fmtNum(section.d_mm / section.D_mm);
      geometry = `I_{p,${i}} &= \\frac{\\pi D^4}{32}(1 - c^4) = ${fmtNum(seg.Ip_cm4)}\\text{ см}^4; \\quad W_{p,${i}} = \\frac{\\pi D^3}{16}(1 - c^4) = ${fmtNum(seg.Wp_cm3)}\\text{ см}^3, \\quad c = d/D = ${c}`;
    } else {
      geometry = `\\frac{h}{b} &= ${fmtNum(props.ratio ?? 1)}, \\; \\alpha = ${fmtNum(props.alpha ?? 0)}, \\; \\beta = ${fmtNum(props.beta ?? 0)}; \\\\
        I_{p,${i}} &= \\alpha h b^3 = ${fmtNum(seg.Ip_cm4)}\\text{ см}^4; \\quad W_{p,${i}} = \\beta h b^2 = ${fmtNum(seg.Wp_cm3)}\\text{ см}^3`;
    }

    steps.push({
      label: `2.${i}. Участок вала №${i} (x ∈ [${fmtNum(seg.xStart_m)}; ${fmtNum(
        seg.xEnd_m
      )}] м, длина l_${i} = ${fmtNum(seg.length_m)} м):`,
      katex: `\\begin{aligned}
        M_{k,${i}} &= ${fmtNum(seg.Mk_kNm)}\\text{ кН}\\cdot\\text{м}; \\\\
        ${geometry}; \\\\
        \\tau_{\\max,${i}} &= \\frac{|M_{k,${i}}|}{W_{p,${i}}} = \\frac{${fmtNum(
          Math.abs(seg.Mk_kNm) * 1000
        )}}{${fmtNum(seg.Wp_cm3)}} = \\mathbf{${fmtNum(seg.tauMax_MPa)}\\text{ МПа}}; \\\\
        \\theta_${i} &= \\frac{|M_{k,${i}}|}{G I_{p,${i}}} = ${fmtNum(seg.thetaDegPerM)}\\text{ град/м}; \\\\
        \\varphi_${i} &= \\text{от } ${fmtNum(seg.phiStart_deg)}^\\circ \\text{ до } \\mathbf{${fmtNum(
          seg.phiEnd_deg
        )}^\\circ}.
      \\end{aligned}`,
    });
  });

  steps.push({
    label: '3. Проверка прочности по касательным напряжениям:',
    katex: `\\tau_{\\max} = ${fmtNum(output.maxShearStress_MPa, 2)}\\text{ МПа} ${
      output.isStrengthOk ? '\\le' : '>'
    } [\\tau] = ${fmtNum(input.allowableShearStress_MPa)}\\text{ МПа}.`,
    note: output.isStrengthOk ? 'Прочность обеспечена.' : 'Прочность НЕ обеспечена.',
  });

  if (input.allowableTwistDegPerMeter) {
    steps.push({
      label: '4. Проверка жесткости по относительному углу закручивания:',
      katex: `\\theta_{\\max} = ${fmtNum(output.maxThetaDegPerM)}\\text{ град/м} ${
        output.isStiffnessOk ? '\\le' : '>'
      } [\\theta] = ${fmtNum(input.allowableTwistDegPerMeter)}\\text{ град/м}.`,
      note: output.isStiffnessOk ? 'Жесткость обеспечена.' : 'Жесткость НЕ обеспечена.',
    });
  }

  const dStiff = output.requiredDiameterStiffness_mm;
  steps.push({
    label: '5. Подбор сплошного круглого вала постоянного диаметра по наибольшему моменту:',
    katex: `d_{\\tau} \\ge \\sqrt[3]{\\frac{16 |M_k|_{\\max}}{\\pi [\\tau]}} = ${fmtNum(
      output.requiredDiameterStrength_mm,
      1
    )}\\text{ мм}${
      dStiff === undefined
        ? ''
        : `; \\quad d_{\\theta} \\ge \\sqrt[4]{\\frac{32 |M_k|_{\\max}}{\\pi G [\\theta]}} = ${fmtNum(dStiff, 1)}\\text{ мм}`
    }.`,
    note: `Принимают не менее ${Math.ceil(Math.max(output.requiredDiameterStrength_mm, dStiff ?? 0))} мм.`,
  });

  return steps;
}

// ============================================================================
// 3. ГЕНЕРАТОР АКАДЕМИЧЕСКОГО РЕШЕНИЯ ДЛЯ ПЛОСКОЙ РАМЫ 2D (МКЭ + РГР)
// ============================================================================

export interface FrameAcademicElementRow {
  elementId: string;
  label: string;
  length_m: number;
  angleDeg: number;
  N_start: number;
  N_end: number;
  Q_start: number;
  Q_end: number;
  M_start: number;
  M_end: number;
  M_max_abs: number;
  steps: AcademicFormulaStep[];
}

export interface FrameAcademicSolutionDocument {
  title: string;
  subtitle: string;
  fbdSection: {
    description: string;
    steps: AcademicFormulaStep[];
  };
  staticsSection: {
    steps: AcademicFormulaStep[];
    verificationStep: AcademicFormulaStep;
    isVerified: boolean;
  };
  elementsSection: {
    introText: string;
    rows: FrameAcademicElementRow[];
  };
  strengthSection: {
    steps: AcademicFormulaStep[];
    selectedProfileNumber: string;
    sigmaMax_MPa: number;
    allowableStress_MPa: number;
    isStrengthOk: boolean;
    conclusionText: string;
  };
}

export function generateFrameAcademicSolution(
  input: FrameProblemInput,
  output: FrameSolverOutput
): FrameAcademicSolutionDocument {
  const fbdSteps: AcademicFormulaStep[] = [];

  // 1. Геометрия стержней рамы (длины и углы наклона)
  input.elements.forEach((el, idx) => {
    const n1 = input.nodes.find((n) => n.id === el.nodeStartId);
    const n2 = input.nodes.find((n) => n.id === el.nodeEndId);
    if (!n1 || !n2) return;
    const dx = n2.x - n1.x;
    const dy = n2.y - n1.y;
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    const cosA = dx / L;
    const sinA = dy / L;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    fbdSteps.push({
      label: `Стержень №${idx + 1} «${el.label}» (узлы ${n1.label} → ${n2.label}):`,
      katex: `L_${idx + 1} = \\sqrt{(${fmtNum(n2.x)} - ${fmtNum(n1.x)})^2 + (${fmtNum(n2.y)} - ${fmtNum(n1.y)})^2} = \\mathbf{${fmtNum(L)}\\text{ м}}, \\quad \\alpha_${idx + 1} = ${fmtNum(deg, 1)}^\\circ, \\; \\cos\\alpha = ${fmtNum(cosA, 3)}, \\; \\sin\\alpha = ${fmtNum(sinA, 3)}.`,
    });
  });

  // 2. Приведение внешних нагрузок к осям и равнодействующим
  input.loads.forEach((load) => {
    if (load.kind === 'nodal_force') {
      const node = input.nodes.find((n) => n.id === load.nodeId);
      const rad = (load.angleDeg * Math.PI) / 180;
      const Fx = load.magnitude_kN * Math.cos(rad);
      const Fy = load.magnitude_kN * Math.sin(rad);
      fbdSteps.push({
        label: `Узловая сила ${load.label} = ${fmtNum(load.magnitude_kN)} кН в узле ${node?.label ?? '?'} (угол α = ${fmtNum(load.angleDeg, 1)}°):`,
        katex: `${texSym(load.label, 'x')} = ${fmtNum(load.magnitude_kN)} \\cdot \\cos(${fmtNum(load.angleDeg, 1)}^\\circ) = ${fmtNum(Fx)}\\text{ кН}, \\quad ${texSym(load.label, 'y')} = ${fmtNum(load.magnitude_kN)} \\cdot \\sin(${fmtNum(load.angleDeg, 1)}^\\circ) = ${fmtNum(Fy)}\\text{ кН}.`,
      });
    } else if (load.kind === 'member_distributed') {
      const el = input.elements.find((e) => e.id === load.elementId);
      const n1 = el ? input.nodes.find((n) => n.id === el.nodeStartId) : undefined;
      const n2 = el ? input.nodes.find((n) => n.id === el.nodeEndId) : undefined;
      const L = n1 && n2 ? Math.hypot(n2.x - n1.x, n2.y - n1.y) : 1;
      const Q_val = 0.5 * (load.qStart_kNm + load.qEnd_kNm) * L;
      const isUniform = Math.abs(load.qStart_kNm - load.qEnd_kNm) < 1e-4;
      const isTri = Math.abs(load.qStart_kNm) < 1e-4 || Math.abs(load.qEnd_kNm) < 1e-4;
      const dirLabel =
        load.direction === 'global_x'
          ? 'горизонтально вдоль оси Ox'
          : load.direction === 'global_y'
          ? 'вертикально вдоль оси Oy'
          : 'перпендикулярно оси стержня';
      const sCentroid = isUniform
        ? L / 2
        : Math.abs(load.qStart_kNm + load.qEnd_kNm) > 1e-5
        ? (L * (load.qStart_kNm + 2 * load.qEnd_kNm)) /
          (3 * (load.qStart_kNm + load.qEnd_kNm))
        : L / 2;
      fbdSteps.push({
        label: `Распределенная нагрузка ${load.label} на стержне «${el?.label ?? '?'}» (${dirLabel}):`,
        katex: isUniform
          ? `Q_{${texSym(load.label)}} = q \\cdot L = ${fmtNum(load.qStart_kNm)} \\cdot ${fmtNum(L)} = ${fmtNum(Q_val)}\\text{ кН}, \\quad s_C = \\frac{L}{2} = ${fmtNum(sCentroid)}\\text{ м}.`
          : isTri
          ? `Q_{${texSym(load.label)}} = \\frac{1}{2} q_{\\max} \\cdot L = \\frac{1}{2} \\cdot ${fmtNum(Math.max(Math.abs(load.qStart_kNm), Math.abs(load.qEnd_kNm)))} \\cdot ${fmtNum(L)} = ${fmtNum(Math.abs(Q_val))}\\text{ кН}, \\quad s_C = ${fmtNum(sCentroid)}\\text{ м от начала стержня}.`
          : `Q_{${texSym(load.label)}} = \\frac{q_1 + q_2}{2} \\cdot L = \\frac{${fmtNum(load.qStart_kNm)} + ${fmtNum(load.qEnd_kNm)}}{2} \\cdot ${fmtNum(L)} = ${fmtNum(Q_val)}\\text{ кН}, \\quad s_C = ${fmtNum(sCentroid)}\\text{ м}.`,
      });
    } else if (load.kind === 'member_point_force') {
      const el = input.elements.find((e) => e.id === load.elementId);
      const n1 = el ? input.nodes.find((n) => n.id === el.nodeStartId) : undefined;
      const n2 = el ? input.nodes.find((n) => n.id === el.nodeEndId) : undefined;
      const L = n1 && n2 ? Math.hypot(n2.x - n1.x, n2.y - n1.y) : 1;
      fbdSteps.push({
        label: `Поперечная сосредоточенная сила ${load.label} на стержне «${el?.label ?? '?'}»:`,
        katex: `${texSym(load.label)} = ${fmtNum(load.magnitude_kN)}\\text{ кН}, \\quad s = ${fmtNum(load.tPosition, 2)} \\cdot L = ${fmtNum(load.tPosition * L)}\\text{ м от начала стержня}.`,
      });
    } else if (load.kind === 'member_moment') {
      const el = input.elements.find((e) => e.id === load.elementId);
      const n1 = el ? input.nodes.find((n) => n.id === el.nodeStartId) : undefined;
      const n2 = el ? input.nodes.find((n) => n.id === el.nodeEndId) : undefined;
      const L = n1 && n2 ? Math.hypot(n2.x - n1.x, n2.y - n1.y) : 1;
      fbdSteps.push({
        label: `Сосредоточенный момент ${load.label} на стержне «${el?.label ?? '?'}»:`,
        katex: `${texSym(load.label)} = ${fmtNum(load.moment_kNm)}\\text{ кН}\\cdot\\text{м} \\; (${
          load.moment_kNm >= 0 ? '\\text{против ЧС, } +' : '\\text{по ЧС, } -'
        }), \\quad s = ${fmtNum(load.tPosition * L)}\\text{ м}.`,
      });
    }
  });

  // 3. Опорные реакции и уравнения равновесия (с учетом врезных шарниров)
  const staticsSteps: AcademicFormulaStep[] = [];
  const hingeNodes = input.nodes.filter((n) => n.isHinge);
  const hingedEls = input.elements.filter((e) => e.releaseStart || e.releaseEnd);

  if (hingeNodes.length > 0 || hingedEls.length > 0) {
    const hingeLabels = hingeNodes.map((h) => h.label).join(', ');
    staticsSteps.push({
      label: 'Учет врезных шарниров (составная система):',
      katex:
        hingeLabels.length > 0
          ? `\\sum M_{${hingeLabels}}^{\\text{отсеч}} = 0 \\implies M_{\\text{в шарнире}} = 0.`
          : `\\sum M_{\\text{шарн}}^{\\text{отсеч}} = 0 \\implies M = 0\\text{ в точках врезных шарниров стержней}.`,
      note: 'Дополнительное условие шарнира позволяет замкнуть систему уравнений статики и определить все горизонтальные и вертикальные реакции опор.',
    });
  }

  output.reactions.forEach((r) => {
    const modR = Math.hypot(r.Rx_kN, r.Ry_kN);
    staticsSteps.push({
      label: `Опорные реакции в узле ${r.nodeLabel} (${fmtNum(r.x)}; ${fmtNum(r.y)} м):`,
      katex: `R_{${r.nodeLabel}x} = \\mathbf{${fmtNum(r.Rx_kN)}\\text{ кН}}, \\quad R_{${r.nodeLabel}y} = \\mathbf{${fmtNum(r.Ry_kN)}\\text{ кН}}${
        Math.abs(r.M_kNm) > 1e-3 ? `, \\quad M_{${r.nodeLabel}} = \\mathbf{${fmtNum(r.M_kNm)}\\text{ кН}\\cdot\\text{м}}` : ''
      }, \\quad |R_{${r.nodeLabel}}| = ${fmtNum(modR)}\\text{ кН}.`,
    });
  });

  const eq = output.equilibriumCheck;
  const maxResidual = Math.max(
    Math.abs(eq.sumFx_residual),
    Math.abs(eq.sumFy_residual),
    Math.abs(eq.sumM0_residual)
  );
  const verificationStep: AcademicFormulaStep = {
    label: 'Глобальная проверка статического равновесия всей рамы:',
    katex: `\\begin{aligned}
      \\sum F_x &= ${fmtNum(eq.sumFx_residual, 4)} \\approx 0; \\\\
      \\sum F_y &= ${fmtNum(eq.sumFy_residual, 4)} \\approx 0; \\\\
      \\sum M_0 &= ${fmtNum(eq.sumM0_residual, 4)} \\approx 0.
    \\end{aligned}`,
    note:
      maxResidual < 1e-2
        ? 'Уравнения равновесия выполняются с высокой точностью (невязка < 0.01).'
        : 'Обнаружена невязка равновесия — проверьте исходную схему.',
  };

  // 4. Внутренние усилия N, Q, M по каждому стержню
  const rows: FrameAcademicElementRow[] = output.elementResults.map((er) => ({
    elementId: er.elementId,
    label: er.label,
    length_m: er.length_m,
    angleDeg: er.angleDeg,
    N_start: er.N_start,
    N_end: er.N_end,
    Q_start: er.Q_start,
    Q_end: er.Q_end,
    M_start: er.M_start,
    M_end: er.M_end,
    M_max_abs: er.M_max_abs,
    steps: [
      {
        label: `Граничные усилия на концах стержня (s = 0 и s = ${fmtNum(er.length_m)} м):`,
        katex: `\\begin{aligned}
          N(0) &= ${fmtNum(er.N_start)}\\text{ кН}, & N(${fmtNum(er.length_m)}) &= ${fmtNum(er.N_end)}\\text{ кН}; \\\\
          Q(0) &= ${fmtNum(er.Q_start)}\\text{ кН}, & Q(${fmtNum(er.length_m)}) &= ${fmtNum(er.Q_end)}\\text{ кН}; \\\\
          M(0) &= ${fmtNum(er.M_start)}\\text{ кН}\\cdot\\text{м}, & M(${fmtNum(er.length_m)}) &= ${fmtNum(er.M_end)}\\text{ кН}\\cdot\\text{м}, \\quad |M_{\\max}| = \\mathbf{${fmtNum(er.M_max_abs)}\\text{ кН}\\cdot\\text{м}}.
        \\end{aligned}`,
        note:
          Math.abs(er.M_max_abs) > 1e-3
            ? `Максимальный момент на стержне: |M_max| = ${fmtNum(er.M_max_abs)} кН·м; ${
                Math.abs(er.N_start) > 1e-2
                  ? er.N_start > 0
                    ? 'стержень растянут.'
                    : 'стержень сжат.'
                  : 'продольная сила близка к нулю.'
              }`
            : 'Стержень работает без изгиба.',
      },
    ],
  }));

  // 5. Подбор сечения по ГОСТ 8239-89 и проверка прочности (с учетом N и M)
  const M_max = output.maxAbs.M_kNm;
  const N_max = output.maxAbs.N_kN;
  const sigmaAllow = Math.max(input.allowableStress_MPa || 160, 1);
  const Wz_req = M_max > 1e-6 ? (M_max * 1000) / sigmaAllow : 0;

  let chosen =
    GOST_8239_IBEAMS.find((p) => {
      const sigma =
        (M_max * 1000) / p.Wz_cm3 + (N_max * 10) / p.A_cm2;
      return sigma <= sigmaAllow;
    }) ?? GOST_8239_IBEAMS[GOST_8239_IBEAMS.length - 1];

  if (!chosen) chosen = GOST_8239_IBEAMS[0];
  const sigmaBend = (M_max * 1000) / chosen.Wz_cm3;
  const sigmaAx = (N_max * 10) / chosen.A_cm2;
  const sigmaMax = sigmaBend + sigmaAx;
  const isStrengthOk = sigmaMax <= sigmaAllow + 1e-3;

  const strengthSteps: AcademicFormulaStep[] = [
    {
      label: 'Максимальные расчетные усилия в элементах рамы:',
      katex: `|M_{\\max}| = \\mathbf{${fmtNum(M_max)}\\text{ кН}\\cdot\\text{м}}, \\quad |Q_{\\max}| = \\mathbf{${fmtNum(output.maxAbs.Q_kN)}\\text{ кН}}, \\quad |N_{\\max}| = \\mathbf{${fmtNum(N_max)}\\text{ кН}}.`,
    },
    {
      label: `Требуемый момент сопротивления изгиба при [σ] = ${fmtNum(sigmaAllow, 0)} МПа:`,
      katex: `W_{z,\\text{треб}} = \\frac{|M_{\\max}| \\cdot 10^3}{[\\sigma]} = \\frac{${fmtNum(M_max)} \\cdot 10^3}{${fmtNum(sigmaAllow, 0)}} = \\mathbf{${fmtNum(Wz_req, 2)}\\text{ см}^3}.`,
    },
    {
      label: `Принимаем прокатный двутавр №${chosen.number} (ГОСТ 8239-89: W_z = ${chosen.Wz_cm3} см³, A = ${chosen.A_cm2} см²) и выполняем проверку прочности при сжатии/растяжении с изгибом:`,
      katex: `\\sigma_{\\max} = \\frac{|M_{\\max}| \\cdot 10^3}{W_z} + \\frac{|N_{\\max}| \\cdot 10}{A} = ${fmtNum(sigmaBend, 1)} + ${fmtNum(sigmaAx, 1)} = \\mathbf{${fmtNum(sigmaMax, 1)}\\text{ МПа}} ${
        isStrengthOk ? '\\le' : '>'
      } [\\sigma] = ${fmtNum(sigmaAllow, 0)}\\text{ МПа}.`,
      note: isStrengthOk
        ? `Запас прочности обеспечен (использование ${fmtNum((sigmaMax / sigmaAllow) * 100, 1)}%).`
        : 'Внимание: даже максимальный стандартный двутавр перегружен — уменьшите нагрузки или пролеты.',
    },
  ];

  return {
    title: input.title || 'Статический расчет плоской рамы (МКЭ)',
    subtitle: 'Определение реакций опор, внутренних усилий N, Q, M в стержнях и подбор двутавра по ГОСТ 8239-89',
    fbdSection: {
      description:
        'Исходная 2D-рама разбивается на узлы и прямолинейные стержни. Вычисляются геометрические параметры наклонных и вертикальных элементов, а внешние нагрузки приводятся к координатным осям.',
      steps: fbdSteps,
    },
    staticsSection: {
      steps: staticsSteps,
      verificationStep,
      isVerified: maxResidual < 1e-2,
    },
    elementsSection: {
      introText:
        'Для каждого стержня рамы методом конечных элементов определены продольные силы N, поперечные силы Q и изгибающие моменты M (эпюра M строится со стороны растянутых волокон).',
      rows,
    },
    strengthSection: {
      steps: strengthSteps,
      selectedProfileNumber: chosen.number,
      sigmaMax_MPa: Number(sigmaMax.toFixed(1)),
      allowableStress_MPa: sigmaAllow,
      isStrengthOk,
      conclusionText: isStrengthOk
        ? `Прочность рамы обеспечена при применении прокатного двутавра №${chosen.number} (ГОСТ 8239-89), максимальное напряжение σ_max = ${fmtNum(sigmaMax, 1)} МПа ≤ [${fmtNum(sigmaAllow, 0)}] МПа.`
        : `Требуется усиленное сварное или составное сечение (σ_max = ${fmtNum(sigmaMax, 1)} МПа > [${fmtNum(sigmaAllow, 0)}] МПа).`,
    },
  };
}