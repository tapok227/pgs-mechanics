import { degToRad, fmtNum, roundClean } from '@/core/math';
import { DynamicsStep } from './dynamicsMainTasks';

export type DalembertLagrangeMode = 'dalembert' | 'virtual_work' | 'general_equation';

export type DalembertMotionKind = 'transl' | 'rot' | 'planar';
export type VirtualMechanismKind = 'lever' | 'wedge' | 'pulley';
export type GeneralEqSystemKind = 'atwood' | 'rolling_slope' | 'incline_drum';

export interface DalembertLagrangeState {
  mode: DalembertLagrangeMode;
  g: number;
  // d'Alembert (кинетостатика)
  daKind: DalembertMotionKind;
  daMass: number;
  daAc: number; // модуль a_C, м/с²
  daAcAngleDeg: number; // направление a_C (для transl / planar)
  daJc: number; // момент инерции относительно центра масс C, кг·м²
  daRc: number; // расстояние OC (для rot), м
  daPhiAngleDeg: number; // угол луча OC к оси X (для rot), град
  daOmega: number; // угловая скорость ω, рад/с
  daEpsilon: number; // угловое ускорение ε, рад/с² (+ CCW)
  daActiveFx: number; // сумма активных сил P_x, Н
  daActiveFy: number; // сумма активных сил P_y, Н
  daActiveMc: number; // сумма активных моментов относительно C (или O для rot), Н·м
  // Virtual work (принцип Лагранжа)
  vwKind: VirtualMechanismKind;
  vwLoadG: number; // вес груза G, Н
  vwArmA: number; // плечо груза a, м (рычаг)
  vwArmB: number; // плечо силы b, м (рычаг)
  vwEffortAngleDeg: number; // угол силы P к рычагу, град
  vwSlopeDeg: number; // угол клина/наклонной плоскости, град
  vwWedgeForceDir: 'horizontal' | 'along_slope';
  vwPulleyK: number; // кратность полиспаста k
  vwPulleyEta: number; // КПД полиспаста (для сравнения с идеальным)
  // General equation (д'Аламбера-Лагранжа)
  geKind: GeneralEqSystemKind;
  geM1: number; // груз 1 (тяжёлый), кг
  geM2: number; // груз 2 (лёгкий), кг
  geMDrum: number; // масса блока/барабана/цилиндра, кг
  geRadius: number; // радиус R, м
  geSlopeDeg: number; // угол α наклонной плоскости, град
  geFriction: number; // коэффициент трения f
  geRollShape: 'disk' | 'ring' | 'sphere';
}

export interface DalembertResult {
  ok: true;
  mode: 'dalembert';
  kind: DalembertMotionKind;
  phiTau: number;
  phiN: number;
  phiMag: number;
  phiX: number;
  phiY: number;
  mPhi: number; // момент пары сил инерции M^Φ = -J_C * ε
  mOPhi: number; // главный момент сил инерции относительно O (для rot)
  jo: number; // J_O = J_C + m * r_C²
  rxReac: number; // реакция опоры/связи R_x из кинетостатики
  ryReac: number; // реакция опоры/связи R_y из кинетостатики
  rReacMag: number;
  mReac: number; // требуемый момент связи (если есть)
  steps: DynamicsStep[];
}

export interface VirtualWorkResult {
  ok: true;
  mode: 'virtual_work';
  kind: VirtualMechanismKind;
  effortP: number;
  effortPReal: number; // с учётом КПД для полиспаста
  reactionR: number;
  mechAdvantage: number;
  deltaSA: number;
  deltaSB: number;
  virtualWorkCheck: number;
  steps: DynamicsStep[];
}

export interface GeneralEqResult {
  ok: true;
  mode: 'general_equation';
  kind: GeneralEqSystemKind;
  accel: number;
  epsilon: number;
  tension1: number;
  tension2: number;
  frictionForce: number;
  minFrictionNoSlip: number;
  shapeCoeffC: number;
  jDrum: number;
  steps: DynamicsStep[];
}

export type DalembertLagrangeResult =
  | DalembertResult
  | VirtualWorkResult
  | GeneralEqResult
  | { ok: false; error: string };

export interface DalembertLagrangePreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: DalembertLagrangeState;
}

const BASE_STATE: DalembertLagrangeState = {
  mode: 'dalembert',
  g: 9.81,
  daKind: 'rot',
  daMass: 12,
  daAc: 3,
  daAcAngleDeg: 0,
  daJc: 0.9,
  daRc: 0.4,
  daPhiAngleDeg: 30,
  daOmega: 5,
  daEpsilon: 4,
  daActiveFx: 0,
  daActiveFy: -117.72,
  daActiveMc: 12,
  vwKind: 'lever',
  vwLoadG: 600,
  vwArmA: 0.8,
  vwArmB: 2.4,
  vwEffortAngleDeg: 90,
  vwSlopeDeg: 25,
  vwWedgeForceDir: 'horizontal',
  vwPulleyK: 4,
  vwPulleyEta: 0.85,
  geKind: 'atwood',
  geM1: 12,
  geM2: 8,
  geMDrum: 6,
  geRadius: 0.3,
  geSlopeDeg: 30,
  geFriction: 0.12,
  geRollShape: 'disk',
};

export const DALEMBERT_LAGRANGE_PRESETS: DalembertLagrangePreset[] = [
  {
    id: 'da-transl',
    label: 'д’Аламбер: поступательно',
    badge: '§8.1',
    description: 'Тело 12 кг движется с ускорением a = 3 м/с²: нахождение Φ и реакции связи.',
    value: { ...BASE_STATE, mode: 'dalembert', daKind: 'transl' },
  },
  {
    id: 'da-rot',
    label: 'д’Аламбер: вращение с эксцентриситетом',
    badge: '§8.2',
    description: 'Ротор с центром масс на r_C = 0.4 м: силы Φ^τ, Φ^n, момент M^Φ и реакция в оси O.',
    value: { ...BASE_STATE, mode: 'dalembert', daKind: 'rot' },
  },
  {
    id: 'da-planar',
    label: 'д’Аламбер: плоское движение',
    badge: '§8.3',
    description: 'Катящееся тело: Φ = −ma_C и M^Φ = −J_C·ε.',
    value: { ...BASE_STATE, mode: 'dalembert', daKind: 'planar', daAc: 2.5, daEpsilon: -5 },
  },
  {
    id: 'vw-lever',
    label: 'Лагранж: рычаг (ΣδA^a = 0)',
    badge: '§9',
    description: 'Равновесие рычага первого рода с грузом 600 Н через виртуальные перемещения.',
    value: { ...BASE_STATE, mode: 'virtual_work', vwKind: 'lever' },
  },
  {
    id: 'vw-pulley',
    label: 'Лагранж: полиспаст (k = 4)',
    badge: '§9',
    description: '4-кратный полиспаст: выигрыш в силе и сравнение с реальным КПД 85%.',
    value: { ...BASE_STATE, mode: 'virtual_work', vwKind: 'pulley' },
  },
  {
    id: 'ge-atwood',
    label: 'Машина Атвуда с блоком',
    badge: '§10',
    description: 'Общее уравнение динамики для двух грузов (12 и 8 кг) и весомого блока (6 кг).',
    value: { ...BASE_STATE, mode: 'general_equation', geKind: 'atwood' },
  },
  {
    id: 'ge-rolling',
    label: 'Качение цилиндра по склону',
    badge: '§10',
    description: 'Ускорение центра масс, сила трения и условие отсутствия проскальзывания.',
    value: { ...BASE_STATE, mode: 'general_equation', geKind: 'rolling_slope' },
  },
];

export function solveDalembertLagrange(state: DalembertLagrangeState): DalembertLagrangeResult {
  const g = state.g > 0 ? state.g : 9.81;

  if (state.mode === 'dalembert') {
    const m = state.daMass;
    if (m <= 0) return { ok: false, error: 'Масса тела должна быть положительной.' };

    if (state.daKind === 'transl') {
      const ang = degToRad(state.daAcAngleDeg);
      const ax = state.daAc * Math.cos(ang);
      const ay = state.daAc * Math.sin(ang);
      const phiX = -m * ax;
      const phiY = -m * ay;
      const phiMag = m * Math.abs(state.daAc);
      const rxReac = -(state.daActiveFx + phiX);
      const ryReac = -(state.daActiveFy + phiY);
      const rReacMag = Math.hypot(rxReac, ryReac);

      const steps: DynamicsStep[] = [
        {
          title: 'Условная сила инерции Φ = −m·a_C (поступательное движение)',
          explanation:
            'В поступательном движении силы инерции всех точек приводятся к одной равнодействующей силе Φ, приложенной в центре масс C и направленной противоположно ускорению.',
          formulas: [
            `\\Phi = m a_C = ${fmtNum(m, 2)}\\cdot ${fmtNum(Math.abs(state.daAc), 2)} = ${fmtNum(phiMag, 3)}\\text{ Н}`,
            `\\Phi_x = ${fmtNum(phiX, 3)}\\text{ Н}, \\quad \\Phi_y = ${fmtNum(phiY, 3)}\\text{ Н}, \\quad M^\\Phi = 0`,
          ],
        },
        {
          title: 'Уравнения кинетостатики (ΣP + ΣR + Φ = 0)',
          explanation:
            'Присоединяя силу инерции к активным силам и реакциям связей, записываем уравнения равновесия статики для нахождения реакций.',
          formulas: [
            `R_x = -(P_x + \\Phi_x) = -(${fmtNum(state.daActiveFx, 2)} + ${fmtNum(phiX, 2)}) = ${fmtNum(rxReac, 3)}\\text{ Н}`,
            `R_y = -(P_y + \\Phi_y) = -(${fmtNum(state.daActiveFy, 2)} + ${fmtNum(phiY, 2)}) = ${fmtNum(ryReac, 3)}\\text{ Н}`,
            `R = \\sqrt{R_x^2 + R_y^2} = ${fmtNum(rReacMag, 3)}\\text{ Н}`,
          ],
          result: `|Φ| = ${fmtNum(phiMag, 2)} Н, реакция связи R = ${fmtNum(rReacMag, 2)} Н`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'dalembert',
        kind: 'transl',
        phiTau: roundClean(phiMag),
        phiN: 0,
        phiMag: roundClean(phiMag),
        phiX: roundClean(phiX),
        phiY: roundClean(phiY),
        mPhi: 0,
        mOPhi: 0,
        jo: roundClean(state.daJc),
        rxReac: roundClean(rxReac),
        ryReac: roundClean(ryReac),
        rReacMag: roundClean(rReacMag),
        mReac: 0,
        steps,
      };
    }

    if (state.daKind === 'rot') {
      const rc = Math.max(0, state.daRc);
      const jc = Math.max(0, state.daJc);
      const jo = jc + m * rc * rc;
      const phiAng = degToRad(state.daPhiAngleDeg);
      // Единичные векторы: e_r (от O к C), e_t (поворотом e_r на +90° CCW)
      const erx = Math.cos(phiAng);
      const ery = Math.sin(phiAng);
      const etx = -Math.sin(phiAng);
      const ety = Math.cos(phiAng);

      // a_C^n направлено к O (-e_r) => Φ^n направлено ОТ O (+e_r)
      const phiN = m * rc * state.daOmega * state.daOmega;
      // a_C^tau направлено по ε*e_t => Φ^tau направлено по -ε*e_t
      const phiTau = m * rc * Math.abs(state.daEpsilon);
      const phiX = phiN * erx - m * rc * state.daEpsilon * etx;
      const phiY = phiN * ery - m * rc * state.daEpsilon * ety;
      const phiMag = Math.hypot(phiX, phiY);

      const mPhi = -jc * state.daEpsilon;
      const mOPhi = -jo * state.daEpsilon;

      const rxReac = -(state.daActiveFx + phiX);
      const ryReac = -(state.daActiveFy + phiY);
      const rReacMag = Math.hypot(rxReac, ryReac);
      const mReac = -(state.daActiveMc + mOPhi);

      const steps: DynamicsStep[] = [
        {
          title: 'Главный вектор сил инерции (Φ^n и Φ^τ)',
          explanation:
            'Центробежная сила инерции Φ^n направлена от оси вращения O через центр масс C; касательная Φ^τ — противоположно касательному ускорению.',
          formulas: [
            `\\Phi^n = m r_C \\omega^2 = ${fmtNum(m, 2)}\\cdot ${fmtNum(rc, 3)}\\cdot ${fmtNum(state.daOmega, 2)}^2 = ${fmtNum(phiN, 3)}\\text{ Н}`,
            `\\Phi^\\tau = m r_C |\\varepsilon| = ${fmtNum(m, 2)}\\cdot ${fmtNum(rc, 3)}\\cdot ${fmtNum(Math.abs(state.daEpsilon), 2)} = ${fmtNum(phiTau, 3)}\\text{ Н}`,
            `\\Phi = \\sqrt{(\\Phi^n)^2 + (\\Phi^\\tau)^2} = ${fmtNum(phiMag, 3)}\\text{ Н}`,
          ],
        },
        {
          title: 'Главный момент сил инерции M^Φ и M_O^Φ',
          explanation:
            'По теореме Гюйгенса–Штейнера момент инерции относительно оси O равен J_O = J_C + m·r_C². Момент пары сил инерции направлен против ε.',
          formulas: [
            `J_O = J_C + m r_C^2 = ${fmtNum(jc, 3)} + ${fmtNum(m, 2)}\\cdot ${fmtNum(rc, 3)}^2 = ${fmtNum(jo, 4)}\\text{ кг}\\cdot\\text{м}^2`,
            `M_C^\\Phi = -J_C\\varepsilon = ${fmtNum(mPhi, 3)}\\text{ Н}\\cdot\\text{м}, \\quad M_O^\\Phi = -J_O\\varepsilon = ${fmtNum(mOPhi, 3)}\\text{ Н}\\cdot\\text{м}`,
          ],
        },
        {
          title: 'Динамическая реакция оси вращения O',
          explanation:
            'Из уравнений кинетостатики находим составляющие реакции подшипника (R_Ox, R_Oy) и невязку вращающего момента.',
          formulas: [
            `R_{Ox} = -(P_x + \\Phi_x) = ${fmtNum(rxReac, 3)}\\text{ Н}, \\quad R_{Oy} = -(P_y + \\Phi_y) = ${fmtNum(ryReac, 3)}\\text{ Н}`,
            `R_O = \\sqrt{R_{Ox}^2 + R_{Oy}^2} = ${fmtNum(rReacMag, 3)}\\text{ Н}`,
            `M_{\\text{уравн}} = -(M_O^a + M_O^\\Phi) = ${fmtNum(mReac, 3)}\\text{ Н}\\cdot\\text{м}`,
          ],
          result: `|Φ| = ${fmtNum(phiMag, 2)} Н, M_O^Φ = ${fmtNum(mOPhi, 2)} Н·м, R_O = ${fmtNum(rReacMag, 2)} Н`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'dalembert',
        kind: 'rot',
        phiTau: roundClean(phiTau),
        phiN: roundClean(phiN),
        phiMag: roundClean(phiMag),
        phiX: roundClean(phiX),
        phiY: roundClean(phiY),
        mPhi: roundClean(mPhi),
        mOPhi: roundClean(mOPhi),
        jo: roundClean(jo, 4),
        rxReac: roundClean(rxReac),
        ryReac: roundClean(ryReac),
        rReacMag: roundClean(rReacMag),
        mReac: roundClean(mReac),
        steps,
      };
    }

    // Planar motion
    const ang = degToRad(state.daAcAngleDeg);
    const phiX = -m * state.daAc * Math.cos(ang);
    const phiY = -m * state.daAc * Math.sin(ang);
    const phiMag = m * Math.abs(state.daAc);
    const mPhi = -Math.max(0, state.daJc) * state.daEpsilon;
    const rxReac = -(state.daActiveFx + phiX);
    const ryReac = -(state.daActiveFy + phiY);
    const rReacMag = Math.hypot(rxReac, ryReac);
    const mReac = -(state.daActiveMc + mPhi);

    const steps: DynamicsStep[] = [
      {
        title: 'Главный вектор и момент сил инерции (плоское движение)',
        explanation:
          'При приведении сил инерции к центру масс C получаем главный вектор Φ = −m·a_C и пару сил инерции с моментом M^Φ = −J_C·ε.',
        formulas: [
          `\\Phi = -m\\bar{a}_C \\implies \\Phi_x = ${fmtNum(phiX, 3)}\\text{ Н}, \\; \\Phi_y = ${fmtNum(phiY, 3)}\\text{ Н}, \\; |\\Phi| = ${fmtNum(phiMag, 3)}\\text{ Н}`,
          `M_C^\\Phi = -J_C\\varepsilon = -${fmtNum(state.daJc, 3)}\\cdot (${fmtNum(state.daEpsilon, 2)}) = ${fmtNum(mPhi, 3)}\\text{ Н}\\cdot\\text{м}`,
        ],
      },
      {
        title: 'Уравнения кинетостатики (ΣX = 0, ΣY = 0, ΣM_C = 0)',
        explanation: 'Реакции связей и требуемый момент находим из трёх уравнений равновесия плоской системы.',
        formulas: [
          `R_x = -(P_x + \\Phi_x) = ${fmtNum(rxReac, 3)}\\text{ Н}, \\quad R_y = -(P_y + \\Phi_y) = ${fmtNum(ryReac, 3)}\\text{ Н}`,
          `M_{\\text{связи}} = -(M_C^a + M_C^\\Phi) = ${fmtNum(mReac, 3)}\\text{ Н}\\cdot\\text{м}`,
        ],
        result: `|Φ| = ${fmtNum(phiMag, 2)} Н, M_C^Φ = ${fmtNum(mPhi, 2)} Н·м, R = ${fmtNum(rReacMag, 2)} Н`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'dalembert',
      kind: 'planar',
      phiTau: roundClean(phiMag),
      phiN: 0,
      phiMag: roundClean(phiMag),
      phiX: roundClean(phiX),
      phiY: roundClean(phiY),
      mPhi: roundClean(mPhi),
      mOPhi: roundClean(mPhi),
      jo: roundClean(state.daJc),
      rxReac: roundClean(rxReac),
      ryReac: roundClean(ryReac),
      rReacMag: roundClean(rReacMag),
      mReac: roundClean(mReac),
      steps,
    };
  }

  if (state.mode === 'virtual_work') {
    const G = state.vwLoadG;
    if (G <= 0) return { ok: false, error: 'Нагрузка G должна быть положительной.' };

    if (state.vwKind === 'lever') {
      if (state.vwArmA <= 0 || state.vwArmB <= 0) {
        return { ok: false, error: 'Плечи рычага a и b должны быть положительными.' };
      }
      const sinAlpha = Math.sin(degToRad(state.vwEffortAngleDeg));
      if (Math.abs(sinAlpha) < 1e-4) {
        return { ok: false, error: 'Сила P не может действовать вдоль оси рычага (sin α = 0).' };
      }
      const effortP = (G * state.vwArmA) / (state.vwArmB * sinAlpha);
      const dPhi = 0.01; // рад (малое возможное перемещение)
      const deltaSA = state.vwArmA * dPhi;
      const deltaSB = state.vwArmB * dPhi;
      const rx = -effortP * Math.cos(degToRad(state.vwEffortAngleDeg));
      const ry = G + effortP * sinAlpha;
      const reactionR = Math.hypot(rx, ry);
      const vwCheck = -G * deltaSA + effortP * sinAlpha * deltaSB;

      const steps: DynamicsStep[] = [
        {
          title: 'Задаём возможное перемещение δφ рычага (1 степень свободы)',
          explanation:
            'Сообщаем рычагу малый поворот δφ вокруг опоры O. Идеальная реакция шарнира O работы не совершает.',
          formulas: [
            `\\delta s_A = a\\,\\delta\\varphi = ${fmtNum(state.vwArmA, 2)}\\,\\delta\\varphi, \\quad \\delta s_B = b\\,\\delta\\varphi = ${fmtNum(state.vwArmB, 2)}\\,\\delta\\varphi`,
          ],
        },
        {
          title: 'Уравнение принципа возможных перемещений (Лагранжа) ΣδA_i^a = 0',
          explanation: 'Сумма элементарных работ всех активных сил на возможном перемещении равна нулю.',
          formulas: [
            `-G\\cdot \\delta s_A + P\\sin\\alpha\\cdot \\delta s_B = 0`,
            `(-G\\cdot a + P\\sin\\alpha\\cdot b)\\,\\delta\\varphi = 0 \\implies P = \\frac{G\\cdot a}{b\\sin\\alpha}`,
            `P = \\frac{${fmtNum(G, 1)}\\cdot ${fmtNum(state.vwArmA, 2)}}{${fmtNum(state.vwArmB, 2)}\\cdot\\sin(${fmtNum(state.vwEffortAngleDeg, 1)}^\\circ)} = ${fmtNum(effortP, 3)}\\text{ Н}`,
          ],
          result: `Уравновешивающая сила P = ${fmtNum(effortP, 2)} Н (выигрыш в силе G/P = ${fmtNum(G / Math.abs(effortP), 2)})`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'virtual_work',
        kind: 'lever',
        effortP: roundClean(effortP),
        effortPReal: roundClean(effortP),
        reactionR: roundClean(reactionR),
        mechAdvantage: roundClean(G / Math.abs(effortP), 3),
        deltaSA: roundClean(deltaSA, 5),
        deltaSB: roundClean(deltaSB, 5),
        virtualWorkCheck: roundClean(vwCheck, 6),
        steps,
      };
    }

    if (state.vwKind === 'wedge') {
      const alpha = degToRad(state.vwSlopeDeg);
      if (state.vwSlopeDeg <= 0 || state.vwSlopeDeg >= 89) {
        return { ok: false, error: 'Угол клина α должен быть в диапазоне (0°; 89°).' };
      }
      const isHoriz = state.vwWedgeForceDir === 'horizontal';
      const effortP = isHoriz ? G * Math.tan(alpha) : G * Math.sin(alpha);
      const reactionR = isHoriz ? G / Math.cos(alpha) : G * Math.cos(alpha);
      const deltaSB = 0.01;
      const deltaSA = isHoriz ? deltaSB * Math.tan(alpha) : deltaSB * Math.sin(alpha);
      const vwCheck = effortP * deltaSB - G * deltaSA;

      const steps: DynamicsStep[] = [
        {
          title: 'Связь возможных перемещений на клине (наклонной плоскости)',
          explanation: isHoriz
            ? 'При горизонтальном сдвиге δx подъём груза составляет δy = δx·tg α.'
            : 'При сдвиге δs вдоль склона подъём груза составляет δy = δs·sin α.',
          formulas: [
            isHoriz ? `\\delta y = \\delta x \\cdot \\operatorname{tg}\\alpha` : `\\delta y = \\delta s \\cdot \\sin\\alpha`,
          ],
        },
        {
          title: 'Принцип возможных перемещений ΣδA_i^a = 0',
          explanation: 'Сокращая на малое возможное перемещение, выражаем удерживающую силу P.',
          formulas: [
            isHoriz
              ? `P\\,\\delta x - G\\,\\delta y = 0 \\implies P = G\\operatorname{tg}\\alpha = ${fmtNum(G, 1)}\\cdot\\operatorname{tg}(${fmtNum(state.vwSlopeDeg, 1)}^\\circ) = ${fmtNum(effortP, 3)}\\text{ Н}`
              : `P\\,\\delta s - G\\,\\delta y = 0 \\implies P = G\\sin\\alpha = ${fmtNum(G, 1)}\\cdot\\sin(${fmtNum(state.vwSlopeDeg, 1)}^\\circ) = ${fmtNum(effortP, 3)}\\text{ Н}`,
          ],
          result: `Удерживающая сила P = ${fmtNum(effortP, 2)} Н, нормальная реакция N = ${fmtNum(reactionR, 2)} Н`,
          status: 'verified',
        },
      ];

      return {
        ok: true,
        mode: 'virtual_work',
        kind: 'wedge',
        effortP: roundClean(effortP),
        effortPReal: roundClean(effortP),
        reactionR: roundClean(reactionR),
        mechAdvantage: roundClean(G / effortP, 3),
        deltaSA: roundClean(deltaSA, 5),
        deltaSB: roundClean(deltaSB, 5),
        virtualWorkCheck: roundClean(vwCheck, 6),
        steps,
      };
    }

    // Pulley (полиспаст)
    const k = Math.max(1, Math.round(state.vwPulleyK));
    const eta = Math.min(1, Math.max(0.1, state.vwPulleyEta));
    const effortP = G / k;
    const effortPReal = effortP / eta;
    const deltaSA = 0.01;
    const deltaSB = k * deltaSA;
    const vwCheck = effortP * deltaSB - G * deltaSA;

    const steps: DynamicsStep[] = [
      {
        title: 'Связь возможных перемещений в полиспасте',
        explanation:
          `При подъёме груза на высоту δh требуется вытянуть δs = ${k}·δh свободного конца троса (кратность k = ${k}).`,
        formulas: [`\\delta s_P = k \\cdot \\delta h_G = ${k}\\,\\delta h_G`],
      },
      {
        title: 'Равновесие по принципу Лагранжа (идеальная система)',
        explanation: 'При идеальных связях работа реакций равна нулю; дополнительно сравниваем с реальным КПД η.',
        formulas: [
          `P\\,\\delta s_P - G\\,\\delta h_G = (kP - G)\\,\\delta h_G = 0 \\implies P_{\\text{ид}} = \\frac{G}{k} = \\frac{${fmtNum(G, 1)}}{${k}} = ${fmtNum(effortP, 3)}\\text{ Н}`,
          `\\text{С учётом КПД } \\eta = ${fmtNum(eta, 2)}: \\quad P_{\\text{реал}} = \\frac{P_{\\text{ид}}}{\\eta} = ${fmtNum(effortPReal, 3)}\\text{ Н}`,
        ],
        result: `P_ид = ${fmtNum(effortP, 2)} Н (выигрыш в силе ${k}×), с учётом КПД: ${fmtNum(effortPReal, 2)} Н`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'virtual_work',
      kind: 'pulley',
      effortP: roundClean(effortP),
      effortPReal: roundClean(effortPReal),
      reactionR: roundClean(G + effortP),
      mechAdvantage: k,
      deltaSA: roundClean(deltaSA, 5),
      deltaSB: roundClean(deltaSB, 5),
      virtualWorkCheck: roundClean(vwCheck, 6),
      steps,
    };
  }

  // General equation of dynamics (d'Alembert-Lagrange)
  const R = Math.max(0.01, state.geRadius);
  const m1 = Math.max(0.01, state.geM1);
  const m2 = Math.max(0, state.geM2);
  const mDrum = Math.max(0, state.geMDrum);

  if (state.geKind === 'atwood') {
    const jDrum = 0.5 * mDrum * R * R;
    const effMass = m1 + m2 + 0.5 * mDrum;
    const accel = ((m1 - m2) * g) / effMass;
    const epsilon = accel / R;
    const t1 = m1 * (g - accel);
    const t2 = m2 * (g + accel);

    const steps: DynamicsStep[] = [
      {
        title: 'Общее уравнение динамики Σ(δA_i^a + δA_i^Φ) = 0',
        explanation:
          'При перемещении груза 1 вниз на δs груз 2 поднимается на δs, а блок поворачивается на δφ = δs/R. Идеальные реакции блока и натяжения нитей (внутренние силы) в уравнение не входят!',
        formulas: [
          `(m_1 g - m_1 a)\\,\\delta s + (-m_2 g - m_2 a)\\,\\delta s + (-J_{\\text{б}}\\varepsilon)\\,\\frac{\\delta s}{R} = 0`,
          `J_{\\text{б}} = \\frac{m_{\\text{б}} R^2}{2} = ${fmtNum(jDrum, 4)}\\text{ кг}\\cdot\\text{м}^2, \\quad \\varepsilon = \\frac{a}{R}`,
        ],
      },
      {
        title: 'Вычисление ускорения a и натяжений ветвей нити',
        explanation: 'После нахождения ускорения из общего уравнения динамики натяжения определяем по закону Ньютона для каждого груза.',
        formulas: [
          `a = \\frac{(m_1 - m_2)g}{m_1 + m_2 + \\tfrac{1}{2}m_{\\text{б}}} = \\frac{(${fmtNum(m1, 2)} - ${fmtNum(m2, 2)})\\cdot ${fmtNum(g, 2)}}{${fmtNum(effMass, 2)}} = ${fmtNum(accel, 3)}\\text{ м/с}^2`,
          `T_1 = m_1(g - a) = ${fmtNum(t1, 2)}\\text{ Н}, \\quad T_2 = m_2(g + a) = ${fmtNum(t2, 2)}\\text{ Н}`,
          `\\varepsilon = \\frac{a}{R} = ${fmtNum(epsilon, 3)}\\text{ рад/с}^2`,
        ],
        result: `a = ${fmtNum(accel, 3)} м/с², T₁ = ${fmtNum(t1, 2)} Н, T₂ = ${fmtNum(t2, 2)} Н`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'general_equation',
      kind: 'atwood',
      accel: roundClean(accel, 3),
      epsilon: roundClean(epsilon, 3),
      tension1: roundClean(t1, 2),
      tension2: roundClean(t2, 2),
      frictionForce: 0,
      minFrictionNoSlip: 0,
      shapeCoeffC: 0.5,
      jDrum: roundClean(jDrum, 4),
      steps,
    };
  }

  if (state.geKind === 'rolling_slope') {
    const alpha = degToRad(state.geSlopeDeg);
    const c = state.geRollShape === 'disk' ? 0.5 : state.geRollShape === 'ring' ? 1 : 0.4;
    const shapeName =
      state.geRollShape === 'disk'
        ? 'однородный диск / цилиндр (c = 1/2)'
        : state.geRollShape === 'ring'
          ? 'кольцо / тонкая труба (c = 1)'
          : 'однородный шар (c = 2/5)';
    const jC = c * mDrum * R * R;
    const accel = (g * Math.sin(alpha)) / (1 + c);
    const epsilon = accel / R;
    const frictionForce = (c / (1 + c)) * mDrum * g * Math.sin(alpha);
    const minFrictionNoSlip = (c / (1 + c)) * Math.tan(alpha);

    const steps: DynamicsStep[] = [
      {
        title: 'Общее уравнение динамики для качения без скольжения',
        explanation: `Тело: ${shapeName}. При возможном перемещении δs вдоль склона угол поворота δφ = δs/R. Трение покоя в мгновенном центре скоростей работы не совершает!`,
        formulas: [
          `\\left(mg\\sin\\alpha - ma_C\\right)\\delta s - J_C\\varepsilon\\,\\frac{\\delta s}{R} = 0`,
          `J_C = c\\,mR^2 = ${fmtNum(c, 2)}\\cdot ${fmtNum(mDrum, 2)}\\cdot ${fmtNum(R, 2)}^2 = ${fmtNum(jC, 4)}\\text{ кг}\\cdot\\text{м}^2`,
        ],
      },
      {
        title: 'Ускорение центра масс, сила трения и условие без проскальзывания',
        explanation: 'Для отсутствия проскальзывания коэффициент трения покоя должен быть не меньше f_min.',
        formulas: [
          `a_C = \\frac{g\\sin\\alpha}{1 + c} = \\frac{${fmtNum(g, 2)}\\cdot\\sin(${fmtNum(state.geSlopeDeg, 1)}^\\circ)}{1 + ${fmtNum(c, 2)}} = ${fmtNum(accel, 3)}\\text{ м/с}^2`,
          `\\varepsilon = \\frac{a_C}{R} = ${fmtNum(epsilon, 3)}\\text{ рад/с}^2`,
          `F_{\\text{тр}} = \\frac{c}{1+c}mg\\sin\\alpha = ${fmtNum(frictionForce, 2)}\\text{ Н}`,
          `f_{\\min} = \\frac{c}{1+c}\\operatorname{tg}\\alpha = ${fmtNum(minFrictionNoSlip, 3)}`,
        ],
        result:
          state.geFriction >= minFrictionNoSlip
            ? `a_C = ${fmtNum(accel, 3)} м/с² — качение без проскальзывания (f = ${fmtNum(state.geFriction, 2)} ≥ ${fmtNum(minFrictionNoSlip, 3)})`
            : `Внимание: f = ${fmtNum(state.geFriction, 2)} < f_min = ${fmtNum(minFrictionNoSlip, 3)} — возможно проскальзывание!`,
        status: 'verified',
      },
    ];

    return {
      ok: true,
      mode: 'general_equation',
      kind: 'rolling_slope',
      accel: roundClean(accel, 3),
      epsilon: roundClean(epsilon, 3),
      tension1: 0,
      tension2: 0,
      frictionForce: roundClean(frictionForce, 2),
      minFrictionNoSlip: roundClean(minFrictionNoSlip, 3),
      shapeCoeffC: c,
      jDrum: roundClean(jC, 4),
      steps,
    };
  }

  // incline_drum: hanging mass m1 pulls block m2 up slope alpha with friction f, over drum mDrum
  const alpha = degToRad(state.geSlopeDeg);
  const jDrum = 0.5 * mDrum * R * R;
  const frictionForce = state.geFriction * m2 * g * Math.cos(alpha);
  const driveForce = m1 * g - m2 * g * Math.sin(alpha) - frictionForce;
  const effMass = m1 + m2 + 0.5 * mDrum;
  const accel = driveForce > 0 ? driveForce / effMass : 0;
  const epsilon = accel / R;
  const t1 = m1 * (g - accel);
  const t2 = m2 * (g * Math.sin(alpha) + accel) + frictionForce;

  const steps: DynamicsStep[] = [
    {
      title: 'Общее уравнение динамики: груз m₁ + склон (m₂, α, f) + блок',
      explanation:
        'Сила тяжести груза m₁ тянет систему; составляющая веса m₂g·sin α и сила трения f·m₂g·cos α препятствуют подъёму.',
      formulas: [
        `F_{\\text{тр}} = f m_2 g \\cos\\alpha = ${fmtNum(state.geFriction, 2)}\\cdot ${fmtNum(m2, 1)}\\cdot ${fmtNum(g, 2)}\\cdot\\cos(${fmtNum(state.geSlopeDeg, 1)}^\\circ) = ${fmtNum(frictionForce, 2)}\\text{ Н}`,
        `\\left(m_1 g - m_2 g\\sin\\alpha - F_{\\text{тр}} - (m_1 + m_2 + \\tfrac{1}{2}m_{\\text{б}})a\\right)\\delta s = 0`,
      ],
    },
    {
      title: 'Ускорение системы и натяжения нитей',
      explanation: 'При положительной движущей силе вычисляем ускорение, угловое ускорение блока и натяжения ветвей.',
      formulas: [
        `a = \\frac{m_1 g - m_2 g\\sin\\alpha - F_{\\text{тр}}}{m_1 + m_2 + \\tfrac{1}{2}m_{\\text{б}}} = ${fmtNum(accel, 3)}\\text{ м/с}^2`,
        `\\varepsilon = \\frac{a}{R} = ${fmtNum(epsilon, 3)}\\text{ рад/с}^2`,
        `T_1 = m_1(g - a) = ${fmtNum(t1, 2)}\\text{ Н}, \\quad T_2 = ${fmtNum(t2, 2)}\\text{ Н}`,
      ],
      result:
        driveForce > 0
          ? `a = ${fmtNum(accel, 3)} м/с², T₁ = ${fmtNum(t1, 2)} Н, T₂ = ${fmtNum(t2, 2)} Н`
          : 'Движущей силы недостаточно для подъёма груза m₂ (a = 0).',
      status: 'verified',
    },
  ];

  return {
    ok: true,
    mode: 'general_equation',
    kind: 'incline_drum',
    accel: roundClean(accel, 3),
    epsilon: roundClean(epsilon, 3),
    tension1: roundClean(t1, 2),
    tension2: roundClean(t2, 2),
    frictionForce: roundClean(frictionForce, 2),
    minFrictionNoSlip: 0,
    shapeCoeffC: 0.5,
    jDrum: roundClean(jDrum, 4),
    steps,
  };
}
