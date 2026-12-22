import { degToRad, fmtNum, radToDeg, roundClean } from '@/core/math';

export type FrictionMode = 'incline' | 'tipping' | 'rolling';

export interface InclineState {
  mass: number; // кг
  alphaDeg: number; // угол наклона плоскости
  pullP: number; // Н, вдоль или под углом beta к плоскости
  betaDeg: number; // угол тяги к плоскости
  fStatic: number; // коэффициент трения покоя
  fKinetic: number; // коэффициент трения скольжения
}

export interface TippingState {
  weightG: number; // Н
  widthB: number; // м
  heightH: number; // м
  forceP: number; // Н (горизонтальная)
  armH: number; // высота приложения силы P, м
  fStatic: number;
}

export interface RollingState {
  weightG: number; // Н
  radiusR: number; // м
  deltaMm: number; // коэффициент трения качения δ, мм
  fStatic: number; // коэффициент трения скольжения
  alphaDeg: number; // уклон, град
  pullP: number; // тяговое усилие, Н
}

export interface FrictionState {
  mode: FrictionMode;
  incline: InclineState;
  tipping: TippingState;
  rolling: RollingState;
}

export interface FrictionPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: FrictionState;
}

const G_ACCEL = 9.81;

export const FRICTION_PRESETS: FrictionPreset[] = [
  {
    id: 'incline-rest',
    label: 'Наклонная плоскость 25° (покой)',
    badge: '§9.1',
    description: 'Тело 20 кг на плоскости 25° с f = 0.45 удерживается без внешней силы.',
    value: {
      mode: 'incline',
      incline: { mass: 20, alphaDeg: 25, pullP: 0, betaDeg: 0, fStatic: 0.45, fKinetic: 0.35 },
      tipping: { weightG: 500, widthB: 0.6, heightH: 1.4, forceP: 180, armH: 1.0, fStatic: 0.4 },
      rolling: { weightG: 10000, radiusR: 0.25, deltaMm: 0.05, fStatic: 0.15, alphaDeg: 0, pullP: 3 },
    },
  },
  {
    id: 'incline-slide',
    label: 'Соскальзывание (α > φ)',
    badge: '§9.2',
    description: 'Угол наклона 35° превышает угол трения φ = arctg(0.3) ≈ 16.7°.',
    value: {
      mode: 'incline',
      incline: { mass: 15, alphaDeg: 35, pullP: 0, betaDeg: 0, fStatic: 0.3, fKinetic: 0.25 },
      tipping: { weightG: 500, widthB: 0.6, heightH: 1.4, forceP: 180, armH: 1.0, fStatic: 0.4 },
      rolling: { weightG: 10000, radiusR: 0.25, deltaMm: 0.05, fStatic: 0.15, alphaDeg: 0, pullP: 3 },
    },
  },
  {
    id: 'block-tipping',
    label: 'Сдвиг vs опрокидывание',
    badge: 'Блок',
    description: 'Шкаф/блок 0.6×1.4 м под действием горизонтальной силы P на высоте h = 1.0 м.',
    value: {
      mode: 'tipping',
      incline: { mass: 20, alphaDeg: 25, pullP: 0, betaDeg: 0, fStatic: 0.45, fKinetic: 0.35 },
      tipping: { weightG: 500, widthB: 0.6, heightH: 1.4, forceP: 180, armH: 1.0, fStatic: 0.4 },
      rolling: { weightG: 10000, radiusR: 0.25, deltaMm: 0.05, fStatic: 0.15, alphaDeg: 0, pullP: 3 },
    },
  },
  {
    id: 'steel-wheel',
    label: 'Стальной каток по рельсу',
    badge: 'Качение',
    description: 'Стальное колесо R = 0.25 м, δ = 0.05 мм, вес 10 кН.',
    value: {
      mode: 'rolling',
      incline: { mass: 20, alphaDeg: 25, pullP: 0, betaDeg: 0, fStatic: 0.45, fKinetic: 0.35 },
      tipping: { weightG: 500, widthB: 0.6, heightH: 1.4, forceP: 180, armH: 1.0, fStatic: 0.4 },
      rolling: { weightG: 10000, radiusR: 0.25, deltaMm: 0.05, fStatic: 0.15, alphaDeg: 0, pullP: 3 },
    },
  },
  {
    id: 'wood-roller',
    label: 'Деревянный каток (δ = 0.8 мм)',
    badge: '§9.3',
    description: 'Деревянный каток по дереву: сравнение δ/R и коэффициента скольжения f.',
    value: {
      mode: 'rolling',
      incline: { mass: 20, alphaDeg: 25, pullP: 0, betaDeg: 0, fStatic: 0.45, fKinetic: 0.35 },
      tipping: { weightG: 500, widthB: 0.6, heightH: 1.4, forceP: 180, armH: 1.0, fStatic: 0.4 },
      rolling: { weightG: 2000, radiusR: 0.2, deltaMm: 0.8, fStatic: 0.4, alphaDeg: 0, pullP: 12 },
    },
  },
];

export interface FrictionStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export function solveInclineFriction(s: InclineState) {
  const G = roundClean(s.mass * G_ACCEL, 3);
  const aRad = degToRad(s.alphaDeg);
  const bRad = degToRad(s.betaDeg);
  const phiDeg = roundClean(radToDeg(Math.atan(s.fStatic)), 2);

  const N = roundClean(G * Math.cos(aRad) - s.pullP * Math.sin(bRad), 3);
  const tForce = roundClean(s.pullP * Math.cos(bRad) - G * Math.sin(aRad), 3);
  // трение скольжения не бывает больше трения покоя
  const fKinetic = Math.min(s.fKinetic, s.fStatic);
  const fMax = N > 0 ? roundClean(s.fStatic * N, 3) : 0;

  let status: 'liftoff' | 'rest' | 'slide-up' | 'slide-down' = 'rest';
  let fActual = 0;
  let accel = 0;
  let statusText = '';

  if (N <= 0) {
    status = 'liftoff';
    fActual = 0;
    statusText = 'Отрыв тела от плоскости (N ≤ 0).';
  } else if (Math.abs(tForce) <= fMax + 1e-6) {
    status = 'rest';
    fActual = roundClean(-tForce, 3);
    statusText = 'Тело находится в покое (равновесие с учётом трения покоя).';
  } else if (tForce > fMax) {
    status = 'slide-up';
    fActual = roundClean(-fKinetic * N, 3);
    accel = roundClean((tForce - fKinetic * N) / Math.max(s.mass, 1e-6), 3);
    statusText = `Скольжение ВВЕРХ по плоскости с ускорением a = ${fmtNum(accel, 3)} м/с².`;
  } else {
    status = 'slide-down';
    fActual = roundClean(fKinetic * N, 3);
    accel = roundClean((Math.abs(tForce) - fKinetic * N) / Math.max(s.mass, 1e-6), 3);
    statusText = `Соскальзывание ВНИЗ по плоскости с ускорением a = ${fmtNum(accel, 3)} м/с².`;
  }

  // Диапазон удержания [P_min, P_max] при данном угле beta
  const denomDown = Math.cos(bRad) - s.fStatic * Math.sin(bRad);
  const denomUp = Math.cos(bRad) + s.fStatic * Math.sin(bRad);
  const pMin =
    Math.abs(denomDown) > 1e-6
      ? roundClean(Math.max(0, (G * (Math.sin(aRad) - s.fStatic * Math.cos(aRad))) / denomDown), 2)
      : null;
  const pMax =
    Math.abs(denomUp) > 1e-6
      ? roundClean(Math.max(0, (G * (Math.sin(aRad) + s.fStatic * Math.cos(aRad))) / denomUp), 2)
      : null;

  const steps: FrictionStep[] = [
    {
      title: 'Вес, нормальная реакция N и угол трения φ',
      explanation: 'Проецируем силы на ось y, перпендикулярную наклонной плоскости.',
      formulas: [
        `G = mg = ${fmtNum(s.mass, 2)} \\cdot 9.81 = ${fmtNum(G, 2)}\\;\\text{Н}`,
        `N = G\\cos\\alpha - P\\sin\\beta = ${fmtNum(N, 2)}\\;\\text{Н}`,
        `\\varphi = \\operatorname{arctg}(f) = \\operatorname{arctg}(${fmtNum(s.fStatic, 3)}) = ${fmtNum(phiDeg, 2)}^\\circ`,
      ],
    },
    {
      title: 'Условие равновесия Кулона и диапазон удерживающей силы',
      explanation: 'Сравниваем сдвигающую составляющую T = P·cos β − G·sin α с предельной силой трения F_тр^max = f·N.',
      formulas: [
        `T = ${fmtNum(tForce, 2)}\\;\\text{Н}, \\quad F_{\\text{тр}}^{\\max} = f N = ${fmtNum(fMax, 2)}\\;\\text{Н}`,
        pMin !== null && pMax !== null
          ? `P_{\\min} = ${fmtNum(pMin, 2)}\\;\\text{Н} \\le P \\le P_{\\max} = ${fmtNum(pMax, 2)}\\;\\text{Н}`
          : '\\text{Проверьте угол } \\beta',
      ],
      result: statusText,
      status: status === 'rest' ? 'verified' : 'default',
    },
  ];

  return { G, N, phiDeg, tForce, fMax, fActual, accel, pMin, pMax, status, statusText, steps };
}

export function solveTippingFriction(s: TippingState) {
  const pSlide = roundClean(s.fStatic * s.weightG, 2);
  const pTip = s.armH > 1e-6 ? roundClean((s.weightG * s.widthB) / (2 * s.armH), 2) : 999999;
  const hCrit = s.fStatic > 1e-6 ? roundClean(s.widthB / (2 * s.fStatic), 3) : 999;
  const ecc = s.weightG > 1e-6 ? roundClean((s.forceP * s.armH) / s.weightG, 3) : 0;

  let verdict: 'rest' | 'slide' | 'tip' = 'rest';
  let verdictText = '';
  if (s.forceP <= Math.min(pSlide, pTip) + 1e-6) {
    verdict = 'rest';
    verdictText = `Блок в покое (P = ${fmtNum(s.forceP, 1)} Н ≤ min(${fmtNum(pSlide, 1)}; ${fmtNum(pTip, 1)}) Н).`;
  } else if (pSlide <= pTip) {
    verdict = 'slide';
    verdictText = `Сначала произойдёт СДВИГ (P_сдв = ${fmtNum(pSlide, 1)} Н < P_опр = ${fmtNum(pTip, 1)} Н).`;
  } else {
    verdict = 'tip';
    verdictText = `Сначала произойдёт ОПРОКИДЫВАНИЕ (P_опр = ${fmtNum(pTip, 1)} Н < P_сдв = ${fmtNum(pSlide, 1)} Н).`;
  }

  const steps: FrictionStep[] = [
    {
      title: 'Предельная сила сдвига и сила опрокидывания',
      explanation: 'Сдвиг начинается при P = f·G; опрокидывание относительно правого нижнего ребра — при P·h = G·(b/2).',
      formulas: [
        `P_{\\text{сдв}} = f G = ${fmtNum(s.fStatic, 3)} \\cdot ${fmtNum(s.weightG, 1)} = ${fmtNum(pSlide, 2)}\\;\\text{Н}`,
        `P_{\\text{опр}} = \\frac{G b}{2h} = \\frac{${fmtNum(s.weightG, 1)} \\cdot ${fmtNum(s.widthB, 2)}}{2 \\cdot ${fmtNum(s.armH, 2)}} = ${fmtNum(pTip, 2)}\\;\\text{Н}`,
        `h_{\\text{кр}} = \\frac{b}{2f} = ${fmtNum(hCrit, 3)}\\;\\text{м}, \\quad e = \\frac{Ph}{G} = ${fmtNum(ecc, 3)}\\;\\text{м}`,
      ],
      result: verdictText,
      status: verdict === 'rest' ? 'verified' : 'default',
    },
  ];

  return { pSlide, pTip, hCrit, ecc, verdict, verdictText, steps };
}

export function solveRollingFriction(s: RollingState) {
  const aRad = degToRad(s.alphaDeg);
  const deltaM = s.deltaMm / 1000;
  const N = roundClean(s.weightG * Math.cos(aRad), 2);
  const mRollMax = roundClean(deltaM * N, 3);
  const fRollRatio = s.radiusR > 1e-6 ? roundClean(deltaM / s.radiusR, 5) : 0;
  const pRoll = roundClean(fRollRatio * N + s.weightG * Math.sin(aRad), 3);
  const pSlide = roundClean(s.fStatic * N + s.weightG * Math.sin(aRad), 3);

  let modeText = '';
  let state: 'rest' | 'roll' | 'slide' = 'rest';
  if (s.pullP <= Math.min(pRoll, pSlide) + 1e-6) {
    state = 'rest';
    modeText = `Каток в покое (P = ${fmtNum(s.pullP, 2)} Н ≤ P_кач = ${fmtNum(pRoll, 2)} Н).`;
  } else if (fRollRatio < s.fStatic) {
    state = 'roll';
    modeText = `Начинается КАЧЕНИЕ без скольжения (δ/R = ${fmtNum(fRollRatio, 5)} < f = ${fmtNum(s.fStatic, 3)}).`;
  } else {
    state = 'slide';
    modeText = `Происходит СКОЛЬЖЕНИЕ (δ/R = ${fmtNum(fRollRatio, 5)} ≥ f = ${fmtNum(s.fStatic, 3)}).`;
  }

  const steps: FrictionStep[] = [
    {
      title: 'Момент трения качения и сравнение с трением скольжения',
      explanation: 'Условие начала качения: P > (δ/R)·N + G·sin α. Если δ/R < f, колесо катится раньше, чем проскальзывает.',
      formulas: [
        `N = G\\cos\\alpha = ${fmtNum(N, 2)}\\;\\text{Н}, \\quad \\delta = ${fmtNum(s.deltaMm, 3)}\\;\\text{мм} = ${fmtNum(deltaM, 6)}\\;\\text{м}`,
        `M_{\\text{кач}}^{\\max} = \\delta N = ${fmtNum(mRollMax, 3)}\\;\\text{Н}\\cdot\\text{м}`,
        `P_{\\text{кач}} = \\frac{\\delta}{R}N + G\\sin\\alpha = ${fmtNum(pRoll, 3)}\\;\\text{Н}`,
        `P_{\\text{ск}} = fN + G\\sin\\alpha = ${fmtNum(pSlide, 3)}\\;\\text{Н}`,
      ],
      result: modeText,
      status: state === 'rest' ? 'verified' : 'default',
    },
  ];

  return { N, deltaM, mRollMax, fRollRatio, pRoll, pSlide, state, modeText, steps };
}
