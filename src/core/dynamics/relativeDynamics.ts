import { degToRad, fmtNum, radToDeg } from '@/core/math';
import { DynamicsStep } from './dynamicsMainTasks';

export type RelativeCaseId =
  | 'rect-uniform'
  | 'rect-accel'
  | 'curv-transl'
  | 'rot-uniform-rest'
  | 'rot-nonuniform-rest'
  | 'rot-moving';

export type RelativeSolveMode = 'motion' | 'equilibrium';

export interface RelativeCaseMeta {
  id: RelativeCaseId;
  number: number;
  shortLabel: string;
  title: string;
  condition: string;
  equationLatex: string;
}

export const RELATIVE_CASES: RelativeCaseMeta[] = [
  {
    id: 'rect-uniform',
    number: 1,
    shortLabel: '1. Поступ. равномерное',
    title: 'Случай 1: Прямолинейное равномерное переносное движение',
    condition: 'v_e = const, a_e = 0, ω_e = 0',
    equationLatex: 'm\\bar{a}_r = \\bar{P}^a + \\bar{N}',
  },
  {
    id: 'rect-accel',
    number: 2,
    shortLabel: '2. Поступ. ускоренное',
    title: 'Случай 2: Прямолинейное ускоренное переносное движение',
    condition: 'ω_e = 0, a_e ≠ 0',
    equationLatex: 'm\\bar{a}_r = \\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e',
  },
  {
    id: 'curv-transl',
    number: 3,
    shortLabel: '3. Поступ. криволинейное',
    title: 'Случай 3: Криволинейное поступательное переносное движение',
    condition: 'ω_e = 0, a_e^τ ≠ 0, a_e^n = v_e²/ρ_e',
    equationLatex: 'm\\bar{a}_r = \\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e^\\tau + \\bar{\\Phi}_e^n',
  },
  {
    id: 'rot-uniform-rest',
    number: 4,
    shortLabel: '4. Равн. вращ., покой',
    title: 'Случай 4: Равномерное вращение, относительный покой',
    condition: 'ω_e = const, ε_e = 0, v_r = 0',
    equationLatex: '\\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e^n = 0',
  },
  {
    id: 'rot-nonuniform-rest',
    number: 5,
    shortLabel: '5. Неравн. вращ., покой',
    title: 'Случай 5: Неравномерное вращение, относительный покой',
    condition: 'ω_e ≠ 0, ε_e ≠ 0, v_r = 0',
    equationLatex: '\\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e^n + \\bar{\\Phi}_e^\\tau = 0',
  },
  {
    id: 'rot-moving',
    number: 6,
    shortLabel: '6. Вращ., точка движется',
    title: 'Случай 6: Общий случай — вращение и относительное движение',
    condition: 'ω_e ≠ 0, ε_e ≠ 0, v_r ≠ 0',
    equationLatex: 'm\\bar{a}_r = \\bar{P}^a + \\bar{N} + \\bar{\\Phi}_e^n + \\bar{\\Phi}_e^\\tau + \\bar{\\Phi}_k',
  },
];

export interface RelativeDynamicsState {
  caseId: RelativeCaseId;
  mode: RelativeSolveMode;
  m: number; // кг
  g: number; // м/с²
  // Поступательное
  aE: number; // м/с²
  aETau: number; // м/с²
  vE: number; // м/с
  rhoE: number; // м
  // Вращательное
  omegaE: number; // рад/с
  epsE: number; // рад/с²
  h: number; // расстояние до оси, м
  // Относительная скорость
  vR: number; // м/с
  alphaDeg: number; // угол между ω_e и v_r
  // Дополнительная активная сила в горизонтальной плоскости
  activeForceX: number; // Н
}

export interface RelativeDynamicsResult {
  ok: true;
  caseMeta: RelativeCaseMeta;
  mode: RelativeSolveMode;
  weightG: number;
  phiEN: number; // центробежная / нормальная сила инерции (Н)
  phiETau: number; // касательная / поступательная сила инерции (Н)
  phiE: number; // модуль полной переносной силы инерции (Н)
  phiK: number; // кориолисова сила инерции (Н)
  phiTotalHoriz: number; // результирующая горизонтальная сила инерции (Н)
  // Для режима равновесия / движения
  aR_horiz: number; // относительное ускорение вдоль оси (м/с²)
  requiredReactionN: number; // модуль реакции, необходимой для относительного покоя (Н)
  requiredFrictionF: number; // минимальный коэффициент трения покоя на горизонтальной плоскости
  tiltAngleDeg: number; // угол отклонения отвеса от вертикали arctg(Φ_e / G)
  steps: DynamicsStep[];
}

export interface RelativeDynamicsError {
  ok: false;
  error: string;
}

export interface RelativePreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: RelativeDynamicsState;
}

export const RELATIVE_PRESETS: RelativePreset[] = [
  {
    id: 'case-1-train',
    label: '1. Равномерный поезд',
    badge: 'ИСО',
    description: 'Вагон движется с постоянной скоростью: силы инерции отсутствуют, принцип относительности Галилея.',
    value: {
      caseId: 'rect-uniform',
      mode: 'motion',
      m: 5,
      g: 9.81,
      aE: 0,
      aETau: 0,
      vE: 20,
      rhoE: 100,
      omegaE: 0,
      epsE: 0,
      h: 0.5,
      vR: 0,
      alphaDeg: 90,
      activeForceX: 10,
    },
  },
  {
    id: 'case-2-accel-train',
    label: '2. Разгон вагона',
    badge: 'Φ_e = −ma_e',
    description: 'Маятник / груз m = 4 кг в вагоне, разгоняющемся с ускорением a_e = 3 м/с².',
    value: {
      caseId: 'rect-accel',
      mode: 'equilibrium',
      m: 4,
      g: 9.81,
      aE: 3,
      aETau: 0,
      vE: 10,
      rhoE: 50,
      omegaE: 0,
      epsE: 0,
      h: 0.5,
      vR: 0,
      alphaDeg: 90,
      activeForceX: 0,
    },
  },
  {
    id: 'case-3-curv',
    label: '3. Криволинейное поступ.',
    badge: 'Φ_e^τ, Φ_e^n',
    description: 'Тело m = 2 кг на платформе с поступательным криволинейным движением (v_e = 6 м/с, ρ = 12 м, a_e^τ = 2 м/с²).',
    value: {
      caseId: 'curv-transl',
      mode: 'equilibrium',
      m: 2,
      g: 9.81,
      aE: 0,
      aETau: 2,
      vE: 6,
      rhoE: 12,
      omegaE: 0,
      epsE: 0,
      h: 0.5,
      vR: 0,
      alphaDeg: 90,
      activeForceX: 0,
    },
  },
  {
    id: 'case-4-disk-rest',
    label: '4. Центрифуга (покой)',
    badge: 'Φ_цб',
    description: 'Груз m = 1.5 кг на расстоянии h = 0.8 м от оси диска, вращающегося с ω_e = 3 рад/с.',
    value: {
      caseId: 'rot-uniform-rest',
      mode: 'equilibrium',
      m: 1.5,
      g: 9.81,
      aE: 0,
      aETau: 0,
      vE: 0,
      rhoE: 10,
      omegaE: 3,
      epsE: 0,
      h: 0.8,
      vR: 0,
      alphaDeg: 90,
      activeForceX: 0,
    },
  },
  {
    id: 'case-5-rot-eps',
    label: '5. Пуск ротора (ε ≠ 0)',
    badge: 'Φ_e^n + Φ_e^τ',
    description: 'Неравномерно вращающийся диск: ω_e = 2 рад/с, ε_e = 4 рад/с², h = 0.6 м.',
    value: {
      caseId: 'rot-nonuniform-rest',
      mode: 'equilibrium',
      m: 2,
      g: 9.81,
      aE: 0,
      aETau: 0,
      vE: 0,
      rhoE: 10,
      omegaE: 2,
      epsE: 4,
      h: 0.6,
      vR: 0,
      alphaDeg: 90,
      activeForceX: 0,
    },
  },
  {
    id: 'case-6-coriolis',
    label: '6. Кориолисова сила',
    badge: 'Φ_k = 2mωv_r sinα',
    description: 'Движение шарика m = 0.5 кг по желобу вращающегося диска: ω_e = 4 рад/с, ε_e = 1.5 рад/с², v_r = 2 м/с, α = 90°.',
    value: {
      caseId: 'rot-moving',
      mode: 'motion',
      m: 0.5,
      g: 9.81,
      aE: 0,
      aETau: 0,
      vE: 0,
      rhoE: 10,
      omegaE: 4,
      epsE: 1.5,
      h: 0.7,
      vR: 2,
      alphaDeg: 90,
      activeForceX: 0,
    },
  },
];

export function solveRelativeDynamics(
  state: RelativeDynamicsState
): RelativeDynamicsResult | RelativeDynamicsError {
  const m = Number(state.m);
  const g = Number.isFinite(state.g) && state.g > 0 ? state.g : 9.81;
  if (!Number.isFinite(m) || m <= 0) {
    return { ok: false, error: 'Масса точки m должна быть положительной (m > 0).' };
  }

  const caseMeta = RELATIVE_CASES.find((c) => c.id === state.caseId)!;
  const weightG = m * g;

  let phiEN = 0;
  let phiETau = 0;
  let phiK = 0;

  switch (state.caseId) {
    case 'rect-uniform':
      break;
    case 'rect-accel':
      phiETau = -m * (Number(state.aE) || 0);
      break;
    case 'curv-transl': {
      const rhoE = Number(state.rhoE);
      if (!Number.isFinite(rhoE) || rhoE <= 0) {
        return { ok: false, error: 'Радиус кривизны траектории переносного движения ρ_e должен быть > 0.' };
      }
      const vE = Number(state.vE) || 0;
      const aETau = Number(state.aETau) || 0;
      phiETau = -m * aETau;
      phiEN = (m * vE * vE) / rhoE;
      break;
    }
    case 'rot-uniform-rest': {
      const w = Number(state.omegaE) || 0;
      const h = Math.max(0, Number(state.h) || 0);
      phiEN = m * w * w * h;
      break;
    }
    case 'rot-nonuniform-rest': {
      const w = Number(state.omegaE) || 0;
      const eps = Number(state.epsE) || 0;
      const h = Math.max(0, Number(state.h) || 0);
      phiEN = m * w * w * h;
      phiETau = -m * eps * h;
      break;
    }
    case 'rot-moving': {
      const w = Number(state.omegaE) || 0;
      const eps = Number(state.epsE) || 0;
      const h = Math.max(0, Number(state.h) || 0);
      const vR = Number(state.vR) || 0;
      const alphaRad = degToRad(Number(state.alphaDeg) || 0);
      phiEN = m * w * w * h;
      phiETau = -m * eps * h;
      phiK = 2 * m * Math.abs(w) * Math.abs(vR) * Math.abs(Math.sin(alphaRad));
      break;
    }
  }

  const phiE = Math.hypot(phiETau, phiEN);
  // Для визуального баланса/оценки при вращении Φ_k перпендикулярна v_r (и направлена против ω_e × v_r)
  const phiTotalHoriz = Math.hypot(phiETau, phiEN) + (state.caseId === 'rot-moving' ? 0 : 0);
  const netHorizWithF =
    state.caseId === 'rect-accel' || state.caseId === 'rect-uniform'
      ? (Number(state.activeForceX) || 0) + phiETau
      : (Number(state.activeForceX) || 0) + phiE;

  const aR_horiz = netHorizWithF / m;
  const effectiveHorizForRest =
    state.caseId === 'rot-moving'
      ? Math.hypot(phiEN, phiETau + phiK)
      : state.caseId === 'rect-uniform'
      ? Math.abs(Number(state.activeForceX) || 0)
      : state.caseId === 'rect-accel'
      ? Math.abs(phiETau + (Number(state.activeForceX) || 0))
      : phiE;

  const requiredReactionN = Math.hypot(effectiveHorizForRest, weightG);
  const requiredFrictionF = weightG > 1e-9 ? effectiveHorizForRest / weightG : 0;
  const tiltAngleDeg = weightG > 1e-9 ? radToDeg(Math.atan2(phiE, weightG)) : 0;

  const steps: DynamicsStep[] = [
    {
      title: `Выбор модели: ${caseMeta.title}`,
      explanation: `Условия задачи: ${caseMeta.condition}. Записываем основное уравнение динамики относительного движения в неинерциальной системе отсчёта.`,
      formulas: [caseMeta.equationLatex],
    },
    {
      title: 'Расчёт переносной силы инерции Φ_e',
      explanation:
        state.caseId === 'rect-uniform'
          ? 'Переносное ускорение равно нулю (a_e = 0), поэтому переносная сила инерции Φ_e = 0.'
          : state.caseId === 'rect-accel'
          ? 'Переносная сила инерции направлена строго противоположно ускорению a_e.'
          : state.caseId === 'curv-transl'
          ? 'Касательная Φ_e^τ направлена против a_e^τ, а нормальная Φ_e^n — от центра кривизны.'
          : 'Центробежная сила инерции Φ_e^n направлена по радиусу от оси вращения; вращательная Φ_e^τ — противоположно касательному ускорению точки переносного тела.',
      formulas:
        state.caseId === 'rect-uniform'
          ? ['\\Phi_e = -m a_e = 0\\;\\text{Н}']
          : state.caseId === 'rect-accel'
          ? [`\\Phi_e = -m a_e = -${fmtNum(m, 3)}\\cdot(${fmtNum(state.aE, 3)}) = ${fmtNum(phiETau, 3)}\\;\\text{Н}`]
          : state.caseId === 'curv-transl'
          ? [
              `\\Phi_e^\\tau = -m a_e^\\tau = ${fmtNum(phiETau, 3)}\\;\\text{Н}`,
              `\\Phi_e^n = m\\dfrac{v_e^2}{\\rho_e} = \\dfrac{${fmtNum(m, 3)}\\cdot(${fmtNum(state.vE, 3)})^2}{${fmtNum(state.rhoE, 3)}} = ${fmtNum(phiEN, 3)}\\;\\text{Н}`,
              `\\Phi_e = \\sqrt{(\\Phi_e^\\tau)^2 + (\\Phi_e^n)^2} = ${fmtNum(phiE, 3)}\\;\\text{Н}`,
            ]
          : state.caseId === 'rot-uniform-rest'
          ? [
              `\\Phi_e^n = m\\omega_e^2 h = ${fmtNum(m, 3)}\\cdot(${fmtNum(state.omegaE, 3)})^2\\cdot ${fmtNum(state.h, 3)} = ${fmtNum(phiEN, 3)}\\;\\text{Н}`,
              '\\Phi_e^\\tau = 0\\;(\\varepsilon_e = 0)',
            ]
          : [
              `\\Phi_e^n = m\\omega_e^2 h = ${fmtNum(m, 3)}\\cdot(${fmtNum(state.omegaE, 3)})^2\\cdot ${fmtNum(state.h, 3)} = ${fmtNum(phiEN, 3)}\\;\\text{Н}`,
              `\\Phi_e^\\tau = -m\\varepsilon_e h = ${fmtNum(phiETau, 3)}\\;\\text{Н}`,
              `\\Phi_e = \\sqrt{(\\Phi_e^n)^2 + (\\Phi_e^\\tau)^2} = ${fmtNum(phiE, 3)}\\;\\text{Н}`,
            ],
    },
    {
      title: 'Расчёт кориолисовой силы инерции Φ_k',
      explanation:
        state.caseId === 'rot-moving'
          ? 'По правилу Жуковского направление кориолисова ускорения a_k получают поворотом проекции v_r на 90° по ходу ω_e. Сила инерции Φ_k направлена в противоположную сторону.'
          : 'Кориолисова сила инерции равна нулю, так как либо отсутствует вращение переносной системы (ω_e = 0), либо точка находится в относительном покое (v_r = 0).',
      formulas:
        state.caseId === 'rot-moving'
          ? [
              `\\Phi_k = 2m\\omega_e v_r \\sin\\alpha = 2\\cdot ${fmtNum(m, 3)}\\cdot ${fmtNum(Math.abs(state.omegaE), 3)}\\cdot ${fmtNum(Math.abs(state.vR), 3)}\\cdot \\sin(${fmtNum(state.alphaDeg, 1)}^\\circ) = ${fmtNum(phiK, 3)}\\;\\text{Н}`,
            ]
          : ['\\Phi_k = 2m\\omega_e v_r \\sin\\alpha = 0\\;\\text{Н}'],
    },
    {
      title: state.mode === 'equilibrium' ? 'Условие относительного покоя' : 'Оценка относительного ускорения',
      explanation:
        state.mode === 'equilibrium'
          ? 'В состоянии относительного равновесия сумма активных сил, реакций связей и сил инерции равна нулю.'
          : 'Проецируя уравнение m·a_r = P^a + N + Φ_e + Φ_k на выбранное направление движения, находим ускорение.',
      formulas:
        state.mode === 'equilibrium'
          ? [
              `G = mg = ${fmtNum(weightG, 3)}\\;\\text{Н}`,
              `N_{\\min} = \\sqrt{G^2 + \\Phi_{\\text{гор}}^2} = ${fmtNum(requiredReactionN, 3)}\\;\\text{Н}`,
              `f_{\\min} = \\dfrac{\\Phi_{\\text{гор}}}{G} = ${fmtNum(requiredFrictionF, 4)}, \\quad \\theta_{\\text{отвеса}} = \\operatorname{arctg}\\dfrac{\\Phi_e}{G} = ${fmtNum(tiltAngleDeg, 2)}^\\circ`,
            ]
          : [
              `\\Sigma F_x^{\\text{эфф}} = P_x + \\Phi_x = ${fmtNum(netHorizWithF, 3)}\\;\\text{Н}`,
              `a_r = \\dfrac{\\Sigma F_x^{\\text{эфф}}}{m} = ${fmtNum(aR_horiz, 4)}\\;\\text{м/с}^2`,
            ],
      status: 'verified',
      result:
        state.mode === 'equilibrium'
          ? `Для покоя нужно f ≥ ${fmtNum(requiredFrictionF, 3)} (угол отвеса ${fmtNum(tiltAngleDeg, 1)}°)`
          : `a_r = ${fmtNum(aR_horiz, 3)} м/с², Φ_e = ${fmtNum(phiE, 3)} Н, Φ_k = ${fmtNum(phiK, 3)} Н`,
    },
  ];

  return {
    ok: true,
    caseMeta,
    mode: state.mode,
    weightG,
    phiEN,
    phiETau,
    phiE,
    phiK,
    phiTotalHoriz,
    aR_horiz,
    requiredReactionN,
    requiredFrictionF,
    tiltAngleDeg,
    steps,
  };
}
