import {
  Vec3,
  add,
  angleDeg,
  cross,
  degToRad,
  fmtNum,
  fmtVec3,
  norm,
  roundClean,
  scale,
} from '@/core/math';

export interface CompoundMotionState {
  mode: 'planar' | 'spatial3d';
  planar: {
    mx: number;
    my: number;
    omegaE: number;
    epsilonE: number;
    vrMag: number;
    vrAngleDeg: number;
    arTau: number;
    rhoR: number;
    arNormalSide: 1 | -1;
    ve0x: number;
    ve0y: number;
    ae0x: number;
    ae0y: number;
  };
  spatial: {
    omegaE: Vec3;
    vr: Vec3;
    ve: Vec3;
    ar: Vec3;
    ae: Vec3;
  };
}

export interface CompoundStep {
  title: string;
  explanation: string;
  formulas: string[];
  result?: string;
  status?: 'default' | 'verified';
}

export interface CompoundMotionResult {
  mode: 'planar' | 'spatial3d';
  omegaE: Vec3;
  vr: Vec3;
  ve: Vec3;
  va: Vec3;
  ar: Vec3;
  arTauVec: Vec3;
  arNVec: Vec3;
  ae: Vec3;
  aeTauVec: Vec3;
  aeNVec: Vec3;
  ak: Vec3;
  aa: Vec3;
  vrMag: number;
  veMag: number;
  vaMag: number;
  arMag: number;
  aeMag: number;
  akMag: number;
  aaMag: number;
  alphaDeg: number;
  sinAlpha: number;
  akFormulaCheckDiff: number;
  zeroCoriolisReasons: string[];
  steps: CompoundStep[];
}

export interface CompoundPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: CompoundMotionState;
}

const BASE_PLANAR: CompoundMotionState['planar'] = {
  mx: 1.5,
  my: 0,
  omegaE: 2,
  epsilonE: 1,
  vrMag: 3,
  vrAngleDeg: 0,
  arTau: 2,
  rhoR: 0,
  arNormalSide: 1,
  ve0x: 0,
  ve0y: 0,
  ae0x: 0,
  ae0y: 0,
};

const BASE_SPATIAL: CompoundMotionState['spatial'] = {
  omegaE: { x: 0, y: 0, z: 4 },
  vr: { x: 2, y: 0, z: 3.464 },
  ve: { x: 0, y: 6, z: 0 },
  ar: { x: 0.5, y: 0, z: 0.866 },
  ae: { x: -24, y: 2, z: 0 },
};

export const COMPOUND_MOTION_PRESETS: CompoundPreset[] = [
  {
    id: 'slider-on-rod',
    label: 'Ползун на стержне',
    badge: 'Жуковский',
    description: 'Точка движется вдоль вращающегося стержня: v_r = 3 м/с, ω_e = 2 рад/с, a_k = 12 м/с² (поворот на 90°).',
    value: { mode: 'planar', planar: { ...BASE_PLANAR }, spatial: structuredClone(BASE_SPATIAL) },
  },
  {
    id: 'disk-groove',
    label: 'Круговая канавка',
    badge: 'Канавка',
    description: 'Точка движется по круговой канавке радиуса ρ_r = 0,8 м на вращающемся диске (ω_e = −3 рад/с).',
    value: {
      mode: 'planar',
      planar: {
        ...BASE_PLANAR,
        mx: 0,
        my: 0.8,
        omegaE: -3,
        epsilonE: 2,
        vrMag: 2,
        vrAngleDeg: 180,
        arTau: 1,
        rhoR: 0.8,
        arNormalSide: 1,
      },
      spatial: structuredClone(BASE_SPATIAL),
    },
  },
  {
    id: 'cone-3d',
    label: 'Пространств. (α = 30°)',
    badge: '3D · α=30°',
    description: 'Наклонный вектор относительной скорости v_r под углом α = 30° к оси вращения ω_e.',
    value: {
      mode: 'spatial3d',
      planar: { ...BASE_PLANAR },
      spatial: structuredClone(BASE_SPATIAL),
    },
  },
  {
    id: 'zero-coriolis',
    label: 'Нулевое a_k (v_r ∥ ω_e)',
    badge: 'a_k = 0',
    description: 'Вектор относительной скорости v_r параллелен оси вращения ω_e: sin α = 0, кориолисово ускорение равно нулю.',
    value: {
      mode: 'spatial3d',
      planar: { ...BASE_PLANAR },
      spatial: {
        omegaE: { x: 0, y: 0, z: 5 },
        vr: { x: 0, y: 0, z: 3 },
        ve: { x: 4, y: 0, z: 0 },
        ar: { x: 0, y: 0, z: 1 },
        ae: { x: 0, y: -20, z: 0 },
      },
    },
  },
];

function cleanVec(v: Vec3): Vec3 {
  return { x: roundClean(v.x, 4), y: roundClean(v.y, 4), z: roundClean(v.z, 4) };
}

export function solveCompoundMotion(state: CompoundMotionState): CompoundMotionResult {
  if (state.mode === 'planar') {
    const p = state.planar;
    const r: Vec3 = { x: p.mx, y: p.my, z: 0 };
    const omegaE: Vec3 = { x: 0, y: 0, z: p.omegaE };
    const epsE: Vec3 = { x: 0, y: 0, z: p.epsilonE };

    const bRad = degToRad(p.vrAngleDeg);
    const ex = Math.cos(bRad);
    const ey = Math.sin(bRad);
    const vr: Vec3 = { x: p.vrMag * ex, y: p.vrMag * ey, z: 0 };
    const veRot = cross(omegaE, r);
    const ve: Vec3 = { x: p.ve0x + veRot.x, y: p.ve0y + veRot.y, z: 0 };
    const va = add(vr, ve);

    const aeTauVec = cross(epsE, r);
    const aeNVec: Vec3 = { x: -p.omegaE * p.omegaE * p.mx, y: -p.omegaE * p.omegaE * p.my, z: 0 };
    const ae: Vec3 = {
      x: p.ae0x + aeTauVec.x + aeNVec.x,
      y: p.ae0y + aeTauVec.y + aeNVec.y,
      z: 0,
    };

    const arTauVec: Vec3 = { x: p.arTau * ex, y: p.arTau * ey, z: 0 };
    const arNMag = p.rhoR > 1e-9 ? (p.vrMag * p.vrMag) / p.rhoR : 0;
    const arNVec: Vec3 = {
      x: -ey * p.arNormalSide * arNMag,
      y: ex * p.arNormalSide * arNMag,
      z: 0,
    };
    const ar = add(arTauVec, arNVec);

    // Правило Жуковского: 2 * (ω_e × v_r)
    const ak = scale(cross(omegaE, vr), 2);
    const aa = add(add(ar, ae), ak);

    const vrMag = roundClean(norm(vr), 4);
    const veMag = roundClean(norm(ve), 4);
    const vaMag = roundClean(norm(va), 4);
    const arMag = roundClean(norm(ar), 4);
    const aeMag = roundClean(norm(ae), 4);
    const akMag = roundClean(norm(ak), 4);
    const aaMag = roundClean(norm(aa), 4);

    const alphaDeg = vrMag > 1e-9 && Math.abs(p.omegaE) > 1e-9 ? 90 : 0;
    const sinAlpha = vrMag > 1e-9 && Math.abs(p.omegaE) > 1e-9 ? 1 : 0;
    const akFormula = 2 * Math.abs(p.omegaE) * vrMag * sinAlpha;
    const akFormulaCheckDiff = roundClean(Math.abs(akMag - akFormula), 5);

    const zeroCoriolisReasons: string[] = [];
    if (Math.abs(p.omegaE) < 1e-9) zeroCoriolisReasons.push('ω_e = 0 (переносное движение поступательное)');
    if (vrMag < 1e-9) zeroCoriolisReasons.push('v_r = 0 (относительная скорость в данный момент равна нулю)');

    const steps: CompoundStep[] = [
      {
        title: 'Теорема сложения скоростей (v_a = v_r + v_e)',
        explanation: 'Переносная скорость точки на вращающемся теле вычисляется как v_e = v_{e0} + ω_e × r.',
        formulas: [
          `\\bar{v}_r = (${fmtNum(vr.x, 3)};\\; ${fmtNum(vr.y, 3)})\\;\\text{м/с}, \\quad v_r = ${fmtNum(vrMag, 3)}\\;\\text{м/с}`,
          `\\bar{v}_e = (${fmtNum(ve.x, 3)};\\; ${fmtNum(ve.y, 3)})\\;\\text{м/с}, \\quad v_e = ${fmtNum(veMag, 3)}\\;\\text{м/с}`,
          `\\bar{v}_a = \\bar{v}_r + \\bar{v}_e = (${fmtNum(va.x, 3)};\\; ${fmtNum(va.y, 3)})\\;\\text{м/с}, \\quad v_a = ${fmtNum(vaMag, 3)}\\;\\text{м/с}`,
        ],
      },
      {
        title: 'Ускорение Кориолиса по правилу Жуковского',
        explanation:
          'В плоской задаче вектор v_r перпендикулярен оси вращения ω_e (α = 90°). Вектор a_k получается поворотом v_r на 90° в сторону вращения ω_e.',
        formulas: [
          `a_k = 2|\\omega_e| v_r \\sin 90^\\circ = 2 \\cdot ${fmtNum(Math.abs(p.omegaE), 2)} \\cdot ${fmtNum(vrMag, 2)} = ${fmtNum(akMag, 3)}\\;\\text{м/с}^2`,
          `\\bar{a}_k = 2(\\bar{\\omega}_e \\times \\bar{v}_r) = (${fmtNum(ak.x, 3)};\\; ${fmtNum(ak.y, 3)})\\;\\text{м/с}^2`,
        ],
        result:
          zeroCoriolisReasons.length > 0
            ? `a_k = 0: ${zeroCoriolisReasons.join('; ')}.`
            : `Поворот v_r на 90° ${p.omegaE > 0 ? 'против часовой' : 'по часовой'} стрелке.`,
      },
      {
        title: 'Относительное, переносное и абсолютное ускорения',
        explanation: 'По теореме Кориолиса: a_a = a_r + a_e + a_k.',
        formulas: [
          `\\bar{a}_r = \\bar{a}_r^\\tau + \\bar{a}_r^n = (${fmtNum(ar.x, 3)};\\; ${fmtNum(ar.y, 3)})\\;\\text{м/с}^2, \\quad a_r = ${fmtNum(arMag, 3)}\\;\\text{м/с}^2`,
          `\\bar{a}_e = \\bar{a}_{e0} + \\bar{a}_e^\\tau + \\bar{a}_e^n = (${fmtNum(ae.x, 3)};\\; ${fmtNum(ae.y, 3)})\\;\\text{м/с}^2, \\quad a_e = ${fmtNum(aeMag, 3)}\\;\\text{м/с}^2`,
          `\\bar{a}_a = \\bar{a}_r + \\bar{a}_e + \\bar{a}_k = (${fmtNum(aa.x, 3)};\\; ${fmtNum(aa.y, 3)})\\;\\text{м/с}^2, \\quad a_a = ${fmtNum(aaMag, 3)}\\;\\text{м/с}^2`,
        ],
        result: `Проверка |a_k − 2ω_e·v_r·sin α| = ${fmtNum(akFormulaCheckDiff, 5)} м/с².`,
        status: 'verified',
      },
    ];

    return {
      mode: 'planar',
      omegaE: cleanVec(omegaE),
      vr: cleanVec(vr),
      ve: cleanVec(ve),
      va: cleanVec(va),
      ar: cleanVec(ar),
      arTauVec: cleanVec(arTauVec),
      arNVec: cleanVec(arNVec),
      ae: cleanVec(ae),
      aeTauVec: cleanVec(aeTauVec),
      aeNVec: cleanVec(aeNVec),
      ak: cleanVec(ak),
      aa: cleanVec(aa),
      vrMag,
      veMag,
      vaMag,
      arMag,
      aeMag,
      akMag,
      aaMag,
      alphaDeg,
      sinAlpha,
      akFormulaCheckDiff,
      zeroCoriolisReasons,
      steps,
    };
  }

  // Пространственный 3D режим
  const s = state.spatial;
  const va = add(s.vr, s.ve);
  const ak = scale(cross(s.omegaE, s.vr), 2);
  const aa = add(add(s.ar, s.ae), ak);

  const wMag = norm(s.omegaE);
  const vrMag = roundClean(norm(s.vr), 4);
  const veMag = roundClean(norm(s.ve), 4);
  const vaMag = roundClean(norm(va), 4);
  const arMag = roundClean(norm(s.ar), 4);
  const aeMag = roundClean(norm(s.ae), 4);
  const akMag = roundClean(norm(ak), 4);
  const aaMag = roundClean(norm(aa), 4);

  const alphaDeg = wMag > 1e-9 && vrMag > 1e-9 ? angleDeg(s.omegaE, s.vr) : 0;
  const sinAlpha = roundClean(Math.sin(degToRad(alphaDeg)), 4);
  const akFormula = 2 * wMag * norm(s.vr) * Math.sin(degToRad(alphaDeg));
  const akFormulaCheckDiff = roundClean(Math.abs(norm(ak) - akFormula), 4);

  const zeroCoriolisReasons: string[] = [];
  if (wMag < 1e-9) zeroCoriolisReasons.push('ω_e = 0 (переносное движение поступательное)');
  if (vrMag < 1e-9) zeroCoriolisReasons.push('v_r = 0 (относительная скорость равна нулю)');
  if (wMag >= 1e-9 && vrMag >= 1e-9 && Math.abs(Math.sin(degToRad(alphaDeg))) < 1e-5) {
    zeroCoriolisReasons.push(`v_r ∥ ω_e (угол α = ${fmtNum(alphaDeg, 1)}°, sin α = 0)`);
  }

  const steps: CompoundStep[] = [
    {
      title: 'Абсолютная скорость точки в 3D',
      explanation: 'Складываем векторы относительной и переносной скоростей покомпонентно.',
      formulas: [
        `\\bar{v}_a = \\bar{v}_r + \\bar{v}_e = ${fmtVec3(s.vr, 2)} + ${fmtVec3(s.ve, 2)} = ${fmtVec3(va, 3)}\\;\\text{м/с}`,
        `v_a = |\\bar{v}_a| = ${fmtNum(vaMag, 3)}\\;\\text{м/с}`,
      ],
    },
    {
      title: 'Векторное произведение Кориолиса 2(ω_e × v_r)',
      explanation: 'Вектор a_k перпендикулярен плоскости, образованной векторами ω_e и v_r.',
      formulas: [
        `\\bar{a}_k = 2\\big(${fmtVec3(s.omegaE, 2)} \\times ${fmtVec3(s.vr, 2)}\\big) = ${fmtVec3(ak, 3)}\\;\\text{м/с}^2`,
        `a_k = 2|\\bar{\\omega}_e|\\cdot|\\bar{v}_r|\\sin(${fmtNum(alphaDeg, 1)}^\\circ) = ${fmtNum(akMag, 3)}\\;\\text{м/с}^2`,
      ],
      result:
        zeroCoriolisReasons.length > 0
          ? `a_k = 0: ${zeroCoriolisReasons.join('; ')}.`
          : `Угол между ω_e и v_r: α = ${fmtNum(alphaDeg, 2)}°.`,
    },
    {
      title: 'Абсолютное ускорение точки',
      explanation: 'Суммируем относительное, переносное и кориолисово ускорения.',
      formulas: [
        `\\bar{a}_a = \\bar{a}_r + \\bar{a}_e + \\bar{a}_k = ${fmtVec3(aa, 3)}\\;\\text{м/с}^2`,
        `a_a = |\\bar{a}_a| = ${fmtNum(aaMag, 3)}\\;\\text{м/с}^2`,
      ],
      result: `Проверка |a_k − 2ω_e·v_r·sin α| = ${fmtNum(akFormulaCheckDiff, 4)} м/с².`,
      status: akFormulaCheckDiff < 1e-2 ? 'verified' : 'default',
    },
  ];

  return {
    mode: 'spatial3d',
    omegaE: cleanVec(s.omegaE),
    vr: cleanVec(s.vr),
    ve: cleanVec(s.ve),
    va: cleanVec(va),
    ar: cleanVec(s.ar),
    arTauVec: { x: 0, y: 0, z: 0 },
    arNVec: { x: 0, y: 0, z: 0 },
    ae: cleanVec(s.ae),
    aeTauVec: { x: 0, y: 0, z: 0 },
    aeNVec: { x: 0, y: 0, z: 0 },
    ak: cleanVec(ak),
    aa: cleanVec(aa),
    vrMag,
    veMag,
    vaMag,
    arMag,
    aeMag,
    akMag,
    aaMag,
    alphaDeg,
    sinAlpha,
    akFormulaCheckDiff,
    zeroCoriolisReasons,
    steps,
  };
}
