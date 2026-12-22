/**
 * История изменений для отмены и повтора действий.
 *
 * Все изменения в пределах одного жеста (перетаскивание, набор в одном поле)
 * приходят с одним и тем же номером `gesture` и складываются в один шаг.
 */

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** Жест, породивший текущее состояние; null — следующее изменение начнет новый шаг */
  gesture: number | null;
}

export const HISTORY_LIMIT = 100;

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], gesture: null };
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function pushHistory<T>(h: History<T>, next: T, gesture: number): History<T> {
  if (same(h.present, next)) return h;

  if (h.gesture === gesture && h.past.length > 0) {
    // Перетащили и вернули на место — отменять нечего
    if (same(h.past[h.past.length - 1], next)) {
      return { past: h.past.slice(0, -1), present: next, future: [], gesture: null };
    }
    return { ...h, present: next, future: [] };
  }

  return {
    past: [...h.past, h.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    gesture,
  };
}

export function undoHistory<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    gesture: null,
  };
}

export function redoHistory<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
    gesture: null,
  };
}
