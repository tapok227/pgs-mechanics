import { Vec3, roundClean } from './vec3';

/** Форматирует число для KaTeX без -0 и лишних нулей */
export function fmtNum(v: number, decimals = 3): string {
  if (!Number.isFinite(v)) return '\\text{не опр.}';
  const clean = roundClean(v, decimals);
  return String(clean);
}

/** Форматирует слагаемое со знаком (+ 5x, - 3x), пропуская нули */
export function fmtSigned(v: number, suffix = '', decimals = 3, isFirst = false): string {
  const clean = roundClean(v, decimals);
  if (clean === 0) return isFirst ? `0${suffix}` : '';
  const abs = Math.abs(clean);
  if (isFirst) {
    return `${clean < 0 ? '-' : ''}${abs === 1 && suffix ? '' : abs}${suffix}`;
  }
  return ` ${clean < 0 ? '-' : '+'} ${abs === 1 && suffix ? '' : abs}${suffix}`;
}

/** Форматирует 3D-вектор в виде (x; y; z) */
export function fmtVec3(v: Vec3, decimals = 3): string {
  return `(${fmtNum(v.x, decimals)};\\; ${fmtNum(v.y, decimals)};\\; ${fmtNum(v.z, decimals)})`;
}

/** Форматирует уравнение прямой A·x + B·y + C = 0 */
export function fmtLineEq(A: number, B: number, C: number, decimals = 3): string {
  const a = roundClean(A, decimals);
  const b = roundClean(B, decimals);
  const c = roundClean(C, decimals);
  const parts: string[] = [];

  if (a !== 0) {
    parts.push(fmtSigned(a, 'x', decimals, true));
  }
  if (b !== 0) {
    parts.push(fmtSigned(b, 'y', decimals, parts.length === 0));
  }
  if (c !== 0 || parts.length === 0) {
    parts.push(fmtSigned(c, '', decimals, parts.length === 0));
  }

  return `${parts.join('')} = 0`;
}

/**
 * Обозначение из пользовательской метки с добавочным индексом: («P_1», «x») → P_{1x}.
 * Без этого метка с «_» дает двойной нижний индекс и KaTeX не рисует формулу.
 */
export function texSym(label: string, sub = ''): string {
  const clean = label.replace(/[\\{}$^#%&~\s]/g, '');
  const cut = clean.indexOf('_');
  const base = (cut === -1 ? clean : clean.slice(0, cut)) || 'F';
  const index = (cut === -1 ? '' : clean.slice(cut + 1).replace(/_/g, '')) + sub;
  return index ? `${base}_{${index}}` : base;
}

/**
 * Произвольный текст для формулы. «_индекс» становится нижним индексом,
 * остальные служебные символы TeX убираются.
 */
export function texText(text: string): string {
  const clean = text.replace(/[\\{}$^#%&~]/g, ' ');
  const body = clean.replace(/_([A-Za-zА-Яа-я0-9]*)/g, (_, sub: string) =>
    sub ? `}_{\\text{${sub}}}\\text{` : ' '
  );
  return `\\text{${body}}`;
}
