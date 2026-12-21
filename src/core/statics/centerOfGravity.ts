import { degToRad, fmtNum, roundClean } from '@/core/math';

export type CogMode = 'composite' | 'polyline' | 'weighing';

export type ShapeKind = 'rect' | 'triangle' | 'circle' | 'semicircle' | 'quartercircle';
export type SemiOrient = 'up' | 'down' | 'right' | 'left';
export type QuarterOrient = '1' | '2' | '3' | '4';

export interface CompositeShape {
  id: string;
  label: string;
  kind: ShapeKind;
  sign: 1 | -1;
  x: number; // левый нижний угол (rect/tri), центр (circle/semi/quarter)
  y: number;
  w: number; // ширина / катет b / радиус r
  h: number; // высота / катет h
  orient?: SemiOrient | QuarterOrient;
}

export interface PolylineSegment {
  id: string;
  label: string;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
}

export interface WeighingState {
  wheelbaseL: number; // м
  nA: number; // кН (передняя ось, горизонтально)
  nB: number; // кН (задняя ось, горизонтально)
  tiltAlphaDeg: number; // угол подъёма задней оси, град
  nAPrime: number; // кН (передняя ось при подъёме)
  wheelRadiusR0: number; // м
}

export interface CogState {
  mode: CogMode;
  shapes: CompositeShape[];
  segments: PolylineSegment[];
  is3DLine: boolean;
  weighing: WeighingState;
}

export interface CogPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  value: CogState;
}

export const COG_PRESETS: CogPreset[] = [
  {
    id: 'plate-hole',
    label: 'Пластина с вырезом',
    badge: '§10',
    description: 'Прямоугольник 10×6 м с круглым отверстием r = 1.5 м (метод отрицательных площадей).',
    value: {
      mode: 'composite',
      shapes: [
        { id: 's1', label: 'Пластина', kind: 'rect', sign: 1, x: 0, y: 0, w: 10, h: 6 },
        { id: 's2', label: 'Отверстие', kind: 'circle', sign: -1, x: 7, y: 3, w: 1.5, h: 1.5 },
      ],
      segments: [
        { id: 'l1', label: 'AB', x1: 0, y1: 0, z1: 0, x2: 4, y2: 0, z2: 0 },
        { id: 'l2', label: 'BC', x1: 4, y1: 0, z1: 0, x2: 4, y2: 3, z2: 0 },
        { id: 'l3', label: 'CD', x1: 4, y1: 3, z1: 0, x2: 0, y2: 3, z2: 0 },
      ],
      is3DLine: false,
      weighing: { wheelbaseL: 2.6, nA: 8.5, nB: 6.5, tiltAlphaDeg: 20, nAPrime: 9.2, wheelRadiusR0: 0.3 },
    },
  },
  {
    id: 'combined-arch',
    label: 'Комбинированная фигура',
    badge: 'Разбиение',
    description: 'Прямоугольник + треугольный скос + полукруг сверху + круглый вырез.',
    value: {
      mode: 'composite',
      shapes: [
        { id: 's1', label: 'Основание', kind: 'rect', sign: 1, x: 0, y: 0, w: 6, h: 4 },
        { id: 's2', label: 'Треугольник', kind: 'triangle', sign: 1, x: 6, y: 0, w: 3, h: 4 },
        { id: 's3', label: 'Полукруг', kind: 'semicircle', sign: 1, x: 3, y: 4, w: 2, h: 2, orient: 'up' },
        { id: 's4', label: 'Вырез', kind: 'circle', sign: -1, x: 2.5, y: 2, w: 0.9, h: 0.9 },
      ],
      segments: [],
      is3DLine: false,
      weighing: { wheelbaseL: 2.6, nA: 8.5, nB: 6.5, tiltAlphaDeg: 20, nAPrime: 9.2, wheelRadiusR0: 0.3 },
    },
  },
  {
    id: 'wire-frame',
    label: 'Ломаная линия (проволока)',
    badge: '§10.2',
    description: 'Незамкнутая проволочная П-образная скоба из трёх однородных отрезков.',
    value: {
      mode: 'polyline',
      shapes: [],
      segments: [
        { id: 'l1', label: 'AB', x1: 0, y1: 0, z1: 0, x2: 0, y2: 4, z2: 0 },
        { id: 'l2', label: 'BC', x1: 0, y1: 4, z1: 0, x2: 6, y2: 4, z2: 0 },
        { id: 'l3', label: 'CD', x1: 6, y1: 4, z1: 0, x2: 6, y2: 1, z2: 0 },
      ],
      is3DLine: false,
      weighing: { wheelbaseL: 2.6, nA: 8.5, nB: 6.5, tiltAlphaDeg: 20, nAPrime: 9.2, wheelRadiusR0: 0.3 },
    },
  },
  {
    id: 'car-weighing',
    label: 'Взвешивание автомобиля',
    badge: '§10.3',
    description: 'Определение горизонтальной и вертикальной координат центра тяжести по двум взвешиваниям.',
    value: {
      mode: 'weighing',
      shapes: [],
      segments: [],
      is3DLine: false,
      weighing: { wheelbaseL: 2.6, nA: 8.5, nB: 6.5, tiltAlphaDeg: 20, nAPrime: 9.2, wheelRadiusR0: 0.32 },
    },
  },
];

export interface ShapeCalcRow {
  shape: CompositeShape;
  areaSigned: number;
  cx: number;
  cy: number;
  sx: number; // x_i * F_i
  sy: number; // y_i * F_i
}

export function calcShapeProperties(s: CompositeShape): ShapeCalcRow {
  let areaAbs = 0;
  let cx = s.x;
  let cy = s.y;
  const r = Math.max(0, s.w);
  const c43pi = (4 * r) / (3 * Math.PI);

  switch (s.kind) {
    case 'rect':
      areaAbs = Math.abs(s.w * s.h);
      cx = s.x + s.w / 2;
      cy = s.y + s.h / 2;
      break;
    case 'triangle':
      areaAbs = Math.abs(s.w * s.h) / 2;
      cx = s.x + s.w / 3;
      cy = s.y + s.h / 3;
      break;
    case 'circle':
      areaAbs = Math.PI * r * r;
      cx = s.x;
      cy = s.y;
      break;
    case 'semicircle': {
      areaAbs = (Math.PI * r * r) / 2;
      const o = (s.orient as SemiOrient) || 'up';
      if (o === 'up') cy = s.y + c43pi;
      else if (o === 'down') cy = s.y - c43pi;
      else if (o === 'right') cx = s.x + c43pi;
      else cx = s.x - c43pi;
      break;
    }
    case 'quartercircle': {
      areaAbs = (Math.PI * r * r) / 4;
      const q = (s.orient as QuarterOrient) || '1';
      if (q === '1') {
        cx = s.x + c43pi;
        cy = s.y + c43pi;
      } else if (q === '2') {
        cx = s.x - c43pi;
        cy = s.y + c43pi;
      } else if (q === '3') {
        cx = s.x - c43pi;
        cy = s.y - c43pi;
      } else {
        cx = s.x + c43pi;
        cy = s.y - c43pi;
      }
      break;
    }
  }

  const areaSigned = roundClean(s.sign * areaAbs, 4);
  cx = roundClean(cx, 4);
  cy = roundClean(cy, 4);
  return {
    shape: s,
    areaSigned,
    cx,
    cy,
    sx: roundClean(areaSigned * cx, 4),
    sy: roundClean(areaSigned * cy, 4),
  };
}

export function solveCompositeCog(shapes: CompositeShape[]) {
  const rows = shapes.map(calcShapeProperties);
  const sumF = roundClean(rows.reduce((s, r) => s + r.areaSigned, 0), 4);
  const sumSx = roundClean(rows.reduce((s, r) => s + r.sx, 0), 4);
  const sumSy = roundClean(rows.reduce((s, r) => s + r.sy, 0), 4);
  const valid = Math.abs(sumF) > 1e-6;
  const xC = valid ? roundClean(sumSx / sumF, 4) : 0;
  const yC = valid ? roundClean(sumSy / sumF, 4) : 0;

  return {
    valid,
    rows,
    sumF,
    sumSx,
    sumSy,
    xC,
    yC,
    steps: [
      {
        title: 'Разбиение фигуры и статические моменты площадей',
        explanation: 'Вырезам (отверстиям) присваивается отрицательная площадь (−F_i).',
        formulas: [
          `\\sum F_i = ${fmtNum(sumF, 3)}\\;\\text{м}^2`,
          `\\sum x_i F_i = ${fmtNum(sumSx, 3)}\\;\\text{м}^3, \\quad \\sum y_i F_i = ${fmtNum(sumSy, 3)}\\;\\text{м}^3`,
        ],
      },
      {
        title: 'Координаты центра тяжести C',
        explanation: 'Делим статические моменты на суммарную площадь фигуры.',
        formulas: valid
          ? [
              `x_C = \\frac{\\sum x_i F_i}{\\sum F_i} = \\frac{${fmtNum(sumSx, 3)}}{${fmtNum(sumF, 3)}} = ${fmtNum(xC, 3)}\\;\\text{м}`,
              `y_C = \\frac{\\sum y_i F_i}{\\sum F_i} = \\frac{${fmtNum(sumSy, 3)}}{${fmtNum(sumF, 3)}} = ${fmtNum(yC, 3)}\\;\\text{м}`,
            ]
          : ['\\sum F_i = 0 \\implies \\text{центр тяжести не определён}'],
        result: valid ? `C(${fmtNum(xC, 3)}; ${fmtNum(yC, 3)}) м.` : 'Суммарная площадь равна нулю.',
        status: valid ? ('verified' as const) : ('default' as const),
      },
    ],
  };
}

export function solvePolylineCog(segments: PolylineSegment[], is3D: boolean) {
  const rows = segments.map((seg) => {
    const z1 = is3D ? seg.z1 : 0;
    const z2 = is3D ? seg.z2 : 0;
    const L = roundClean(Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1, z2 - z1), 4);
    const cx = roundClean((seg.x1 + seg.x2) / 2, 4);
    const cy = roundClean((seg.y1 + seg.y2) / 2, 4);
    const cz = roundClean((z1 + z2) / 2, 4);
    return {
      seg,
      L,
      cx,
      cy,
      cz,
      lx: roundClean(L * cx, 4),
      ly: roundClean(L * cy, 4),
      lz: roundClean(L * cz, 4),
    };
  });

  const sumL = roundClean(rows.reduce((s, r) => s + r.L, 0), 4);
  const sumLx = roundClean(rows.reduce((s, r) => s + r.lx, 0), 4);
  const sumLy = roundClean(rows.reduce((s, r) => s + r.ly, 0), 4);
  const sumLz = roundClean(rows.reduce((s, r) => s + r.lz, 0), 4);
  const valid = sumL > 1e-6;
  const xC = valid ? roundClean(sumLx / sumL, 4) : 0;
  const yC = valid ? roundClean(sumLy / sumL, 4) : 0;
  const zC = valid ? roundClean(sumLz / sumL, 4) : 0;

  return {
    valid,
    rows,
    sumL,
    xC,
    yC,
    zC,
    steps: [
      {
        title: 'Координаты центра тяжести ломаной линии',
        explanation: 'Длины отрезков L_i и координаты их середин подставляются в формулу центра тяжести линии.',
        formulas: [
          `\\sum L_i = ${fmtNum(sumL, 3)}\\;\\text{м}`,
          `x_C = ${fmtNum(xC, 3)}\\;\\text{м}, \\quad y_C = ${fmtNum(yC, 3)}\\;\\text{м}${is3D ? `, \\quad z_C = ${fmtNum(zC, 3)}\\;\\text{м}` : ''}`,
        ],
        result: valid
          ? `C(${fmtNum(xC, 3)}; ${fmtNum(yC, 3)}${is3D ? `; ${fmtNum(zC, 3)}` : ''}) м.`
          : 'Добавьте отрезки ненулевой длины.',
        status: valid ? ('verified' as const) : ('default' as const),
      },
    ],
  };
}

export function solveWeighingCog(w: WeighingState) {
  const G = roundClean(w.nA + w.nB, 3);
  const validG = G > 1e-6;
  const xC = validG ? roundClean((w.nB * w.wheelbaseL) / G, 4) : 0;
  const tanA = Math.tan(degToRad(w.tiltAlphaDeg));
  const validTilt = Math.abs(tanA) > 1e-6 && validG;
  const hRel = validTilt
    ? roundClean((((w.nAPrime - w.nA) * w.wheelbaseL) / G) / tanA, 4)
    : 0;
  const yC = roundClean(w.wheelRadiusR0 + hRel, 4);

  return {
    G,
    xC,
    hRel,
    yC,
    valid: validG && validTilt,
    steps: [
      {
        title: '1-е взвешивание (горизонтальное положение)',
        explanation: 'Определяем общий вес G и горизонтальное расстояние x_C от передней оси A.',
        formulas: [
          `G = N_A + N_B = ${fmtNum(w.nA, 2)} + ${fmtNum(w.nB, 2)} = ${fmtNum(G, 2)}\\;\\text{кН}`,
          `x_C = \\frac{N_B \\cdot l}{G} = \\frac{${fmtNum(w.nB, 2)} \\cdot ${fmtNum(w.wheelbaseL, 2)}}{${fmtNum(G, 2)}} = ${fmtNum(xC, 3)}\\;\\text{м}`,
        ],
      },
      {
        title: '2-е взвешивание (подъём задней оси на угол α)',
        explanation: 'Из условия равновесия наклонённого тела находим возвышение h центра тяжести над линией осей.',
        formulas: [
          `h = \\frac{(N_A' - N_A)\\,l}{G}\\operatorname{ctg}\\alpha = ${fmtNum(hRel, 3)}\\;\\text{м}`,
          `y_C = r_0 + h = ${fmtNum(w.wheelRadiusR0, 2)} + ${fmtNum(hRel, 3)} = ${fmtNum(yC, 3)}\\;\\text{м}`,
        ],
        result: `Центр тяжести: x_C = ${fmtNum(xC, 3)} м от передней оси, высота y_C = ${fmtNum(yC, 3)} м от дороги.`,
        status: validG && validTilt ? ('verified' as const) : ('default' as const),
      },
    ],
  };
}
