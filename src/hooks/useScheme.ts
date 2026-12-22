'use client';

import { useCallback, useEffect, useState } from 'react';
import { createHistory, pushHistory, redoHistory, undoHistory } from '@/core/history';

// Номер жеста растет при каждом новом касании, клике или переходе в другое поле
let gesture = 0;
let listening = false;

function watchGestures() {
  if (listening) return;
  listening = true;
  const next = () => {
    gesture += 1;
  };
  window.addEventListener('pointerdown', next, true);
  window.addEventListener('focusin', next, true);
  // нажатие кнопки с клавиатуры — отдельное действие
  window.addEventListener(
    'keydown',
    (e) => {
      const target = e.target as HTMLElement;
      if ((e.key === 'Enter' || e.key === ' ') && target.closest?.('button')) next();
    },
    true
  );
}

export interface Scheme<T> {
  /** Калькулятор, к которому относится схема: по нему проверяются ссылки и сохраненные */
  kind: string;
  data: T;
  /** Замена useState-сеттера: значение или функция от предыдущего */
  set: (next: T | ((prev: T) => T)) => void;
  /** Открыть целую схему (по ссылке, из сохраненных): всегда отдельный шаг отмены */
  load: (next: T) => void;
  /** Готовые примеры — образец для проверки чужих данных */
  examples: readonly T[];
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

/** useState для редактируемой схемы с отменой и повтором действий */
export function useScheme<T>(
  kind: string,
  initial: T | (() => T),
  examples: readonly T[]
): Scheme<T> {
  const [history, setHistory] = useState(() =>
    createHistory<T>(typeof initial === 'function' ? (initial as () => T)() : initial)
  );

  useEffect(watchGestures, []);

  const set = useCallback((next: T | ((prev: T) => T)) => {
    const current = gesture;
    setHistory((h) =>
      pushHistory(
        h,
        typeof next === 'function' ? (next as (prev: T) => T)(h.present) : next,
        current
      )
    );
  }, []);

  const load = useCallback(
    (next: T) => {
      gesture += 1;
      set(next);
    },
    [set]
  );

  const undo = useCallback(() => setHistory(undoHistory), []);
  const redo = useCallback(() => setHistory(redoHistory), []);

  return {
    kind,
    data: history.present,
    set,
    load,
    examples,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

/** Какой из примеров сейчас на экране (после правок и отмены — возможно, никакой) */
export function findPresetId<T>(presets: readonly { id: string; value: T }[], data: T): string {
  const current = JSON.stringify(data);
  return presets.find((p) => JSON.stringify(p.value) === current)?.id ?? '';
}
