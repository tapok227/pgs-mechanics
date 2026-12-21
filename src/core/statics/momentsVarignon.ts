import {
  Vec3,
  cross,
  fmtLineEq,
  fmtNum,
  fmtSigned,
  fmtVec3,
  norm,
  roundClean,
} from '@/core/math';

export interface MomentForceItem {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
}

export interface MomentsVarignonState {
  mode: '2d' | '3d';
  pole: Vec3;
  forces: MomentForceItem[];
}

export interface MomentForceBreakdown {
  id: string;
  label: string;
  r: Vec3;
  p: Vec3;
  pMag: number;
  momentVec: Vec3;
  momentZ: number;
  arm: number | null;
  foot: Vec3 | null;
}

export interface MomentsVarignonResult {
  breakdown: MomentForceBreakdown[];
  resultant: Vec3;
  resultantMag: number;
  totalMoment: Vec3;
  totalMomentZ: number;
  varignonCheckDiff: number;
  resultantArm: number | null;
  resultantFoot: Vec3 | null;
  lineEquationLatex: string;
  specialCase: 'equilibrium' | 'couple' | 'resultant';
  steps: {
    title: string;
    explanation: string;
    formulas: string[];
    result?: string;
    status?: 'default' | 'verified';
  }[];
}

export interface MomentsPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: MomentsVarignonState;
}

export const MOMENTS_PRESETS: MomentsPreset[] = [
  {
    id: 'plate-4x3',
    label: 'Пластина 4×3 м',
    badge: '§3',
    description: 'Три силы приложены в вершинах прямоугольной пластины 4×3 м. Полюс O(0, 0).',
    value: {
      mode: '2d',
      pole: { x: 0, y: 0, z: 0 },
      forces: [
        { id: 'm1', label: 'F₁', x: 4, y: 0, z: 0, px: 0, py: 10, pz: 0 },
        { id: 'm2', label: 'F₂', x: 4, y: 3, z: 0, px: -6, py: 0, pz: 0 },
        { id: 'm3', label: 'F₃', x: 0, y: 3, z: 0, px: 4, py: -4, pz: 0 },
      ],
    },
  },
  {
    id: 'cantilever-varignon',
    label: 'Наклонная сила на консоли',
    badge: 'Вариньон',
    description: 'Иллюстрация теоремы Вариньона: момент наклонной силы через сумму моментов её проекций.',
    value: {
      mode: '2d',
      pole: { x: 0, y: 0, z: 0 },
      forces: [
        { id: 'm1', label: 'Pₓ', x: 4, y: 1.5, z: 0, px: 8, py: 0, pz: 0 },
        { id: 'm2', label: 'Pᵧ', x: 4, y: 1.5, z: 0, px: 0, py: -12, pz: 0 },
      ],
    },
  },
  {
    id: 'spatial-3d-axes',
    label: '3D-момент относительно осей',
    badge: '3D',
    description: 'Векторное произведение M_O = r × P и моменты относительно осей Ox, Oy, Oz.',
    value: {
      mode: '3d',
      pole: { x: 0, y: 0, z: 0 },
      forces: [
        { id: 'm1', label: 'P₁', x: 2, y: 3, z: 1, px: 4, py: -5, pz: 6 },
        { id: 'm2', label: 'P₂', x: -1, y: 2, z: 4, px: 0, py: 8, pz: -3 },
      ],
    },
  },
];

export function solveMomentsVarignon(state: MomentsVarignonState): MomentsVarignonResult {
  const is3D = state.mode === '3d';
  const pole: Vec3 = {
    x: state.pole.x,
    y: state.pole.y,
    z: is3D ? state.pole.z : 0,
  };

  const breakdown: MomentForceBreakdown[] = state.forces.map((f) => {
    const r: Vec3 = {
      x: roundClean(f.x - pole.x, 4),
      y: roundClean(f.y - pole.y, 4),
      z: roundClean(is3D ? f.z - pole.z : 0, 4),
    };
    const p: Vec3 = {
      x: roundClean(f.px, 4),
      y: roundClean(f.py, 4),
      z: roundClean(is3D ? f.pz : 0, 4),
    };
    const pMag = roundClean(norm(p), 4);
    const m = cross(r, p);
    const momentVec: Vec3 = {
      x: roundClean(m.x, 4),
      y: roundClean(m.y, 4),
      z: roundClean(m.z, 4),
    };
    let arm: number | null = null;
    let foot: Vec3 | null = null;
    if (!is3D && pMag > 1e-9) {
      const p2 = p.x * p.x + p.y * p.y;
      arm = roundClean(Math.abs(momentVec.z) / pMag, 4);
      foot = {
        x: roundClean(pole.x + (momentVec.z * p.y) / p2, 4),
        y: roundClean(pole.y - (momentVec.z * p.x) / p2, 4),
        z: 0,
      };
    }
    return {
      id: f.id,
      label: f.label || 'F',
      r,
      p,
      pMag,
      momentVec,
      momentZ: momentVec.z,
      arm,
      foot,
    };
  });

  const resultant: Vec3 = {
    x: roundClean(breakdown.reduce((s, b) => s + b.p.x, 0), 4),
    y: roundClean(breakdown.reduce((s, b) => s + b.p.y, 0), 4),
    z: roundClean(is3D ? breakdown.reduce((s, b) => s + b.p.z, 0) : 0, 4),
  };
  const resultantMag = roundClean(norm(resultant), 4);

  const totalMoment: Vec3 = {
    x: roundClean(breakdown.reduce((s, b) => s + b.momentVec.x, 0), 4),
    y: roundClean(breakdown.reduce((s, b) => s + b.momentVec.y, 0), 4),
    z: roundClean(breakdown.reduce((s, b) => s + b.momentVec.z, 0), 4),
  };
  const totalMomentZ = totalMoment.z;
  const totalMomentMag = roundClean(norm(totalMoment), 4);

  const specialCase: MomentsVarignonResult['specialCase'] =
    resultantMag < 1e-9
      ? totalMomentMag < 1e-9
        ? 'equilibrium'
        : 'couple'
      : 'resultant';

  let resultantArm: number | null = null;
  let resultantFoot: Vec3 | null = null;
  let lineEquationLatex = '\\text{не определена } (\\bar{R} = \\bar{0})';
  let varignonCheckDiff = 0;

  if (!is3D && resultantMag > 1e-9) {
    const r2 = resultant.x * resultant.x + resultant.y * resultant.y;
    resultantArm = roundClean(Math.abs(totalMomentZ) / resultantMag, 4);
    resultantFoot = {
      x: roundClean(pole.x + (totalMomentZ * resultant.y) / r2, 4),
      y: roundClean(pole.y - (totalMomentZ * resultant.x) / r2, 4),
      z: 0,
    };
    // Уравнение R_y·(x - x_O) - R_x·(y - y_O) - M_O = 0
    const C = -(totalMomentZ + pole.x * resultant.y - pole.y * resultant.x);
    lineEquationLatex = fmtLineEq(resultant.y, -resultant.x, C, 3);
    const checkM =
      (resultantFoot.x - pole.x) * resultant.y - (resultantFoot.y - pole.y) * resultant.x;
    varignonCheckDiff = roundClean(Math.abs(checkM - totalMomentZ), 6);
  }

  const perForceFormulas = breakdown.map((b) =>
    is3D
      ? `\\bar{M}_O(${b.label}) = ${fmtVec3(b.r, 2)} \\times ${fmtVec3(b.p, 2)} = ${fmtVec3(b.momentVec, 3)}\\;\\text{кН}\\cdot\\text{м}`
      : `M_O(${b.label}) = (${fmtNum(b.r.x, 2)})\\cdot(${fmtNum(b.p.y, 2)}) - (${fmtNum(b.r.y, 2)})\\cdot(${fmtNum(b.p.x, 2)}) = ${fmtNum(b.momentZ, 3)}\\;\\text{кН}\\cdot\\text{м}`
  );

  const sumMomentTerms = breakdown
    .map((b, idx) => fmtSigned(b.momentZ, '', 3, idx === 0))
    .join('');

  const steps: MomentsVarignonResult['steps'] = [
    {
      title: 'Моменты отдельных сил относительно полюса O',
      explanation: is3D
        ? 'Вычисляем векторные произведения r_i × P_i, где r_i = A_i − O. Проекции M_x, M_y, M_z равны моментам относительно координатных осей.'
        : 'Для плоской системы используем алгебраическую формулу M_O(P_i) = Δx·P_y − Δy·P_x (положительное направление — против часовой стрелки).',
      formulas: perForceFormulas.length > 0 ? perForceFormulas : ['\\text{Добавьте хотя бы одну силу}'],
    },
    {
      title: 'Равнодействующая и суммарный момент (теорема Вариньона)',
      explanation:
        'Момент равнодействующей относительно полюса равен алгебраической (или векторной) сумме моментов всех слагаемых сил.',
      formulas: is3D
        ? [
            `\\bar{R} = \\sum \\bar{P}_i = ${fmtVec3(resultant, 3)}\\;\\text{кН}, \\quad |\\bar{R}| = ${fmtNum(resultantMag, 3)}\\;\\text{кН}`,
            `\\bar{M}_O(\\bar{R}) = \\sum \\bar{M}_O(\\bar{P}_i) = ${fmtVec3(totalMoment, 3)}\\;\\text{кН}\\cdot\\text{м}`,
          ]
        : [
            `\\bar{R} = (${fmtNum(resultant.x, 3)};\\; ${fmtNum(resultant.y, 3)})\\;\\text{кН}, \\quad R = ${fmtNum(resultantMag, 3)}\\;\\text{кН}`,
            `M_O(\\bar{R}) = ${sumMomentTerms || '0'} = ${fmtNum(totalMomentZ, 3)}\\;\\text{кН}\\cdot\\text{м}`,
          ],
    },
  ];

  if (!is3D) {
    if (specialCase === 'resultant' && resultantArm !== null) {
      steps.push({
        title: 'Кратчайшее плечо и уравнение линии действия равнодействующей',
        explanation:
          'Из формулы R_y(x − x_O) − R_x(y − y_O) = M_O получаем уравнение линии действия и основание перпендикуляра H из полюса O.',
        formulas: [
          `d_R = \\frac{|M_O|}{R} = \\frac{|${fmtNum(totalMomentZ, 3)}|}{${fmtNum(resultantMag, 3)}} = ${fmtNum(resultantArm, 3)}\\;\\text{м}`,
          lineEquationLatex,
          resultantFoot
            ? `H\\big(${fmtNum(resultantFoot.x, 3)};\\; ${fmtNum(resultantFoot.y, 3)}\\big)\\;\\text{м}`
            : '',
        ].filter(Boolean),
        result: `Проверка Вариньона: |M_O(R на H) − ΣM_O| = ${fmtNum(varignonCheckDiff, 5)} кН·м.`,
        status: varignonCheckDiff < 1e-3 ? 'verified' : 'default',
      });
    } else if (specialCase === 'couple') {
      steps.push({
        title: 'Особый случай: система приводится к паре сил',
        explanation: 'Главный вектор R = 0, поэтому единой линии действия равнодействующей не существует.',
        formulas: [`\\bar{R} = \\bar{0}, \\quad M = ${fmtNum(totalMomentZ, 3)}\\;\\text{кН}\\cdot\\text{м}`],
        result: 'Эквивалентный силовой фактор — свободная пара сил с моментом M.',
      });
    } else {
      steps.push({
        title: 'Особый случай: равновесие системы',
        explanation: 'И главный вектор, и суммарный момент относительно полюса O равны нулю.',
        formulas: ['\\bar{R} = \\bar{0}, \\quad M_O = 0'],
        result: 'Система сил находится в полном равновесии.',
        status: 'verified',
      });
    }
  } else {
    steps.push({
      title: 'Моменты относительно координатных осей Ox, Oy, Oz',
      explanation: 'Проекции главного вектора момента на оси координат.',
      formulas: [
        `M_x = ${fmtNum(totalMoment.x, 3)}\\;\\text{кН}\\cdot\\text{м}, \\quad M_y = ${fmtNum(totalMoment.y, 3)}\\;\\text{кН}\\cdot\\text{м}, \\quad M_z = ${fmtNum(totalMoment.z, 3)}\\;\\text{кН}\\cdot\\text{м}`,
        `|\\bar{M}_O| = ${fmtNum(totalMomentMag, 3)}\\;\\text{кН}\\cdot\\text{м}`,
      ],
      result: `Суммарный момент вычислен относительно полюса O${fmtVec3(pole, 2)}.`,
    });
  }

  return {
    breakdown,
    resultant,
    resultantMag,
    totalMoment,
    totalMomentZ,
    varignonCheckDiff,
    resultantArm,
    resultantFoot,
    lineEquationLatex,
    specialCase,
    steps,
  };
}
