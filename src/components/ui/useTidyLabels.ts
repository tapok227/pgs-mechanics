'use client';

import { useEffect, useRef } from 'react';

type Box = { left: number; top: number; right: number; bottom: number };

const GAP = 1; // допустимое касание, px
const SIDE_GAP = 3; // нужный просвет между подписями в одной строке, px
const MIN_FONT = 9; // меньше на телефоне уже не читается, px
const SMALL_SCALE = 0.85; // на широком экране схемы не трогаем
const WIDE_VIEWBOX = 600; // такие схемы на телефоне не сжимаем, а прокручиваем
const WIDE_MIN_SCALE = 0.62;

/** Не даёт широким схемам сжаться в полоску и поднимает слишком мелкий шрифт. */
function enlargeForSmallScreen(svg: SVGSVGElement, texts: SVGTextElement[]) {
  for (const t of texts) t.style.removeProperty('font-size');

  const vbWidth = svg.viewBox.baseVal?.width;
  if (!vbWidth) return;

  if (vbWidth >= WIDE_VIEWBOX) {
    const minWidth = `${Math.round(vbWidth * WIDE_MIN_SCALE)}px`;
    if (svg.style.minWidth !== minWidth) {
      svg.style.minWidth = minWidth;
      const parent = svg.parentElement;
      if (parent) {
        parent.style.overflowX = 'auto';
        // открываем чертёж с его левой подписи, чтобы не начинать с пустого поля
        const left = Math.min(...texts.map((t) => t.getBoundingClientRect().left));
        parent.scrollLeft = Math.max(left - svg.getBoundingClientRect().left - 16, 0);
      }
    }
  }

  const scale = svg.getScreenCTM()?.a ?? 1;
  if (scale <= 0 || scale >= SMALL_SCALE) return;
  for (const t of texts) {
    if (parseFloat(getComputedStyle(t).fontSize) * scale < MIN_FONT) {
      t.style.fontSize = `${(MIN_FONT / scale).toFixed(1)}px`;
    }
  }
}

// соседние по горизонтали числа без просвета читаются слитно: «q=10» и «36.7»
const overlaps = (a: Box, b: Box) =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > -SIDE_GAP &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > GAP;

const shift = (b: Box, dx: number, dy: number): Box => ({
  left: b.left + dx,
  right: b.right + dx,
  top: b.top + dy,
  bottom: b.bottom + dy,
});

/**
 * Раздвигает наезжающие подписи одной SVG-схемы и возвращает в кадр обрезанные.
 * Трогает только атрибут transform у <text>, у которых своего transform нет.
 */
function tidySvg(svg: SVGSVGElement) {
  const texts = Array.from(svg.querySelectorAll('text'));
  for (const t of texts) {
    if (t.dataset.tidied) {
      t.removeAttribute('transform');
      delete t.dataset.tidied;
    }
  }

  if (!texts.length || !svg.getBoundingClientRect().width) return;
  enlargeForSmallScreen(svg, texts);

  const frame = svg.getBoundingClientRect();
  if (!frame.width || !frame.height) return;

  const labels = texts
    .filter((t) => t.textContent?.trim())
    .map((el) => ({ el, box: el.getBoundingClientRect() as Box, fixed: el.hasAttribute('transform') }))
    .filter((l) => l.box.right > l.box.left);

  // Сначала занимают место повёрнутые и длинные подписи, короткие уступают им.
  labels.sort(
    (a, b) => Number(b.fixed) - Number(a.fixed) || b.box.right - b.box.left - (a.box.right - a.box.left),
  );

  const placed: Box[] = [];
  for (const { el, box, fixed } of labels) {
    if (fixed) {
      placed.push(box);
      continue;
    }
    const w = box.right - box.left;
    const h = box.bottom - box.top;

    // сдвиг, возвращающий подпись внутрь рамки
    const inX = Math.max(frame.left - box.left, 0) + Math.min(frame.right - box.right, 0);
    const inY = Math.max(frame.top - box.top, 0) + Math.min(frame.bottom - box.bottom, 0);
    const start = shift(box, inX, inY);

    const inside = (b: Box) =>
      b.left >= frame.left - GAP && b.right <= frame.right + GAP && b.top >= frame.top - GAP && b.bottom <= frame.bottom + GAP;
    const free = (b: Box) => inside(b) && !placed.some((p) => overlaps(b, p));

    let dx = 0;
    let dy = 0;
    if (!free(start)) {
      search: for (const k of [0.6, 1, 1.5, 2]) {
        const sx = Math.min(w, 48) * k;
        const sy = h * k;
        for (const [x, y] of [[0, -sy], [0, sy], [sx, 0], [-sx, 0], [sx, -sy], [-sx, -sy], [sx, sy], [-sx, sy]]) {
          if (free(shift(start, x, y))) {
            dx = x;
            dy = y;
            break search;
          }
        }
      }
    }

    const tx = inX + dx;
    const ty = inY + dy;
    placed.push(shift(box, tx, ty));
    if (Math.abs(tx) < 0.5 && Math.abs(ty) < 0.5) continue;

    const ctm = (el.parentNode as SVGGraphicsElement).getScreenCTM();
    if (!ctm || !ctm.a || !ctm.d) continue;
    el.setAttribute('transform', `translate(${(tx / ctm.a).toFixed(2)} ${(ty / ctm.d).toFixed(2)})`);
    el.dataset.tidied = '1';
  }
}

/** Вешается на контейнер схем: после каждой перерисовки наводит порядок в подписях. */
export function useTidyLabels<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.dataset.diagrams = ''; // включает светлую обводку подписей (globals.css)
    const run = () => root.querySelectorAll<SVGSVGElement>('svg[viewBox]').forEach(tidySvg);
    run();
    // Свои правки атрибута transform в список не входят, поэтому цикла нет.
    const mutations = new MutationObserver(run);
    mutations.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'd', 'points', 'viewBox'],
    });
    // ширина схемы меняется при повороте телефона и при загрузке стилей
    const resize = new ResizeObserver(run);
    resize.observe(root);
    return () => {
      mutations.disconnect();
      resize.disconnect();
    };
  }, []);

  return ref;
}
