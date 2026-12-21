import { roundClean } from './vec3';

export interface LinearSystemResult {
  ok: boolean;
  x: number[];
  det: number;
  error?: string;
}

/**
 * Решает СЛАУ A·x = b методом Гаусса с частичным выбором главного элемента.
 */
export function solveLinearSystem(A: number[][], b: number[]): LinearSystemResult {
  const n = A.length;
  if (n === 0 || b.length !== n || A.some((row) => row.length !== n)) {
    return { ok: false, x: [], det: 0, error: 'Некорректные размерности матрицы системы.' };
  }

  // Копируем расширенную матрицу
  const M = A.map((row, i) => [...row, b[i]]);
  let detSign = 1;
  let det = 1;

  for (let col = 0; col < n; col++) {
    // Поиск ведущего элемента в столбце
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (maxAbs < 1e-11) {
      return {
        ok: false,
        x: new Array(n).fill(0),
        det: 0,
        error: 'Система вырождена (определитель равен нулю) — механизм изменяем или уравнения зависимы.',
      };
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
      detSign = -detSign;
    }

    const pivot = M[col][col];
    det *= pivot;

    // Прямой ход
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  // Обратный ход
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = roundClean(sum / M[r][r], 6);
  }

  return {
    ok: true,
    x,
    det: roundClean(det * detSign, 6),
  };
}

export function solve2x2(
  A: [[number, number], [number, number]],
  b: [number, number]
): LinearSystemResult {
  return solveLinearSystem(A, b);
}

export function solve3x3(
  A: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ],
  b: [number, number, number]
): LinearSystemResult {
  return solveLinearSystem(A, b);
}
