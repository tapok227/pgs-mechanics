import {
  Vec3,
  degToRad,
  directionCosines,
  DirectionCosines,
  fmtNum,
  fmtSigned,
  fmtVec3,
  norm,
  radToDeg,
  roundClean,
} from '@/core/math';

export type ForceDimensionMode = '2d' | '3d';
export type ForceInputMode = 'polar' | 'components';

export interface ConvergentForceItem {
  id: string;
  label: string;
  magnitude: number;
  angleDeg: number;
  px: number;
  py: number;
  pz: number;
}

export interface ConvergentForcesState {
  mode: ForceDimensionMode;
  inputMode: ForceInputMode;
  forces: ConvergentForceItem[];
}

export interface ResolvedForceItem {
  id: string;
  label: string;
  px: number;
  py: number;
  pz: number;
  magnitude: number;
  angleDeg: number;
}

export interface ConvergentForcesResult {
  resolved: ResolvedForceItem[];
  resultant: Vec3;
  resultantMag: number;
  resultantAngleDeg: number;
  cosines: DirectionCosines;
  equilibrant: Vec3;
  isEquilibrium: boolean;
  polygonVertices: Vec3[];
  steps: {
    title: string;
    explanation: string;
    formulas: string[];
    result?: string;
    status?: 'default' | 'verified';
  }[];
}

export interface ConvergentPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: ConvergentForcesState;
}

export const CONVERGENT_PRESETS: ConvergentPreset[] = [
  {
    id: 'pdf-4forces-2d',
    label: '4 силы 2D',
    badge: '§2',
    description: 'Типовая плоская система из четырёх сходящихся сил (модули и углы).',
    value: {
      mode: '2d',
      inputMode: 'polar',
      forces: [
        { id: 'f1', label: 'F₁', magnitude: 10, angleDeg: 30, px: 8.66, py: 5, pz: 0 },
        { id: 'f2', label: 'F₂', magnitude: 15, angleDeg: 120, px: -7.5, py: 12.99, pz: 0 },
        { id: 'f3', label: 'F₃', magnitude: 8, angleDeg: -135, px: -5.657, py: -5.657, pz: 0 },
        { id: 'f4', label: 'F₄', magnitude: 12, angleDeg: -30, px: 10.392, py: -6, pz: 0 },
      ],
    },
  },
  {
    id: 'eq-3forces',
    label: 'Равновесие 3 сил',
    badge: '§2.2',
    description: 'Груз G = 10 кН подвешен на двух стержнях под углами 30° и 60° к горизонту.',
    value: {
      mode: '2d',
      inputMode: 'polar',
      forces: [
        { id: 'f1', label: 'S₁', magnitude: 5, angleDeg: 150, px: -4.33, py: 2.5, pz: 0 },
        { id: 'f2', label: 'S₂', magnitude: 8.6603, angleDeg: 60, px: 4.33, py: 7.5, pz: 0 },
        { id: 'f3', label: 'G', magnitude: 10, angleDeg: -90, px: 0, py: -10, pz: 0 },
      ],
    },
  },
  {
    id: 'spatial-3d',
    label: 'Система 3D',
    badge: '3D',
    description: 'Пространственная система сходящихся сил, заданная проекциями на оси x, y, z.',
    value: {
      mode: '3d',
      inputMode: 'components',
      forces: [
        { id: 'f1', label: 'P₁', magnitude: 0, angleDeg: 0, px: 12, py: -4, pz: 8 },
        { id: 'f2', label: 'P₂', magnitude: 0, angleDeg: 0, px: -6, py: 10, pz: 5 },
        { id: 'f3', label: 'P₃', magnitude: 0, angleDeg: 0, px: 4, py: 6, pz: -7 },
      ],
    },
  },
  {
    id: 'bracket-3',
    label: 'Кронштейн (3 силы)',
    badge: 'ПГС',
    description: 'Три усилия в узле строительного кронштейна.',
    value: {
      mode: '2d',
      inputMode: 'components',
      forces: [
        { id: 'f1', label: 'N₁', magnitude: 0, angleDeg: 0, px: 14, py: 0, pz: 0 },
        { id: 'f2', label: 'N₂', magnitude: 0, angleDeg: 0, px: -6, py: 10, pz: 0 },
        { id: 'f3', label: 'P', magnitude: 0, angleDeg: 0, px: 0, py: -18, pz: 0 },
      ],
    },
  },
];

export function solveConvergentForces(state: ConvergentForcesState): ConvergentForcesResult {
  const is3D = state.mode === '3d';
  const usePolar = !is3D && state.inputMode === 'polar';

  const resolved: ResolvedForceItem[] = state.forces.map((f) => {
    if (usePolar) {
      const rad = degToRad(f.angleDeg);
      const px = roundClean(f.magnitude * Math.cos(rad), 4);
      const py = roundClean(f.magnitude * Math.sin(rad), 4);
      return {
        id: f.id,
        label: f.label || 'F',
        px,
        py,
        pz: 0,
        magnitude: roundClean(Math.abs(f.magnitude), 4),
        angleDeg: roundClean(f.angleDeg, 2),
      };
    }
    const pz = is3D ? f.pz : 0;
    const mag = norm({ x: f.px, y: f.py, z: pz });
    const ang = radToDeg(Math.atan2(f.py, f.px));
    return {
      id: f.id,
      label: f.label || 'F',
      px: roundClean(f.px, 4),
      py: roundClean(f.py, 4),
      pz: roundClean(pz, 4),
      magnitude: roundClean(mag, 4),
      angleDeg: roundClean(ang, 2),
    };
  });

  const rx = roundClean(
    resolved.reduce((s, f) => s + f.px, 0),
    4
  );
  const ry = roundClean(
    resolved.reduce((s, f) => s + f.py, 0),
    4
  );
  const rz = roundClean(
    is3D ? resolved.reduce((s, f) => s + f.pz, 0) : 0,
    4
  );

  const resultant: Vec3 = { x: rx, y: ry, z: rz };
  const resultantMag = roundClean(norm(resultant), 4);
  const resultantAngleDeg =
    resultantMag < 1e-9 ? 0 : roundClean(radToDeg(Math.atan2(ry, rx)), 2);
  const cosines = directionCosines(resultant);
  const equilibrant: Vec3 = {
    x: roundClean(-rx, 4),
    y: roundClean(-ry, 4),
    z: roundClean(-rz, 4),
  };
  const isEquilibrium = resultantMag < 1e-2;

  const polygonVertices: Vec3[] = [{ x: 0, y: 0, z: 0 }];
  for (const f of resolved) {
    const last = polygonVertices[polygonVertices.length - 1];
    polygonVertices.push({
      x: roundClean(last.x + f.px, 4),
      y: roundClean(last.y + f.py, 4),
      z: roundClean(last.z + f.pz, 4),
    });
  }

  const projFormulasX = resolved.map((f, idx) => fmtSigned(f.px, '', 3, idx === 0)).join('');
  const projFormulasY = resolved.map((f, idx) => fmtSigned(f.py, '', 3, idx === 0)).join('');
  const projFormulasZ = resolved.map((f, idx) => fmtSigned(f.pz, '', 3, idx === 0)).join('');

  const step1Formulas: string[] = [
    `R_x = \\sum P_{ix} = ${projFormulasX || '0'} = ${fmtNum(rx, 3)}\\;\\text{кН}`,
    `R_y = \\sum P_{iy} = ${projFormulasY || '0'} = ${fmtNum(ry, 3)}\\;\\text{кН}`,
  ];
  if (is3D) {
    step1Formulas.push(
      `R_z = \\sum P_{iz} = ${projFormulasZ || '0'} = ${fmtNum(rz, 3)}\\;\\text{кН}`
    );
  }

  const step2Formula = is3D
    ? `R = \\sqrt{R_x^2 + R_y^2 + R_z^2} = \\sqrt{(${fmtNum(rx, 3)})^2 + (${fmtNum(ry, 3)})^2 + (${fmtNum(rz, 3)})^2} = ${fmtNum(resultantMag, 3)}\\;\\text{кН}`
    : `R = \\sqrt{R_x^2 + R_y^2} = \\sqrt{(${fmtNum(rx, 3)})^2 + (${fmtNum(ry, 3)})^2} = ${fmtNum(resultantMag, 3)}\\;\\text{кН}`;

  const step3Formulas: string[] = is3D
    ? [
        `\\cos\\alpha = \\frac{R_x}{R} = ${fmtNum(cosines.cosAlpha, 4)} \\implies \\alpha = ${fmtNum(cosines.alphaDeg, 2)}^\\circ`,
        `\\cos\\beta = \\frac{R_y}{R} = ${fmtNum(cosines.cosBeta, 4)} \\implies \\beta = ${fmtNum(cosines.betaDeg, 2)}^\\circ`,
        `\\cos\\gamma = \\frac{R_z}{R} = ${fmtNum(cosines.cosGamma, 4)} \\implies \\gamma = ${fmtNum(cosines.gammaDeg, 2)}^\\circ`,
      ]
    : [
        `\\cos\\alpha = \\frac{R_x}{R} = ${fmtNum(cosines.cosAlpha, 4)}, \\quad \\cos\\beta = \\frac{R_y}{R} = ${fmtNum(cosines.cosBeta, 4)}`,
        `\\theta = \\operatorname{atan2}(R_y, R_x) = ${fmtNum(resultantAngleDeg, 2)}^\\circ`,
      ];

  const steps: ConvergentForcesResult['steps'] = [
    {
      title: 'Проекции сил на оси координат и суммы проекций',
      explanation: usePolar
        ? 'Каждую силу раскладываем на проекции P_x = P·cos(α), P_y = P·sin(α) и суммируем алгебраически.'
        : 'Суммируем заданные проекции всех сил системы по каждой координатной оси.',
      formulas: step1Formulas,
    },
    {
      title: 'Модуль равнодействующей силы R',
      explanation: 'По теореме Пифагора вычисляем длину замыкающего вектора силового многоугольника.',
      formulas: [step2Formula],
    },
    {
      title: 'Направляющие косинусы и направление равнодействующей',
      explanation:
        resultantMag < 1e-9
          ? 'Равнодействующая равна нулю — направление не определено.'
          : 'Направляющие косинусы определяют углы вектора R с положительными направлениями осей.',
      formulas:
        resultantMag < 1e-9 ? ['\\bar{R} = \\bar{0}'] : step3Formulas,
    },
    {
      title: 'Уравновешивающая сила и проверка равновесия',
      explanation: isEquilibrium
        ? 'Силовой многоугольник замкнут: сумма проекций всех сил близка к нулю.'
        : 'Для приведения системы в равновесие необходимо приложить уравновешивающую силу P_ур = −R.',
      formulas: [
        is3D
          ? `\\bar{P}_{\\text{ур}} = -\\bar{R} = ${fmtVec3(equilibrant, 3)}\\;\\text{кН}`
          : `\\bar{P}_{\\text{ур}} = -\\bar{R} = (${fmtNum(equilibrant.x, 3)};\\; ${fmtNum(equilibrant.y, 3)})\\;\\text{кН}`,
      ],
      result: isEquilibrium
        ? `Система находится в равновесии: |R| = ${fmtNum(resultantMag, 3)} кН ≈ 0.`
        : `Система НЕ уравновешена: |R| = ${fmtNum(resultantMag, 3)} кН. Требуется P_ур = ${fmtNum(resultantMag, 3)} кН.`,
      status: isEquilibrium ? 'verified' : 'default',
    },
  ];

  return {
    resolved,
    resultant,
    resultantMag,
    resultantAngleDeg,
    cosines,
    equilibrant,
    isEquilibrium,
    polygonVertices,
    steps,
  };
}
