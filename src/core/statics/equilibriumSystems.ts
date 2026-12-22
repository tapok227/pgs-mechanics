import { degToRad, fmtNum, roundClean, solveLinearSystem, texText } from '@/core/math';

export type EquilibriumMode = 'beam' | 'compound' | 'stability';
export type BeamSupportKind = 'simple' | 'cantilever';
export type CompoundKind = 'gerber' | 'arch3';
export type StabilityKind = 'crane' | 'lever';

export interface BeamPointLoad {
  id: string;
  x: number;
  P: number;
  angleDeg: number; // -90 = вертикально вниз
}

export interface BeamMomentLoad {
  id: string;
  x: number;
  M: number; // + против часовой
}

export interface BeamDistLoad {
  id: string;
  x1: number;
  x2: number;
  q: number; // >0 вниз
  shape: 'uniform' | 'tri-asc' | 'tri-desc';
}

export interface SimpleBeamState {
  kind: BeamSupportKind;
  L: number;
  xA: number;
  xB: number;
  pointLoads: BeamPointLoad[];
  moments: BeamMomentLoad[];
  distLoads: BeamDistLoad[];
}

export interface CompoundState {
  kind: CompoundKind;
  // Gerber: заделка A(0), шарнир C(xC), подвижная опора B(xB)
  xC: number;
  xB: number;
  hC: number; // высота шарнира C для 3-шарнирной рамы/арки
  pLeft: number; // вниз на участке AC
  xPLeft: number;
  qRight: number; // вниз на участке CB
  pHorizLeft: number; // горизонтально вправо на левой стойке (для arch3)
  yPHoriz: number;
}

export interface CraneState {
  baseB: number; // расстояние между рельсами A и B
  weightG: number; // собственный вес крана
  xG: number; // координата центра тяжести крана от A
  counterQ: number; // противовес
  xQ: number; // координата противовеса от A (обычно < 0)
  loadP: number; // груз на стреле
  xP: number; // вылет груза от A (> baseB)
  windW: number; // ветровая нагрузка (вправо)
  hW: number; // высота приложения ветра
  kReq: number; // требуемый [k]
}

export interface LeverState {
  armA: number; // левое плечо от O
  armB: number; // правое плечо от O
  forceF1: number; // нагрузка на левом плече (вниз)
}

export interface EquilibriumState {
  mode: EquilibriumMode;
  beam: SimpleBeamState;
  compound: CompoundState;
  stabilityKind: StabilityKind;
  crane: CraneState;
  lever: LeverState;
}

export interface StepBlock {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export interface BeamResult {
  XA: number;
  YA: number;
  YB: number;
  MA: number;
  checks: { form: string; eq1: number; eq2: number; eq3: number; ok: boolean }[];
  steps: StepBlock[];
}

export interface CompoundResult {
  XA: number;
  YA: number;
  MA: number;
  XB: number;
  YB: number;
  XC: number;
  YC: number;
  steps: StepBlock[];
  error?: string;
}

export interface CraneResult {
  mHold: number;
  mTip: number;
  k: number;
  NA: number;
  NB: number;
  qMin: number;
  isStable: boolean;
  steps: StepBlock[];
}

export interface LeverResult {
  forceF2: number;
  advantage: number;
  RO: number;
  steps: StepBlock[];
}

export interface EquilibriumPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: EquilibriumState;
}

export const EQUILIBRIUM_PRESETS: EquilibriumPreset[] = [
  {
    id: 'beam-pdf',
    label: 'Балка (q + треугольная)',
    badge: '§6',
    description: 'Двухопорная балка с наклонной силой, моментом, равномерной и треугольной нагрузкой.',
    value: {
      mode: 'beam',
      beam: {
        kind: 'simple',
        L: 8,
        xA: 0,
        xB: 6,
        pointLoads: [{ id: 'bp1', x: 7.5, P: 12, angleDeg: -60 }],
        moments: [{ id: 'bm1', x: 1, M: 10 }],
        distLoads: [
          { id: 'bd1', x1: 0, x2: 3, q: 6, shape: 'uniform' },
          { id: 'bd2', x1: 3, x2: 6, q: 8, shape: 'tri-asc' },
        ],
      },
      compound: {
        kind: 'gerber',
        xC: 4,
        xB: 9,
        hC: 4,
        pLeft: 16,
        xPLeft: 2,
        qRight: 6,
        pHorizLeft: 8,
        yPHoriz: 2,
      },
      stabilityKind: 'crane',
      crane: {
        baseB: 4,
        weightG: 120,
        xG: 1.8,
        counterQ: 140,
        xQ: -2.2,
        loadP: 50,
        xP: 11,
        windW: 12,
        hW: 8,
        kReq: 1.4,
      },
      lever: { armA: 0.6, armB: 2.4, forceF1: 40 },
    },
  },
  {
    id: 'gerber-hinge-c',
    label: 'Составная балка (шарнир C)',
    badge: '§8',
    description: 'Балка Гербера: жёсткая заделка A, внутренний шарнир C, подвижная опора B.',
    value: {
      mode: 'compound',
      beam: { kind: 'simple', L: 6, xA: 0, xB: 6, pointLoads: [], moments: [], distLoads: [] },
      compound: {
        kind: 'gerber',
        xC: 4,
        xB: 9,
        hC: 4,
        pLeft: 16,
        xPLeft: 2,
        qRight: 6,
        pHorizLeft: 0,
        yPHoriz: 2,
      },
      stabilityKind: 'crane',
      crane: {
        baseB: 4, weightG: 120, xG: 1.8, counterQ: 140, xQ: -2.2, loadP: 50, xP: 11, windW: 12, hW: 8, kReq: 1.4,
      },
      lever: { armA: 0.6, armB: 2.4, forceF1: 40 },
    },
  },
  {
    id: 'arch-3hinge',
    label: 'Трёхшарнирная рама A–C–B',
    badge: '§8',
    description: 'Два полурамных звена, соединённых внутренним шарниром C на высоте h_C.',
    value: {
      mode: 'compound',
      beam: { kind: 'simple', L: 6, xA: 0, xB: 6, pointLoads: [], moments: [], distLoads: [] },
      compound: {
        kind: 'arch3',
        xC: 4,
        xB: 8,
        hC: 4,
        pLeft: 20,
        xPLeft: 2,
        qRight: 5,
        pHorizLeft: 10,
        yPHoriz: 2,
      },
      stabilityKind: 'crane',
      crane: {
        baseB: 4, weightG: 120, xG: 1.8, counterQ: 140, xQ: -2.2, loadP: 50, xP: 11, windW: 12, hW: 8, kReq: 1.4,
      },
      lever: { armA: 0.6, armB: 2.4, forceF1: 40 },
    },
  },
  {
    id: 'crane-stability',
    label: 'Башенный кран (опрокидывание)',
    badge: 'k=Mуд/Mопр',
    description: 'Проверка устойчивости крана относительно правого рельса B.',
    value: {
      mode: 'stability',
      beam: { kind: 'simple', L: 6, xA: 0, xB: 6, pointLoads: [], moments: [], distLoads: [] },
      compound: {
        kind: 'gerber', xC: 4, xB: 9, hC: 4, pLeft: 16, xPLeft: 2, qRight: 6, pHorizLeft: 0, yPHoriz: 2,
      },
      stabilityKind: 'crane',
      crane: {
        baseB: 4,
        weightG: 120,
        xG: 1.8,
        counterQ: 140,
        xQ: -2.2,
        loadP: 50,
        xP: 11,
        windW: 12,
        hW: 8,
        kReq: 1.4,
      },
      lever: { armA: 0.6, armB: 2.4, forceF1: 40 },
    },
  },
  {
    id: 'lever-eq',
    label: 'Рычаг первого рода',
    badge: 'Рычаг',
    description: 'Равновесие рычага с опорой O и вычисление выигрыша в силе.',
    value: {
      mode: 'stability',
      beam: { kind: 'simple', L: 6, xA: 0, xB: 6, pointLoads: [], moments: [], distLoads: [] },
      compound: {
        kind: 'gerber', xC: 4, xB: 9, hC: 4, pLeft: 16, xPLeft: 2, qRight: 6, pHorizLeft: 0, yPHoriz: 2,
      },
      stabilityKind: 'lever',
      crane: {
        baseB: 4, weightG: 120, xG: 1.8, counterQ: 140, xQ: -2.2, loadP: 50, xP: 11, windW: 12, hW: 8, kReq: 1.4,
      },
      lever: { armA: 0.6, armB: 2.4, forceF1: 40 },
    },
  },
];

function distLoadResultant(d: BeamDistLoad): { Q: number; xQ: number } {
  const span = Math.max(0, d.x2 - d.x1);
  if (d.shape === 'uniform') {
    return { Q: d.q * span, xQ: d.x1 + span / 2 };
  }
  if (d.shape === 'tri-asc') {
    return { Q: 0.5 * d.q * span, xQ: d.x1 + (2 / 3) * span };
  }
  return { Q: 0.5 * d.q * span, xQ: d.x1 + (1 / 3) * span };
}

export function solveBeamEquilibrium(b: SimpleBeamState): BeamResult {
  const equivForces: { x: number; y: number; fx: number; fy: number; desc: string }[] = [];

  for (const pl of b.pointLoads) {
    const rad = degToRad(pl.angleDeg);
    equivForces.push({
      x: pl.x,
      y: 0,
      fx: pl.P * Math.cos(rad),
      fy: pl.P * Math.sin(rad),
      desc: `P = ${fmtNum(pl.P, 2)} кН (${fmtNum(pl.angleDeg, 0)}°)`,
    });
  }
  for (const dl of b.distLoads) {
    const { Q, xQ } = distLoadResultant(dl);
    equivForces.push({
      x: xQ,
      y: 0,
      fx: 0,
      fy: -Q,
      desc: `Q = ${fmtNum(Q, 2)} кН (x_Q = ${fmtNum(xQ, 2)} м)`,
    });
  }

  const sumFxLoad = equivForces.reduce((s, f) => s + f.fx, 0);
  const sumFyLoad = equivForces.reduce((s, f) => s + f.fy, 0);
  const sumMLoadA =
    equivForces.reduce((s, f) => s + (f.x - b.xA) * f.fy, 0) +
    b.moments.reduce((s, m) => s + m.M, 0);

  let XA = roundClean(-sumFxLoad, 4);
  let YA = 0;
  let YB = 0;
  let MA = 0;

  if (b.kind === 'simple') {
    const span = b.xB - b.xA;
    if (Math.abs(span) > 1e-6) {
      YB = roundClean(-sumMLoadA / span, 4);
      YA = roundClean(-(sumFyLoad + YB), 4);
    }
  } else {
    YA = roundClean(-sumFyLoad, 4);
    MA = roundClean(-sumMLoadA, 4);
  }

  XA = roundClean(XA, 4);

  // Точки для проверки по 3 формам уравнений равновесия
  const momentAt = (cx: number, cy: number) => {
    let m = MA + b.moments.reduce((s, ml) => s + ml.M, 0);
    // реакции
    m += (b.xA - cx) * YA - (0 - cy) * XA;
    if (b.kind === 'simple') m += (b.xB - cx) * YB;
    // нагрузки
    for (const f of equivForces) {
      m += (f.x - cx) * f.fy - (f.y - cy) * f.fx;
    }
    return roundClean(m, 5);
  };

  const sumXAll = roundClean(sumFxLoad + XA, 5);
  const sumYAll = roundClean(sumFyLoad + YA + YB, 5);
  const mA = momentAt(b.xA, 0);
  const xBRef = b.kind === 'simple' ? b.xB : b.xA + b.L;
  const mB = momentAt(xBRef, 0);
  const mC = momentAt((b.xA + xBRef) / 2, 2);

  const checks: BeamResult['checks'] = [
    {
      form: '1-я форма (ΣX, ΣY, ΣM_A)',
      eq1: sumXAll,
      eq2: sumYAll,
      eq3: mA,
      ok: Math.abs(sumXAll) < 1e-3 && Math.abs(sumYAll) < 1e-3 && Math.abs(mA) < 1e-3,
    },
    {
      form: '2-я форма (ΣX, ΣM_A, ΣM_B)',
      eq1: sumXAll,
      eq2: mA,
      eq3: mB,
      ok: Math.abs(sumXAll) < 1e-3 && Math.abs(mA) < 1e-3 && Math.abs(mB) < 1e-3,
    },
    {
      form: '3-я форма (ΣM_A, ΣM_B, ΣM_C)',
      eq1: mA,
      eq2: mB,
      eq3: mC,
      ok: Math.abs(mA) < 1e-3 && Math.abs(mB) < 1e-3 && Math.abs(mC) < 1e-3,
    },
  ];

  // Слагаемые суммы моментов всех нагрузок относительно A
  const momentTerms = [
    ...equivForces.map((f) => `${fmtNum(f.fy, 3)} \\cdot ${fmtNum(f.x - b.xA, 3)}`),
    ...b.moments.map((m) => fmtNum(m.M, 3)),
  ].map((term) => (term.startsWith('-') ? `(${term})` : term));

  const steps: StepBlock[] = [
    {
      title: 'Приведение распределённых нагрузок к равнодействующим',
      explanation: 'Равномерная нагрузка даёт Q = q·l в середине участка, треугольная — Q = ½q·l на расстоянии ⅓l от максимума.',
      formulas:
        b.distLoads.length > 0
          ? b.distLoads.map((d, i) => {
              const { Q, xQ } = distLoadResultant(d);
              return `Q_${i + 1} = ${fmtNum(Q, 3)}\\;\\text{кН}, \\quad x_{Q${i + 1}} = ${fmtNum(xQ, 3)}\\;\\text{м}`;
            })
          : ['\\text{Распределённые нагрузки отсутствуют}'],
    },
    {
      title: 'Определение реакций опор из уравнений равновесия',
      explanation:
        b.kind === 'simple'
          ? 'Для двухопорной балки составляем ΣX = 0, ΣM_A = 0 и ΣY = 0.'
          : 'Для консольной балки с жёсткой заделкой A находим X_A, Y_A и опорный момент M_A.',
      formulas: [
        `\\sum M_A^{\\text{нагр}} = ${momentTerms.join(' + ') || '0'} = ${fmtNum(sumMLoadA, 3)}\\;\\text{кН}\\cdot\\text{м}`,
        ...(b.kind === 'simple'
          ? [
              `\\sum X = 0 \\implies X_A = ${fmtNum(XA, 3)}\\;\\text{кН}`,
              `\\sum M_A = 0 \\implies R_B = \\frac{-(${fmtNum(sumMLoadA, 3)})}{${fmtNum(b.xB - b.xA, 2)}} = ${fmtNum(YB, 3)}\\;\\text{кН}`,
              `\\sum Y = 0 \\implies Y_A = ${fmtNum(YA, 3)}\\;\\text{кН}`,
            ]
          : [
              `\\sum X = 0 \\implies X_A = ${fmtNum(XA, 3)}\\;\\text{кН}`,
              `\\sum Y = 0 \\implies Y_A = ${fmtNum(YA, 3)}\\;\\text{кН}`,
              `\\sum M_A = 0 \\implies M_A = ${fmtNum(MA, 3)}\\;\\text{кН}\\cdot\\text{м}`,
            ]),
      ],
    },
    {
      title: 'Проверка по 3 формам уравнений равновесия (§6)',
      explanation: 'Подставляем найденные реакции во все три эквивалентные формы уравнений статики. Точка C(L/2; 2 м) не лежит на оси балки.',
      formulas: checks.map(
        (c) => `${texText(c.form)}: \\quad (${fmtNum(c.eq1, 4)};\\; ${fmtNum(c.eq2, 4)};\\; ${fmtNum(c.eq3, 4)}) \\approx 0`
      ),
      result: checks.every((c) => c.ok)
        ? 'Все 3 формы уравнений равновесия выполнены с высокой точностью!'
        : 'Обнаружена невязка в уравнениях равновесия.',
      status: checks.every((c) => c.ok) ? 'verified' : 'default',
    },
  ];

  return { XA, YA, YB, MA, checks, steps };
}

export function solveCompound(c: CompoundState): CompoundResult {
  if (c.kind === 'gerber') {
    const spanCB = c.xB - c.xC;
    if (spanCB <= 0.1 || c.xC <= 0.1) {
      return {
        XA: 0, YA: 0, MA: 0, XB: 0, YB: 0, XC: 0, YC: 0, steps: [],
        error: 'Должно выполняться 0 < x_C < x_B.',
      };
    }
    const Q = c.qRight * spanCB;
    // Часть CB: шарнир C + опора B
    const YB = roundClean(Q / 2, 4);
    const YC = roundClean(Q - YB, 4);
    const XC = 0;
    const XB = 0;

    // Часть AC: заделка A, внешняя сила pLeft в xPLeft, реакция шарнира -YC в xC
    const XA = 0;
    const YA = roundClean(c.pLeft + YC, 4);
    const MA = roundClean(c.pLeft * c.xPLeft + YC * c.xC, 4);

    const steps: StepBlock[] = [
      {
        title: 'Шаг 1. Расчленение конструкции — равновесие правой части CB',
        explanation: 'Начинаем с части, имеющей меньше неизвестных (опора B и шарнир C).',
        formulas: [
          `Q = q \\cdot (x_B - x_C) = ${fmtNum(c.qRight, 2)} \\cdot ${fmtNum(spanCB, 2)} = ${fmtNum(Q, 3)}\\;\\text{кН}`,
          `\\sum M_C = 0 \\implies R_B = \\frac{Q}{2} = ${fmtNum(YB, 3)}\\;\\text{кН}`,
          `\\sum Y = 0 \\implies Y_C = Q - R_B = ${fmtNum(YC, 3)}\\;\\text{кН}, \\quad X_C = 0`,
        ],
      },
      {
        title: 'Шаг 2. Равновесие левой части AC с заделкой A',
        explanation: 'По аксиоме действия и противодействия переносим реакцию шарнира C на часть AC со знаком минус.',
        formulas: [
          `\\sum Y = 0 \\implies Y_A = P + Y_C = ${fmtNum(c.pLeft, 2)} + ${fmtNum(YC, 3)} = ${fmtNum(YA, 3)}\\;\\text{кН}`,
          `\\sum M_A = 0 \\implies M_A = P\\cdot x_P + Y_C\\cdot x_C = ${fmtNum(MA, 3)}\\;\\text{кН}\\cdot\\text{м}`,
        ],
        result: `Заделка A: Y_A = ${fmtNum(YA, 3)} кН, M_A = ${fmtNum(MA, 3)} кН·м; опора B: R_B = ${fmtNum(YB, 3)} кН.`,
        status: 'verified',
      },
    ];

    return { XA, YA, MA, XB, YB, XC, YC, steps };
  }

  // Трёхшарнирная рама A(0,0) - C(xC,hC) - B(xB,0)
  const L = c.xB;
  const xC = c.xC;
  const hC = c.hC;
  const spanCB = L - xC;
  const Q = c.qRight * spanCB;
  const xQ = xC + spanCB / 2;

  // Неизвестные: [XA, YA, XB, YB]
  // 1) ΣX = 0: XA + XB = -pHorizLeft
  // 2) ΣY = 0: YA + YB = pLeft + Q
  // 3) ΣM_A = 0: L * YB = pLeft * xPLeft + Q * xQ - pHorizLeft * yPHoriz
  // 4) ΣM_C (правая часть CB) = 0: spanCB * YB + hC * XB = Q * (spanCB / 2)
  const res = solveLinearSystem(
    [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [0, 0, 0, L],
      [0, 0, hC, spanCB],
    ],
    [
      -c.pHorizLeft,
      c.pLeft + Q,
      c.pLeft * c.xPLeft + Q * xQ - c.pHorizLeft * c.yPHoriz,
      Q * (spanCB / 2),
    ]
  );

  if (!res.ok) {
    return {
      XA: 0, YA: 0, MA: 0, XB: 0, YB: 0, XC: 0, YC: 0, steps: [],
      error: res.error || 'Вырожденная геометрия трёхшарнирной рамы.',
    };
  }

  const [XA, YA, XB, YB] = res.x.map((v) => roundClean(v, 4));
  // Из правой части CB: XC + XB = 0 => XC = -XB; YC + YB - Q = 0 => YC = Q - YB
  const XC = roundClean(-XB, 4);
  const YC = roundClean(Q - YB, 4);

  const steps: StepBlock[] = [
    {
      title: 'Шаг 1. Внешние реакции опор A и B (СЛАУ 4×4)',
      explanation: 'Для трёхшарнирной рамы используем три общих уравнения равновесия и условие M_C = 0 для правой части CB.',
      formulas: [
        `X_A = ${fmtNum(XA, 3)}\\;\\text{кН}, \\quad Y_A = ${fmtNum(YA, 3)}\\;\\text{кН}`,
        `X_B = ${fmtNum(XB, 3)}\\;\\text{кН}, \\quad Y_B = ${fmtNum(YB, 3)}\\;\\text{кН}`,
      ],
    },
    {
      title: 'Шаг 2. Реакция внутреннего шарнира C',
      explanation: 'Рассматривая правую полураму CB, находим внутренние усилия (распор X_C и сдвиг Y_C).',
      formulas: [
        `X_C = -X_B = ${fmtNum(XC, 3)}\\;\\text{кН}`,
        `Y_C = Q - Y_B = ${fmtNum(Q, 2)} - (${fmtNum(YB, 3)}) = ${fmtNum(YC, 3)}\\;\\text{кН}`,
      ],
      result: `Распор в шарнире C: H = |X_C| = ${fmtNum(Math.abs(XC), 3)} кН, Y_C = ${fmtNum(YC, 3)} кН.`,
      status: 'verified',
    },
  ];

  return { XA, YA, MA: 0, XB, YB, XC, YC, steps };
}

export function solveCrane(s: CraneState): CraneResult {
  // Опрокидывание относительно правого рельса B (x = baseB)
  const mHold = roundClean(s.weightG * (s.baseB - s.xG) + s.counterQ * (s.baseB - s.xQ), 3);
  const mTip = roundClean(s.loadP * (s.xP - s.baseB) + s.windW * s.hW, 3);
  const k = mTip > 1e-6 ? roundClean(mHold / mTip, 3) : 999;

  // Реакции рельсов при отсутствии отрыва
  const totalV = s.weightG + s.counterQ + s.loadP;
  const NA = roundClean((mHold - mTip) / s.baseB, 3);
  const NB = roundClean(totalV - NA, 3);

  const armQ = Math.max(0.1, s.baseB - s.xQ);
  const qMin = roundClean(
    Math.max(0, (s.kReq * mTip - s.weightG * (s.baseB - s.xG)) / armQ),
    2
  );
  const isStable = k >= s.kReq;

  const steps: StepBlock[] = [
    {
      title: 'Удерживающий и опрокидывающий моменты относительно ребра B',
      explanation: 'Опрокидывание проверяется относительно ближайшего к грузу рельса B.',
      formulas: [
        `M_{\\text{уд}} = G(b - x_G) + Q_{\\text{п}}(b - x_Q) = ${fmtNum(mHold, 2)}\\;\\text{кН}\\cdot\\text{м}`,
        `M_{\\text{опр}} = P(x_P - b) + W\\cdot h_W = ${fmtNum(mTip, 2)}\\;\\text{кН}\\cdot\\text{м}`,
      ],
    },
    {
      title: 'Коэффициент устойчивости и реакции рельсов',
      explanation: `Нормативное условие устойчивости: k = M_уд / M_опр ≥ [k] = ${fmtNum(s.kReq, 2)}.`,
      formulas: [
        `k = \\frac{M_{\\text{уд}}}{M_{\\text{опр}}} = \\frac{${fmtNum(mHold, 2)}}{${fmtNum(mTip, 2)}} = ${fmtNum(k, 3)}`,
        `N_A = ${fmtNum(NA, 2)}\\;\\text{кН}, \\quad N_B = ${fmtNum(NB, 2)}\\;\\text{кН}`,
        `Q_{\\text{п,min}} = ${fmtNum(qMin, 2)}\\;\\text{кН}`,
      ],
      result: isStable
        ? `Кран устойчив: k = ${fmtNum(k, 3)} ≥ ${fmtNum(s.kReq, 2)}.`
        : `Недостаточный запас устойчивости! Требуется противовес не менее ${fmtNum(qMin, 2)} кН.`,
      status: isStable ? 'verified' : 'default',
    },
  ];

  return { mHold, mTip, k, NA, NB, qMin, isStable, steps };
}

export function solveLever(l: LeverState): LeverResult {
  const safeB = Math.max(0.05, l.armB);
  const forceF2 = roundClean((l.forceF1 * l.armA) / safeB, 3);
  const advantage = roundClean(safeB / Math.max(0.05, l.armA), 3);
  const RO = roundClean(l.forceF1 + forceF2, 3);

  return {
    forceF2,
    advantage,
    RO,
    steps: [
      {
        title: 'Правило равновесия рычага',
        explanation: 'Составляем сумму моментов относительно шарнира O: F₁·a − F₂·b = 0.',
        formulas: [
          `F_2 = F_1 \\cdot \\frac{a}{b} = ${fmtNum(l.forceF1, 2)} \\cdot \\frac{${fmtNum(l.armA, 2)}}{${fmtNum(safeB, 2)}} = ${fmtNum(forceF2, 3)}\\;\\text{кН}`,
          `R_O = F_1 + F_2 = ${fmtNum(RO, 3)}\\;\\text{кН}, \\quad \\text{выигрыш в силе } = ${fmtNum(advantage, 2)}\\times`,
        ],
        result: `Уравновешивающая сила F₂ = ${fmtNum(forceF2, 3)} кН (опора несёт R_O = ${fmtNum(RO, 3)} кН).`,
        status: 'verified',
      },
    ],
  };
}
