'use client';

import { RefObject, useEffect } from 'react';
import katex from 'katex';

const MIN_SCALE = 0.7;

/** Режет одну строку формулы по «швам» верхнего уровня (вне скобок и окружений). */
function splitRow(math: string, level: 1 | 2 | 3): string[] {
  const token = /\\begin\{[^}]*\}|\\end\{[^}]*\}|\\left(?![a-zA-Z])[([]?|\\right(?![a-zA-Z])[)\]]?|\\qquad(?![a-zA-Z])|\\quad(?![a-zA-Z])|\\implies(?![a-zA-Z])|\\Rightarrow(?![a-zA-Z])|\\[a-zA-Z]+|\\.|[{}()[\]=]/g;
  const lines: string[] = [];
  let depth = 0;
  let start = 0;
  let equals = 0;

  const cut = (end: number, next: number) => {
    const line = math.slice(start, end).trim();
    if (line) lines.push(line);
    start = next;
    equals = 0;
  };

  for (const m of math.matchAll(token)) {
    const t = m[0];
    if (t.startsWith('\\begin') || t.startsWith('\\left') || t === '{' || t === '(' || t === '[') depth++;
    else if (t.startsWith('\\end') || t.startsWith('\\right') || t === '}' || t === ')' || t === ']') depth--;
    if (depth !== 0) continue;

    if (t === '\\quad' || t === '\\qquad') cut(m.index, m.index + t.length);
    else if (level >= 2 && (t === '\\implies' || t === '\\Rightarrow')) cut(m.index, m.index);
    else if (level >= 3 && t === '=' && ++equals > 1) {
      cut(m.index, m.index);
      equals = 1;
    }
  }
  cut(math.length, math.length);
  return lines;
}

/**
 * Переносит длинную формулу на новые строки:
 * 1 — по \quad, 2 — ещё и перед ⇒, 3 — ещё и перед вторым и следующими «=».
 */
function breakLatex(math: string, level: 1 | 2 | 3): string | null {
  const aligned = math.trim().match(/^\\begin\{aligned\}([\s\S]*)\\end\{aligned\}[.,]?$/);
  const rows = aligned
    ? aligned[1]
        .split(/\\\\(?:\[[^\]]*\])?/)
        // «, &» отделяет колонки: на узком экране это такой же шов, как \quad
        .map((row) => row.replace(/,\s*&(?!=)/g, ', \\quad ').replace(/&/g, ''))
    : [math];
  const lines = rows.flatMap((row) => splitRow(row, level));

  return lines.length > 1 ? `\\begin{aligned}${lines.map((l) => `& ${l}`).join(' \\\\[2pt] ')}\\end{aligned}` : null;
}

const overflow = (root: HTMLElement) => {
  const display = root.querySelector<HTMLElement>('.katex-display');
  return display && display.scrollWidth > display.clientWidth + 1 ? display : null;
};

/** На узком экране подгоняет выносную формулу по ширине вместо прокрутки. */
export function useFitFormula(ref: RefObject<HTMLElement | null>, math: string, html: string, inline: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || inline) return;
    let width = -1;
    let alive = true;

    const fit = () => {
      width = el.clientWidth;
      if (!width) return;
      el.innerHTML = html;
      if (!overflow(el)) return;

      for (const level of [1, 2, 3] as const) {
        const broken = breakLatex(math, level);
        if (!broken) continue;
        el.innerHTML = katex.renderToString(broken, { displayMode: true, throwOnError: false, strict: false });
        if (!overflow(el)) return;
      }

      const display = overflow(el);
      if (display) {
        const scale = Math.max((display.clientWidth / display.scrollWidth) * 0.96, MIN_SCALE);
        display.style.fontSize = `${scale.toFixed(3)}em`;
      }
    };

    fit();
    document.fonts.ready.then(() => alive && fit());
    const observer = new ResizeObserver(() => el.clientWidth !== width && fit());
    observer.observe(el);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [ref, math, html, inline]);
}
