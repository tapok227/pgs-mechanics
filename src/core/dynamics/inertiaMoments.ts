import { degToRad, fmtNum } from '@/core/math';
import { DynamicsStep } from './dynamicsMainTasks';

export type BodyKind =
  | 'point'
  | 'disk'
  | 'ring'
  | 'hollow-cylinder'
  | 'sphere'
  | 'rod-center'
  | 'rod-end'
  | 'rod-inclined'
  | 'plate';

export interface BodyTypeMeta {
  kind: BodyKind;
  label: string;
  formulaLatex: string;
  needsR?: boolean;
  needsInnerR?: boolean;
  needsL?: boolean;
  needsB?: boolean;
  needsAngle?: boolean;
}

export const BODY_TYPES: BodyTypeMeta[] = [
  { kind: 'disk', label: 'Диск / сплошной цилиндр', formulaLatex: 'J_{zC} = \\dfrac{mR^2}{2}', needsR: true },
  { kind: 'ring', label: 'Кольцо / тонкая труба', formulaLatex: 'J_{zC} = mR^2', needsR: true },
  { kind: 'hollow-cylinder', label: 'Полый цилиндр', formulaLatex: 'J_{zC} = \\dfrac{m(R^2 + r^2)}{2}', needsR: true, needsInnerR: true },
  { kind: 'sphere', label: 'Однородный шар', formulaLatex: 'J_{zC} = \\dfrac{2}{5}mR^2', needsR: true },
  { kind: 'rod-center', label: 'Стержень (ось через центр)', formulaLatex: 'J_{zC} = \\dfrac{ml^2}{12}', needsL: true },
  { kind: 'rod-end', label: 'Стержень (ось через конец)', formulaLatex: 'J_A = \\dfrac{ml^2}{3}', needsL: true },
  { kind: 'rod-inclined', label: 'Стержень под углом α', formulaLatex: 'J_{zC} = \\dfrac{ml^2\\sin^2\\alpha}{12}', needsL: true, needsAngle: true },
  { kind: 'plate', label: 'Прямоугольная пластинка', formulaLatex: 'J_{zC} = \\dfrac{m(a^2 + b^2)}{12}', needsL: true, needsB: true },
  { kind: 'point', label: 'Материальная точка', formulaLatex: 'J_{zC} = 0' },
];

export interface InertiaBodyItem {
  id: string;
  name: string;
  kind: BodyKind;
  m: number; // кг (можно отрицательное для выреза)
  x: number; // координата центра масс x_i, м
  y: number; // координата центра масс y_i, м
  R: number; // внешний радиус, м
  r: number; // внутренний радиус, м
  l: number; // длина (или сторона a пластинки), м
  b: number; // сторона b пластинки, м
  angleDeg: number; // угол наклона стержня, град
}

export interface InertiaState {
  axisX: number;
  axisY: number;
  bodies: InertiaBodyItem[];
}

export interface InertiaBodyComputed {
  item: InertiaBodyItem;
  meta: BodyTypeMeta;
  jSelf: number; // собственный момент J_{zC,i}
  d: number; // расстояние до оси O(axisX, axisY)
  md2: number; // переносная добавка m_i · d_i²
  jAxis: number; // вклад в J_z
}

export interface InertiaResult {
  ok: true;
  totalMass: number;
  centerMassX: number;
  centerMassY: number;
  distOC: number;
  jTotalAxis: number;
  jTotalCentroid: number;
  jCentroidCheck: number;
  checkDiff: number;
  rhoAxis: number;
  rhoCentroid: number;
  rows: InertiaBodyComputed[];
  steps: DynamicsStep[];
}

export interface InertiaError {
  ok: false;
  error: string;
}

export interface InertiaPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: InertiaState;
}

export const INERTIA_PRESETS: InertiaPreset[] = [
  {
    id: 'flywheel',
    label: 'Составной маховик',
    badge: '§5 · Диск+кольцо',
    description: 'Ступица-диск (4 кг, R = 0.25 м), обод-кольцо (6 кг, R = 0.5 м) и два симметричных стержня-спицы.',
    value: {
      axisX: 0,
      axisY: 0,
      bodies: [
        { id: 'b1', name: 'Диск (ступица)', kind: 'disk', m: 4, x: 0, y: 0, R: 0.25, r: 0.1, l: 0.5, b: 0.3, angleDeg: 90 },
        { id: 'b2', name: 'Обод (кольцо)', kind: 'ring', m: 6, x: 0, y: 0, R: 0.5, r: 0.4, l: 0.5, b: 0.3, angleDeg: 90 },
        { id: 'b3', name: 'Спица 1', kind: 'rod-center', m: 1, x: 0.25, y: 0, R: 0.2, r: 0.1, l: 0.5, b: 0.1, angleDeg: 90 },
        { id: 'b4', name: 'Спица 2', kind: 'rod-center', m: 1, x: -0.25, y: 0, R: 0.2, r: 0.1, l: 0.5, b: 0.1, angleDeg: 90 },
      ],
    },
  },
  {
    id: 'dumbbell',
    label: 'Гантель (2 шара + стержень)',
    badge: 'Штейнер',
    description: 'Два однородных шара массой по 3 кг (R = 0.15 м) на расстоянии 0.8 м, соединённые стержнем m = 2 кг.',
    value: {
      axisX: 0,
      axisY: 0,
      bodies: [
        { id: 'd1', name: 'Шар левый', kind: 'sphere', m: 3, x: -0.4, y: 0, R: 0.15, r: 0, l: 0.5, b: 0.3, angleDeg: 90 },
        { id: 'd2', name: 'Шар правый', kind: 'sphere', m: 3, x: 0.4, y: 0, R: 0.15, r: 0, l: 0.5, b: 0.3, angleDeg: 90 },
        { id: 'd3', name: 'Стержень', kind: 'rod-center', m: 2, x: 0, y: 0, R: 0.1, r: 0, l: 0.8, b: 0.1, angleDeg: 90 },
      ],
    },
  },
  {
    id: 'pulley-cutout',
    label: 'Диск с вырезом',
    badge: 'Вырез (−m)',
    description: 'Сплошной диск (8 кг, R = 0.4 м) с круглым эксцентричным отверстием (эквивалентная масса −2 кг).',
    value: {
      axisX: 0,
      axisY: 0,
      bodies: [
        { id: 'p1', name: 'Основной диск', kind: 'disk', m: 8, x: 0, y: 0, R: 0.4, r: 0, l: 0.5, b: 0.3, angleDeg: 90 },
        { id: 'p2', name: 'Вырез (отверстие)', kind: 'disk', m: -2, x: 0.2, y: 0, R: 0.15, r: 0, l: 0.5, b: 0.3, angleDeg: 90 },
      ],
    },
  },
  {
    id: 'eccentric',
    label: 'Эксцентрик (пластина + точка)',
    badge: 'Ось O ≠ C',
    description: 'Прямоугольная пластина 5 кг и точечный противовес 1.5 кг. Демонстрация связи J_z = J_{zC} + M·d_OC².',
    value: {
      axisX: 0,
      axisY: 0,
      bodies: [
        { id: 'e1', name: 'Пластина', kind: 'plate', m: 5, x: 0.3, y: 0.1, R: 0.2, r: 0, l: 0.6, b: 0.4, angleDeg: 90 },
        { id: 'e2', name: 'Полый цилиндр', kind: 'hollow-cylinder', m: 3, x: -0.25, y: 0.2, R: 0.22, r: 0.14, l: 0.4, b: 0.3, angleDeg: 90 },
        { id: 'e3', name: 'Противовес (точка)', kind: 'point', m: 1.5, x: 0.45, y: -0.35, R: 0.05, r: 0, l: 0.1, b: 0.1, angleDeg: 90 },
      ],
    },
  },
];

function computeSelfInertia(item: InertiaBodyItem): number {
  const { kind, m, R, r, l, b, angleDeg } = item;
  switch (kind) {
    case 'point':
      return 0;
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
      // Формула относительно конца стержня дана напрямую: J_A = ml²/3
      return (m * l * l) / 3;
    case 'rod-inclined': {
      const s = Math.sin(degToRad(angleDeg));
      return (m * l * l * s * s) / 12;
    }
    case 'plate':
      return (m * (l * l + b * b)) / 12;
  }
}

export function solveInertiaMoments(state: InertiaState): InertiaResult | InertiaError {
  if (!state.bodies.length) {
    return { ok: false, error: 'Добавьте хотя бы одно тело в механическую систему.' };
  }

  let totalMass = 0;
  let sumMx = 0;
  let sumMy = 0;

  for (const item of state.bodies) {
    if (!Number.isFinite(item.m) || !Number.isFinite(item.x) || !Number.isFinite(item.y)) {
      return { ok: false, error: `Проверьте числовые параметры элемента «${item.name}».` };
    }
    totalMass += item.m;
    sumMx += item.m * item.x;
    sumMy += item.m * item.y;
  }

  if (Math.abs(totalMass) < 1e-9) {
    return { ok: false, error: 'Суммарная масса системы M равна нулю — центр масс и радиус инерции не определены.' };
  }

  const centerMassX = sumMx / totalMass;
  const centerMassY = sumMy / totalMass;
  const axisX = Number.isFinite(state.axisX) ? state.axisX : 0;
  const axisY = Number.isFinite(state.axisY) ? state.axisY : 0;
  const distOC = Math.hypot(centerMassX - axisX, centerMassY - axisY);

  let jTotalAxis = 0;
  let jCentroidCheck = 0;

  const rows: InertiaBodyComputed[] = state.bodies.map((item) => {
    const meta = BODY_TYPES.find((t) => t.kind === item.kind)!;
    const jSelf = computeSelfInertia(item);
    const d = Math.hypot(item.x - axisX, item.y - axisY);
    const md2 = item.m * d * d;
    const jAxis = jSelf + md2;
    jTotalAxis += jAxis;

    const dToC = Math.hypot(item.x - centerMassX, item.y - centerMassY);
    jCentroidCheck += jSelf + item.m * dToC * dToC;

    return { item, meta, jSelf, d, md2, jAxis };
  });

  const jTotalCentroid = jTotalAxis - totalMass * distOC * distOC;
  const checkDiff = Math.abs(jTotalCentroid - jCentroidCheck);

  if (jTotalAxis < 0 || totalMass < 0) {
    return { ok: false, error: 'Получен отрицательный момент инерции или отрицательная суммарная масса. Проверьте знаки масс.' };
  }

  const rhoAxis = Math.sqrt(Math.max(0, jTotalAxis / totalMass));
  const rhoCentroid = Math.sqrt(Math.max(0, jTotalCentroid / totalMass));

  const steps: DynamicsStep[] = [
    {
      title: 'Координаты центра масс механической системы',
      explanation: 'Вычисляем центр масс C по взвешенному среднему координат центров масс входящих тел.',
      formulas: [
        `M = \\sum m_i = ${fmtNum(totalMass, 4)}\\;\\text{кг}`,
        `x_C = \\dfrac{\\sum m_i x_i}{M} = \\dfrac{${fmtNum(sumMx, 4)}}{${fmtNum(totalMass, 4)}} = ${fmtNum(centerMassX, 4)}\\;\\text{м}`,
        `y_C = \\dfrac{\\sum m_i y_i}{M} = \\dfrac{${fmtNum(sumMy, 4)}}{${fmtNum(totalMass, 4)}} = ${fmtNum(centerMassY, 4)}\\;\\text{м}`,
      ],
    },
    {
      title: 'Моменты инерции тел по теореме Гюйгенса—Штейнера',
      explanation: 'Для каждого тела находим собственный момент J_{zC,i} и добавляем переносную составляющую m_i·d_i², где d_i — расстояние до оси O.',
      formulas: rows.slice(0, 8).map(
        (r) =>
          `\\text{${r.item.name.replace(/[_{}]/g, ' ')}}: J_i = ${fmtNum(r.jSelf, 4)} + (${fmtNum(r.item.m, 3)})\\cdot(${fmtNum(r.d, 3)})^2 = ${fmtNum(r.jAxis, 4)}\\;\\text{кг}\\cdot\\text{м}^2`
      ),
      result: `Суммарный момент инерции J_z = ${fmtNum(jTotalAxis, 5)} кг·м²`,
    },
    {
      title: 'Центральный момент инерции J_{zC} и проверка',
      explanation: 'По обратной теореме Гюйгенса—Штейнера пересчитываем момент к параллельной оси, проходящей через общий центр масс C.',
      formulas: [
        `d_{OC} = \\sqrt{(x_C - x_O)^2 + (y_C - y_O)^2} = ${fmtNum(distOC, 4)}\\;\\text{м}`,
        `J_{zC} = J_z - M d_{OC}^2 = ${fmtNum(jTotalAxis, 5)} - ${fmtNum(totalMass * distOC * distOC, 5)} = ${fmtNum(jTotalCentroid, 5)}\\;\\text{кг}\\cdot\\text{м}^2`,
        `\\text{Прямой расчёт относительно } C: ${fmtNum(jCentroidCheck, 5)}\\;\\text{кг}\\cdot\\text{м}^2`,
      ],
      status: checkDiff < 1e-6 ? 'verified' : 'default',
      result: `Расхождение проверки: ${fmtNum(checkDiff, 7)} кг·м²`,
    },
    {
      title: 'Радиус инерции ρ_z и ρ_{zC}',
      explanation: 'Радиус инерции показывает, на каком расстоянии от оси можно сосредоточить всю массу системы M без изменения момента инерции.',
      formulas: [
        `\\rho_z = \\sqrt{\\dfrac{J_z}{M}} = \\sqrt{\\dfrac{${fmtNum(jTotalAxis, 5)}}{${fmtNum(totalMass, 4)}}} = ${fmtNum(rhoAxis, 4)}\\;\\text{м}`,
        `\\rho_{zC} = \\sqrt{\\dfrac{J_{zC}}{M}} = ${fmtNum(rhoCentroid, 4)}\\;\\text{м}`,
      ],
      result: `ρ_z = ${fmtNum(rhoAxis, 4)} м`,
    },
  ];

  return {
    ok: true,
    totalMass,
    centerMassX,
    centerMassY,
    distOC,
    jTotalAxis,
    jTotalCentroid,
    jCentroidCheck,
    checkDiff,
    rhoAxis,
    rhoCentroid,
    rows,
    steps,
  };
}
