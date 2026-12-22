import { CompositePartInput, solveCompositeSection } from '../solver/rodAndShaftSolver';
import { GOST_8239_IBEAMS } from '../solver/beamSolver';

// ============================================================================
// ФИГУРЫ СОСТАВНОГО СЕЧЕНИЯ
// Оси: z — вправо, y — вверх. Положение фигуры задается левым нижним углом ее габарита.
// ============================================================================

export type SectionShapeType = 'rect' | 'circle' | 'ibeam' | 'channel' | 'angle';

export interface SectionPart {
  id: string;
  type: SectionShapeType;
  z_cm: number;
  y_cm: number;
  b_mm: number; // ширина прямоугольника / горизонтальная полка уголка
  h_mm: number; // высота прямоугольника / вертикальная полка уголка
  d_mm: number; // диаметр круга
  t_mm: number; // толщина уголка
  profile: string; // номер двутавра или швеллера
  rotation: 0 | 90 | 180 | 270;
  mirror: boolean;
  hole: boolean;
}

export const SHAPE_NAMES: Record<SectionShapeType, string> = {
  rect: 'Прямоугольник (лист)',
  circle: 'Круг',
  ibeam: 'Двутавр ГОСТ 8239-89',
  channel: 'Швеллер ГОСТ 8240-89',
  angle: 'Уголок',
};

/** Толщины стенки s и полки t двутавров ГОСТ 8239-89, мм (нужны только для чертежа) */
const IBEAM_THICKNESS: Record<string, [number, number]> = {
  '10': [4.5, 7.2], '12': [4.8, 7.3], '14': [4.9, 7.5], '16': [5.0, 7.8], '18': [5.1, 8.1],
  '20': [5.2, 8.4], '22': [5.4, 8.7], '24': [5.6, 9.5], '27': [6.0, 9.8], '30': [6.5, 10.2],
  '33': [7.0, 11.2], '36': [7.5, 12.3], '40': [8.3, 13.0], '45': [9.0, 14.2], '50': [10.0, 15.2],
  '55': [11.0, 16.5], '60': [12.0, 17.8],
};

export const IBEAM_NUMBERS = GOST_8239_IBEAMS.map((p) => p.number);

interface ChannelEntry {
  number: string;
  h_mm: number;
  b_mm: number;
  s_mm: number;
  t_mm: number;
  A_cm2: number;
  Ix_cm4: number;
  Iy_cm4: number;
  z0_cm: number;
}

const channel = (
  number: string, h_mm: number, b_mm: number, s_mm: number, t_mm: number,
  A_cm2: number, Ix_cm4: number, Iy_cm4: number, z0_cm: number
): ChannelEntry => ({ number, h_mm, b_mm, s_mm, t_mm, A_cm2, Ix_cm4, Iy_cm4, z0_cm });

/** Швеллеры с уклоном полок, ГОСТ 8240-89 */
export const GOST_8240_CHANNELS: ChannelEntry[] = [
  channel('5', 50, 32, 4.4, 7.0, 6.16, 22.8, 5.61, 1.16),
  channel('6.5', 65, 36, 4.4, 7.2, 7.51, 48.6, 8.7, 1.24),
  channel('8', 80, 40, 4.5, 7.4, 8.98, 89.4, 12.8, 1.31),
  channel('10', 100, 46, 4.5, 7.6, 10.9, 174, 20.4, 1.44),
  channel('12', 120, 52, 4.8, 7.8, 13.3, 304, 31.2, 1.54),
  channel('14', 140, 58, 4.9, 8.1, 15.6, 491, 45.4, 1.67),
  channel('16', 160, 64, 5.0, 8.4, 18.1, 747, 63.3, 1.8),
  channel('18', 180, 70, 5.1, 8.7, 20.7, 1090, 86, 1.94),
  channel('20', 200, 76, 5.2, 9.0, 23.4, 1520, 113, 2.07),
  channel('22', 220, 82, 5.4, 9.5, 26.7, 2110, 151, 2.21),
  channel('24', 240, 90, 5.6, 10.0, 30.6, 2900, 208, 2.42),
  channel('27', 270, 95, 6.0, 10.5, 35.2, 4160, 262, 2.47),
  channel('30', 300, 100, 6.5, 11.0, 40.5, 5810, 327, 2.52),
  channel('33', 330, 105, 7.0, 11.7, 46.5, 7980, 410, 2.59),
  channel('36', 360, 110, 7.5, 12.6, 53.4, 10820, 513, 2.68),
  channel('40', 400, 115, 8.0, 13.5, 61.5, 15220, 642, 2.75),
];

/** Уголки, для которых есть табличные значения (ГОСТ 8510-86); остальные считаются по геометрии */
const ANGLE_TABLE = [
  { h: 100, b: 63, t: 10, A: 15.5, Iz: 154, Iy: 47.1, Izy: -49, y0: 3.4, z0: 1.58 },
];

/** Фигура в собственных осях: габарит, центр тяжести от левого нижнего угла и контур */
export interface PartGeometry {
  w: number;
  h: number;
  cz: number;
  cy: number;
  A: number;
  Iz: number;
  Iy: number;
  Izy: number;
  points: Array<[number, number]> | null; // null — круг
  title: string;
  source: 'формулы' | 'сортамент' | 'без скруглений';
}

function baseGeometry(p: SectionPart): PartGeometry {
  const b = p.b_mm / 10;
  const h = p.h_mm / 10;

  if (p.type === 'circle') {
    const d = p.d_mm / 10;
    const I = (Math.PI * d ** 4) / 64;
    return {
      w: d, h: d, cz: d / 2, cy: d / 2, A: (Math.PI * d * d) / 4, Iz: I, Iy: I, Izy: 0,
      points: null, title: `Круг Ø${p.d_mm}`, source: 'формулы',
    };
  }

  if (p.type === 'ibeam') {
    const e = GOST_8239_IBEAMS.find((x) => x.number === p.profile) ?? GOST_8239_IBEAMS[0];
    const [s, t] = IBEAM_THICKNESS[e.number].map((v) => v / 10);
    const W = e.b_mm / 10;
    const H = e.h_mm / 10;
    const l = (W - s) / 2;
    const r = (W + s) / 2;
    return {
      w: W, h: H, cz: W / 2, cy: H / 2, A: e.A_cm2, Iz: e.Iz_cm4, Iy: e.Iy_cm4, Izy: 0,
      points: [[0, 0], [W, 0], [W, t], [r, t], [r, H - t], [W, H - t], [W, H], [0, H], [0, H - t], [l, H - t], [l, t], [0, t]],
      title: `Двутавр №${e.number}`, source: 'сортамент',
    };
  }

  if (p.type === 'channel') {
    const e = GOST_8240_CHANNELS.find((x) => x.number === p.profile) ?? GOST_8240_CHANNELS[0];
    const W = e.b_mm / 10;
    const H = e.h_mm / 10;
    const s = e.s_mm / 10;
    const t = e.t_mm / 10;
    return {
      w: W, h: H, cz: e.z0_cm, cy: H / 2, A: e.A_cm2, Iz: e.Ix_cm4, Iy: e.Iy_cm4, Izy: 0,
      points: [[0, 0], [W, 0], [W, t], [s, t], [s, H - t], [W, H - t], [W, H], [0, H]],
      title: `Швеллер №${e.number}`, source: 'сортамент',
    };
  }

  if (p.type === 'angle') {
    const t = Math.min(p.t_mm / 10, b, h);
    const points: Array<[number, number]> = [[0, 0], [b, 0], [b, t], [t, t], [t, h], [0, h]];
    const title = `Уголок ${p.h_mm}×${p.b_mm}×${p.t_mm}`;
    const table = ANGLE_TABLE.find((a) => a.h === p.h_mm && a.b === p.b_mm && a.t === p.t_mm);
    if (table) {
      return {
        w: b, h, cz: table.z0, cy: table.y0, A: table.A, Iz: table.Iz, Iy: table.Iy, Izy: table.Izy,
        points, title, source: 'сортамент',
      };
    }
    // Уголок как два прямоугольника: вертикальная полка и остаток горизонтальной
    const rect = (id: string, z: number, w: number, height: number): CompositePartInput => ({
      id, label: id, A_cm2: w * height, z_c_cm: z + w / 2, y_c_cm: height / 2,
      Iz_own_cm4: (w * height ** 3) / 12, Iy_own_cm4: (height * w ** 3) / 12, Izy_own_cm4: 0,
    });
    const out = solveCompositeSection([rect('v', 0, t, h), rect('h', t, b - t, t)]);
    return {
      w: b, h, cz: out.zc_cm, cy: out.yc_cm, A: out.totalArea_cm2,
      Iz: out.Iz_central_cm4, Iy: out.Iy_central_cm4, Izy: out.Izy_central_cm4,
      points, title, source: 'без скруглений',
    };
  }

  return {
    w: b, h, cz: b / 2, cy: h / 2, A: b * h, Iz: (b * h ** 3) / 12, Iy: (h * b ** 3) / 12, Izy: 0,
    points: [[0, 0], [b, 0], [b, h], [0, h]], title: `Лист ${p.b_mm}×${p.h_mm}`, source: 'формулы',
  };
}

/** Геометрия с учетом отражения (относительно вертикали) и поворота против часовой стрелки */
export function partGeometry(p: SectionPart): PartGeometry {
  let g = baseGeometry(p);

  if (p.mirror) {
    const { w } = g;
    g = {
      ...g,
      cz: w - g.cz,
      Izy: -g.Izy,
      points: g.points && g.points.map(([z, y]) => [w - z, y]),
    };
  }

  for (let turn = 0; turn < p.rotation / 90; turn++) {
    const { w, h, cz, cy, Iz, Iy, Izy, points } = g;
    g = {
      ...g,
      w: h,
      h: w,
      cz: h - cy,
      cy: cz,
      Iz: Iy,
      Iy: Iz,
      Izy: -Izy,
      points: points && points.map(([z, y]) => [h - y, z]),
    };
  }

  return g;
}

/** Фигура в виде строки расчета: у отверстий площадь и моменты инерции отрицательны */
export function toCompositePart(p: SectionPart, index: number): CompositePartInput {
  const g = partGeometry(p);
  const sign = p.hole ? -1 : 1;
  return {
    id: p.id,
    label: `${index + 1} — ${p.hole ? 'отверстие: ' : ''}${g.title}`,
    A_cm2: sign * g.A,
    z_c_cm: p.z_cm + g.cz,
    y_c_cm: p.y_cm + g.cy,
    Iz_own_cm4: sign * g.Iz,
    Iy_own_cm4: sign * g.Iy,
    Izy_own_cm4: sign * g.Izy || 0,
  };
}

export function createPart(patch: Partial<SectionPart> & { id: string }): SectionPart {
  return {
    type: 'rect',
    z_cm: 0,
    y_cm: 0,
    b_mm: 100,
    h_mm: 20,
    d_mm: 50,
    t_mm: 10,
    profile: '20',
    rotation: 0,
    mirror: false,
    hole: false,
    ...patch,
  };
}

export const SECTION_PRESETS: Array<{ id: string; label: string; parts: SectionPart[] }> = [
  {
    id: 'textbook',
    label: 'Лист + швеллер №30 + уголок (пример учебника)',
    parts: [
      createPart({ id: 's1', type: 'rect', b_mm: 200, h_mm: 20, z_cm: 6.3, y_cm: 30 }),
      createPart({ id: 's2', type: 'channel', profile: '30', z_cm: 6.3, y_cm: 0 }),
      createPart({ id: 's3', type: 'angle', h_mm: 100, b_mm: 63, t_mm: 10, mirror: true }),
    ],
  },
  {
    id: 'tee',
    label: 'Тавр из двух листов',
    parts: [
      createPart({ id: 't1', b_mm: 20, h_mm: 200, z_cm: 9, y_cm: 0 }),
      createPart({ id: 't2', b_mm: 200, h_mm: 20, z_cm: 0, y_cm: 20 }),
    ],
  },
  {
    id: 'box',
    label: 'Коробка из двух швеллеров №20',
    parts: [
      createPart({ id: 'b1', type: 'channel', profile: '20', z_cm: 0 }),
      createPart({ id: 'b2', type: 'channel', profile: '20', z_cm: 7.6, mirror: true }),
    ],
  },
  {
    id: 'hole',
    label: 'Лист с круглым отверстием',
    parts: [
      createPart({ id: 'h1', b_mm: 200, h_mm: 300 }),
      createPart({ id: 'h2', type: 'circle', d_mm: 100, z_cm: 5, y_cm: 15, hole: true }),
    ],
  },
];
