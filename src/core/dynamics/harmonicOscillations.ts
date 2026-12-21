import { fmtNum, radToDeg } from '@/core/math';
import { PlotPoint } from '@/components/kinematics/KinematicsCharts';
import { DynamicsStep } from './dynamicsMainTasks';

export type OscillationOrientation = 'horizontal' | 'vertical';

export interface HarmonicOscState {
  orientation: OscillationOrientation;
  m: number; // кг
  c: number; // Н/м
  x0: number; // м
  v0: number; // м/с
  t: number; // с
  periodsShown: number; // кол-во периодов на графике
}

export interface HarmonicOscResult {
  ok: true;
  k: number; // рад/с
  T: number; // с
  freqHz: number; // Гц
  c1: number; // м
  c2: number; // м
  A: number; // м
  betaRad: number; // рад (для A·sin(kt+β))
  betaDeg: number; // град
  phi0Rad: number; // рад (для A·cos(kt−φ₀))
  phi0Deg: number; // град
  lambdaSt: number; // статическая деформация (для вертикальной)
  xAtT: number;
  vAtT: number;
  aAtT: number;
  forceAtT: number;
  kineticE: number;
  potentialE: number;
  totalE: number;
  vMax: number;
  aMax: number;
  tMaxPlot: number;
  tClamped: number;
  // Сравнение влияния m и c
  T_doubleM: number;
  T_doubleC: number;
  xPlot: PlotPoint[];
  vPlot: PlotPoint[];
  aPlot: PlotPoint[];
  phasePoints: Array<{ x: number; v: number }>;
  steps: DynamicsStep[];
}

export interface HarmonicOscError {
  ok: false;
  error: string;
}

export interface HarmonicOscPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: HarmonicOscState;
}

const G = 9.81;

export const HARMONIC_OSC_PRESETS: HarmonicOscPreset[] = [
  {
    id: 'horiz-classic',
    label: 'Горизонтальная пружина',
    badge: '§3 · Классика',
    description: 'Груз m = 4 кг на пружине жёсткостью c = 100 Н/м. Начальные условия: x₀ = 0.06 м, v₀ = 0.4 м/с.',
    value: {
      orientation: 'horizontal',
      m: 4,
      c: 100,
      x0: 0.06,
      v0: 0.4,
      t: 0.35,
      periodsShown: 3,
    },
  },
  {
    id: 'vertical-spring',
    label: 'Вертикальный подвес',
    badge: 'λ_ст = mg/c',
    description: 'Груз m = 5 кг подвешен на пружине c = 196.2 Н/м (λ_ст = 0.25 м). Отклонение от равновесия x₀ = 0.08 м.',
    value: {
      orientation: 'vertical',
      m: 5,
      c: 196.2,
      x0: 0.08,
      v0: 0,
      t: 0.25,
      periodsShown: 3,
    },
  },
  {
    id: 'impulse-start',
    label: 'Удар из равновесия',
    badge: 'x₀ = 0',
    description: 'Груз в положении равновесия получает начальную скорость v₀ = 1.2 м/с (β = 0).',
    value: {
      orientation: 'horizontal',
      m: 2,
      c: 72,
      x0: 0,
      v0: 1.2,
      t: 0.2,
      periodsShown: 2.5,
    },
  },
  {
    id: 'stiff-fast',
    label: 'Жёсткая подвеска',
    badge: 'Высокая ω',
    description: 'Малая масса m = 1 кг и высокая жёсткость c = 400 Н/м (k = 20 рад/с, T ≈ 0.314 с).',
    value: {
      orientation: 'vertical',
      m: 1,
      c: 400,
      x0: -0.05,
      v0: 0.5,
      t: 0.12,
      periodsShown: 3,
    },
  },
];

export function solveHarmonicOscillations(
  state: HarmonicOscState
): HarmonicOscResult | HarmonicOscError {
  const m = Number(state.m);
  const c = Number(state.c);
  const x0 = Number(state.x0);
  const v0 = Number(state.v0);
  const periodsShown = Math.max(1, Math.min(8, Number(state.periodsShown) || 3));

  if (!Number.isFinite(m) || m <= 0) {
    return { ok: false, error: 'Масса m должна быть больше нуля (m > 0).' };
  }
  if (!Number.isFinite(c) || c <= 0) {
    return { ok: false, error: 'Жёсткость пружины c должна быть больше нуля (c > 0).' };
  }
  if (!Number.isFinite(x0) || !Number.isFinite(v0)) {
    return { ok: false, error: 'Начальные условия x₀ и v₀ должны быть конечными числами.' };
  }

  const k = Math.sqrt(c / m);
  const T = (2 * Math.PI) / k;
  const freqHz = 1 / T;
  const c1 = x0;
  const c2 = v0 / k;
  const A = Math.hypot(c1, c2);
  const betaRad = A > 1e-12 ? Math.atan2(c1, c2) : 0; // x = A sin(kt + β)
  const betaDeg = radToDeg(betaRad);
  const phi0Rad = A > 1e-12 ? Math.atan2(c2, c1) : 0; // x = A cos(kt - φ₀)
  const phi0Deg = radToDeg(phi0Rad);

  const lambdaSt = (m * G) / c;
  const tMaxPlot = periodsShown * T;
  const tClamped = Math.max(0, Math.min(tMaxPlot, Number.isFinite(state.t) ? state.t : 0));

  const xAtT = A * Math.sin(k * tClamped + betaRad);
  const vAtT = A * k * Math.cos(k * tClamped + betaRad);
  const aAtT = -A * k * k * Math.sin(k * tClamped + betaRad);
  const forceAtT = -c * xAtT;

  const kineticE = 0.5 * m * vAtT * vAtT;
  const potentialE = 0.5 * c * xAtT * xAtT;
  const totalE = 0.5 * c * A * A;
  const vMax = A * k;
  const aMax = A * k * k;

  const T_doubleM = T * Math.sqrt(2);
  const T_doubleC = T / Math.sqrt(2);

  const samples = 220;
  const xPlot: PlotPoint[] = [];
  const vPlot: PlotPoint[] = [];
  const aPlot: PlotPoint[] = [];
  for (let i = 0; i <= samples; i++) {
    const ti = (tMaxPlot * i) / samples;
    xPlot.push({ t: ti, y: A * Math.sin(k * ti + betaRad) });
    vPlot.push({ t: ti, y: A * k * Math.cos(k * ti + betaRad) });
    aPlot.push({ t: ti, y: -A * k * k * Math.sin(k * ti + betaRad) });
  }

  const phasePoints: Array<{ x: number; v: number }> = [];
  for (let i = 0; i <= 120; i++) {
    const ph = (2 * Math.PI * i) / 120;
    phasePoints.push({ x: A * Math.sin(ph), v: A * k * Math.cos(ph) });
  }

  const betaSign = betaRad >= 0 ? '+' : '-';
  const betaAbsStr = fmtNum(Math.abs(betaRad), 3);

  const steps: DynamicsStep[] = [
    {
      title: 'Дифференциальное уравнение свободных гармонических колебаний',
      explanation:
        state.orientation === 'vertical'
          ? 'Начало отсчёта x помещаем в положение статического равновесия, где mg = c·λ_ст. Вес взаимно уничтожается со статической силой упругости.'
          : 'На точку действует только восстанавливающая сила упругости F_x = −c·x, направленная к положению равновесия.',
      formulas: [
        ...(state.orientation === 'vertical'
          ? [`\\lambda_{\\text{ст}} = \\dfrac{mg}{c} = \\dfrac{${fmtNum(m, 3)}\\cdot 9{,}81}{${fmtNum(c, 2)}} = ${fmtNum(lambdaSt, 4)}\\;\\text{м}`]
          : []),
        `m\\ddot{x} = -cx \\implies \\ddot{x} + k^2 x = 0`,
        `k = \\sqrt{\\dfrac{c}{m}} = \\sqrt{\\dfrac{${fmtNum(c, 2)}}{${fmtNum(m, 3)}}} = ${fmtNum(k, 4)}\\;\\text{рад/с}`,
      ],
    },
    {
      title: 'Период и частота колебаний',
      explanation: 'Круговая частота k и период T зависят только от массы груза m и жёсткости пружины c (не зависят от начальных условий).',
      formulas: [
        `T = \\dfrac{2\\pi}{k} = 2\\pi\\sqrt{\\dfrac{m}{c}} = ${fmtNum(T, 4)}\\;\\text{с}`,
        `\\nu = \\dfrac{1}{T} = \\dfrac{k}{2\\pi} = ${fmtNum(freqHz, 4)}\\;\\text{Гц}`,
      ],
    },
    {
      title: 'Общее решение и постоянные интегрирования (C₁, C₂)',
      explanation: 'Подставляем начальные условия при t = 0 в общее решение x(t) = C₁cos(kt) + C₂sin(kt) и его производную v(t).',
      formulas: [
        `C_1 = x_0 = ${fmtNum(c1, 4)}\\;\\text{м}, \\quad C_2 = \\dfrac{v_0}{k} = \\dfrac{${fmtNum(v0, 3)}}{${fmtNum(k, 4)}} = ${fmtNum(c2, 4)}\\;\\text{м}`,
        `x(t) = ${fmtNum(c1, 4)}\\cos(${fmtNum(k, 3)}t) ${c2 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(c2), 4)}\\sin(${fmtNum(k, 3)}t)`,
      ],
    },
    {
      title: 'Амплитудно-фазовая форма x(t) = A·sin(kt + β)',
      explanation: 'Переход к синусоидальной форме позволяет сразу увидеть амплитуду A и начальную фазу β (с учётом квадранта atan2).',
      formulas: [
        `A = \\sqrt{C_1^2 + C_2^2} = \\sqrt{(${fmtNum(c1, 4)})^2 + (${fmtNum(c2, 4)})^2} = ${fmtNum(A, 4)}\\;\\text{м}`,
        `\\sin\\beta = \\dfrac{x_0}{A}, \\; \\cos\\beta = \\dfrac{v_0}{kA} \\implies \\beta = ${fmtNum(betaRad, 4)}\\;\\text{рад}\\;(${fmtNum(betaDeg, 1)}^\\circ)`,
        `x(t) = ${fmtNum(A, 4)}\\sin(${fmtNum(k, 3)}t ${betaSign} ${betaAbsStr})\\;\\text{м}`,
        `v(t) = ${fmtNum(vMax, 4)}\\cos(${fmtNum(k, 3)}t ${betaSign} ${betaAbsStr})\\;\\text{м/с}`,
      ],
      result: `A = ${fmtNum(A, 4)} м, T = ${fmtNum(T, 4)} с, β = ${fmtNum(betaDeg, 1)}°`,
    },
    {
      title: `Параметры при t = ${fmtNum(tClamped, 3)} с и проверка закона сохранения энергии`,
      explanation: 'В любой момент времени сумма кинетической и потенциальной энергий должна оставаться постоянной и равной c·A²/2.',
      formulas: [
        `x = ${fmtNum(xAtT, 4)}\\;\\text{м}, \\quad v = ${fmtNum(vAtT, 4)}\\;\\text{м/с}, \\quad a = ${fmtNum(aAtT, 4)}\\;\\text{м/с}^2`,
        `E_k = \\dfrac{mv^2}{2} = ${fmtNum(kineticE, 4)}\\;\\text{Дж}, \\quad \\Pi = \\dfrac{cx^2}{2} = ${fmtNum(potentialE, 4)}\\;\\text{Дж}`,
        `E_k + \\Pi = ${fmtNum(kineticE + potentialE, 4)}\\;\\text{Дж} = \\dfrac{cA^2}{2} = ${fmtNum(totalE, 4)}\\;\\text{Дж}`,
      ],
      status: Math.abs(kineticE + potentialE - totalE) < 1e-6 ? 'verified' : 'default',
      result: `Полная энергия E = ${fmtNum(totalE, 4)} Дж (сохраняется)`,
    },
  ];

  return {
    ok: true,
    k,
    T,
    freqHz,
    c1,
    c2,
    A,
    betaRad,
    betaDeg,
    phi0Rad,
    phi0Deg,
    lambdaSt,
    xAtT,
    vAtT,
    aAtT,
    forceAtT,
    kineticE,
    potentialE,
    totalE,
    vMax,
    aMax,
    tMaxPlot,
    tClamped,
    T_doubleM,
    T_doubleC,
    xPlot,
    vPlot,
    aPlot,
    phasePoints,
    steps,
  };
}
