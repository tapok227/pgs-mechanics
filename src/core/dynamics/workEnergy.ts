import { degToRad, fmtNum, roundClean, texText } from '@/core/math';
import { DynamicsStep } from './dynamicsMainTasks';

export type WorkEnergyMode = 'work_power' | 'kinetic_energy' | 'theorem';

export type WorkItemKind = 'constant_force' | 'gravity' | 'spring' | 'moment' | 'friction';

export interface WorkItemInput {
  id: string;
  name: string;
  kind: WorkItemKind;
  // constant_force: f=P, s=s, angleDeg=alpha
  // gravity: m=mass, h=height (sign: + down, - up)
  // spring: c=stiffness, lambda0=initial elongation, lambda1=final elongation
  // moment: M=torque, dPhi=phi-phi0 (rad)
  // friction: mu=f, N=normal force, s=distance
  f: number;
  s: number;
  angleDeg: number;
  m: number;
  h: number;
  c: number;
  lambda0: number;
  lambda1: number;
  torque: number;
  dPhi: number;
  mu: number;
  normalN: number;
}

export type KineticBodyMotion = 'transl' | 'rot' | 'planar';

export interface KineticBodyInput {
  id: string;
  name: string;
  motion: KineticBodyMotion;
  m: number; // кг
  v: number; // м/с (для transl / planar)
  jc: number; // кг·м² (для rot / planar)
  omega: number; // рад/с (для rot / planar)
  rollLinked: boolean; // связь v = omega * R
  radius: number; // м
}

export interface TheoremBodyInput {
  id: string;
  name: string;
  kind: 'transl' | 'rot_linked' | 'rolling_disk' | 'rolling_ring' | 'rolling_sphere';
  m: number;
  radius: number; // R, м (для вращ. и качения)
  jCustom: number; // если > 0 для rot_linked — прямой J_z
}

export type TheoremSolveGoal = 'final_v' | 'stopping_dist' | 'verify';

export interface WorkEnergyState {
  mode: WorkEnergyMode;
  g: number;
  // work_power
  workItems: WorkItemInput[];
  workTime: number;
  powerForce: number;
  powerVel: number;
  powerAngleDeg: number;
  powerTorque: number;
  powerRpm: number;
  // kinetic_energy
  keBodies: KineticBodyInput[];
  // theorem
  theoremGoal: TheoremSolveGoal;
  thBodies: TheoremBodyInput[];
  thV0: number;
  thV1Verify: number;
  thResistForce: number;
  thWorkItems: WorkItemInput[];
}

export interface WorkItemComputed {
  item: WorkItemInput;
  work: number;
  formulaLatex: string;
  signLabel: 'положительная' | 'отрицательная' | 'нулевая';
}

export interface WorkPowerResult {
  ok: true;
  mode: 'work_power';
  rows: WorkItemComputed[];
  totalWork: number;
  posWork: number;
  negWork: number;
  avgPower: number;
  instPowerTransl: number;
  omegaFromRpm: number;
  instPowerRot: number;
  steps: DynamicsStep[];
}

export interface KineticBodyComputed {
  item: KineticBodyInput;
  tTransl: number;
  tRot: number;
  tTotal: number;
  effOmega: number;
  effV: number;
}

export interface KineticEnergyResult {
  ok: true;
  mode: 'kinetic_energy';
  rows: KineticBodyComputed[];
  totalTransl: number;
  totalRot: number;
  totalEnergy: number;
  steps: DynamicsStep[];
}

export interface TheoremResult {
  ok: true;
  mode: 'theorem';
  goal: TheoremSolveGoal;
  mEq: number; // приведённая масса системы: T = 0.5 * mEq * v^2
  bodyBreakdown: { name: string; mContrib: number; formulaLatex: string }[];
  workRows: WorkItemComputed[];
  totalWork: number;
  t0: number;
  t1: number;
  v0: number;
  v1: number;
  deltaT: number;
  balanceDiff: number;
  stopDistance: number;
  impossibleStop: boolean;
  steps: DynamicsStep[];
}

export type WorkEnergyResult =
  | WorkPowerResult
  | KineticEnergyResult
  | TheoremResult
  | { ok: false; error: string };

export interface WorkEnergyPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: WorkEnergyState;
}

export const WORK_KINDS: { id: WorkItemKind; label: string; formulaLatex: string }[] = [
  { id: 'constant_force', label: 'Постоянная сила', formulaLatex: 'A = P \\cdot s \\cdot \\cos\\alpha' },
  { id: 'gravity', label: 'Сила тяжести', formulaLatex: 'A = \\pm m g h' },
  { id: 'spring', label: 'Пружина (упругость)', formulaLatex: 'A = \\dfrac{c(\\lambda_0^2 - \\lambda^2)}{2}' },
  { id: 'moment', label: 'Вращающий момент', formulaLatex: 'A = M(\\varphi - \\varphi_0)' },
  { id: 'friction', label: 'Сила трения', formulaLatex: 'A = -f N s' },
];

const DEFAULT_WORK_ITEMS: WorkItemInput[] = [
  {
    id: 'w1',
    name: 'Тяга P',
    kind: 'constant_force',
    f: 120,
    s: 5,
    angleDeg: 30,
    m: 10,
    h: 2,
    c: 400,
    lambda0: 0.2,
    lambda1: 0,
    torque: 40,
    dPhi: 6.283,
    mu: 0.2,
    normalN: 100,
  },
  {
    id: 'w2',
    name: 'Сила тяжести (подъём)',
    kind: 'gravity',
    f: 0,
    s: 0,
    angleDeg: 0,
    m: 15,
    h: -1.5,
    c: 0,
    lambda0: 0,
    lambda1: 0,
    torque: 0,
    dPhi: 0,
    mu: 0,
    normalN: 0,
  },
  {
    id: 'w3',
    name: 'Разгрузка пружины',
    kind: 'spring',
    f: 0,
    s: 0,
    angleDeg: 0,
    m: 0,
    h: 0,
    c: 800,
    lambda0: 0.3,
    lambda1: 0.1,
    torque: 0,
    dPhi: 0,
    mu: 0,
    normalN: 0,
  },
  {
    id: 'w4',
    name: 'Трение скольжения',
    kind: 'friction',
    f: 0,
    s: 5,
    angleDeg: 0,
    m: 0,
    h: 0,
    c: 0,
    lambda0: 0,
    lambda1: 0,
    torque: 0,
    dPhi: 0,
    mu: 0.15,
    normalN: 147.15,
  },
];

const DEFAULT_KE_BODIES: KineticBodyInput[] = [
  {
    id: 'ke1',
    name: 'Каток (плоское движение)',
    motion: 'planar',
    m: 20,
    v: 4,
    jc: 1.6,
    omega: 10,
    rollLinked: true,
    radius: 0.4,
  },
  {
    id: 'ke2',
    name: 'Груз (поступательное)',
    motion: 'transl',
    m: 12,
    v: 4,
    jc: 0,
    omega: 0,
    rollLinked: false,
    radius: 0.2,
  },
  {
    id: 'ke3',
    name: 'Шкив (вращательное)',
    motion: 'rot',
    m: 10,
    v: 0,
    jc: 0.8,
    omega: 10,
    rollLinked: false,
    radius: 0.4,
  },
];

const DEFAULT_TH_BODIES: TheoremBodyInput[] = [
  { id: 'tb1', name: 'Опускающийся груз', kind: 'transl', m: 12, radius: 0, jCustom: 0 },
  { id: 'tb2', name: 'Барабан-диск', kind: 'rot_linked', m: 8, radius: 0.4, jCustom: 0 },
];

const DEFAULT_TH_WORKS: WorkItemInput[] = [
  {
    id: 'tw1',
    name: 'Спуск груза (h = 2 м)',
    kind: 'gravity',
    f: 0,
    s: 0,
    angleDeg: 0,
    m: 12,
    h: 2,
    c: 0,
    lambda0: 0,
    lambda1: 0,
    torque: 0,
    dPhi: 0,
    mu: 0,
    normalN: 0,
  },
  {
    id: 'tw2',
    name: 'Момент трения в подшипниках',
    kind: 'moment',
    f: 0,
    s: 0,
    angleDeg: 0,
    m: 0,
    h: 0,
    c: 0,
    lambda0: 0,
    lambda1: 0,
    torque: -6,
    dPhi: 5,
    mu: 0,
    normalN: 0,
  },
];

const BASE_STATE: WorkEnergyState = {
  mode: 'work_power',
  g: 9.81,
  workItems: DEFAULT_WORK_ITEMS,
  workTime: 4,
  powerForce: 250,
  powerVel: 3.5,
  powerAngleDeg: 0,
  powerTorque: 120,
  powerRpm: 300,
  keBodies: DEFAULT_KE_BODIES,
  theoremGoal: 'final_v',
  thBodies: DEFAULT_TH_BODIES,
  thV0: 0,
  thV1Verify: 5,
  thResistForce: 80,
  thWorkItems: DEFAULT_TH_WORKS,
};

export const WORK_ENERGY_PRESETS: WorkEnergyPreset[] = [
  {
    id: 'work-all',
    label: 'Сборная работа сил и мощность',
    badge: '§7.1',
    description: 'Сила тяги, подъём груза, разгрузка пружины и трение скольжения.',
    value: { ...BASE_STATE, mode: 'work_power' },
  },
  {
    id: 'ke-system',
    label: 'Кинетическая энергия системы',
    badge: '§7.2',
    description: 'Каток (плоское), груз (поступательное) и шкив (вращательное).',
    value: { ...BASE_STATE, mode: 'kinetic_energy' },
  },
  {
    id: 'th-drum-load',
    label: 'Груз + барабан (найти v₁)',
    badge: 'T − T₀ = ΣA',
    description: 'Теорема об изменении кинетической энергии для падающего груза с барабаном.',
    value: { ...BASE_STATE, mode: 'theorem', theoremGoal: 'final_v' },
  },
  {
    id: 'th-brake',
    label: 'Тормозной путь катка',
    badge: 'Торможение',
    description: 'Определение пути до полной остановки по теореме об изменении T.',
    value: {
      ...BASE_STATE,
      mode: 'theorem',
      theoremGoal: 'stopping_dist',
      thBodies: [{ id: 'rc1', name: 'Сплошной каток (диск)', kind: 'rolling_disk', m: 40, radius: 0.5, jCustom: 0 }],
      thV0: 6,
      thResistForce: 150,
    },
  },
];

function computeSingleWork(item: WorkItemInput, g: number): WorkItemComputed {
  let work = 0;
  let formulaLatex = '';
  switch (item.kind) {
    case 'constant_force': {
      const cosA = Math.cos(degToRad(item.angleDeg));
      work = item.f * item.s * cosA;
      formulaLatex = `A = ${fmtNum(item.f, 2)}\\cdot ${fmtNum(item.s, 2)}\\cdot\\cos(${fmtNum(item.angleDeg, 1)}^\\circ) = ${fmtNum(work, 3)}\\text{ Дж}`;
      break;
    }
    case 'gravity': {
      work = item.m * g * item.h;
      const signStr = item.h >= 0 ? '+' : '';
      formulaLatex = `A = mgh = ${fmtNum(item.m, 2)}\\cdot ${fmtNum(g, 2)}\\cdot (${signStr}${fmtNum(item.h, 3)}) = ${fmtNum(work, 3)}\\text{ Дж}`;
      break;
    }
    case 'spring': {
      work = 0.5 * item.c * (item.lambda0 * item.lambda0 - item.lambda1 * item.lambda1);
      formulaLatex = `A = \\frac{${fmtNum(item.c, 1)}(${fmtNum(item.lambda0, 3)}^2 - ${fmtNum(item.lambda1, 3)}^2)}{2} = ${fmtNum(work, 3)}\\text{ Дж}`;
      break;
    }
    case 'moment': {
      work = item.torque * item.dPhi;
      formulaLatex = `A = M\\cdot\\Delta\\varphi = ${fmtNum(item.torque, 2)}\\cdot ${fmtNum(item.dPhi, 3)} = ${fmtNum(work, 3)}\\text{ Дж}`;
      break;
    }
    case 'friction': {
      work = -Math.abs(item.mu * item.normalN * item.s);
      formulaLatex = `A = -fNs = -${fmtNum(item.mu, 3)}\\cdot ${fmtNum(item.normalN, 2)}\\cdot ${fmtNum(item.s, 2)} = ${fmtNum(work, 3)}\\text{ Дж}`;
      break;
    }
  }
  const clean = roundClean(work, 3);
  const signLabel =
    Math.abs(clean) < 1e-9 ? 'нулевая' : clean > 0 ? 'положительная' : 'отрицательная';
  return { item, work: clean, formulaLatex, signLabel };
}

export function solveWorkEnergy(state: WorkEnergyState): WorkEnergyResult {
  const g = state.g > 0 ? state.g : 9.81;

  if (state.mode === 'work_power') {
    if (state.workItems.length === 0) {
      return { ok: false, error: 'Добавьте хотя бы одну силу/источник работы.' };
    }
    const rows = state.workItems.map((it) => computeSingleWork(it, g));
    let totalWork = 0;
    let posWork = 0;
    let negWork = 0;
    for (const r of rows) {
      totalWork += r.work;
      if (r.work > 0) posWork += r.work;
      if (r.work < 0) negWork += r.work;
    }
    const t = Math.max(state.workTime, 1e-9);
    const avgPower = totalWork / t;
    const instPowerTransl = state.powerForce * state.powerVel * Math.cos(degToRad(state.powerAngleDeg));
    const omegaFromRpm = (Math.PI * state.powerRpm) / 30;
    const instPowerRot = state.powerTorque * omegaFromRpm;

    const steps: DynamicsStep[] = [
      {
        title: 'Работы отдельных сил и моментов',
        explanation:
          'Положительную работу совершают движущие силы (угол с перемещением острый), отрицательную — силы сопротивления и трения.',
        formulas: rows.map((r) => `\\text{${r.item.name}:}\\quad ${r.formulaLatex}`),
        result: `ΣA = ${fmtNum(totalWork, 3)} Дж (A₊ = ${fmtNum(posWork, 2)} Дж, A₋ = ${fmtNum(negWork, 2)} Дж)`,
      },
      {
        title: 'Средняя мощность за время Δt',
        explanation:
          'Средняя мощность равна отношению полной работы к промежутку времени, за который она совершена.',
        formulas: [
          `N_{\\text{ср}} = \\frac{\\sum A}{\\Delta t} = \\frac{${fmtNum(totalWork, 3)}}{${fmtNum(t, 2)}} = ${fmtNum(avgPower, 2)}\\text{ Вт} = ${fmtNum(avgPower / 1000, 4)}\\text{ кВт}`,
        ],
      },
      {
        title: 'Мгновенная мощность (поступательное и вращательное движение)',
        explanation:
          'В поступательном движении мощность равна скалярному произведению силы на скорость, во вращательном — произведению момента на угловую скорость.',
        formulas: [
          `N_{\\text{пост}} = P v \\cos\\alpha = ${fmtNum(state.powerForce, 1)}\\cdot ${fmtNum(state.powerVel, 2)}\\cdot\\cos(${fmtNum(state.powerAngleDeg, 1)}^\\circ) = ${fmtNum(instPowerTransl, 2)}\\text{ Вт}`,
          `\\omega = \\frac{\\pi n}{30} = \\frac{\\pi\\cdot ${fmtNum(state.powerRpm, 1)}}{30} = ${fmtNum(omegaFromRpm, 3)}\\text{ рад/с}`,
          `N_{\\text{вр}} = M \\omega = ${fmtNum(state.powerTorque, 2)}\\cdot ${fmtNum(omegaFromRpm, 3)} = ${fmtNum(instPowerRot, 2)}\\text{ Вт} = ${fmtNum(instPowerRot / 1000, 3)}\\text{ кВт}`,
        ],
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'work_power',
      rows,
      totalWork: roundClean(totalWork),
      posWork: roundClean(posWork),
      negWork: roundClean(negWork),
      avgPower: roundClean(avgPower, 2),
      instPowerTransl: roundClean(instPowerTransl, 2),
      omegaFromRpm: roundClean(omegaFromRpm, 3),
      instPowerRot: roundClean(instPowerRot, 2),
      steps,
    };
  }

  if (state.mode === 'kinetic_energy') {
    if (state.keBodies.length === 0) {
      return { ok: false, error: 'Добавьте хотя бы одно тело в систему.' };
    }
    let totalTransl = 0;
    let totalRot = 0;
    const rows: KineticBodyComputed[] = [];

    for (const b of state.keBodies) {
      const effV = b.v;
      let effOmega = b.omega;
      if (b.motion === 'planar' && b.rollLinked && b.radius > 0) {
        effOmega = effV / b.radius;
      }
      const tTransl = b.motion === 'rot' ? 0 : 0.5 * b.m * effV * effV;
      const tRot = b.motion === 'transl' ? 0 : 0.5 * b.jc * effOmega * effOmega;
      totalTransl += tTransl;
      totalRot += tRot;
      rows.push({
        item: b,
        tTransl: roundClean(tTransl),
        tRot: roundClean(tRot),
        tTotal: roundClean(tTransl + tRot),
        effOmega: roundClean(effOmega),
        effV: roundClean(effV),
      });
    }

    const totalEnergy = totalTransl + totalRot;
    const steps: DynamicsStep[] = [
      {
        title: 'Кинетическая энергия каждого тела системы',
        explanation:
          'Кинетическая энергия механической системы равна сумме кинетических энергий всех её тел (теорема Кёнига для плоского движения).',
        formulas: rows.map((r) => {
          if (r.item.motion === 'transl') {
            return `T_{${texText(r.item.name)}} = \\frac{mv^2}{2} = \\frac{${fmtNum(r.item.m, 2)}\\cdot ${fmtNum(r.effV, 2)}^2}{2} = ${fmtNum(r.tTotal, 3)}\\text{ Дж}`;
          }
          if (r.item.motion === 'rot') {
            return `T_{${texText(r.item.name)}} = \\frac{J_z\\omega^2}{2} = \\frac{${fmtNum(r.item.jc, 3)}\\cdot ${fmtNum(r.effOmega, 2)}^2}{2} = ${fmtNum(r.tTotal, 3)}\\text{ Дж}`;
          }
          return `T_{${texText(r.item.name)}} = \\frac{mv_C^2}{2} + \\frac{J_C\\omega^2}{2} = ${fmtNum(r.tTransl, 3)} + ${fmtNum(r.tRot, 3)} = ${fmtNum(r.tTotal, 3)}\\text{ Дж}`;
        }),
        result: `Суммарная кинетическая энергия системы T = ${fmtNum(totalEnergy, 3)} Дж`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'kinetic_energy',
      rows,
      totalTransl: roundClean(totalTransl),
      totalRot: roundClean(totalRot),
      totalEnergy: roundClean(totalEnergy),
      steps,
    };
  }

  // Theorem mode: T - T0 = sum A
  if (state.thBodies.length === 0) {
    return { ok: false, error: 'Добавьте хотя бы одно тело в механическую систему.' };
  }

  let mEq = 0;
  const bodyBreakdown: { name: string; mContrib: number; formulaLatex: string }[] = [];

  for (const b of state.thBodies) {
    if (b.m <= 0 && b.jCustom <= 0) {
      return { ok: false, error: `Укажите массу или момент инерции для «${b.name}».` };
    }
    let mContrib = 0;
    let formulaLatex = '';
    if (b.kind === 'transl') {
      mContrib = b.m;
      formulaLatex = `T = \\frac{1}{2}\\cdot ${fmtNum(b.m, 2)}\\,v^2`;
    } else if (b.kind === 'rot_linked') {
      const r = b.radius;
      if (b.jCustom > 0 && r > 0) {
        mContrib = b.jCustom / (r * r);
        formulaLatex = `T = \\frac{J_z\\omega^2}{2} = \\frac{1}{2}\\cdot \\frac{${fmtNum(b.jCustom, 3)}}{${fmtNum(r, 2)}^2}\\,v^2 = \\frac{1}{2}\\cdot ${fmtNum(mContrib, 3)}\\,v^2`;
      } else {
        // Однородный диск J = mR²/2 → J/R² = m/2
        mContrib = 0.5 * b.m;
        formulaLatex = `T = \\frac{1}{2}\\left(\\frac{mR^2}{2}\\right)\\left(\\frac{v}{R}\\right)^2 = \\frac{1}{2}\\cdot ${fmtNum(mContrib, 3)}\\,v^2`;
      }
    } else if (b.kind === 'rolling_disk') {
      mContrib = 1.5 * b.m;
      formulaLatex = `T = \\frac{mv^2}{2} + \\frac{mR^2}{4}\\frac{v^2}{R^2} = \\frac{3}{4}mv^2 = \\frac{1}{2}\\cdot ${fmtNum(mContrib, 3)}\\,v^2`;
    } else if (b.kind === 'rolling_ring') {
      mContrib = 2 * b.m;
      formulaLatex = `T = \\frac{mv^2}{2} + \\frac{mR^2}{2}\\frac{v^2}{R^2} = mv^2 = \\frac{1}{2}\\cdot ${fmtNum(mContrib, 3)}\\,v^2`;
    } else {
      // rolling_sphere: 1 + 2/5 = 7/5
      mContrib = 1.4 * b.m;
      formulaLatex = `T = \\frac{mv^2}{2} + \\frac{2}{5}\\frac{mR^2}{2}\\frac{v^2}{R^2} = \\frac{7}{10}mv^2 = \\frac{1}{2}\\cdot ${fmtNum(mContrib, 3)}\\,v^2`;
    }
    mEq += mContrib;
    bodyBreakdown.push({ name: b.name, mContrib: roundClean(mContrib, 3), formulaLatex });
  }

  const workRows = state.thWorkItems.map((w) => computeSingleWork(w, g));
  const totalWork = workRows.reduce((acc, r) => acc + r.work, 0);
  const t0 = 0.5 * mEq * state.thV0 * state.thV0;

  let v1 = state.thV0;
  let t1 = t0;
  let balanceDiff = 0;
  let stopDistance = 0;
  let impossibleStop = false;

  const steps: DynamicsStep[] = [
    {
      title: 'Приведённая кинетическая энергия системы T(v)',
      explanation:
        'Выражаем скорости и угловые скорости всех тел через характерную линейную скорость v системы.',
      formulas: [
        ...bodyBreakdown.map((b) => `\\text{${b.name}:}\\quad ${b.formulaLatex}`),
        `T(v) = \\frac{m_{\\text{экв}} v^2}{2}, \\quad m_{\\text{экв}} = ${fmtNum(mEq, 3)}\\text{ кг}`,
        `T_0 = \\frac{${fmtNum(mEq, 3)}\\cdot ${fmtNum(state.thV0, 2)}^2}{2} = ${fmtNum(t0, 3)}\\text{ Дж}`,
      ],
    },
  ];

  if (state.theoremGoal === 'final_v') {
    const t1Raw = t0 + totalWork;
    if (t1Raw < 0) {
      impossibleStop = true;
      t1 = 0;
      v1 = 0;
    } else {
      t1 = t1Raw;
      v1 = Math.sqrt((2 * t1) / mEq);
    }
    balanceDiff = t1 - t0 - totalWork;
    steps.push({
      title: 'Сумма работ внешних и внутренних сил',
      explanation: 'Складываем работы всех сил, моментов и пружин на заданном перемещении.',
      formulas: [
        ...workRows.map((r) => `\\text{${r.item.name}:}\\quad ${r.formulaLatex}`),
        `\\sum A = ${fmtNum(totalWork, 3)}\\text{ Дж}`,
      ],
    });
    steps.push({
      title: 'Решение уравнения T₁ − T₀ = ΣA относительно скорости v₁',
      explanation: impossibleStop
        ? 'Отрицательная работа превышает начальную кинетическую энергию: система остановится раньше конца заданного перемещения.'
        : 'Конечная кинетическая энергия равна сумме начальной энергии и полной работы всех сил.',
      formulas: impossibleStop
        ? [`T_0 + \\sum A = ${fmtNum(t1Raw, 3)} < 0 \\implies \\text{остановка до конца пути}`]
        : [
            `T_1 = T_0 + \\sum A = ${fmtNum(t0, 3)} + (${fmtNum(totalWork, 3)}) = ${fmtNum(t1, 3)}\\text{ Дж}`,
            `v_1 = \\sqrt{\\frac{2T_1}{m_{\\text{экв}}}} = \\sqrt{\\frac{2\\cdot ${fmtNum(t1, 3)}}{${fmtNum(mEq, 3)}}} = ${fmtNum(v1, 3)}\\text{ м/с}`,
          ],
      result: impossibleStop
        ? 'Система остановится раньше конца пути (T₀ + ΣA < 0)'
        : `Конечная скорость v₁ = ${fmtNum(v1, 3)} м/с`,
      status: impossibleStop ? 'default' : 'verified',
    });
  } else if (state.theoremGoal === 'stopping_dist') {
    const fRes = Math.abs(state.thResistForce);
    if (fRes <= 0) {
      return { ok: false, error: 'Сила сопротивления F_сопр должна быть положительной.' };
    }
    stopDistance = t0 / fRes;
    t1 = 0;
    v1 = 0;
    steps.push({
      title: 'Определение тормозного пути до полной остановки (T₁ = 0)',
      explanation:
        'Из теоремы об изменении кинетической энергии: 0 − T₀ = −F_сопр · s_торм.',
      formulas: [
        `T_1 - T_0 = -F_{\\text{сопр}} \\cdot s_{\\text{торм}}`,
        `s_{\\text{торм}} = \\frac{T_0}{F_{\\text{сопр}}} = \\frac{${fmtNum(t0, 3)}}{${fmtNum(fRes, 2)}} = ${fmtNum(stopDistance, 3)}\\text{ м}`,
      ],
      result: `Тормозной путь s_торм = ${fmtNum(stopDistance, 3)} м`,
      status: 'verified',
    });
  } else {
    t1 = 0.5 * mEq * state.thV1Verify * state.thV1Verify;
    v1 = state.thV1Verify;
    balanceDiff = t1 - t0 - totalWork;
    const isBalanced = Math.abs(balanceDiff) < 0.05;
    steps.push({
      title: 'Проверка энергетического баланса T₁ − T₀ = ΣA',
      explanation: 'Сопоставляем изменение кинетической энергии ΔT с алгебраической суммой работ всех сил.',
      formulas: [
        `T_1 = \\frac{${fmtNum(mEq, 3)}\\cdot ${fmtNum(v1, 2)}^2}{2} = ${fmtNum(t1, 3)}\\text{ Дж}`,
        `\\Delta T = T_1 - T_0 = ${fmtNum(t1 - t0, 3)}\\text{ Дж}, \\quad \\sum A = ${fmtNum(totalWork, 3)}\\text{ Дж}`,
        `\\Delta T - \\sum A = ${fmtNum(balanceDiff, 3)}\\text{ Дж}`,
      ],
      result: isBalanced
        ? 'Баланс сходится: T₁ − T₀ = ΣA'
        : `Невязка энергетического баланса: ${fmtNum(balanceDiff, 3)} Дж`,
      status: isBalanced ? 'verified' : 'default',
    });
  }

  return {
    ok: true,
    mode: 'theorem',
    goal: state.theoremGoal,
    mEq: roundClean(mEq, 3),
    bodyBreakdown,
    workRows,
    totalWork: roundClean(totalWork),
    t0: roundClean(t0),
    t1: roundClean(t1),
    v0: roundClean(state.thV0),
    v1: roundClean(v1),
    deltaT: roundClean(t1 - t0),
    balanceDiff: roundClean(balanceDiff),
    stopDistance: roundClean(stopDistance),
    impossibleStop,
    steps,
  };
}
