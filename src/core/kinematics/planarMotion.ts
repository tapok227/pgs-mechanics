import {
  Vec2,
  degToRad,
  diffExpr,
  evalExpr,
  exprToLatex,
  fmtNum,
  parseExpr,
  radToDeg,
  roundClean,
  solve2x2,
} from '@/core/math';

export type McsCase = 1 | 2 | 3 | 4 | 5;

export interface PlanarMotionState {
  mode: 'mcs' | 'mcu';
  mcsCase: McsCase;
  case1: {
    ax: number;
    ay: number;
    bx: number;
    by: number;
    cx: number;
    cy: number;
    vA: number;
    alphaADeg: number;
    alphaBDeg: number;
  };
  case2: {
    lengthL: number;
    vA: number;
    vB: number;
    sC: number;
  };
  case3: {
    lengthL: number;
    vA: number;
    angleDeg: number;
  };
  case4: {
    wheelR: number;
    vO: number;
    aO: number;
    thetaDeg: number;
  };
  case5: {
    xAExpr: string;
    yAExpr: string;
    phiExpr: string;
    t: number;
    bxLocal: number;
    byLocal: number;
  };
  mcu: {
    ax: number;
    ay: number;
    aAx: number;
    aAy: number;
    bx: number;
    by: number;
    omega: number;
    epsilon: number;
  };
}

export interface PlanarStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export interface PlanarPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: PlanarMotionState;
}

const BASE_STATE: PlanarMotionState = {
  mode: 'mcs',
  mcsCase: 1,
  case1: { ax: 0, ay: 3, bx: 4, by: 0, cx: 2, cy: 1.5, vA: 6, alphaADeg: 0, alphaBDeg: -90 },
  case2: { lengthL: 4, vA: 8, vB: -4, sC: 1.5 },
  case3: { lengthL: 4, vA: 5, angleDeg: 30 },
  case4: { wheelR: 1.0, vO: 4, aO: 2, thetaDeg: 120 },
  case5: {
    xAExpr: '2*t',
    yAExpr: '1 + 0.5*t^2',
    phiExpr: '0.5*t^2',
    t: 2,
    bxLocal: 2,
    byLocal: 0,
  },
  mcu: { ax: 0, ay: 0, aAx: 4, aAy: 0, bx: 2, by: 0, omega: 2, epsilon: 3 },
};

export const PLANAR_MOTION_PRESETS: PlanarPreset[] = [
  {
    id: 'mcs-case1-rod',
    label: 'Шатун в направляющих',
    badge: 'Случай 1',
    description: 'Точка A движется горизонтально, B — вертикально. Перпендикуляры к v_A и v_B пересекаются в МЦС P.',
    value: structuredClone(BASE_STATE),
  },
  {
    id: 'mcs-case2-opposite',
    label: 'Параллельные скорости',
    badge: 'Случай 2',
    description: 'Противоположно направленные скорости v_A = 8 м/с и v_B = −4 м/с: МЦС P находится внутри отрезка AB.',
    value: { ...structuredClone(BASE_STATE), mode: 'mcs', mcsCase: 2 },
  },
  {
    id: 'mcs-case3-instant',
    label: 'Мгновенно-поступательное',
    badge: 'Случай 3',
    description: 'Равные параллельные скорости v_A = v_B: МЦС удалён в бесконечность (P → ∞, ω = 0).',
    value: { ...structuredClone(BASE_STATE), mode: 'mcs', mcsCase: 3 },
  },
  {
    id: 'mcs-case4-wheel',
    label: 'Колесо без скольжения',
    badge: 'Случай 4',
    description: 'Качение колеса радиуса R = 1 м со скоростью центра v_O = 4 м/с и ускорением a_O = 2 м/с².',
    value: { ...structuredClone(BASE_STATE), mode: 'mcs', mcsCase: 4 },
  },
  {
    id: 'mcs-case5-analytic',
    label: 'Аналитический закон',
    badge: 'Случай 5',
    description: 'Заданы x_A(t), y_A(t), φ(t): символьный расчёт МЦС P, МЦУ Q, скорости и ускорения точки B.',
    value: { ...structuredClone(BASE_STATE), mode: 'mcs', mcsCase: 5 },
  },
  {
    id: 'mcu-direct',
    label: 'Расчёт МЦУ и a_B',
    badge: 'МЦУ',
    description: 'Теорема об ускорениях и нахождение мгновенного центра ускорений Q с независимой проверкой.',
    value: { ...structuredClone(BASE_STATE), mode: 'mcu' },
  },
];

export interface Case1Result {
  ok: true;
  kind: 'case1';
  A: Vec2;
  B: Vec2;
  C: Vec2;
  P: Vec2;
  vA: Vec2;
  vB: Vec2;
  vC: Vec2;
  vBMag: number;
  vCMag: number;
  AP: number;
  BP: number;
  CP: number;
  omega: number;
  projCheckDiff: number;
  steps: PlanarStep[];
}

export interface Case2Result {
  ok: true;
  kind: 'case2';
  L: number;
  vA: number;
  vB: number;
  vC: number;
  sC: number;
  AP: number | null;
  omega: number;
  isInstantTranslation: boolean;
  steps: PlanarStep[];
}

export interface Case3Result {
  ok: true;
  kind: 'case3';
  L: number;
  vA: Vec2;
  vMag: number;
  angleDeg: number;
  steps: PlanarStep[];
}

export interface Case4Result {
  ok: true;
  kind: 'case4';
  R: number;
  vO: number;
  aO: number;
  thetaDeg: number;
  omega: number;
  epsilon: number;
  P: Vec2;
  O: Vec2;
  B: Vec2;
  D: Vec2;
  M: Vec2;
  vB: Vec2;
  vD: Vec2;
  vM: Vec2;
  vBMag: number;
  vDMag: number;
  vMMag: number;
  aP: Vec2;
  Q: Vec2 | null;
  muDeg: number;
  steps: PlanarStep[];
}

export interface Case5Result {
  ok: true;
  kind: 'case5';
  A: Vec2;
  B: Vec2;
  vA: Vec2;
  aA: Vec2;
  vB: Vec2;
  aB: Vec2;
  omega: number;
  epsilon: number;
  P: Vec2 | null;
  Q: Vec2 | null;
  muDeg: number;
  steps: PlanarStep[];
}

export interface McuResult {
  ok: true;
  kind: 'mcu';
  A: Vec2;
  B: Vec2;
  aA: Vec2;
  aBAn: Vec2;
  aBAt: Vec2;
  aB: Vec2;
  aBMag: number;
  aBAnMag: number;
  aBAtMag: number;
  Q: Vec2 | null;
  muDeg: number;
  checkDiff: number;
  steps: PlanarStep[];
}

export interface PlanarError {
  ok: false;
  error: string;
}

export type PlanarMotionResult =
  | Case1Result
  | Case2Result
  | Case3Result
  | Case4Result
  | Case5Result
  | McuResult
  | PlanarError;

function computeMcuPoint(A: Vec2, aA: Vec2, omega: number, epsilon: number): Vec2 | null {
  const w2 = omega * omega;
  const denom = w2 * w2 + epsilon * epsilon;
  if (denom < 1e-12) return null;
  const dx = (w2 * aA.x - epsilon * aA.y) / denom;
  const dy = (w2 * aA.y + epsilon * aA.x) / denom;
  return { x: roundClean(A.x + dx, 4), y: roundClean(A.y + dy, 4) };
}

export function solvePlanarMotion(state: PlanarMotionState): PlanarMotionResult {
  if (state.mode === 'mcu') {
    const { ax, ay, aAx, aAy, bx, by, omega, epsilon } = state.mcu;
    const dx = bx - ax;
    const dy = by - ay;
    const w2 = omega * omega;

    const aBAn: Vec2 = { x: roundClean(-w2 * dx, 4), y: roundClean(-w2 * dy, 4) };
    const aBAt: Vec2 = { x: roundClean(-epsilon * dy, 4), y: roundClean(epsilon * dx, 4) };
    const aB: Vec2 = {
      x: roundClean(aAx + aBAn.x + aBAt.x, 4),
      y: roundClean(aAy + aBAn.y + aBAt.y, 4),
    };
    const aBAnMag = roundClean(Math.hypot(aBAn.x, aBAn.y), 4);
    const aBAtMag = roundClean(Math.hypot(aBAt.x, aBAt.y), 4);
    const aBMag = roundClean(Math.hypot(aB.x, aB.y), 4);
    const muDeg = w2 > 1e-9 || Math.abs(epsilon) > 1e-9 ? roundClean(radToDeg(Math.atan2(Math.abs(epsilon), w2)), 2) : 0;

    const Q = computeMcuPoint({ x: ax, y: ay }, { x: aAx, y: aAy }, omega, epsilon);
    let checkDiff = 0;
    if (Q) {
      const qdx = bx - Q.x;
      const qdy = by - Q.y;
      const aBxCheck = -w2 * qdx - epsilon * qdy;
      const aByCheck = epsilon * qdx - w2 * qdy;
      checkDiff = roundClean(Math.hypot(aBxCheck - aB.x, aByCheck - aB.y), 5);
    }

    const steps: PlanarStep[] = [
      {
        title: 'Вращательное и осестремительное ускорения точки B относительно полюса A',
        explanation: 'По теореме об ускорениях при плоском движении: a_B = a_A + a_{BA}^n + a_{BA}^τ.',
        formulas: [
          `\\vec{r}_{AB} = (${fmtNum(dx, 2)};\\; ${fmtNum(dy, 2)})\\;\\text{м}, \\quad AB = ${fmtNum(Math.hypot(dx, dy), 3)}\\;\\text{м}`,
          `\\bar{a}_{BA}^n = (${fmtNum(aBAn.x, 3)};\\; ${fmtNum(aBAn.y, 3)})\\;\\text{м/с}^2, \\quad a_{BA}^n = \\omega^2 \\cdot AB = ${fmtNum(aBAnMag, 3)}\\;\\text{м/с}^2`,
          `\\bar{a}_{BA}^\\tau = (${fmtNum(aBAt.x, 3)};\\; ${fmtNum(aBAt.y, 3)})\\;\\text{м/с}^2, \\quad a_{BA}^\\tau = |\\varepsilon| \\cdot AB = ${fmtNum(aBAtMag, 3)}\\;\\text{м/с}^2`,
        ],
      },
      {
        title: 'Полное ускорение точки B',
        explanation: 'Суммируем проекции всех трёх слагаемых по осям Ox и Oy.',
        formulas: [
          `\\bar{a}_B = (${fmtNum(aB.x, 3)};\\; ${fmtNum(aB.y, 3)})\\;\\text{м/с}^2, \\quad a_B = ${fmtNum(aBMag, 3)}\\;\\text{м/с}^2`,
          `\\operatorname{tg}\\mu = \\frac{|\\varepsilon|}{\\omega^2} = \\frac{${fmtNum(Math.abs(epsilon), 3)}}{${fmtNum(w2, 3)}} \\implies \\mu = ${fmtNum(muDeg, 2)}^\\circ`,
        ],
      },
      {
        title: 'Положение мгновенного центра ускорений Q (МЦУ)',
        explanation: 'В точке Q полное ускорение равно нулю (a_Q = 0). Решаем линейную систему относительно Δx = x_Q − x_A, Δy = y_Q − y_A.',
        formulas: Q
          ? [
              `x_Q = x_A + \\frac{\\omega^2 a_{Ax} - \\varepsilon a_{Ay}}{\\omega^4 + \\varepsilon^2} = ${fmtNum(Q.x, 3)}\\;\\text{м}`,
              `y_Q = y_A + \\frac{\\omega^2 a_{Ay} + \\varepsilon a_{Ax}}{\\omega^4 + \\varepsilon^2} = ${fmtNum(Q.y, 3)}\\;\\text{м}`,
            ]
          : ['\\omega = 0, \\; \\varepsilon = 0 \\implies \\text{МЦУ не определён (равномерное поступательное движение)}'],
        result: Q
          ? `Независимая проверка a_B через МЦУ Q: |a_B(Q) − a_B(A)| = ${fmtNum(checkDiff, 5)} м/с².`
          : undefined,
        status: Q && checkDiff < 1e-3 ? 'verified' : 'default',
      },
    ];

    return {
      ok: true,
      kind: 'mcu',
      A: { x: ax, y: ay },
      B: { x: bx, y: by },
      aA: { x: aAx, y: aAy },
      aBAn,
      aBAt,
      aB,
      aBMag,
      aBAnMag,
      aBAtMag,
      Q,
      muDeg,
      checkDiff,
      steps,
    };
  }

  // Режим МЦС (5 случаев)
  switch (state.mcsCase) {
    case 1: {
      const { ax, ay, bx, by, cx, cy, vA, alphaADeg, alphaBDeg } = state.case1;
      const aRad = degToRad(alphaADeg);
      const bRad = degToRad(alphaBDeg);
      const dirAx = Math.cos(aRad);
      const dirAy = Math.sin(aRad);
      const dirBx = Math.cos(bRad);
      const dirBy = Math.sin(bRad);

      // Перпендикуляры: dirA · (P - A) = 0 и dirB · (P - B) = 0
      const solved = solve2x2(
        [
          [dirAx, dirAy],
          [dirBx, dirBy],
        ],
        [dirAx * ax + dirAy * ay, dirBx * bx + dirBy * by]
      );
      if (!solved.ok) {
        return {
          ok: false,
          error: 'Линии скоростей v_A и v_B параллельны — перпендикуляры не пересекаются. Выберите «Случай 2» или «Случай 3».',
        };
      }

      const P: Vec2 = { x: roundClean(solved.x[0], 4), y: roundClean(solved.x[1], 4) };
      const rAP = { x: ax - P.x, y: ay - P.y };
      const rBP = { x: bx - P.x, y: by - P.y };
      const rCP = { x: cx - P.x, y: cy - P.y };
      const AP = roundClean(Math.hypot(rAP.x, rAP.y), 4);
      const BP = roundClean(Math.hypot(rBP.x, rBP.y), 4);
      const CP = roundClean(Math.hypot(rCP.x, rCP.y), 4);

      if (AP < 1e-9) {
        return { ok: false, error: 'МЦС совпал с точкой A (AP = 0) — задайте другое направление скоростей.' };
      }

      const vAVec: Vec2 = { x: roundClean(vA * dirAx, 4), y: roundClean(vA * dirAy, 4) };
      // ω = (r_AP × v_A)_z / AP²
      const omega = roundClean((rAP.x * vAVec.y - rAP.y * vAVec.x) / (AP * AP), 4);
      const vBVec: Vec2 = { x: roundClean(-omega * rBP.y, 4), y: roundClean(omega * rBP.x, 4) };
      const vCVec: Vec2 = { x: roundClean(-omega * rCP.y, 4), y: roundClean(omega * rCP.x, 4) };
      const vBMag = roundClean(Math.hypot(vBVec.x, vBVec.y), 4);
      const vCMag = roundClean(Math.hypot(vCVec.x, vCVec.y), 4);

      // Проверка теоремы о проекциях скоростей на отрезок AB
      const abx = bx - ax;
      const aby = by - ay;
      const abLen = Math.hypot(abx, aby);
      const projA = abLen > 1e-9 ? (vAVec.x * abx + vAVec.y * aby) / abLen : 0;
      const projB = abLen > 1e-9 ? (vBVec.x * abx + vBVec.y * aby) / abLen : 0;
      const projCheckDiff = roundClean(Math.abs(projA - projB), 5);

      const steps: PlanarStep[] = [
        {
          title: 'Нахождение МЦС P (пересечение перпендикуляров к v_A и v_B)',
          explanation: 'В общем случае (непараллельные скорости) МЦС лежит в пересечении прямых, перпендикулярных векторам v_A и v_B.',
          formulas: [
            `P\\big(${fmtNum(P.x, 3)};\\; ${fmtNum(P.y, 3)}\\big)\\;\\text{м}`,
            `AP = ${fmtNum(AP, 3)}\\;\\text{м}, \\quad BP = ${fmtNum(BP, 3)}\\;\\text{м}, \\quad CP = ${fmtNum(CP, 3)}\\;\\text{м}`,
          ],
        },
        {
          title: 'Угловая скорость тела и скорости точек B и C',
          explanation: 'Модуль угловой скорости одинаков для всех точек фигуры: |ω| = v_A / AP = v_B / BP = v_C / CP.',
          formulas: [
            `\\omega = ${fmtNum(omega, 3)}\\;\\text{рад/с} \\; (${omega >= 0 ? '\\text{против час.}' : '\\text{по час.}'})`,
            `v_B = |\\omega| \\cdot BP = ${fmtNum(vBMag, 3)}\\;\\text{м/с}, \\quad v_C = |\\omega| \\cdot CP = ${fmtNum(vCMag, 3)}\\;\\text{м/с}`,
          ],
        },
        {
          title: 'Проверка теоремы о проекциях скоростей на линию AB',
          explanation: 'Проекции скоростей любых двух точек твёрдого тела на соединяющую их прямую должны быть равны.',
          formulas: [`\\text{пр}_{AB}\\bar{v}_A = ${fmtNum(projA, 3)}\\;\\text{м/с}, \\quad \\text{пр}_{AB}\\bar{v}_B = ${fmtNum(projB, 3)}\\;\\text{м/с}`],
          result: `Невязка |пр_AB(v_A) − пр_AB(v_B)| = ${fmtNum(projCheckDiff, 5)} м/с.`,
          status: projCheckDiff < 1e-3 ? 'verified' : 'default',
        },
      ];

      return {
        ok: true,
        kind: 'case1',
        A: { x: ax, y: ay },
        B: { x: bx, y: by },
        C: { x: cx, y: cy },
        P,
        vA: vAVec,
        vB: vBVec,
        vC: vCVec,
        vBMag,
        vCMag,
        AP,
        BP,
        CP,
        omega,
        projCheckDiff,
        steps,
      };
    }

    case 2: {
      const { lengthL, vA, vB, sC } = state.case2;
      const L = Math.max(0.1, lengthL);
      const isInstantTranslation = Math.abs(vA - vB) < 1e-7;
      const AP = isInstantTranslation ? null : roundClean((L * vA) / (vA - vB), 4);
      const omega = isInstantTranslation ? 0 : roundClean((vA - vB) / L, 4);
      const vC = isInstantTranslation ? vA : roundClean(vA - omega * sC, 4);

      const steps: PlanarStep[] = [
        {
          title: 'Определение положения МЦС для параллельных скоростей',
          explanation:
            'Если v_A ∥ v_B ⊥ AB, то МЦС P лежит на линии AB (внутри отрезка, если скорости встречные, и снаружи со стороны меньшей скорости, если сонаправлены).',
          formulas: isInstantTranslation
            ? ['v_A = v_B \\implies P \\to \\infty, \\quad \\omega = 0']
            : [
                `AP = L \\cdot \\frac{v_A}{v_A - v_B} = ${fmtNum(L, 2)} \\cdot \\frac{${fmtNum(vA, 2)}}{${fmtNum(vA - vB, 2)}} = ${fmtNum(AP!, 3)}\\;\\text{м}`,
                `\\omega = \\frac{v_A - v_B}{L} = ${fmtNum(omega, 3)}\\;\\text{рад/с}`,
              ],
        },
        {
          title: `Скорость промежуточной точки C (s_C = ${fmtNum(sC, 2)} м от A)`,
          explanation: 'Линейный закон распределения скоростей вдоль стержня AB.',
          formulas: [`v_C = v_A - \\omega \\cdot s_C = ${fmtNum(vC, 3)}\\;\\text{м/с}`],
          result: isInstantTranslation
            ? 'Переход к случаю 3: мгновенно-поступательное движение.'
            : `|v_C| = ${fmtNum(Math.abs(vC), 3)} м/с.`,
          status: 'verified',
        },
      ];

      return { ok: true, kind: 'case2', L, vA, vB, vC, sC, AP, omega, isInstantTranslation, steps };
    }

    case 3: {
      const { lengthL, vA, angleDeg } = state.case3;
      const rad = degToRad(angleDeg);
      const vVec: Vec2 = { x: roundClean(vA * Math.cos(rad), 4), y: roundClean(vA * Math.sin(rad), 4) };
      return {
        ok: true,
        kind: 'case3',
        L: Math.max(0.1, lengthL),
        vA: vVec,
        vMag: roundClean(Math.abs(vA), 4),
        angleDeg,
        steps: [
          {
            title: 'Мгновенно-поступательное распределение скоростей',
            explanation: 'Когда скорости двух точек равны по модулю и направлению, МЦС удалён в бесконечность (P → ∞), а угловая скорость ω = 0.',
            formulas: [
              `\\bar{v}_A = \\bar{v}_B = \\bar{v}_C = (${fmtNum(vVec.x, 3)};\\; ${fmtNum(vVec.y, 3)})\\;\\text{м/с}`,
              `\\omega = 0, \\quad P \\to \\infty`,
            ],
            result: 'В данный момент все точки тела имеют одинаковую скорость v.',
            status: 'verified',
          },
        ],
      };
    }

    case 4: {
      const { wheelR, vO, aO, thetaDeg } = state.case4;
      const R = Math.max(0.1, wheelR);
      const omega = roundClean(-vO / R, 4); // при v_O > 0 колесо катится вправо (по часовой, ω < 0)
      const epsilon = roundClean(-aO / R, 4);
      const th = degToRad(thetaDeg);

      const P: Vec2 = { x: 0, y: 0 };
      const O: Vec2 = { x: 0, y: R };
      const B: Vec2 = { x: 0, y: 2 * R };
      const D: Vec2 = { x: R, y: R };
      // Отсчёт угла θ от нижней точки P по часовой стрелке к вершине B
      const M: Vec2 = {
        x: roundClean(-R * Math.sin(th), 4),
        y: roundClean(R * (1 - Math.cos(th)), 4),
      };

      const vOf = (pt: Vec2): Vec2 => ({
        x: roundClean(-omega * (pt.y - P.y), 4),
        y: roundClean(omega * (pt.x - P.x), 4),
      });
      const vB = vOf(B);
      const vD = vOf(D);
      const vM = vOf(M);
      const aP: Vec2 = { x: 0, y: roundClean(omega * omega * R, 4) };
      const Q = computeMcuPoint(O, { x: aO, y: 0 }, omega, epsilon);
      const muDeg =
        omega * omega > 1e-9 || Math.abs(epsilon) > 1e-9
          ? roundClean(radToDeg(Math.atan2(Math.abs(epsilon), omega * omega)), 2)
          : 0;

      const steps: PlanarStep[] = [
        {
          title: 'МЦС P и угловые характеристики колеса',
          explanation: 'При качении без скольжения скорость нижней точки контакта P равна нулю (v_P = 0) — это мгновенный центр скоростей.',
          formulas: [
            `\\omega = -\\frac{v_O}{R} = ${fmtNum(omega, 3)}\\;\\text{рад/с}, \\quad \\varepsilon = -\\frac{a_O}{R} = ${fmtNum(epsilon, 3)}\\;\\text{рад/с}^2`,
            `v_P = 0, \\quad a_P = \\omega^2 R = ${fmtNum(aP.y, 3)}\\;\\text{м/с}^2 \\; (\\text{направлено к центру } O)`,
          ],
        },
        {
          title: 'Скорости характерных точек обода (B, D, M)',
          explanation: 'Скорость любой точки обода перпендикулярна лучу из МЦС P и пропорциональна расстоянию до P.',
          formulas: [
            `v_B = 2|v_O| = ${fmtNum(Math.hypot(vB.x, vB.y), 3)}\\;\\text{м/с}`,
            `v_D = \\sqrt{2}|v_O| = ${fmtNum(Math.hypot(vD.x, vD.y), 3)}\\;\\text{м/с}`,
            `v_M = 2|v_O|\\left|\\sin\\frac{\\theta}{2}\\right| = ${fmtNum(Math.hypot(vM.x, vM.y), 3)}\\;\\text{м/с} \\; (\\theta = ${fmtNum(thetaDeg, 1)}^\\circ)`,
          ],
        },
        {
          title: 'Мгновенный центр ускорений Q',
          explanation: 'Определяем точку, ускорение которой равно нулю, по известному ускорению центра a_O.',
          formulas: Q
            ? [
                `Q\\big(${fmtNum(Q.x, 3)};\\; ${fmtNum(Q.y, 3)}\\big)\\;\\text{м}, \\quad \\mu = \\operatorname{arctg}\\frac{|\\varepsilon|}{\\omega^2} = ${fmtNum(muDeg, 2)}^\\circ`,
              ]
            : ['\\omega = 0, \\; \\varepsilon = 0 \\implies Q \\text{ не определён}'],
          result: 'Скорости и ускорения всех точек колеса найдены.',
          status: 'verified',
        },
      ];

      return {
        ok: true,
        kind: 'case4',
        R,
        vO,
        aO,
        thetaDeg,
        omega,
        epsilon,
        P,
        O,
        B,
        D,
        M,
        vB,
        vD,
        vM,
        vBMag: roundClean(Math.hypot(vB.x, vB.y), 4),
        vDMag: roundClean(Math.hypot(vD.x, vD.y), 4),
        vMMag: roundClean(Math.hypot(vM.x, vM.y), 4),
        aP,
        Q,
        muDeg,
        steps,
      };
    }

    case 5: {
      const { xAExpr, yAExpr, phiExpr, t, bxLocal, byLocal } = state.case5;
      try {
        const xNode = parseExpr(xAExpr);
        const yNode = parseExpr(yAExpr);
        const pNode = parseExpr(phiExpr);
        const vxNode = diffExpr(xNode, 't');
        const vyNode = diffExpr(yNode, 't');
        const wNode = diffExpr(pNode, 't');
        const axNode = diffExpr(vxNode, 't');
        const ayNode = diffExpr(vyNode, 't');
        const eNode = diffExpr(wNode, 't');

        const xA = evalExpr(xNode, { t });
        const yA = evalExpr(yNode, { t });
        const phi = evalExpr(pNode, { t });
        const vAx = evalExpr(vxNode, { t });
        const vAy = evalExpr(vyNode, { t });
        const omega = evalExpr(wNode, { t });
        const aAx = evalExpr(axNode, { t });
        const aAy = evalExpr(ayNode, { t });
        const epsilon = evalExpr(eNode, { t });

        if ([xA, yA, phi, vAx, vAy, omega, aAx, aAy, epsilon].some((v) => !Number.isFinite(v))) {
          return { ok: false, error: `Одна из функций не определена при t = ${fmtNum(t, 2)} с.` };
        }

        const c = Math.cos(phi);
        const s = Math.sin(phi);
        const rABx = bxLocal * c - byLocal * s;
        const rABy = bxLocal * s + byLocal * c;
        const B: Vec2 = { x: roundClean(xA + rABx, 4), y: roundClean(yA + rABy, 4) };
        const vB: Vec2 = {
          x: roundClean(vAx - omega * rABy, 4),
          y: roundClean(vAy + omega * rABx, 4),
        };
        const aB: Vec2 = {
          x: roundClean(aAx - omega * omega * rABx - epsilon * rABy, 4),
          y: roundClean(aAy + epsilon * rABx - omega * omega * rABy, 4),
        };

        const P: Vec2 | null =
          Math.abs(omega) > 1e-8
            ? { x: roundClean(xA - vAy / omega, 4), y: roundClean(yA + vAx / omega, 4) }
            : null;
        const Q = computeMcuPoint({ x: xA, y: yA }, { x: aAx, y: aAy }, omega, epsilon);
        const muDeg =
          omega * omega > 1e-9 || Math.abs(epsilon) > 1e-9
            ? roundClean(radToDeg(Math.atan2(Math.abs(epsilon), omega * omega)), 2)
            : 0;

        const steps: PlanarStep[] = [
          {
            title: 'Символьное дифференцирование уравнений плоского движения',
            explanation: 'Находим скорость и ускорение полюса A, а также угловую скорость ω и угловое ускорение ε тела.',
            formulas: [
              `x_A(t) = ${exprToLatex(xNode)}, \\quad y_A(t) = ${exprToLatex(yNode)}, \\quad \\varphi(t) = ${exprToLatex(pNode)}`,
              `\\dot{x}_A = ${fmtNum(vAx, 3)}, \\; \\dot{y}_A = ${fmtNum(vAy, 3)}\\;\\text{м/с}, \\quad \\omega = ${fmtNum(omega, 3)}\\;\\text{рад/с}`,
              `\\ddot{x}_A = ${fmtNum(aAx, 3)}, \\; \\ddot{y}_A = ${fmtNum(aAy, 3)}\\;\\text{м/с}^2, \\quad \\varepsilon = ${fmtNum(epsilon, 3)}\\;\\text{рад/с}^2`,
            ],
          },
          {
            title: 'Координаты МЦС P и МЦУ Q',
            explanation: 'Аналитические формулы положения мгновенных центров в неподвижной системе координат.',
            formulas: [
              P
                ? `P\\big(${fmtNum(P.x, 3)};\\; ${fmtNum(P.y, 3)}\\big)\\;\\text{м}`
                : 'P \\to \\infty \\quad (\\omega = 0)',
              Q
                ? `Q\\big(${fmtNum(Q.x, 3)};\\; ${fmtNum(Q.y, 3)}\\big)\\;\\text{м}, \\quad \\mu = ${fmtNum(muDeg, 2)}^\\circ`
                : 'Q \\text{ не определён}',
            ],
          },
          {
            title: `Кинематика точки B (${fmtNum(bxLocal, 2)}; ${fmtNum(byLocal, 2)} в локальной СК)`,
            explanation: 'Вычисляем мировые координаты, скорость и ускорение точки B, жёстко связанной с фигурой.',
            formulas: [
              `B\\big(${fmtNum(B.x, 3)};\\; ${fmtNum(B.y, 3)}\\big)\\;\\text{м}`,
              `\\bar{v}_B = (${fmtNum(vB.x, 3)};\\; ${fmtNum(vB.y, 3)})\\;\\text{м/с}, \\quad v_B = ${fmtNum(Math.hypot(vB.x, vB.y), 3)}\\;\\text{м/с}`,
              `\\bar{a}_B = (${fmtNum(aB.x, 3)};\\; ${fmtNum(aB.y, 3)})\\;\\text{м/с}^2, \\quad a_B = ${fmtNum(Math.hypot(aB.x, aB.y), 3)}\\;\\text{м/с}^2`,
            ],
            result: 'Аналитический расчёт плоского движения выполнен.',
            status: 'verified',
          },
        ];

        return {
          ok: true,
          kind: 'case5',
          A: { x: roundClean(xA, 4), y: roundClean(yA, 4) },
          B,
          vA: { x: roundClean(vAx, 4), y: roundClean(vAy, 4) },
          aA: { x: roundClean(aAx, 4), y: roundClean(aAy, 4) },
          vB,
          aB,
          omega: roundClean(omega, 4),
          epsilon: roundClean(epsilon, 4),
          P,
          Q,
          muDeg,
          steps,
        };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Ошибка разбора выражения.' };
      }
    }
  }
}
