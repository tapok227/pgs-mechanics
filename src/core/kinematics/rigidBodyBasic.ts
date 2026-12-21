import {
  Vec2,
  diffExpr,
  evalExpr,
  exprToLatex,
  findRoots,
  fmtNum,
  parseExpr,
  radToDeg,
  roundClean,
} from '@/core/math';
import { PlotPoint } from '@/components/kinematics/KinematicsCharts';

export type RigidBodyMode = 'rotation' | 'translation';

export interface RigidBodyBasicState {
  mode: RigidBodyMode;
  phiExpr: string;
  radius: number;
  xExpr: string;
  yExpr: string;
  dx: number;
  dy: number;
  t: number;
  tMin: number;
  tMax: number;
}

export interface RigidBodyStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export type RotationMotionType = 'accelerated' | 'decelerated' | 'uniform' | 'instant-stop';

export interface RigidBodyRotationResult {
  ok: true;
  mode: 'rotation';
  phi: number;
  phiDeg: number;
  turns: number;
  omega: number;
  rpm: number;
  epsilon: number;
  motionType: RotationMotionType;
  motionLabel: string;
  stopTimes: number[];
  v: number;
  aTau: number;
  aN: number;
  a: number;
  muDeg: number;
  checkDiff: number;
  phiPlot: PlotPoint[];
  omegaPlot: PlotPoint[];
  epsilonPlot: PlotPoint[];
  steps: RigidBodyStep[];
}

export interface RigidBodyTranslationResult {
  ok: true;
  mode: 'translation';
  posA: Vec2;
  posB: Vec2;
  v: Vec2;
  vMag: number;
  a: Vec2;
  aMag: number;
  trajA: Vec2[];
  trajB: Vec2[];
  ghostPositions: { a: Vec2; b: Vec2 }[];
  steps: RigidBodyStep[];
}

export interface RigidBodyError {
  ok: false;
  error: string;
}

export type RigidBodyBasicResult =
  | RigidBodyRotationResult
  | RigidBodyTranslationResult
  | RigidBodyError;

export interface RigidBodyPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: RigidBodyBasicState;
}

export const RIGID_BODY_PRESETS: RigidBodyPreset[] = [
  {
    id: 'flywheel-brake',
    label: 'Торможение маховика',
    badge: 'Торможение',
    description: 'Замедленное вращение φ(t) = 12t − 2t², остановка и реверс при t = 3 с.',
    value: {
      mode: 'rotation',
      phiExpr: '12*t - 2*t^2',
      radius: 0.5,
      xExpr: '1.5*cos(2*t)',
      yExpr: '1.5*sin(2*t)',
      dx: 4,
      dy: 0,
      t: 2,
      tMin: 0,
      tMax: 6,
    },
  },
  {
    id: 'pulley-accel',
    label: 'Ускоренный шкив',
    badge: 'Ускоренное',
    description: 'Неравномерное вращение φ(t) = 0,5t³ − 1,5t² + 4t, радиус R = 0,4 м.',
    value: {
      mode: 'rotation',
      phiExpr: '0.5*t^3 - 1.5*t^2 + 4*t',
      radius: 0.4,
      xExpr: '1.5*cos(2*t)',
      yExpr: '1.5*sin(2*t)',
      dx: 4,
      dy: 0,
      t: 3,
      tMin: 0,
      tMax: 5,
    },
  },
  {
    id: 'torsional-osc',
    label: 'Крутильные колебания',
    badge: 'Колебания',
    description: 'Периодический закон поворота φ(t) = 2sin(πt/2).',
    value: {
      mode: 'rotation',
      phiExpr: '2*sin(pi*t/2)',
      radius: 0.6,
      xExpr: '1.5*cos(2*t)',
      yExpr: '1.5*sin(2*t)',
      dx: 4,
      dy: 0,
      t: 0.5,
      tMin: 0,
      tMax: 4,
    },
  },
  {
    id: 'coupler-bar',
    label: 'Спарник (поступат.)',
    badge: 'Поступат.',
    description: 'Криволинейное поступательное движение спарника: точки A и B описывают конгруэнтные окружности.',
    value: {
      mode: 'translation',
      phiExpr: '12*t - 2*t^2',
      radius: 0.5,
      xExpr: '1.5*cos(2*t)',
      yExpr: '1.5*sin(2*t)',
      dx: 4,
      dy: 0,
      t: 0.5,
      tMin: 0,
      tMax: 3.14,
    },
  },
];

export function solveRigidBodyBasic(state: RigidBodyBasicState): RigidBodyBasicResult {
  const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
  const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;
  const t = Number.isFinite(state.t) ? state.t : tMin;

  if (state.mode === 'translation') {
    try {
      const xNode = parseExpr(state.xExpr);
      const yNode = parseExpr(state.yExpr);
      const vxNode = diffExpr(xNode, 't');
      const vyNode = diffExpr(yNode, 't');
      const axNode = diffExpr(vxNode, 't');
      const ayNode = diffExpr(vyNode, 't');

      const x = evalExpr(xNode, { t });
      const y = evalExpr(yNode, { t });
      const vx = evalExpr(vxNode, { t });
      const vy = evalExpr(vyNode, { t });
      const ax = evalExpr(axNode, { t });
      const ay = evalExpr(ayNode, { t });

      if ([x, y, vx, vy, ax, ay].some((v) => !Number.isFinite(v))) {
        return { ok: false, error: `Функция не определена при t = ${fmtNum(t, 3)} с.` };
      }

      const dx = Number.isFinite(state.dx) ? state.dx : 4;
      const dy = Number.isFinite(state.dy) ? state.dy : 0;

      const posA: Vec2 = { x: roundClean(x, 4), y: roundClean(y, 4) };
      const posB: Vec2 = { x: roundClean(x + dx, 4), y: roundClean(y + dy, 4) };
      const v: Vec2 = { x: roundClean(vx, 4), y: roundClean(vy, 4) };
      const a: Vec2 = { x: roundClean(ax, 4), y: roundClean(ay, 4) };
      const vMag = roundClean(Math.hypot(vx, vy), 4);
      const aMag = roundClean(Math.hypot(ax, ay), 4);

      const samples = 120;
      const trajA: Vec2[] = [];
      const trajB: Vec2[] = [];
      for (let i = 0; i <= samples; i++) {
        const ti = tMin + ((tMax - tMin) * i) / samples;
        try {
          const xi = evalExpr(xNode, { t: ti });
          const yi = evalExpr(yNode, { t: ti });
          if (Number.isFinite(xi) && Number.isFinite(yi)) {
            trajA.push({ x: xi, y: yi });
            trajB.push({ x: xi + dx, y: yi + dy });
          }
        } catch {
          // пропуск
        }
      }

      const ghostPositions: { a: Vec2; b: Vec2 }[] = [];
      for (let k = 0; k < 4; k++) {
        const tk = tMin + ((tMax - tMin) * k) / 4;
        try {
          const xi = evalExpr(xNode, { t: tk });
          const yi = evalExpr(yNode, { t: tk });
          if (Number.isFinite(xi) && Number.isFinite(yi)) {
            ghostPositions.push({ a: { x: xi, y: yi }, b: { x: xi + dx, y: yi + dy } });
          }
        } catch {
          // пропуск
        }
      }

      const steps: RigidBodyStep[] = [
        {
          title: 'Закон поступательного движения твёрдого тела',
          explanation:
            'При поступательном движении любая прямая, проведённая в теле, остаётся параллельной своему начальному положению. Траектории всех точек конгруэнтны.',
          formulas: [
            `x_A(t) = ${exprToLatex(xNode)}, \\quad y_A(t) = ${exprToLatex(yNode)}`,
            `x_B(t) = x_A(t) + (${fmtNum(dx, 2)}), \\quad y_B(t) = y_A(t) + (${fmtNum(dy, 2)})`,
            `\\omega = 0, \\quad \\varepsilon = 0`,
          ],
        },
        {
          title: 'Скорости и ускорения всех точек тела совпадают',
          explanation:
            'Дифференцирование константного вектора смещения (Δx, Δy) даёт нуль, поэтому скорости и ускорения всех точек тела в каждый момент равны.',
          formulas: [
            `\\bar{v}_A = \\bar{v}_B = (${fmtNum(v.x, 3)};\\; ${fmtNum(v.y, 3)})\\;\\text{м/с}, \\quad v = ${fmtNum(vMag, 3)}\\;\\text{м/с}`,
            `\\bar{a}_A = \\bar{a}_B = (${fmtNum(a.x, 3)};\\; ${fmtNum(a.y, 3)})\\;\\text{м/с}^2, \\quad a = ${fmtNum(aMag, 3)}\\;\\text{м/с}^2`,
          ],
          result: 'Проверено: при поступательном движении достаточно знать кинематику одной точки (полюса A).',
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'translation',
        posA,
        posB,
        v,
        vMag,
        a,
        aMag,
        trajA,
        trajB,
        ghostPositions,
        steps,
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Ошибка разбора выражения.' };
    }
  }

  // Вращение вокруг неподвижной оси
  try {
    const phiNode = parseExpr(state.phiExpr);
    const omegaNode = diffExpr(phiNode, 't');
    const epsNode = diffExpr(omegaNode, 't');

    const phi = evalExpr(phiNode, { t });
    const omega = evalExpr(omegaNode, { t });
    const epsilon = evalExpr(epsNode, { t });
    const R = Math.max(0, Number.isFinite(state.radius) ? state.radius : 0.5);

    if ([phi, omega, epsilon].some((v) => !Number.isFinite(v))) {
      return { ok: false, error: `Функция не определена при t = ${fmtNum(t, 3)} с.` };
    }

    const phiDeg = roundClean(radToDeg(phi), 2);
    const turns = roundClean(phi / (2 * Math.PI), 4);
    const rpm = roundClean((30 * Math.abs(omega)) / Math.PI, 2);

    const prod = omega * epsilon;
    let motionType: RotationMotionType = 'uniform';
    let motionLabel = 'Равномерное вращение';
    if (Math.abs(omega) <= 1e-6) {
      motionType = 'instant-stop';
      motionLabel = 'Мгновенная остановка (ω = 0)';
    } else if (Math.abs(epsilon) <= 1e-6) {
      motionType = 'uniform';
      motionLabel = 'Равномерное вращение';
    } else if (prod > 0) {
      motionType = 'accelerated';
      motionLabel = 'Ускоренное вращение (ω·ε > 0)';
    } else {
      motionType = 'decelerated';
      motionLabel = 'Замедленное вращение (ω·ε < 0)';
    }

    let stopTimes: number[] = [];
    try {
      stopTimes = findRoots(
        (tau) => {
          const val = evalExpr(omegaNode, { t: tau });
          return Number.isFinite(val) ? val : NaN;
        },
        tMin,
        tMax,
        300
      );
    } catch {
      stopTimes = [];
    }

    const v = roundClean(Math.abs(omega) * R, 4);
    const aTau = roundClean(Math.abs(epsilon) * R, 4);
    const aN = roundClean(omega * omega * R, 4);
    const a = roundClean(Math.hypot(aTau, aN), 4);
    const muDeg = aN > 1e-9 || aTau > 1e-9 ? roundClean(radToDeg(Math.atan2(aTau, aN)), 2) : 0;
    const aFormulaCheck = R * Math.sqrt(epsilon * epsilon + Math.pow(omega, 4));
    const checkDiff = roundClean(Math.abs(a - aFormulaCheck), 5);

    const samples = 120;
    const phiPlot: PlotPoint[] = [];
    const omegaPlot: PlotPoint[] = [];
    const epsilonPlot: PlotPoint[] = [];
    for (let i = 0; i <= samples; i++) {
      const ti = tMin + ((tMax - tMin) * i) / samples;
      try {
        const pv = evalExpr(phiNode, { t: ti });
        const ov = evalExpr(omegaNode, { t: ti });
        const ev = evalExpr(epsNode, { t: ti });
        phiPlot.push({ t: ti, y: Number.isFinite(pv) ? pv : NaN });
        omegaPlot.push({ t: ti, y: Number.isFinite(ov) ? ov : NaN });
        epsilonPlot.push({ t: ti, y: Number.isFinite(ev) ? ev : NaN });
      } catch {
        phiPlot.push({ t: ti, y: NaN });
        omegaPlot.push({ t: ti, y: NaN });
        epsilonPlot.push({ t: ti, y: NaN });
      }
    }

    const steps: RigidBodyStep[] = [
      {
        title: 'Символьные законы вращения φ(t), ω(t), ε(t)',
        explanation: 'Угловая скорость ω = dφ/dt, угловое ускорение ε = dω/dt = d²φ/dt².',
        formulas: [
          `\\varphi(t) = ${exprToLatex(phiNode)}\\;\\text{рад}`,
          `\\omega(t) = \\dot{\\varphi}(t) = ${exprToLatex(omegaNode)}\\;\\text{рад/с}`,
          `\\varepsilon(t) = \\ddot{\\varphi}(t) = ${exprToLatex(epsNode)}\\;\\text{рад/с}^2`,
        ],
      },
      {
        title: `Кинематические параметры при t = ${fmtNum(t, 3)} с`,
        explanation:
          'Положительное направление вращения — против часовой стрелки. Частота вращения n = 30|ω|/π (об/мин).',
        formulas: [
          `\\varphi = ${fmtNum(phi, 3)}\\;\\text{рад} = ${fmtNum(phiDeg, 1)}^\\circ \\; (${fmtNum(turns, 3)}\\;\\text{об.})`,
          `\\omega = ${fmtNum(omega, 3)}\\;\\text{рад/с} \\; (n = ${fmtNum(rpm, 1)}\\;\\text{об/мин}), \\quad \\varepsilon = ${fmtNum(epsilon, 3)}\\;\\text{рад/с}^2`,
        ],
        result:
          stopTimes.length > 0
            ? `${motionLabel}. Моменты остановки (ω = 0) на [${fmtNum(tMin, 1)}; ${fmtNum(tMax, 1)}] с: t = ${stopTimes.map((s) => fmtNum(s, 3)).join(', ')} с.`
            : motionLabel,
      },
      {
        title: `Скорость и ускорения точки M на радиусе R = ${fmtNum(R, 3)} м`,
        explanation: 'Касательное ускорение направлено по скорости (при ускоренном) или против неё (при замедленном вращении); нормальное — всегда к оси O.',
        formulas: [
          `v = |\\omega| R = ${fmtNum(Math.abs(omega), 3)} \\cdot ${fmtNum(R, 3)} = ${fmtNum(v, 3)}\\;\\text{м/с}`,
          `a_\\tau = |\\varepsilon| R = ${fmtNum(aTau, 3)}\\;\\text{м/с}^2, \\quad a_n = \\omega^2 R = ${fmtNum(aN, 3)}\\;\\text{м/с}^2`,
          `a = \\sqrt{a_\\tau^2 + a_n^2} = R\\sqrt{\\varepsilon^2 + \\omega^4} = ${fmtNum(a, 3)}\\;\\text{м/с}^2`,
          `\\operatorname{tg}\\mu = \\frac{|\\varepsilon|}{\\omega^2} \\implies \\mu = ${fmtNum(muDeg, 2)}^\\circ`,
        ],
        result: `Проверка: |a − R√(ε² + ω⁴)| = ${fmtNum(checkDiff, 5)} м/с².`,
        status: checkDiff < 1e-3 ? 'verified' : 'default',
      },
    ];

    return {
      ok: true,
      mode: 'rotation',
      phi: roundClean(phi, 4),
      phiDeg,
      turns,
      omega: roundClean(omega, 4),
      rpm,
      epsilon: roundClean(epsilon, 4),
      motionType,
      motionLabel,
      stopTimes,
      v,
      aTau,
      aN,
      a,
      muDeg,
      checkDiff,
      phiPlot,
      omegaPlot,
      epsilonPlot,
      steps,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Ошибка разбора выражения.' };
  }
}
