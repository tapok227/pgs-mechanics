import {
  evalExpr,
  exprToLatex,
  fmtNum,
  integrateSimpson,
  parseExpr,
  radToDeg,
  roundClean,
} from '@/core/math';
import { PlotPoint } from '@/components/kinematics/KinematicsCharts';
import { DynamicsStep } from './dynamicsMainTasks';

export type GeneralTheoremMode =
  | 'center_of_mass'
  | 'momentum'
  | 'kinetic_moment'
  | 'rotation';

export interface MassParticle {
  id: string;
  name: string;
  m: number; // кг
  x: number; // м
  y: number; // м
  vx: number; // м/с
  vy: number; // м/с
}

export interface ExternalForce2D {
  id: string;
  name: string;
  fx: number; // Н
  fy: number; // Н
}

export type RotationBodyShape =
  | 'custom'
  | 'disk'
  | 'ring'
  | 'hollow-cylinder'
  | 'rod-center'
  | 'rod-end'
  | 'sphere';

export interface RotationTorqueItem {
  id: string;
  name: string;
  kind: 'moment' | 'tangential_force';
  value: number; // Н·м (для момента) или Н (для силы, знак + CCW)
  radius: number; // м (для касательной силы)
}

export interface GeneralTheoremsState {
  mode: GeneralTheoremMode;
  // Center of mass
  cmBodies: MassParticle[];
  cmForces: ExternalForce2D[];
  cmTime: number;
  // Momentum
  momMass: number;
  momV0x: number;
  momV0y: number;
  momForceMode: 'const' | 'expr';
  momFx: number;
  momFy: number;
  momFxExpr: string;
  momFyExpr: string;
  momT0: number;
  momT1: number;
  // Kinetic moment
  kmSubMode: 'particles' | 'conservation';
  kmParticles: MassParticle[];
  kmExternalMz: number;
  kmDt: number;
  kmJ0: number;
  kmOmega0: number;
  kmJ1: number;
  // Rotation
  rotShape: RotationBodyShape;
  rotJCustom: number;
  rotMass: number;
  rotR: number;
  rotInnerR: number;
  rotL: number;
  rotOmega0: number;
  rotPhi0: number;
  rotTime: number;
  rotTorques: RotationTorqueItem[];
}

export interface CenterOfMassResult {
  ok: true;
  mode: 'center_of_mass';
  totalMass: number;
  cx0: number;
  cy0: number;
  vcx0: number;
  vcy0: number;
  vc0Mag: number;
  rx: number;
  ry: number;
  rMag: number;
  acx: number;
  acy: number;
  acMag: number;
  vcx1: number;
  vcy1: number;
  vc1Mag: number;
  cx1: number;
  cy1: number;
  conservedX: boolean;
  conservedY: boolean;
  steps: DynamicsStep[];
}

export interface MomentumResult {
  ok: true;
  mode: 'momentum';
  q0x: number;
  q0y: number;
  q0Mag: number;
  sx: number;
  sy: number;
  sMag: number;
  q1x: number;
  q1y: number;
  q1Mag: number;
  v1x: number;
  v1y: number;
  v1Mag: number;
  dqx: number;
  dqy: number;
  avgFx: number;
  avgFy: number;
  conserved: boolean;
  dt: number;
  fxPoints: PlotPoint[];
  fyPoints: PlotPoint[];
  steps: DynamicsStep[];
}

export interface KineticMomentParticleRow {
  id: string;
  name: string;
  m: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kz: number;
}

export interface KineticMomentResult {
  ok: true;
  mode: 'kinetic_moment';
  subMode: 'particles' | 'conservation';
  rows: KineticMomentParticleRow[];
  kz0: number;
  kz1: number;
  dkz: number;
  conserved: boolean;
  omega0: number;
  omega1: number;
  j0: number;
  j1: number;
  kineticT0: number;
  kineticT1: number;
  steps: DynamicsStep[];
}

export interface RotationTorqueRow {
  id: string;
  name: string;
  kind: 'moment' | 'tangential_force';
  value: number;
  radius: number;
  mz: number;
}

export interface RotationResult {
  ok: true;
  mode: 'rotation';
  jz: number;
  sumMz: number;
  epsilon: number;
  omega1: number;
  phi1: number;
  phi1Deg: number;
  turns: number;
  kz0: number;
  kz1: number;
  impulseM: number;
  motionType: 'uniform' | 'accelerated' | 'decelerated' | 'rest';
  torqueRows: RotationTorqueRow[];
  omegaPoints: PlotPoint[];
  phiPoints: PlotPoint[];
  steps: DynamicsStep[];
}

export type GeneralTheoremsResult =
  | CenterOfMassResult
  | MomentumResult
  | KineticMomentResult
  | RotationResult
  | { ok: false; error: string };

export interface GeneralTheoremsPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: GeneralTheoremsState;
}

const DEFAULT_BASE: GeneralTheoremsState = {
  mode: 'center_of_mass',
  cmBodies: [
    { id: 'p1', name: 'Тело 1', m: 4, x: 0, y: 0, vx: 2, vy: 0 },
    { id: 'p2', name: 'Тело 2', m: 6, x: 3, y: 1.5, vx: 0, vy: 1 },
  ],
  cmForces: [
    { id: 'f1', name: 'P₁', fx: 15, fy: 0 },
    { id: 'f2', name: 'P₂', fx: -5, fy: 10 },
  ],
  cmTime: 2,
  momMass: 5,
  momV0x: 4,
  momV0y: 0,
  momForceMode: 'const',
  momFx: 12,
  momFy: 9,
  momFxExpr: '6*t',
  momFyExpr: '4 - t',
  momT0: 0,
  momT1: 3,
  kmSubMode: 'particles',
  kmParticles: [
    { id: 'k1', name: 'M₁', m: 2, x: 1.5, y: 0, vx: 0, vy: 4 },
    { id: 'k2', name: 'M₂', m: 3, x: -1, y: 0.5, vx: 2, vy: -1 },
  ],
  kmExternalMz: 0,
  kmDt: 2,
  kmJ0: 8,
  kmOmega0: 3,
  kmJ1: 3,
  rotShape: 'disk',
  rotJCustom: 2.5,
  rotMass: 20,
  rotR: 0.5,
  rotInnerR: 0.25,
  rotL: 1.2,
  rotOmega0: 2,
  rotPhi0: 0,
  rotTime: 4,
  rotTorques: [
    { id: 't1', name: 'Движущий M₁', kind: 'moment', value: 18, radius: 0.5 },
    { id: 't2', name: 'Натяжение F', kind: 'tangential_force', value: 12, radius: 0.5 },
    { id: 't3', name: 'Трение M_тр', kind: 'moment', value: -9, radius: 0.5 },
  ],
};

export const GENERAL_THEOREMS_PRESETS: GeneralTheoremsPreset[] = [
  {
    id: 'cm-system',
    label: 'Движение центра масс',
    badge: '§6.1',
    description: 'Система двух тел общей массой 10 кг под действием внешних сил P₁ и P₂.',
    value: { ...DEFAULT_BASE, mode: 'center_of_mass' },
  },
  {
    id: 'mom-const',
    label: 'Импульс постоянной силы',
    badge: '§6.2',
    description: 'Тело m = 5 кг с начальной скоростью v₀ = (4; 0) м/с получает импульс силы (12; 9) Н за 3 с.',
    value: { ...DEFAULT_BASE, mode: 'momentum', momForceMode: 'const' },
  },
  {
    id: 'mom-expr',
    label: 'Импульс P(t) (интеграл)',
    badge: '∫P(t)dt',
    description: 'Переменная сила F_x(t) = 6t, F_y(t) = 4 − t на интервале [0; 3] с.',
    value: { ...DEFAULT_BASE, mode: 'momentum', momForceMode: 'expr' },
  },
  {
    id: 'km-conservation',
    label: 'Сохранение K_z (платформа)',
    badge: '§6.3',
    description: 'При уменьшении момента инерции J_z с 8 до 3 кг·м² угловая скорость ω растёт с 3 до 8 рад/с.',
    value: { ...DEFAULT_BASE, mode: 'kinetic_moment', kmSubMode: 'conservation' },
  },
  {
    id: 'rot-drum',
    label: 'Вращение барабана-диска',
    badge: '§6.4',
    description: 'Однородный диск (m = 20 кг, R = 0.5 м) раскручивается моментом и силой при наличии трения.',
    value: { ...DEFAULT_BASE, mode: 'rotation' },
  },
];

export const ROTATION_SHAPES: {
  id: RotationBodyShape;
  label: string;
  formulaLatex: string;
}[] = [
  { id: 'disk', label: 'Диск / сплошной цилиндр', formulaLatex: 'J_z = \\dfrac{mR^2}{2}' },
  { id: 'ring', label: 'Кольцо / обод', formulaLatex: 'J_z = mR^2' },
  { id: 'hollow-cylinder', label: 'Полый цилиндр', formulaLatex: 'J_z = \\dfrac{m(R^2 + r^2)}{2}' },
  { id: 'sphere', label: 'Однородный шар', formulaLatex: 'J_z = \\dfrac{2}{5}mR^2' },
  { id: 'rod-center', label: 'Стержень (через центр)', formulaLatex: 'J_z = \\dfrac{ml^2}{12}' },
  { id: 'rod-end', label: 'Стержень (через конец)', formulaLatex: 'J_z = \\dfrac{ml^2}{3}' },
  { id: 'custom', label: 'Задать J_z вручную', formulaLatex: 'J_z = \\text{const}' },
];

export function computeRotationInertia(state: GeneralTheoremsState): number {
  const m = state.rotMass;
  const R = state.rotR;
  const r = state.rotInnerR;
  const l = state.rotL;
  switch (state.rotShape) {
    case 'disk':
      return 0.5 * m * R * R;
    case 'ring':
      return m * R * R;
    case 'hollow-cylinder':
      return 0.5 * m * (R * R + r * r);
    case 'sphere':
      return 0.4 * m * R * R;
    case 'rod-center':
      return (m * l * l) / 12;
    case 'rod-end':
      return (m * l * l) / 3;
    case 'custom':
    default:
      return state.rotJCustom;
  }
}

export function solveGeneralTheorems(state: GeneralTheoremsState): GeneralTheoremsResult {
  if (state.mode === 'center_of_mass') {
    if (state.cmBodies.length === 0) {
      return { ok: false, error: 'Добавьте хотя бы одно тело в систему.' };
    }
    let totalMass = 0;
    let sumMx = 0;
    let sumMy = 0;
    let sumMvx = 0;
    let sumMvy = 0;
    for (const b of state.cmBodies) {
      if (!Number.isFinite(b.m) || b.m <= 0) {
        return { ok: false, error: `Масса «${b.name}» должна быть положительной.` };
      }
      totalMass += b.m;
      sumMx += b.m * b.x;
      sumMy += b.m * b.y;
      sumMvx += b.m * b.vx;
      sumMvy += b.m * b.vy;
    }

    const cx0 = sumMx / totalMass;
    const cy0 = sumMy / totalMass;
    const vcx0 = sumMvx / totalMass;
    const vcy0 = sumMvy / totalMass;
    const vc0Mag = Math.hypot(vcx0, vcy0);

    let rx = 0;
    let ry = 0;
    for (const f of state.cmForces) {
      rx += f.fx;
      ry += f.fy;
    }
    const rMag = Math.hypot(rx, ry);
    const acx = rx / totalMass;
    const acy = ry / totalMass;
    const acMag = Math.hypot(acx, acy);

    const t = Math.max(0, state.cmTime);
    const vcx1 = vcx0 + acx * t;
    const vcy1 = vcy0 + acy * t;
    const vc1Mag = Math.hypot(vcx1, vcy1);
    const cx1 = cx0 + vcx0 * t + 0.5 * acx * t * t;
    const cy1 = cy0 + vcy0 * t + 0.5 * acy * t * t;

    const conservedX = Math.abs(rx) < 1e-9;
    const conservedY = Math.abs(ry) < 1e-9;

    const steps: DynamicsStep[] = [
      {
        title: 'Суммарная масса и начальное положение центра масс C₀',
        explanation:
          'Координаты и начальная скорость центра масс вычисляются через массы и скорости тел системы. Внутренние силы попарно уравновешиваются и на движение C не влияют.',
        formulas: [
          `M = \\sum m_i = ${fmtNum(totalMass, 3)}\\text{ кг}`,
          `x_{C0} = \\frac{\\sum m_i x_i}{M} = ${fmtNum(cx0, 3)}\\text{ м}, \\quad y_{C0} = \\frac{\\sum m_i y_i}{M} = ${fmtNum(cy0, 3)}\\text{ м}`,
          `v_{Cx0} = \\frac{\\sum m_i v_{xi}}{M} = ${fmtNum(vcx0, 3)}\\text{ м/с}, \\quad v_{Cy0} = \\frac{\\sum m_i v_{yi}}{M} = ${fmtNum(vcy0, 3)}\\text{ м/с}`,
        ],
        result: `C₀(${fmtNum(cx0, 3)}; ${fmtNum(cy0, 3)}) м, |v_C0| = ${fmtNum(vc0Mag, 3)} м/с`,
      },
      {
        title: 'Главный вектор внешних сил и теорема о движении центра масс',
        explanation:
          'Центр масс механической системы движется как материальная точка с массой всей системы M, к которой приложен главный вектор всех внешних сил R^e.',
        formulas: [
          `M a_{Cx} = \\sum P_{ix}^e = ${fmtNum(rx, 3)}\\text{ Н} \\implies a_{Cx} = ${fmtNum(acx, 3)}\\text{ м/с}^2`,
          `M a_{Cy} = \\sum P_{iy}^e = ${fmtNum(ry, 3)}\\text{ Н} \\implies a_{Cy} = ${fmtNum(acy, 3)}\\text{ м/с}^2`,
          `a_C = \\sqrt{a_{Cx}^2 + a_{Cy}^2} = ${fmtNum(acMag, 3)}\\text{ м/с}^2`,
        ],
        result:
          conservedX && conservedY
            ? 'R^e = 0 → центр масс движется равномерно и прямолинейно (или покоится).'
            : `Ускорение центра масс a_C = ${fmtNum(acMag, 3)} м/с²`,
        status: 'verified',
      },
      {
        title: `Положение и скорость центра масс через t = ${fmtNum(t, 2)} с`,
        explanation:
          'Поскольку главные проекции внешних сил постоянны, центр масс совершает равноускоренное движение.',
        formulas: [
          `v_{Cx}(t) = v_{Cx0} + a_{Cx}t = ${fmtNum(vcx1, 3)}\\text{ м/с}, \\quad v_{Cy}(t) = ${fmtNum(vcy1, 3)}\\text{ м/с}`,
          `x_C(t) = x_{C0} + v_{Cx0}t + \\frac{a_{Cx}t^2}{2} = ${fmtNum(cx1, 3)}\\text{ м}`,
          `y_C(t) = y_{C0} + v_{Cy0}t + \\frac{a_{Cy}t^2}{2} = ${fmtNum(cy1, 3)}\\text{ м}`,
        ],
        result: `C₁(${fmtNum(cx1, 3)}; ${fmtNum(cy1, 3)}) м, |v_C1| = ${fmtNum(vc1Mag, 3)} м/с`,
      },
    ];

    if (conservedX || conservedY) {
      steps.push({
        title: 'Проверка закона сохранения движения центра масс',
        explanation:
          'Если сумма проекций внешних сил на ось равна нулю, соответствующая проекция скорости центра масс сохраняется неизменной.',
        formulas: [
          ...(conservedX
            ? [`\\sum P_{ix}^e = 0 \\implies v_{Cx} = \\text{const} = ${fmtNum(vcx0, 3)}\\text{ м/с}, \\; x_C = x_{C0} + v_{Cx0}t`]
            : []),
          ...(conservedY
            ? [`\\sum P_{iy}^e = 0 \\implies v_{Cy} = \\text{const} = ${fmtNum(vcy0, 3)}\\text{ м/с}, \\; y_C = y_{C0} + v_{Cy0}t`]
            : []),
        ],
        status: 'verified',
      });
    }

    return {
      ok: true,
      mode: 'center_of_mass',
      totalMass: roundClean(totalMass),
      cx0: roundClean(cx0),
      cy0: roundClean(cy0),
      vcx0: roundClean(vcx0),
      vcy0: roundClean(vcy0),
      vc0Mag: roundClean(vc0Mag),
      rx: roundClean(rx),
      ry: roundClean(ry),
      rMag: roundClean(rMag),
      acx: roundClean(acx),
      acy: roundClean(acy),
      acMag: roundClean(acMag),
      vcx1: roundClean(vcx1),
      vcy1: roundClean(vcy1),
      vc1Mag: roundClean(vc1Mag),
      cx1: roundClean(cx1),
      cy1: roundClean(cy1),
      conservedX,
      conservedY,
      steps,
    };
  }

  if (state.mode === 'momentum') {
    const m = state.momMass;
    if (!Number.isFinite(m) || m <= 0) {
      return { ok: false, error: 'Масса тела должна быть положительной.' };
    }
    const dt = state.momT1 - state.momT0;
    if (dt <= 0) {
      return { ok: false, error: 'Конечный момент t₁ должен быть больше t₀.' };
    }

    const q0x = m * state.momV0x;
    const q0y = m * state.momV0y;
    const q0Mag = Math.hypot(q0x, q0y);

    let sx = 0;
    let sy = 0;
    let fxLatex = `${fmtNum(state.momFx, 3)}`;
    let fyLatex = `${fmtNum(state.momFy, 3)}`;
    const fxPoints: PlotPoint[] = [];
    const fyPoints: PlotPoint[] = [];
    const samples = 60;

    if (state.momForceMode === 'const') {
      sx = state.momFx * dt;
      sy = state.momFy * dt;
      for (let i = 0; i <= samples; i++) {
        const t = state.momT0 + (dt * i) / samples;
        fxPoints.push({ t, y: state.momFx });
        fyPoints.push({ t, y: state.momFy });
      }
    } else {
      let fxAst;
      let fyAst;
      try {
        fxAst = parseExpr(state.momFxExpr);
      } catch (e) {
        return { ok: false, error: `Ошибка в F_x(t): ${e instanceof Error ? e.message : String(e)}` };
      }
      try {
        fyAst = parseExpr(state.momFyExpr);
      } catch (e) {
        return { ok: false, error: `Ошибка в F_y(t): ${e instanceof Error ? e.message : String(e)}` };
      }
      fxLatex = exprToLatex(fxAst);
      fyLatex = exprToLatex(fyAst);
      const fxFn = (t: number) => evalExpr(fxAst, { t });
      const fyFn = (t: number) => evalExpr(fyAst, { t });
      const sxVal = integrateSimpson(fxFn, state.momT0, state.momT1, 120);
      const syVal = integrateSimpson(fyFn, state.momT0, state.momT1, 120);
      if (!Number.isFinite(sxVal) || !Number.isFinite(syVal)) {
        return { ok: false, error: 'Не удалось вычислить интеграл импульса на заданном интервале.' };
      }
      sx = sxVal;
      sy = syVal;
      for (let i = 0; i <= samples; i++) {
        const t = state.momT0 + (dt * i) / samples;
        fxPoints.push({ t, y: fxFn(t) });
        fyPoints.push({ t, y: fyFn(t) });
      }
    }

    const sMag = Math.hypot(sx, sy);
    const q1x = q0x + sx;
    const q1y = q0y + sy;
    const q1Mag = Math.hypot(q1x, q1y);
    const v1x = q1x / m;
    const v1y = q1y / m;
    const v1Mag = Math.hypot(v1x, v1y);
    const dqx = q1x - q0x;
    const dqy = q1y - q0y;
    const avgFx = sx / dt;
    const avgFy = sy / dt;
    const conserved = sMag < 1e-9;

    const steps: DynamicsStep[] = [
      {
        title: 'Начальное количество движения (импульс тела)',
        explanation:
          'Количество движения материальной точки (или центра масс системы) равно произведению массы на вектор скорости.',
        formulas: [
          `\\bar{Q}_0 = m\\bar{v}_0 = ${fmtNum(m, 3)} \\cdot (${fmtNum(state.momV0x, 3)};\\; ${fmtNum(state.momV0y, 3)}) = (${fmtNum(q0x, 3)};\\; ${fmtNum(q0y, 3)})\\text{ кг}\\cdot\\text{м/с}`,
          `Q_0 = \\sqrt{Q_{0x}^2 + Q_{0y}^2} = ${fmtNum(q0Mag, 3)}\\text{ кг}\\cdot\\text{м/с}`,
        ],
      },
      {
        title: 'Полный импульс внешней силы за промежуток времени',
        explanation:
          state.momForceMode === 'const'
            ? 'Для постоянной силы импульс равен произведению силы на длительность действия Δt.'
            : 'Для переменной силы импульс вычисляется численным интегрированием по методу Симпсона.',
        formulas:
          state.momForceMode === 'const'
            ? [
                `S_x = F_x \\cdot \\Delta t = ${fmtNum(state.momFx, 3)} \\cdot ${fmtNum(dt, 3)} = ${fmtNum(sx, 3)}\\text{ Н}\\cdot\\text{с}`,
                `S_y = F_y \\cdot \\Delta t = ${fmtNum(state.momFy, 3)} \\cdot ${fmtNum(dt, 3)} = ${fmtNum(sy, 3)}\\text{ Н}\\cdot\\text{с}`,
              ]
            : [
                `S_x = \\int_{${fmtNum(state.momT0, 2)}}^{${fmtNum(state.momT1, 2)}} \\left(${fxLatex}\\right) dt = ${fmtNum(sx, 3)}\\text{ Н}\\cdot\\text{с}`,
                `S_y = \\int_{${fmtNum(state.momT0, 2)}}^{${fmtNum(state.momT1, 2)}} \\left(${fyLatex}\\right) dt = ${fmtNum(sy, 3)}\\text{ Н}\\cdot\\text{с}`,
              ],
        result: `|S| = ${fmtNum(sMag, 3)} Н·с, средняя сила F_ср = (${fmtNum(avgFx, 3)}; ${fmtNum(avgFy, 3)}) Н`,
      },
      {
        title: 'Теорема об изменении количества движения',
        explanation:
          'Изменение количества движения за интервал [t₀; t₁] равно главному импульсу внешних сил.',
        formulas: [
          `\\bar{Q}_1 - \\bar{Q}_0 = \\bar{S} \\implies \\bar{Q}_1 = (${fmtNum(q1x, 3)};\\; ${fmtNum(q1y, 3)})\\text{ кг}\\cdot\\text{м/с}`,
          `\\bar{v}_1 = \\frac{\\bar{Q}_1}{m} = (${fmtNum(v1x, 3)};\\; ${fmtNum(v1y, 3)})\\text{ м/с}, \\quad v_1 = ${fmtNum(v1Mag, 3)}\\text{ м/с}`,
        ],
        result: conserved
          ? 'Импульс силы равен 0 → количество движения сохраняется: Q₁ = Q₀.'
          : `Проверка: ΔQ = (${fmtNum(dqx, 3)}; ${fmtNum(dqy, 3)}) = S`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'momentum',
      q0x: roundClean(q0x),
      q0y: roundClean(q0y),
      q0Mag: roundClean(q0Mag),
      sx: roundClean(sx),
      sy: roundClean(sy),
      sMag: roundClean(sMag),
      q1x: roundClean(q1x),
      q1y: roundClean(q1y),
      q1Mag: roundClean(q1Mag),
      v1x: roundClean(v1x),
      v1y: roundClean(v1y),
      v1Mag: roundClean(v1Mag),
      dqx: roundClean(dqx),
      dqy: roundClean(dqy),
      avgFx: roundClean(avgFx),
      avgFy: roundClean(avgFy),
      conserved,
      dt: roundClean(dt),
      fxPoints,
      fyPoints,
      steps,
    };
  }

  if (state.mode === 'kinetic_moment') {
    if (state.kmSubMode === 'particles') {
      if (state.kmParticles.length === 0) {
        return { ok: false, error: 'Добавьте хотя бы одну материальную точку.' };
      }
      const rows: KineticMomentParticleRow[] = [];
      let kz0 = 0;
      for (const p of state.kmParticles) {
        if (!Number.isFinite(p.m) || p.m <= 0) {
          return { ok: false, error: `Масса точки «${p.name}» должна быть положительной.` };
        }
        // K_z = x * (m * vy) - y * (m * vx)
        const kz = p.m * (p.x * p.vy - p.y * p.vx);
        kz0 += kz;
        rows.push({
          id: p.id,
          name: p.name,
          m: p.m,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          kz: roundClean(kz),
        });
      }
      const dt = Math.max(0, state.kmDt);
      const dkz = state.kmExternalMz * dt;
      const kz1 = kz0 + dkz;
      const conserved = Math.abs(state.kmExternalMz) < 1e-9;

      const steps: DynamicsStep[] = [
        {
          title: 'Кинетический момент системы относительно оси z (через O)',
          explanation:
            'Для плоской системы точек z-проекция момента количества движения равна сумме моментов векторов m_i v_i относительно центра O.',
          formulas: [
            `K_{z0} = \\sum m_i (x_i v_{yi} - y_i v_{xi})`,
            ...rows.map(
              (r) =>
                `K_{z,\\,${r.name}} = ${fmtNum(r.m, 2)}(${fmtNum(r.x, 2)}\\cdot ${fmtNum(r.vy, 2)} - ${fmtNum(r.y, 2)}\\cdot ${fmtNum(r.vx, 2)}) = ${fmtNum(r.kz, 3)}\\text{ кг}\\cdot\\text{м}^2/\\text{с}`
            ),
            `K_{z0} = ${fmtNum(kz0, 3)}\\text{ кг}\\cdot\\text{м}^2/\\text{с}`,
          ],
        },
        {
          title: 'Теорема об изменении кинетического момента',
          explanation:
            'Производная от кинетического момента равна главному моменту внешних сил. При постоянном M_z^e изменение равно импульсу момента M_z^e · Δt.',
          formulas: [
            `\\frac{dK_z}{dt} = \\sum M_z^e = ${fmtNum(state.kmExternalMz, 3)}\\text{ Н}\\cdot\\text{м}`,
            `K_{z1} = K_{z0} + M_z^e \\Delta t = ${fmtNum(kz0, 3)} + ${fmtNum(state.kmExternalMz, 3)}\\cdot ${fmtNum(dt, 2)} = ${fmtNum(kz1, 3)}\\text{ кг}\\cdot\\text{м}^2/\\text{с}`,
          ],
          result: conserved
            ? '∑M_z^e = 0 → действует закон сохранения кинетического момента (K_z = const)!'
            : `ΔK_z = ${fmtNum(dkz, 3)} кг·м²/с`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'kinetic_moment',
        subMode: 'particles',
        rows,
        kz0: roundClean(kz0),
        kz1: roundClean(kz1),
        dkz: roundClean(dkz),
        conserved,
        omega0: 0,
        omega1: 0,
        j0: 0,
        j1: 0,
        kineticT0: 0,
        kineticT1: 0,
        steps,
      };
    } else {
      const j0 = state.kmJ0;
      const j1 = state.kmJ1;
      if (j0 <= 0 || j1 <= 0) {
        return { ok: false, error: 'Моменты инерции J₀ и J₁ должны быть строго положительными.' };
      }
      const kz0 = j0 * state.kmOmega0;
      const omega1 = kz0 / j1;
      const kz1 = j1 * omega1;
      const t0 = 0.5 * j0 * state.kmOmega0 * state.kmOmega0;
      const t1 = 0.5 * j1 * omega1 * omega1;

      const steps: DynamicsStep[] = [
        {
          title: 'Закон сохранения кинетического момента при изменении конфигурации',
          explanation:
            'Если сумма моментов внешних сил относительно оси z равна нулю, кинетический момент замкнутой системы сохраняется даже при перераспределении масс (сближении/удалении тел от оси).',
          formulas: [
            `\\sum M_z^e = 0 \\implies K_z = J_{z0}\\omega_0 = J_{z1}\\omega_1 = \\text{const}`,
            `K_z = ${fmtNum(j0, 3)}\\cdot ${fmtNum(state.kmOmega0, 3)} = ${fmtNum(kz0, 3)}\\text{ кг}\\cdot\\text{м}^2/\\text{с}`,
          ],
        },
        {
          title: 'Новая угловая скорость ω₁ и изменение кинетической энергии',
          explanation:
            'При уменьшении момента инерции угловая скорость возрастает, а кинетическая энергия увеличивается за счёт работы внутренних сил.',
          formulas: [
            `\\omega_1 = \\frac{J_{z0}}{J_{z1}}\\omega_0 = \\frac{${fmtNum(j0, 3)}}{${fmtNum(j1, 3)}}\\cdot ${fmtNum(state.kmOmega0, 3)} = ${fmtNum(omega1, 3)}\\text{ рад/с}`,
            `T_0 = \\frac{J_{z0}\\omega_0^2}{2} = ${fmtNum(t0, 3)}\\text{ Дж}, \\quad T_1 = \\frac{J_{z1}\\omega_1^2}{2} = ${fmtNum(t1, 3)}\\text{ Дж}`,
            `A^{\\text{внутр}} = T_1 - T_0 = ${fmtNum(t1 - t0, 3)}\\text{ Дж}`,
          ],
          result: `ω₁ = ${fmtNum(omega1, 3)} рад/с (K_z = ${fmtNum(kz1, 3)} кг·м²/с сохранился)`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'kinetic_moment',
        subMode: 'conservation',
        rows: [],
        kz0: roundClean(kz0),
        kz1: roundClean(kz1),
        dkz: 0,
        conserved: true,
        omega0: roundClean(state.kmOmega0),
        omega1: roundClean(omega1),
        j0: roundClean(j0),
        j1: roundClean(j1),
        kineticT0: roundClean(t0),
        kineticT1: roundClean(t1),
        steps,
      };
    }
  }

  // Rotation mode
  const jz = computeRotationInertia(state);
  if (!Number.isFinite(jz) || jz <= 0) {
    return { ok: false, error: 'Момент инерции J_z должен быть строго положительным.' };
  }
  const t = Math.max(0, state.rotTime);

  let sumMz = 0;
  const torqueRows: RotationTorqueRow[] = state.rotTorques.map((item) => {
    const mz = item.kind === 'moment' ? item.value : item.value * item.radius;
    sumMz += mz;
    return {
      id: item.id,
      name: item.name,
      kind: item.kind,
      value: item.value,
      radius: item.radius,
      mz: roundClean(mz),
    };
  });

  const epsilon = sumMz / jz;
  const omega1 = state.rotOmega0 + epsilon * t;
  const phi1 = state.rotPhi0 + state.rotOmega0 * t + 0.5 * epsilon * t * t;
  const phi1Deg = radToDeg(phi1);
  const turns = phi1 / (2 * Math.PI);
  const kz0 = jz * state.rotOmega0;
  const kz1 = jz * omega1;
  const impulseM = sumMz * t;

  let motionType: RotationResult['motionType'] = 'uniform';
  if (Math.abs(epsilon) < 1e-9) {
    motionType = Math.abs(state.rotOmega0) < 1e-9 ? 'rest' : 'uniform';
  } else if (state.rotOmega0 * epsilon >= 0) {
    motionType = 'accelerated';
  } else {
    motionType = 'decelerated';
  }

  const omegaPoints: PlotPoint[] = [];
  const phiPoints: PlotPoint[] = [];
  const tMax = Math.max(t, 1);
  const samples = 50;
  for (let i = 0; i <= samples; i++) {
    const ti = (tMax * i) / samples;
    omegaPoints.push({ t: ti, y: state.rotOmega0 + epsilon * ti });
    phiPoints.push({ t: ti, y: state.rotPhi0 + state.rotOmega0 * ti + 0.5 * epsilon * ti * ti });
  }

  const shapeMeta = ROTATION_SHAPES.find((s) => s.id === state.rotShape)!;

  const steps: DynamicsStep[] = [
    {
      title: 'Осевой момент инерции тела J_z',
      explanation: `Принята схема: ${shapeMeta.label}.`,
      formulas: [
        shapeMeta.formulaLatex,
        `J_z = ${fmtNum(jz, 4)}\\text{ кг}\\cdot\\text{м}^2`,
      ],
    },
    {
      title: 'Суммарный внешний вращающий момент ΣM_z^e',
      explanation:
        'Положительное направление — против часовой стрелки (+ CCW). Момент касательной силы равен F · r.',
      formulas: [
        ...torqueRows.map((r) =>
          r.kind === 'moment'
            ? `M_{z,\\,${r.name}} = ${fmtNum(r.mz, 3)}\\text{ Н}\\cdot\\text{м}`
            : `M_{z,\\,${r.name}} = F \\cdot r = ${fmtNum(r.value, 3)}\\cdot ${fmtNum(r.radius, 3)} = ${fmtNum(r.mz, 3)}\\text{ Н}\\cdot\\text{м}`
        ),
        `\\sum M_z^e = ${fmtNum(sumMz, 3)}\\text{ Н}\\cdot\\text{м}`,
      ],
    },
    {
      title: 'Основное уравнение вращательного движения J_z·ε = ΣM_z^e',
      explanation:
        'Угловое ускорение прямо пропорционально главному моменту внешних сил и обратно пропорционально моменту инерции.',
      formulas: [
        `\\varepsilon = \\frac{\\sum M_z^e}{J_z} = \\frac{${fmtNum(sumMz, 3)}}{${fmtNum(jz, 4)}} = ${fmtNum(epsilon, 4)}\\text{ рад/с}^2`,
      ],
      result:
        motionType === 'accelerated'
          ? `Вращение ускоренное (ω₀ и ε одного знака), ε = ${fmtNum(epsilon, 4)} рад/с²`
          : motionType === 'decelerated'
            ? `Вращение замедленное (ω₀ и ε разных знаков), ε = ${fmtNum(epsilon, 4)} рад/с²`
            : motionType === 'rest'
              ? 'Тело остаётся в покое (ε = 0, ω₀ = 0)'
              : 'Равномерное вращение (ε = 0, ω = const)',
      status: 'verified',
    },
    {
      title: `Кинематические параметры при t = ${fmtNum(t, 2)} с и проверка через K_z`,
      explanation:
        'При постоянном ε интегрирование даёт равнопеременное вращение. Для проверки сравниваем ΔK_z и импульс момента ΣM_z^e·t.',
      formulas: [
        `\\omega(t) = \\omega_0 + \\varepsilon t = ${fmtNum(state.rotOmega0, 3)} + ${fmtNum(epsilon, 4)}\\cdot ${fmtNum(t, 2)} = ${fmtNum(omega1, 3)}\\text{ рад/с}`,
        `\\varphi(t) = \\varphi_0 + \\omega_0 t + \\frac{\\varepsilon t^2}{2} = ${fmtNum(phi1, 3)}\\text{ рад} \\approx ${fmtNum(turns, 3)}\\text{ об.}`,
        `K_{z1} - K_{z0} = ${fmtNum(kz1 - kz0, 3)} = \\sum M_z^e \\cdot t = ${fmtNum(impulseM, 3)}\\text{ кг}\\cdot\\text{м}^2/\\text{с}`,
      ],
      result: `ω = ${fmtNum(omega1, 3)} рад/с, φ = ${fmtNum(phi1, 3)} рад (${fmtNum(turns, 2)} об.)`,
      status: 'verified',
    },
  ];

  return {
    ok: true,
    mode: 'rotation',
    jz: roundClean(jz, 4),
    sumMz: roundClean(sumMz),
    epsilon: roundClean(epsilon, 4),
    omega1: roundClean(omega1),
    phi1: roundClean(phi1),
    phi1Deg: roundClean(phi1Deg, 1),
    turns: roundClean(turns, 3),
    kz0: roundClean(kz0),
    kz1: roundClean(kz1),
    impulseM: roundClean(impulseM),
    motionType,
    torqueRows,
    omegaPoints,
    phiPoints,
    steps,
  };
}
