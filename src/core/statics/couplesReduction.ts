import {
  Vec3,
  cross,
  directionCosines,
  dot,
  fmtNum,
  fmtVec3,
  norm,
  roundClean,
  scale,
  sub,
} from '@/core/math';

export type CouplesMode = 'poinsot' | 'parallel' | 'couples';

export interface ReductionForceItem {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
}

export interface CoupleItem {
  id: string;
  label: string;
  mx: number;
  my: number;
  mz: number;
}

export interface PoinsotState {
  dim: '2d' | '3d';
  center: Vec3;
  forces: ReductionForceItem[];
  couples: CoupleItem[];
}

export interface ParallelForcesState {
  p1: number;
  p2: number;
  xA: number;
  xB: number;
}

export interface CouplesSumState {
  dim: '2d' | '3d';
  couples: CoupleItem[];
}

export interface CouplesReductionState {
  mode: CouplesMode;
  poinsot: PoinsotState;
  parallel: ParallelForcesState;
  couplesSum: CouplesSumState;
}

export type PoinsotCaseNumber = 1 | 2 | 3 | 4 | 5;

export interface PoinsotResult {
  R: Vec3;
  RMag: number;
  MO: Vec3;
  MOMag: number;
  I2: number;
  caseNumber: PoinsotCaseNumber;
  caseTitle: string;
  caseDescription: string;
  arm: number | null;
  centralPoint: Vec3 | null;
  mMin: number | null;
  pitch: number | null;
  wrenchHandedness: 'right' | 'left' | null;
  steps: {
    title: string;
    explanation: string;
    formulas: string[];
    result?: string;
    status?: 'default' | 'verified';
  }[];
}

export interface ParallelResult {
  R: number;
  xC: number | null;
  divisionType: 'internal' | 'external' | 'couple' | 'equilibrium';
  coupleMoment: number;
  steps: PoinsotResult['steps'];
}

export interface CouplesSumResult {
  total: Vec3;
  totalMag: number;
  isEquilibrium: boolean;
  steps: PoinsotResult['steps'];
}

export interface CouplesPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: CouplesReductionState;
}

export const COUPLES_PRESETS: CouplesPreset[] = [
  {
    id: 'poinsot-case4-2d',
    label: 'Случай 4 (2D)',
    badge: '§5',
    description: 'Произвольная плоская система, приводящаяся к равнодействующей на плече d.',
    value: {
      mode: 'poinsot',
      poinsot: {
        dim: '2d',
        center: { x: 0, y: 0, z: 0 },
        forces: [
          { id: 'rf1', label: 'F₁', x: 3, y: 0, z: 0, px: 0, py: 12, pz: 0 },
          { id: 'rf2', label: 'F₂', x: 0, y: 2, z: 0, px: 8, py: 0, pz: 0 },
        ],
        couples: [{ id: 'rc1', label: 'M₁', mx: 0, my: 0, mz: -10 }],
      },
      parallel: { p1: 12, p2: 8, xA: 0, xB: 5 },
      couplesSum: {
        dim: '3d',
        couples: [
          { id: 'cs1', label: 'M₁', mx: 10, my: 0, mz: 0 },
          { id: 'cs2', label: 'M₂', mx: 0, my: 12, mz: 0 },
          { id: 'cs3', label: 'M₃', mx: 0, my: 0, mz: 8 },
        ],
      },
    },
  },
  {
    id: 'poinsot-case5-wrench',
    label: 'Случай 5: Динама (3D)',
    badge: '3D',
    description: 'Скрещивающиеся силы P₁=(10,0,0) и P₂=(0,0,15) → силовой винт (I₂ = −300).',
    value: {
      mode: 'poinsot',
      poinsot: {
        dim: '3d',
        center: { x: 0, y: 0, z: 0 },
        forces: [
          { id: 'rf1', label: 'P₁', x: 0, y: 2, z: 0, px: 10, py: 0, pz: 0 },
          { id: 'rf2', label: 'P₂', x: 0, y: 0, z: 0, px: 0, py: 0, pz: 15 },
        ],
        couples: [],
      },
      parallel: { p1: 12, p2: 8, xA: 0, xB: 5 },
      couplesSum: { dim: '3d', couples: [] },
    },
  },
  {
    id: 'poinsot-case2-couple',
    label: 'Случай 2: Пара сил',
    badge: '§4',
    description: 'Две равные противоположные силы дают R* = 0 и M_O* ≠ 0.',
    value: {
      mode: 'poinsot',
      poinsot: {
        dim: '2d',
        center: { x: 0, y: 0, z: 0 },
        forces: [
          { id: 'rf1', label: 'F₁', x: 0, y: 0, z: 0, px: 0, py: 10, pz: 0 },
          { id: 'rf2', label: 'F₂', x: 3, y: 0, z: 0, px: 0, py: -10, pz: 0 },
        ],
        couples: [],
      },
      parallel: { p1: 10, p2: -10, xA: 0, xB: 3 },
      couplesSum: { dim: '2d', couples: [] },
    },
  },
  {
    id: 'poinsot-case1-eq',
    label: 'Случай 1: Равновесие',
    badge: '0',
    description: 'Система сил и уравновешивающей пары с R* = 0 и M_O* = 0.',
    value: {
      mode: 'poinsot',
      poinsot: {
        dim: '2d',
        center: { x: 0, y: 0, z: 0 },
        forces: [
          { id: 'rf1', label: 'F₁', x: 0, y: 0, z: 0, px: 0, py: 10, pz: 0 },
          { id: 'rf2', label: 'F₂', x: 3, y: 0, z: 0, px: 0, py: -10, pz: 0 },
        ],
        couples: [{ id: 'rc1', label: 'M', mx: 0, my: 0, mz: 30 }],
      },
      parallel: { p1: 12, p2: 8, xA: 0, xB: 5 },
      couplesSum: { dim: '2d', couples: [] },
    },
  },
  {
    id: 'parallel-same',
    label: 'Параллельные силы',
    badge: '§4.1',
    description: 'Сложение двух параллельных сил P₁ = 12 кН и P₂ = −4 кН (внешнее деление).',
    value: {
      mode: 'parallel',
      poinsot: { dim: '2d', center: { x: 0, y: 0, z: 0 }, forces: [], couples: [] },
      parallel: { p1: 12, p2: -4, xA: 0, xB: 4 },
      couplesSum: { dim: '3d', couples: [] },
    },
  },
];

export function solvePoinsot(state: PoinsotState): PoinsotResult {
  const is3D = state.dim === '3d';
  const O: Vec3 = { x: state.center.x, y: state.center.y, z: is3D ? state.center.z : 0 };

  let rx = 0;
  let ry = 0;
  let rz = 0;
  let mx = 0;
  let my = 0;
  let mz = 0;

  for (const f of state.forces) {
    const p: Vec3 = { x: f.px, y: f.py, z: is3D ? f.pz : 0 };
    const r = sub({ x: f.x, y: f.y, z: is3D ? f.z : 0 }, O);
    const m = cross(r, p);
    rx += p.x;
    ry += p.y;
    rz += p.z;
    mx += m.x;
    my += m.y;
    mz += m.z;
  }

  for (const c of state.couples) {
    mx += is3D ? c.mx : 0;
    my += is3D ? c.my : 0;
    mz += c.mz;
  }

  const R: Vec3 = { x: roundClean(rx, 4), y: roundClean(ry, 4), z: roundClean(rz, 4) };
  const MO: Vec3 = { x: roundClean(mx, 4), y: roundClean(my, 4), z: roundClean(mz, 4) };
  const RMag = roundClean(norm(R), 4);
  const MOMag = roundClean(norm(MO), 4);
  const I2 = roundClean(dot(R, MO), 4);

  const rZero = RMag < 1e-4;
  const mZero = MOMag < 1e-4;
  const i2Zero = Math.abs(I2) < 1e-3;

  let caseNumber: PoinsotCaseNumber;
  let caseTitle: string;
  let caseDescription: string;
  let arm: number | null = null;
  let centralPoint: Vec3 | null = null;
  let mMin: number | null = null;
  let pitch: number | null = null;
  let wrenchHandedness: 'right' | 'left' | null = null;

  if (rZero && mZero) {
    caseNumber = 1;
    caseTitle = 'Случай 1: Равновесие';
    caseDescription = 'Главный вектор R* = 0 и главный момент M_O* = 0. Система сил статически уравновешена.';
  } else if (rZero && !mZero) {
    caseNumber = 2;
    caseTitle = 'Случай 2: Пара сил';
    caseDescription = 'Главный вектор R* = 0, главный момент M_O* ≠ 0. Система эквивалентна одной паре сил с моментом M = M_O*.';
  } else if (!rZero && mZero) {
    caseNumber = 3;
    caseTitle = 'Случай 3: Равнодействующая через центр O';
    caseDescription = 'R* ≠ 0, M_O* = 0. Система приводится к одной равнодействующей R = R*, проходящей через центр приведения O.';
    arm = 0;
    centralPoint = O;
  } else if (!rZero && !mZero && i2Zero) {
    caseNumber = 4;
    caseTitle = 'Случай 4: Равнодействующая на расстоянии d';
    caseDescription =
      'R* ≠ 0, M_O* ≠ 0, но векторы перпендикулярны (R*·M_O* = 0). Система приводится к одной равнодействующей, смещённой на плечо d.';
    arm = roundClean(MOMag / RMag, 4);
    const offset = scale(cross(R, MO), 1 / (RMag * RMag));
    centralPoint = {
      x: roundClean(O.x + offset.x, 4),
      y: roundClean(O.y + offset.y, 4),
      z: roundClean(O.z + offset.z, 4),
    };
  } else {
    caseNumber = 5;
    caseTitle = 'Случай 5: Силовой винт (динама)';
    caseDescription =
      'R* ≠ 0, M_O* ≠ 0 и R*·M_O* ≠ 0. Система не может быть сведена к одной силе — простейший вид есть силовой винт (сила + коллинеарная пара).';
    mMin = roundClean(I2 / RMag, 4);
    pitch = roundClean(I2 / (RMag * RMag), 4);
    wrenchHandedness = I2 > 0 ? 'right' : 'left';
    const offset = scale(cross(R, MO), 1 / (RMag * RMag));
    centralPoint = {
      x: roundClean(O.x + offset.x, 4),
      y: roundClean(O.y + offset.y, 4),
      z: roundClean(O.z + offset.z, 4),
    };
    arm = roundClean(norm(offset), 4);
  }

  const steps: PoinsotResult['steps'] = [
    {
      title: 'Главный вектор R* и главный момент M_O*',
      explanation: `По теореме Пуансо о параллельном переносе приводим все силы и свободные пары к центру O${fmtVec3(O, 2)}.`,
      formulas: [
        is3D
          ? `\\bar{R}^* = \\sum \\bar{P}_i = ${fmtVec3(R, 3)}\\;\\text{кН}, \\quad |\\bar{R}^*| = ${fmtNum(RMag, 3)}\\;\\text{кН}`
          : `\\bar{R}^* = (${fmtNum(R.x, 3)};\\; ${fmtNum(R.y, 3)})\\;\\text{кН}, \\quad |\\bar{R}^*| = ${fmtNum(RMag, 3)}\\;\\text{кН}`,
        is3D
          ? `\\bar{M}_O^* = \\sum (\\bar{r}_i \\times \\bar{P}_i) + \\sum \\bar{m}_j = ${fmtVec3(MO, 3)}\\;\\text{кН}\\cdot\\text{м}, \\quad |\\bar{M}_O^*| = ${fmtNum(MOMag, 3)}`
          : `M_O^* = ${fmtNum(MO.z, 3)}\\;\\text{кН}\\cdot\\text{м}`,
      ],
    },
    {
      title: 'Второй инвариант статики I₂ = R* · M_O*',
      explanation:
        'Скалярное произведение главного вектора и главного момента не зависит от выбора центра приведения и определяет тип простейшего вида.',
      formulas: [
        `I_2 = \\bar{R}^* \\cdot \\bar{M}_O^* = ${fmtNum(I2, 3)}\\;\\text{кН}^2\\cdot\\text{м}`,
      ],
    },
    {
      title: caseTitle,
      explanation: caseDescription,
      formulas:
        caseNumber === 4 && arm !== null && centralPoint
          ? [
              `d = \\frac{|\\bar{M}_O^*|}{|\\bar{R}^*|} = \\frac{${fmtNum(MOMag, 3)}}{${fmtNum(RMag, 3)}} = ${fmtNum(arm, 3)}\\;\\text{м}`,
              `C = O + \\frac{\\bar{R}^* \\times \\bar{M}_O^*}{|\\bar{R}^*|^2} = ${fmtVec3(centralPoint, 3)}\\;\\text{м}`,
            ]
          : caseNumber === 5 && mMin !== null && pitch !== null && centralPoint
          ? [
              `M_{\\min} = \\frac{I_2}{|\\bar{R}^*|} = ${fmtNum(mMin, 3)}\\;\\text{кН}\\cdot\\text{м}, \\quad p = \\frac{I_2}{|\\bar{R}^*|^2} = ${fmtNum(pitch, 3)}\\;\\text{м}`,
              `C_{\\text{оси}} = ${fmtVec3(centralPoint, 3)}\\;\\text{м} \\quad (\\text{винт: ${wrenchHandedness === 'right' ? 'правый' : 'левый'}})`,
            ]
          : [
              `\\text{Признаки: } |\\bar{R}^*| = ${fmtNum(RMag, 3)}, \\quad |\\bar{M}_O^*| = ${fmtNum(MOMag, 3)}, \\quad I_2 = ${fmtNum(I2, 3)}`,
            ],
      result: caseTitle,
      status: caseNumber === 1 ? 'verified' : 'default',
    },
  ];

  return {
    R,
    RMag,
    MO,
    MOMag,
    I2,
    caseNumber,
    caseTitle,
    caseDescription,
    arm,
    centralPoint,
    mMin,
    pitch,
    wrenchHandedness,
    steps,
  };
}

export function solveParallelForces(s: ParallelForcesState): ParallelResult {
  const R = roundClean(s.p1 + s.p2, 4);
  const d = roundClean(s.xB - s.xA, 4);
  if (Math.abs(R) < 1e-6) {
    if (Math.abs(s.p1) < 1e-6 || Math.abs(d) < 1e-6) {
      return {
        R: 0,
        xC: null,
        divisionType: 'equilibrium',
        coupleMoment: 0,
        steps: [
          {
            title: 'Равновесие параллельных сил',
            explanation: 'Сумма сил и момент пары равны нулю.',
            formulas: ['R = P_1 + P_2 = 0, \\quad M = 0'],
            result: 'Система в равновесии.',
            status: 'verified',
          },
        ],
      };
    }
    const coupleMoment = roundClean(s.p2 * d, 4);
    return {
      R: 0,
      xC: null,
      divisionType: 'couple',
      coupleMoment,
      steps: [
        {
          title: 'Система образует пару сил',
          explanation: 'Силы равны по модулю и противоположны по направлению (P₁ = −P₂).',
          formulas: [
            `R = P_1 + P_2 = ${fmtNum(s.p1, 3)} + (${fmtNum(s.p2, 3)}) = 0`,
            `M = P_2 (x_B - x_A) = ${fmtNum(s.p2, 3)} \\cdot ${fmtNum(d, 3)} = ${fmtNum(coupleMoment, 3)}\\;\\text{кН}\\cdot\\text{м}`,
          ],
          result: `Эквивалент — пара сил с моментом M = ${fmtNum(coupleMoment, 3)} кН·м.`,
        },
      ],
    };
  }

  const xC = roundClean((s.p1 * s.xA + s.p2 * s.xB) / R, 4);
  const sameSign = s.p1 * s.p2 >= 0;
  const divisionType = sameSign ? 'internal' : 'external';

  return {
    R,
    xC,
    divisionType,
    coupleMoment: 0,
    steps: [
      {
        title: 'Равнодействующая параллельных сил',
        explanation: 'Модуль и знак равнодействующей определяются алгебраической суммой.',
        formulas: [`R = P_1 + P_2 = ${fmtNum(s.p1, 3)} + (${fmtNum(s.p2, 3)}) = ${fmtNum(R, 3)}\\;\\text{кН}`],
      },
      {
        title: 'Точка приложения равнодействующей C',
        explanation: sameSign
          ? 'Силы направлены в одну сторону — точка C делит отрезок AB внутренним образом.'
          : 'Силы направлены в противоположные стороны — точка C лежит вне отрезка AB (внешнее деление со стороны большей силы).',
        formulas: [
          `x_C = \\frac{P_1 x_A + P_2 x_B}{R} = \\frac{${fmtNum(s.p1, 2)}\\cdot${fmtNum(s.xA, 2)} + (${fmtNum(s.p2, 2)})\\cdot${fmtNum(s.xB, 2)}}{${fmtNum(R, 3)}} = ${fmtNum(xC, 3)}\\;\\text{м}`,
        ],
        result: `R = ${fmtNum(R, 3)} кН приложена в точке x_C = ${fmtNum(xC, 3)} м.`,
        status: 'verified',
      },
    ],
  };
}

export function solveCouplesSum(s: CouplesSumState): CouplesSumResult {
  const is3D = s.dim === '3d';
  const total: Vec3 = {
    x: roundClean(is3D ? s.couples.reduce((sum, c) => sum + c.mx, 0) : 0, 4),
    y: roundClean(is3D ? s.couples.reduce((sum, c) => sum + c.my, 0) : 0, 4),
    z: roundClean(s.couples.reduce((sum, c) => sum + c.mz, 0), 4),
  };
  const totalMag = roundClean(norm(total), 4);
  const cos = directionCosines(total);
  const isEquilibrium = totalMag < 1e-4;

  return {
    total,
    totalMag,
    isEquilibrium,
    steps: [
      {
        title: 'Векторное сложение моментов пар сил',
        explanation: 'Пары сил — свободные векторы; их сумма равна векторной сумме моментов всех пар.',
        formulas: [
          is3D
            ? `\\bar{M} = \\sum \\bar{M}_i = ${fmtVec3(total, 3)}\\;\\text{кН}\\cdot\\text{м}`
            : `M = \\sum M_i = ${fmtNum(total.z, 3)}\\;\\text{кН}\\cdot\\text{м}`,
          `|\\bar{M}| = ${fmtNum(totalMag, 3)}\\;\\text{кН}\\cdot\\text{м}`,
          ...(is3D && !isEquilibrium
            ? [
                `\\cos\\alpha = ${fmtNum(cos.cosAlpha, 4)},\\; \\cos\\beta = ${fmtNum(cos.cosBeta, 4)},\\; \\cos\\gamma = ${fmtNum(cos.cosGamma, 4)}`,
              ]
            : []),
        ],
        result: isEquilibrium
          ? 'Система пар сил уравновешена (M = 0).'
          : `Результирующая пара имеет момент |M| = ${fmtNum(totalMag, 3)} кН·м.`,
        status: isEquilibrium ? 'verified' : 'default',
      },
    ],
  };
}
