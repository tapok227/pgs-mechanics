import assert from 'node:assert/strict';

/** Сравнение чисел с допуском (по умолчанию 0,001) */
export function close(actual: number, expected: number, tolerance = 1e-3, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message} получено ${actual}, ожидалось ${expected} ± ${tolerance}`.trim()
  );
}

/** Сравнение с относительным допуском: 0.005 = 0,5 % */
export function closeRel(actual: number, expected: number, ratio: number, message = '') {
  close(actual, expected, Math.abs(expected) * ratio, message);
}
