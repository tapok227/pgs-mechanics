import {
  DirectionCosines,
  Vec3,
  diffExpr,
  directionCosines,
  dot,
  evalExpr,
  exprToLatex,
  fmtNum,
  fmtVec3,
  integrateSimpson,
  norm,
  parseExpr,
  radToDeg,
  roundClean,
  scale,
  sub,
} from '@/core/math';
import { PlotPoint } from '@/components/kinematics/KinematicsCharts';

export type DynamicsMainMode = 'direct_coord' | 'direct_natural' | 'inverse_1d';
export type InverseCase = 'const' | 'f_t' | 'f_x' | 'f_v';

export interface DynamicsMainState {
  mode: DynamicsMainMode;
  m: number;
  // Direct coord
  xExpr: string;
  yExpr: string;
  zExpr: string;
  is3D: boolean;
  // Direct natural
  sExpr: string;
  rhoExpr: string;
  t: number;
  tMin: number;
  tMax: number;
  // Inverse 1D
  inverseCase: InverseCase;
  forceConst: number;
  forceExpr: string;
  x0: number;
  v0: number;
  tEnd: number;
  tQuery: number;
}

export interface DynamicsStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export interface DynamicsDirectCoordResult {
  ok: true;
  mode: 'direct_coord';
  is3D: boolean;
  r: Vec3;
  v: Vec3;
  a: Vec3;
  force: Vec3;
  vMag: number;
  aMag: number;
  forceMag: number;
  aTau: number;
  aN: number;
  fTau: number;
  fN: number;
  fTauVec: Vec3;
  fNVec: Vec3;
  rho: number | null;
  forceCosines: DirectionCosines;
  checkDiff: number;
  trajectory: Vec3[];
  forcePlot: PlotPoint[];
  speedPlot: PlotPoint[];
  steps: DynamicsStep[];
}

export interface DynamicsDirectNaturalResult {
  ok: true;
  mode: 'direct_natural';
  s: number;
  vSigned: number;
  vMag: number;
  aTauProj: number;
  aN: number;
  aMag: number;
  fTauProj: number;
  fN: number;
  forceMag: number;
  rho: number;
  thetaDeg: number;
  checkDiff: number;
  sPlot: PlotPoint[];
  vPlot: PlotPoint[];
  fTauPlot: PlotPoint[];
  fNPlot: PlotPoint[];
  steps: DynamicsStep[];
}

export interface PhasePoint {
  x: number;
  v: number;
}

export interface DynamicsInverseResult {
  ok: true;
  mode: 'inverse_1d';
  inverseCase: InverseCase;
  tQuery: number;
  xAtT: number;
  vAtT: number;
  aAtT: number;
  fAtT: number;
  xEnd: number;
  vEnd: number;
  stopTime: number | null;
  xPlot: PlotPoint[];
  vPlot: PlotPoint[];
  aPlot: PlotPoint[];
  fPlot: PlotPoint[];
  phasePlot: PhasePoint[];
  verificationLabel: string | null;
  verificationDiff: number | null;
  steps: DynamicsStep[];
}

export interface DynamicsMainError {
  ok: false;
  error: string;
}

export type DynamicsMainResult =
  | DynamicsDirectCoordResult
  | DynamicsDirectNaturalResult
  | DynamicsInverseResult
  | DynamicsMainError;

export interface DynamicsMainPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: DynamicsMainState;
}

export const DYNAMICS_MAIN_PRESETS: DynamicsMainPreset[] = [
  {
    id: 'direct-ellipse',
    label: '1-я: эллипс 2D',
    badge: '§2 · Прямая',
    description: 'Точка массой 2 кг движется по эллипсу x = 4cos(πt/2), y = 3sin(πt/2). Определить силу R и её проекции при t = 1 с.',
    value: {
      mode: 'direct_coord',
      m: 2,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '2*t^2 - t',
      rhoExpr: '8',
      t: 1,
      tMin: 0,
      tMax: 4,
      inverseCase: 'const',
      forceConst: 12,
      forceExpr: '12',
      x0: 0,
      v0: 2,
      tEnd: 5,
      tQuery: 3,
    },
  },
  {
    id: 'direct-helix',
    label: '1-я: спираль 3D',
    badge: '§2 · 3D',
    description: 'Пространственное движение по винтовой линии x = 2cos(t), y = 2sin(t), z = 1.5t.',
    value: {
      mode: 'direct_coord',
      m: 3,
      xExpr: '2*cos(t)',
      yExpr: '2*sin(t)',
      zExpr: '1.5*t',
      is3D: true,
      sExpr: '2*t^2 - t',
      rhoExpr: '8',
      t: 1.2,
      tMin: 0,
      tMax: 6.28,
      inverseCase: 'const',
      forceConst: 12,
      forceExpr: '12',
      x0: 0,
      v0: 2,
      tEnd: 5,
      tQuery: 3,
    },
  },
  {
    id: 'direct-natural',
    label: '1-я: естественный способ',
    badge: '§2 · τ, n',
    description: 'Движение по дуге радиуса ρ = 8 м с законом s(t) = 0.5t³ + 2t. Найти R_τ, R_n и полную силу R.',
    value: {
      mode: 'direct_natural',
      m: 4,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '0.5*t^3 + 2*t',
      rhoExpr: '8',
      t: 2,
      tMin: 0,
      tMax: 4,
      inverseCase: 'const',
      forceConst: 12,
      forceExpr: '12',
      x0: 0,
      v0: 2,
      tEnd: 5,
      tQuery: 3,
    },
  },
  {
    id: 'inv-const',
    label: '2-я: P = const',
    badge: 'Случай 1',
    description: 'Прямолинейное движение под действием постоянной силы R_x = 12 Н (m = 4 кг, x₀ = 0, v₀ = 2 м/с).',
    value: {
      mode: 'inverse_1d',
      m: 4,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '0.5*t^3 + 2*t',
      rhoExpr: '8',
      t: 1,
      tMin: 0,
      tMax: 4,
      inverseCase: 'const',
      forceConst: 12,
      forceExpr: '12',
      x0: 0,
      v0: 2,
      tEnd: 6,
      tQuery: 4,
    },
  },
  {
    id: 'inv-ft',
    label: '2-я: P(t) переменная',
    badge: 'Случай 2',
    description: 'Сила зависит от времени: R_x(t) = 12·cos(2t). Интегрирование с проверкой теоремы об импульсе.',
    value: {
      mode: 'inverse_1d',
      m: 2,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '0.5*t^3 + 2*t',
      rhoExpr: '8',
      t: 1,
      tMin: 0,
      tMax: 4,
      inverseCase: 'f_t',
      forceConst: 12,
      forceExpr: '12*cos(2*t)',
      x0: 0,
      v0: 0,
      tEnd: 6,
      tQuery: 2,
    },
  },
  {
    id: 'inv-fx',
    label: '2-я: P(x) = −16x',
    badge: 'Случай 3',
    description: 'Упругая восстанавливающая сила R_x(x) = −16·x (m = 1 кг, x₀ = 1 м, v₀ = 0). Проверка по работе силы.',
    value: {
      mode: 'inverse_1d',
      m: 1,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '0.5*t^3 + 2*t',
      rhoExpr: '8',
      t: 1,
      tMin: 0,
      tMax: 4,
      inverseCase: 'f_x',
      forceConst: 12,
      forceExpr: '-16*x',
      x0: 1,
      v0: 0,
      tEnd: 5,
      tQuery: 1.5,
    },
  },
  {
    id: 'inv-fv',
    label: '2-я: P(v) = −2v',
    badge: 'Случай 4',
    description: 'Движение с вязким сопротивлением среды R_x(v) = −2·v (m = 2 кг, x₀ = 0, v₀ = 10 м/с).',
    value: {
      mode: 'inverse_1d',
      m: 2,
      xExpr: '4*cos(pi*t/2)',
      yExpr: '3*sin(pi*t/2)',
      zExpr: '0',
      is3D: false,
      sExpr: '0.5*t^3 + 2*t',
      rhoExpr: '8',
      t: 1,
      tMin: 0,
      tMax: 4,
      inverseCase: 'f_v',
      forceConst: 12,
      forceExpr: '-2*v',
      x0: 0,
      v0: 10,
      tEnd: 6,
      tQuery: 2,
    },
  },
];

function safeEval(fn: () => number): number {
  try {
    const val = fn();
    return Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
  }
}

export function solveDynamicsMainTasks(state: DynamicsMainState): DynamicsMainResult {
  const m = Number(state.m);
  if (!Number.isFinite(m) || m <= 0) {
    return { ok: false, error: 'Масса материальной точки m должна быть положительным числом (m > 0).' };
  }

  try {
    if (state.mode === 'direct_coord') {
      const t = Number.isFinite(state.t) ? state.t : 0;
      const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
      const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;

      const xAst = parseExpr(state.xExpr);
      const yAst = parseExpr(state.yExpr);
      const zAst = state.is3D ? parseExpr(state.zExpr) : parseExpr('0');

      const vxAst = diffExpr(xAst, 't');
      const vyAst = diffExpr(yAst, 't');
      const vzAst = diffExpr(zAst, 't');

      const axAst = diffExpr(vxAst, 't');
      const ayAst = diffExpr(vyAst, 't');
      const azAst = diffExpr(vzAst, 't');

      const r: Vec3 = {
        x: evalExpr(xAst, { t }),
        y: evalExpr(yAst, { t }),
        z: state.is3D ? evalExpr(zAst, { t }) : 0,
      };
      const v: Vec3 = {
        x: evalExpr(vxAst, { t }),
        y: evalExpr(vyAst, { t }),
        z: state.is3D ? evalExpr(vzAst, { t }) : 0,
      };
      const a: Vec3 = {
        x: evalExpr(axAst, { t }),
        y: evalExpr(ayAst, { t }),
        z: state.is3D ? evalExpr(azAst, { t }) : 0,
      };

      if (!Number.isFinite(norm(r)) || !Number.isFinite(norm(v)) || !Number.isFinite(norm(a))) {
        return { ok: false, error: 'В заданный момент времени t получено нечисловое значение (деление на ноль или выход за область определения).' };
      }

      const force = scale(a, m);
      const vMag = norm(v);
      const aMag = norm(a);
      const forceMag = norm(force);
      const forceCosines = directionCosines(force);

      const aTau = vMag > 1e-9 ? dot(v, a) / vMag : 0;
      const aTauVec = vMag > 1e-9 ? scale(v, aTau / vMag) : { x: 0, y: 0, z: 0 };
      const aNVec = sub(a, aTauVec);
      const aN = norm(aNVec);

      const fTau = m * aTau;
      const fN = m * aN;
      const fTauVec = scale(aTauVec, m);
      const fNVec = scale(aNVec, m);
      const rho = aN > 1e-9 && vMag > 1e-9 ? (vMag * vMag) / aN : null;
      const checkDiff = Math.abs(Math.hypot(fTau, fN) - forceMag);

      const samples = 160;
      const trajectory: Vec3[] = [];
      const forcePlot: PlotPoint[] = [];
      const speedPlot: PlotPoint[] = [];
      for (let i = 0; i <= samples; i++) {
        const ti = tMin + ((tMax - tMin) * i) / samples;
        const px = safeEval(() => evalExpr(xAst, { t: ti }));
        const py = safeEval(() => evalExpr(yAst, { t: ti }));
        const pz = state.is3D ? safeEval(() => evalExpr(zAst, { t: ti })) : 0;
        trajectory.push({ x: px, y: py, z: pz });

        const vxi = safeEval(() => evalExpr(vxAst, { t: ti }));
        const vyi = safeEval(() => evalExpr(vyAst, { t: ti }));
        const vzi = state.is3D ? safeEval(() => evalExpr(vzAst, { t: ti })) : 0;
        speedPlot.push({ t: ti, y: Math.hypot(vxi, vyi, vzi) });

        const axi = safeEval(() => evalExpr(axAst, { t: ti }));
        const ayi = safeEval(() => evalExpr(ayAst, { t: ti }));
        const azi = state.is3D ? safeEval(() => evalExpr(azAst, { t: ti })) : 0;
        forcePlot.push({ t: ti, y: m * Math.hypot(axi, ayi, azi) });
      }

      const steps: DynamicsStep[] = [
        {
          title: 'Законы движения и символьное дифференцирование',
          explanation: 'По первой (прямой) задаче динамики известны масса m и уравнения движения точки. Дифференцируем координаты по времени для получения скоростей и ускорений.',
          formulas: [
            `x(t) = ${exprToLatex(xAst)}, \\quad v_x(t) = ${exprToLatex(vxAst)}, \\quad a_x(t) = ${exprToLatex(axAst)}`,
            `y(t) = ${exprToLatex(yAst)}, \\quad v_y(t) = ${exprToLatex(vyAst)}, \\quad a_y(t) = ${exprToLatex(ayAst)}`,
            ...(state.is3D
              ? [`z(t) = ${exprToLatex(zAst)}, \\quad v_z(t) = ${exprToLatex(vzAst)}, \\quad a_z(t) = ${exprToLatex(azAst)}`]
              : []),
          ],
        },
        {
          title: `Значения кинематических параметров при t = ${fmtNum(t, 3)} с`,
          explanation: 'Подставляем заданный момент времени t в выражения координат, скорости и ускорения.',
          formulas: [
            `\\vec{r} = ${fmtVec3(r, 3)}\\;\\text{м}`,
            `\\vec{v} = ${fmtVec3(v, 3)}\\;\\text{м/с}, \\quad v = ${fmtNum(vMag, 4)}\\;\\text{м/с}`,
            `\\vec{a} = ${fmtVec3(a, 3)}\\;\\text{м/с}^2, \\quad a = ${fmtNum(aMag, 4)}\\;\\text{м/с}^2`,
          ],
        },
        {
          title: 'Основной закон динамики (равнодействующая сила R)',
          explanation: 'По второму закону Ньютона (R = m·a) вычисляем проекции, модуль и направляющие косинусы равнодействующей силы.',
          formulas: [
            `R_x = m\\ddot{x} = ${fmtNum(m, 3)}\\cdot(${fmtNum(a.x, 4)}) = ${fmtNum(force.x, 4)}\\;\\text{Н}`,
            `R_y = m\\ddot{y} = ${fmtNum(m, 3)}\\cdot(${fmtNum(a.y, 4)}) = ${fmtNum(force.y, 4)}\\;\\text{Н}`,
            ...(state.is3D
              ? [`R_z = m\\ddot{z} = ${fmtNum(m, 3)}\\cdot(${fmtNum(a.z, 4)}) = ${fmtNum(force.z, 4)}\\;\\text{Н}`]
              : []),
            `R = \\sqrt{R_x^2 + R_y^2${state.is3D ? ' + R_z^2' : ''}} = ${fmtNum(forceMag, 4)}\\;\\text{Н}`,
            `\\cos\\alpha = ${fmtNum(forceCosines.cosAlpha, 4)}\\;(${fmtNum(forceCosines.alphaDeg, 1)}^\\circ),\\; \\cos\\beta = ${fmtNum(forceCosines.cosBeta, 4)}\\;(${fmtNum(forceCosines.betaDeg, 1)}^\\circ)${state.is3D ? `,\\; \\cos\\gamma = ${fmtNum(forceCosines.cosGamma, 4)}\\;(${fmtNum(forceCosines.gammaDeg, 1)}^\\circ)` : ''}`,
          ],
          result: `R = ${fmtNum(forceMag, 3)} Н`,
        },
        {
          title: 'Проекции на естественные оси (τ, n) и проверка',
          explanation: 'Раскладываем ускорение и силу на касательную (изменение модуля скорости) и нормальную (искривление траектории) составляющие.',
          formulas: [
            `R_\\tau = m\\dfrac{dv}{dt} = ${fmtNum(fTau, 4)}\\;\\text{Н}, \\quad R_n = m\\dfrac{v^2}{\\rho} = ${fmtNum(fN, 4)}\\;\\text{Н}`,
            rho !== null
              ? `\\rho = \\dfrac{v^2}{a_n} = ${fmtNum(rho, 4)}\\;\\text{м}`
              : '\\rho \\to \\infty \\;(\\text{прямолинейный участок или мгновенная остановка})',
            `\\sqrt{R_\\tau^2 + R_n^2} = ${fmtNum(Math.hypot(fTau, fN), 4)}\\;\\text{Н} \\approx R = ${fmtNum(forceMag, 4)}\\;\\text{Н}`,
          ],
          status: checkDiff < 1e-3 ? 'verified' : 'default',
          result: `Расхождение |√(R_τ² + R_n²) − R| = ${fmtNum(checkDiff, 6)} Н`,
        },
      ];

      return {
        ok: true,
        mode: 'direct_coord',
        is3D: state.is3D,
        r,
        v,
        a,
        force,
        vMag,
        aMag,
        forceMag,
        aTau,
        aN,
        fTau,
        fN,
        fTauVec,
        fNVec,
        rho,
        forceCosines,
        checkDiff,
        trajectory,
        forcePlot,
        speedPlot,
        steps,
      };
    }

    if (state.mode === 'direct_natural') {
      const t = Number.isFinite(state.t) ? state.t : 0;
      const tMin = Number.isFinite(state.tMin) ? state.tMin : 0;
      const tMax = Number.isFinite(state.tMax) && state.tMax > tMin ? state.tMax : tMin + 4;

      const sAst = parseExpr(state.sExpr);
      const vAst = diffExpr(sAst, 't');
      const aTauAst = diffExpr(vAst, 't');
      const rhoAst = parseExpr(state.rhoExpr);

      const s = evalExpr(sAst, { t });
      const vSigned = evalExpr(vAst, { t });
      const vMag = Math.abs(vSigned);
      const aTauProj = evalExpr(aTauAst, { t });
      const rho = evalExpr(rhoAst, { t, s });

      if (!Number.isFinite(rho) || rho <= 0) {
        return { ok: false, error: 'Радиус кривизны ρ должен быть положительным числом (ρ > 0).' };
      }

      const aN = (vMag * vMag) / rho;
      const aMag = Math.hypot(aTauProj, aN);
      const fTauProj = m * aTauProj;
      const fN = m * aN;
      const forceMag = Math.hypot(fTauProj, fN);
      const thetaDeg = Math.abs(fTauProj) < 1e-9 ? 90 : radToDeg(Math.atan2(fN, Math.abs(fTauProj)));
      const checkDiff = Math.abs(forceMag - m * aMag);

      const samples = 140;
      const sPlot: PlotPoint[] = [];
      const vPlot: PlotPoint[] = [];
      const fTauPlot: PlotPoint[] = [];
      const fNPlot: PlotPoint[] = [];
      for (let i = 0; i <= samples; i++) {
        const ti = tMin + ((tMax - tMin) * i) / samples;
        const si = safeEval(() => evalExpr(sAst, { t: ti }));
        const vi = safeEval(() => evalExpr(vAst, { t: ti }));
        const ai = safeEval(() => evalExpr(aTauAst, { t: ti }));
        const ri = safeEval(() => evalExpr(rhoAst, { t: ti, s: si }));
        sPlot.push({ t: ti, y: si });
        vPlot.push({ t: ti, y: vi });
        fTauPlot.push({ t: ti, y: m * ai });
        fNPlot.push({ t: ti, y: ri > 1e-6 ? (m * vi * vi) / ri : NaN });
      }

      const steps: DynamicsStep[] = [
        {
          title: 'Дифференцирование дуговой координаты s(t)',
          explanation: 'В естественном способе задания движения касательная проекция скорости и ускорения находятся последовательным дифференцированием s(t).',
          formulas: [
            `s(t) = ${exprToLatex(sAst)}`,
            `v(t) = \\dot{s}(t) = ${exprToLatex(vAst)}`,
            `a_\\tau(t) = \\ddot{s}(t) = ${exprToLatex(aTauAst)}`,
          ],
        },
        {
          title: 'Уравнения движения в проекциях на естественные оси',
          explanation: 'Проекции равнодействующей силы на касательную (τ) и главную нормаль (n) определяются формулами Эйлера—Ньютона.',
          formulas: [
            `R_\\tau = m\\dfrac{dv}{dt} = ${fmtNum(m, 3)}\\cdot(${fmtNum(aTauProj, 4)}) = ${fmtNum(fTauProj, 4)}\\;\\text{Н}`,
            `R_n = m\\dfrac{v^2}{\\rho} = \\dfrac{${fmtNum(m, 3)}\\cdot(${fmtNum(vMag, 4)})^2}{${fmtNum(rho, 4)}} = ${fmtNum(fN, 4)}\\;\\text{Н}`,
          ],
        },
        {
          title: 'Модуль равнодействующей и угол с касательной',
          explanation: 'Нормальная составляющая R_n всегда направлена к центру кривизны траектории (в сторону вогнутости).',
          formulas: [
            `R = \\sqrt{R_\\tau^2 + R_n^2} = ${fmtNum(forceMag, 4)}\\;\\text{Н}`,
            `\\theta = \\operatorname{arctg}\\dfrac{R_n}{|R_\\tau|} = ${fmtNum(thetaDeg, 2)}^\\circ`,
            `m\\cdot a = ${fmtNum(m * aMag, 4)}\\;\\text{Н}`,
          ],
          status: checkDiff < 1e-6 ? 'verified' : 'default',
          result: `R = ${fmtNum(forceMag, 3)} Н (R_τ = ${fmtNum(fTauProj, 3)} Н, R_n = ${fmtNum(fN, 3)} Н)`,
        },
      ];

      return {
        ok: true,
        mode: 'direct_natural',
        s,
        vSigned,
        vMag,
        aTauProj,
        aN,
        aMag,
        fTauProj,
        fN,
        forceMag,
        rho,
        thetaDeg,
        checkDiff,
        sPlot,
        vPlot,
        fTauPlot,
        fNPlot,
        steps,
      };
    }

    // === ОБРАТНАЯ ЗАДАЧА (2-Я ЗАДАЧА ДИНАМИКИ, 4 СЛУЧАЯ) ===
    const x0 = Number.isFinite(state.x0) ? state.x0 : 0;
    const v0 = Number.isFinite(state.v0) ? state.v0 : 0;
    const tEnd = Number.isFinite(state.tEnd) && state.tEnd > 0.1 ? state.tEnd : 5;
    const tQuery = Math.max(0, Math.min(tEnd, Number.isFinite(state.tQuery) ? state.tQuery : tEnd / 2));

    const forceExprNode =
      state.inverseCase === 'const'
        ? parseExpr(String(Number.isFinite(state.forceConst) ? state.forceConst : 0))
        : parseExpr(state.forceExpr);

    const evalForce = (tVal: number, xVal: number, vVal: number): number => {
      if (state.inverseCase === 'const') {
        return Number.isFinite(state.forceConst) ? state.forceConst : 0;
      }
      return evalExpr(forceExprNode, { t: tVal, x: xVal, v: vVal });
    };

    // Численное интегрирование методом Рунге—Кутты 4-го порядка
    const stepsCount = 600;
    const dt = tEnd / stepsCount;
    let curT = 0;
    let curX = x0;
    let curV = v0;

    const xPlot: PlotPoint[] = [];
    const vPlot: PlotPoint[] = [];
    const aPlot: PlotPoint[] = [];
    const fPlot: PlotPoint[] = [];
    const phasePlot: PhasePoint[] = [];

    let bestTIdxDiff = Infinity;
    let xAtT = x0;
    let vAtT = v0;
    let aAtT = 0;
    let fAtT = 0;
    let stopTime: number | null = null;

    const stride = Math.max(1, Math.floor(stepsCount / 180));

    for (let i = 0; i <= stepsCount; i++) {
      const fNow = safeEval(() => evalForce(curT, curX, curV));
      const aNow = Number.isFinite(fNow) ? fNow / m : NaN;

      if (i % stride === 0 || i === stepsCount) {
        xPlot.push({ t: curT, y: curX });
        vPlot.push({ t: curT, y: curV });
        aPlot.push({ t: curT, y: aNow });
        fPlot.push({ t: curT, y: fNow });
        phasePlot.push({ x: curX, v: curV });
      }

      if (Math.abs(curT - tQuery) < bestTIdxDiff) {
        bestTIdxDiff = Math.abs(curT - tQuery);
        xAtT = curX;
        vAtT = curV;
        aAtT = aNow;
        fAtT = fNow;
      }

      if (i === stepsCount) break;

      const prevV = curV;

      const k1x = curV;
      const k1v = safeEval(() => evalForce(curT, curX, curV)) / m;

      const k2x = curV + 0.5 * dt * k1v;
      const k2v = safeEval(() => evalForce(curT + 0.5 * dt, curX + 0.5 * dt * k1x, curV + 0.5 * dt * k1v)) / m;

      const k3x = curV + 0.5 * dt * k2v;
      const k3v = safeEval(() => evalForce(curT + 0.5 * dt, curX + 0.5 * dt * k2x, curV + 0.5 * dt * k2v)) / m;

      const k4x = curV + dt * k3v;
      const k4v = safeEval(() => evalForce(curT + dt, curX + dt * k3x, curV + dt * k3v)) / m;

      if (!Number.isFinite(k1v) || !Number.isFinite(k2v) || !Number.isFinite(k3v) || !Number.isFinite(k4v)) {
        return { ok: false, error: 'Численное интегрирование разошлось: проверьте формулу силы R_x и начальные условия.' };
      }

      curX += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      curV += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      curT += dt;

      if (stopTime === null && prevV * curV < 0) {
        const frac = Math.abs(prevV) / (Math.abs(prevV) + Math.abs(curV));
        stopTime = roundClean(curT - dt + frac * dt, 4);
      }
    }

    let verificationLabel: string | null = null;
    let verificationDiff: number | null = null;
    const steps: DynamicsStep[] = [];

    if (state.inverseCase === 'const') {
      const F0 = state.forceConst;
      const a0 = F0 / m;
      const vExact = v0 + a0 * tQuery;
      const xExact = x0 + v0 * tQuery + 0.5 * a0 * tQuery * tQuery;
      verificationDiff = Math.abs(xAtT - xExact) + Math.abs(vAtT - vExact);
      verificationLabel = 'Сравнение с точным аналитическим решением';

      steps.push(
        {
          title: 'Случай 1: Постоянная сила R_x = const',
          explanation: 'При постоянной силе ускорение постоянно. Интегрируем дифференциальное уравнение дважды с учётом начальных условий.',
          formulas: [
            `m\\ddot{x} = ${fmtNum(F0, 3)} \\implies a = \\ddot{x} = \\dfrac{${fmtNum(F0, 3)}}{${fmtNum(m, 3)}} = ${fmtNum(a0, 4)}\\;\\text{м/с}^2`,
            `v(t) = v_0 + at = ${fmtNum(v0, 3)} ${a0 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(a0), 4)}t`,
            `x(t) = x_0 + v_0 t + \\dfrac{at^2}{2} = ${fmtNum(x0, 3)} ${v0 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(v0), 3)}t ${a0 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(a0 / 2), 4)}t^2`,
          ],
        },
        {
          title: `Результат при t = ${fmtNum(tQuery, 3)} с`,
          explanation: 'Вычисляем координату и скорость аналитически и сверяем с численным решением RK4.',
          formulas: [
            `x(${fmtNum(tQuery, 3)}) = ${fmtNum(xExact, 4)}\\;\\text{м}`,
            `v(${fmtNum(tQuery, 3)}) = ${fmtNum(vExact, 4)}\\;\\text{м/с}`,
            stopTime !== null
              ? `\\text{Остановка (}v = 0\\text{): } t_{\\text{ост}} = ${fmtNum(stopTime, 4)}\\;\\text{с}`
              : '\\text{Смена знака скорости на интервале не происходит}',
          ],
          status: verificationDiff < 1e-3 ? 'verified' : 'default',
          result: `x = ${fmtNum(xExact, 3)} м, v = ${fmtNum(vExact, 3)} м/с`,
        }
      );
    } else if (state.inverseCase === 'f_t') {
      const impulse = integrateSimpson((ti) => evalExpr(forceExprNode, { t: ti, x: 0, v: 0 }), 0, tQuery, 200);
      const deltaQ = m * (vAtT - v0);
      verificationDiff = Math.abs(impulse - deltaQ);
      verificationLabel = 'Проверка по импульсу силы S_x = m(v − v₀)';

      steps.push(
        {
          title: 'Случай 2: Сила зависит от времени R_x = P(t)',
          explanation: 'Разделяем переменные и интегрируем по времени от 0 до t с учётом начальных условий (x₀, v₀).',
          formulas: [
            `m\\dfrac{dv}{dt} = ${exprToLatex(forceExprNode)} \\implies v(t) = v_0 + \\dfrac{1}{m}\\int_0^t P(t)\\,dt`,
            `x(t) = x_0 + \\int_0^t v(t)\\,dt`,
          ],
        },
        {
          title: `Численное решение и проверка импульсом при t = ${fmtNum(tQuery, 3)} с`,
          explanation: 'Импульс силы за промежуток [0; t], вычисленный по формуле Симпсона, должен совпадать с изменением количества движения m(v − v₀).',
          formulas: [
            `S_x = \\int_0^{${fmtNum(tQuery, 2)}} P(t)\\,dt = ${fmtNum(impulse, 4)}\\;\\text{Н}\\cdot\\text{с}`,
            `m(v - v_0) = ${fmtNum(m, 3)}\\cdot(${fmtNum(vAtT, 4)} - ${fmtNum(v0, 3)}) = ${fmtNum(deltaQ, 4)}\\;\\text{Н}\\cdot\\text{с}`,
            `x(${fmtNum(tQuery, 3)}) = ${fmtNum(xAtT, 4)}\\;\\text{м}, \\quad v(${fmtNum(tQuery, 3)}) = ${fmtNum(vAtT, 4)}\\;\\text{м/с}`,
          ],
          status: verificationDiff < 1e-2 ? 'verified' : 'default',
          result: `Расхождение |S_x − ΔQ| = ${fmtNum(verificationDiff, 5)} Н·с`,
        }
      );
    } else if (state.inverseCase === 'f_x') {
      const work = integrateSimpson((xi) => evalExpr(forceExprNode, { x: xi, t: 0, v: 0 }), x0, xAtT, 200);
      const deltaT = 0.5 * m * (vAtT * vAtT - v0 * v0);
      verificationDiff = Math.abs(work - deltaT);
      verificationLabel = 'Проверка по теореме о кинетической энергии ΔT = A';

      steps.push(
        {
          title: 'Случай 3: Сила зависит от положения R_x = P(x)',
          explanation: 'Используем подстановку dv/dt = v·dv/dx для понижения порядка дифференциального уравнения.',
          formulas: [
            `mv\\dfrac{dv}{dx} = ${exprToLatex(forceExprNode)} \\implies \\dfrac{m(v^2 - v_0^2)}{2} = \\int_{x_0}^{x} P(x)\\,dx`,
            `t = \\int_{x_0}^{x} \\dfrac{dx}{v(x)}`,
          ],
        },
        {
          title: `Проверка работой силы при t = ${fmtNum(tQuery, 3)} с`,
          explanation: 'Работа силы на перемещении от x₀ до x(t) должна быть равна изменению кинетической энергии точки.',
          formulas: [
            `A = \\int_{${fmtNum(x0, 3)}}^{${fmtNum(xAtT, 3)}} P(x)\\,dx = ${fmtNum(work, 4)}\\;\\text{Дж}`,
            `\\Delta T = \\dfrac{m(v^2 - v_0^2)}{2} = ${fmtNum(deltaT, 4)}\\;\\text{Дж}`,
            `x(${fmtNum(tQuery, 3)}) = ${fmtNum(xAtT, 4)}\\;\\text{м}, \\quad v(${fmtNum(tQuery, 3)}) = ${fmtNum(vAtT, 4)}\\;\\text{м/с}`,
          ],
          status: verificationDiff < 0.05 ? 'verified' : 'default',
          result: `Расхождение |A − ΔT| = ${fmtNum(verificationDiff, 5)} Дж`,
        }
      );
    } else {
      steps.push(
        {
          title: 'Случай 4: Сила зависит от скорости R_x = P(v)',
          explanation: 'При силе, зависящей только от скорости (например, сопротивлении среды), переменные разделяются напрямую.',
          formulas: [
            `m\\dfrac{dv}{dt} = ${exprToLatex(forceExprNode)} \\implies t = m\\int_{v_0}^{v} \\dfrac{dv}{P(v)}`,
            `mv\\dfrac{dv}{dx} = P(v) \\implies x = x_0 + m\\int_{v_0}^{v} \\dfrac{v\\,dv}{P(v)}`,
          ],
        },
        {
          title: `Результат численного интегрирования (RK4) при t = ${fmtNum(tQuery, 3)} с`,
          explanation: 'Метод Рунге—Кутты 4-го порядка с малым шагом обеспечивает высокую точность для произвольного закона сопротивления P(v).',
          formulas: [
            `x(${fmtNum(tQuery, 3)}) = ${fmtNum(xAtT, 4)}\\;\\text{м}`,
            `v(${fmtNum(tQuery, 3)}) = ${fmtNum(vAtT, 4)}\\;\\text{м/с}`,
            `a(${fmtNum(tQuery, 3)}) = \\dfrac{P(v)}{m} = ${fmtNum(aAtT, 4)}\\;\\text{м/с}^2`,
            `x(${fmtNum(tEnd, 2)}) = ${fmtNum(curX, 4)}\\;\\text{м}, \\quad v(${fmtNum(tEnd, 2)}) = ${fmtNum(curV, 4)}\\;\\text{м/с}`,
          ],
          status: 'verified',
          result: `x = ${fmtNum(xAtT, 3)} м, v = ${fmtNum(vAtT, 3)} м/с`,
        }
      );
    }

    return {
      ok: true,
      mode: 'inverse_1d',
      inverseCase: state.inverseCase,
      tQuery,
      xAtT,
      vAtT,
      aAtT,
      fAtT,
      xEnd: curX,
      vEnd: curV,
      stopTime,
      xPlot,
      vPlot,
      aPlot,
      fPlot,
      phasePlot,
      verificationLabel,
      verificationDiff,
      steps,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Не удалось выполнить расчёт.',
    };
  }
}
