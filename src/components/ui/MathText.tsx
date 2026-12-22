import React from 'react';

/**
 * Обозначения вида x_C, M^Φ, F_тр^max, v_{C0} в обычном тексте и подписях SVG
 * превращаются в настоящие нижние и верхние индексы.
 */

const TOKEN = /(?<=[\p{L}\p{N})|*₀-₉]['*]?)([_^])(\{[^}]*\}|[\p{L}\p{N}]+)/gu;

type Part = { text: string; kind: 'base' | 'sub' | 'sup' };

function parseNotation(value: string): Part[] | null {
  const parts: Part[] = [];
  let last = 0;
  for (const m of value.matchAll(TOKEN)) {
    if (m.index > last) parts.push({ text: value.slice(last, m.index), kind: 'base' });
    const body = m[2].startsWith('{') ? m[2].slice(1, -1) : m[2];
    parts.push({ text: body, kind: m[1] === '_' ? 'sub' : 'sup' });
    last = m.index + m[0].length;
  }
  if (!parts.length) return null;
  if (last < value.length) parts.push({ text: value.slice(last), kind: 'base' });
  return parts;
}

function renderHtml(parts: Part[]) {
  return parts.map((p, i) =>
    p.kind === 'sub' ? (
      <sub key={i}>{p.text}</sub>
    ) : p.kind === 'sup' ? (
      <sup key={i}>{p.text}</sup>
    ) : (
      p.text
    ),
  );
}

// В SVG нет <sub>: смещаем базовую линию через dy и возвращаем её на следующем куске.
const SVG_SHIFT = { sub: 0.3, sup: -0.5, base: 0 };
const SVG_SCALE = 0.72;

function renderSvg(parts: Part[]) {
  let offset = 0; // в em основного текста
  return parts.map((p, i) => {
    const scale = p.kind === 'base' ? 1 : SVG_SCALE;
    const target = SVG_SHIFT[p.kind] * scale;
    const dy = (target - offset) / scale;
    offset = target;
    return (
      <tspan
        key={i}
        dy={dy ? `${dy.toFixed(3)}em` : undefined}
        fontSize={p.kind === 'base' ? undefined : `${SVG_SCALE * 100}%`}
      >
        {p.text}
      </tspan>
    );
  });
}

function transform(children: React.ReactNode, svg: boolean): React.ReactNode {
  const out: React.ReactNode[] = [];
  let run = '';

  // Соседние строки и числа склеиваются, чтобы оставаться одним flex-элементом.
  const flush = () => {
    if (!run) return;
    const parts = parseNotation(run);
    const key = `t${out.length}`;
    if (!parts) out.push(run);
    else if (svg) out.push(<tspan key={key}>{renderSvg(parts)}</tspan>);
    else out.push(<span key={key}>{renderHtml(parts)}</span>);
    run = '';
  };

  const walk = (node: React.ReactNode) => {
    if (typeof node === 'string' || typeof node === 'number') {
      run += node;
    } else if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node !== null && node !== undefined && typeof node !== 'boolean') {
      flush();
      out.push(
        React.isValidElement(node) && node.key === null
          ? React.cloneElement(node, { key: `e${out.length}` })
          : node,
      );
    }
  };

  walk(children);
  flush();
  return out.length === 1 ? out[0] : out;
}

/** Обёртка для HTML-текста. Вложенные элементы остаются как есть. */
export const MathText = ({ children }: { children: React.ReactNode }) => (
  <>{transform(children, false)}</>
);

/** То же самое внутри SVG <text>. */
export const SvgMathText = ({ children }: { children: React.ReactNode }) => (
  <>{transform(children, true)}</>
);

const UNICODE_SUB: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ',
  p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

/** Для мест, где нельзя вставить разметку (<option>, title). */
export function plainMath(value: string): string {
  return value.replace(TOKEN, (_match, mark: string, raw: string) => {
    const body = raw.replace(/[{}]/g, '');
    if (mark === '^') return body === '2' ? '²' : body === '3' ? '³' : `^${body}`;
    const chars = [...body];
    return chars.every((c) => UNICODE_SUB[c]) ? chars.map((c) => UNICODE_SUB[c]).join('') : body;
  });
}
