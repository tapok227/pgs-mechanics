import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createPart, GOST_8240_CHANNELS, IBEAM_NUMBERS, partGeometry } from '@/core/sections/profiles';
import { GOST_8239_IBEAMS } from '@/core/solver/beamSolver';
import { closeRel } from './helpers';

// Масса 1 м из стандартов, кг. Площадь сечения в стандарте равна массе / 0,785,
// поэтому это независимая проверка колонки A на опечатки.
const IBEAM_MASS: Record<string, number> = {
  '10': 9.46, '12': 11.5, '14': 13.7, '16': 15.9, '18': 18.4, '20': 21.0, '22': 24.0, '24': 27.3,
  '27': 31.5, '30': 36.5, '33': 42.2, '36': 48.6, '40': 57.0, '45': 66.5, '50': 78.5, '55': 92.6,
  '60': 108,
};

const CHANNEL_MASS: Record<string, number> = {
  '5': 4.84, '6.5': 5.9, '8': 7.05, '10': 8.59, '12': 10.4, '14': 12.3, '16': 14.2, '18': 16.3,
  '20': 18.4, '22': 21.0, '24': 24.0, '27': 27.7, '30': 31.8, '33': 36.5, '36': 41.9, '40': 48.3,
};

const STEEL_KG_PER_M_PER_CM2 = 0.785;

describe('Двутавры ГОСТ 8239-89', () => {
  test('в таблице все номера от 10 до 60 по возрастанию', () => {
    assert.deepEqual(GOST_8239_IBEAMS.map((p) => p.number), Object.keys(IBEAM_MASS));
    for (let i = 1; i < GOST_8239_IBEAMS.length; i++) {
      const [prev, next] = [GOST_8239_IBEAMS[i - 1], GOST_8239_IBEAMS[i]];
      for (const key of ['h_mm', 'b_mm', 'A_cm2', 'Iz_cm4', 'Wz_cm3', 'Iy_cm4'] as const) {
        assert.ok(next[key] > prev[key], `№${next.number}: ${key} не растет`);
      }
    }
  });

  test('площадь согласуется с массой, а Wz — с Iz и высотой', () => {
    for (const p of GOST_8239_IBEAMS) {
      closeRel(p.A_cm2, IBEAM_MASS[p.number] / STEEL_KG_PER_M_PER_CM2, 0.005, `A №${p.number}:`);
      closeRel(p.Wz_cm3, p.Iz_cm4 / (p.h_mm / 20), 0.005, `Wz №${p.number}:`);
    }
  });

  test('№33, 55 и 60 совпадают со стандартом', () => {
    const row = (n: string) => GOST_8239_IBEAMS.find((p) => p.number === n);
    assert.deepEqual(row('33'), { number: '33', h_mm: 330, b_mm: 140, A_cm2: 53.8, Iz_cm4: 9840, Wz_cm3: 597, Iy_cm4: 419 });
    assert.deepEqual(row('55'), { number: '55', h_mm: 550, b_mm: 180, A_cm2: 118, Iz_cm4: 55962, Wz_cm3: 2035, Iy_cm4: 1356 });
    assert.deepEqual(row('60'), { number: '60', h_mm: 600, b_mm: 190, A_cm2: 138, Iz_cm4: 76806, Wz_cm3: 2560, Iy_cm4: 1725 });
  });

  test('каждый профиль можно начертить в конструкторе сечений', () => {
    for (const profile of IBEAM_NUMBERS) {
      const g = partGeometry(createPart({ id: 'p', type: 'ibeam', profile }));
      assert.equal(g.title, `Двутавр №${profile}`);
      assert.ok(g.points?.every(([z, y]) => Number.isFinite(z) && Number.isFinite(y)));
    }
  });
});

describe('Швеллеры ГОСТ 8240-89', () => {
  test('площадь согласуется с массой', () => {
    assert.deepEqual(GOST_8240_CHANNELS.map((p) => p.number), ['5', '6.5', '8', '10', '12', '14', '16', '18', '20', '22', '24', '27', '30', '33', '36', '40']);
    for (const p of GOST_8240_CHANNELS) {
      closeRel(p.A_cm2, CHANNEL_MASS[p.number] / STEEL_KG_PER_M_PER_CM2, 0.005, `A №${p.number}:`);
    }
  });
});
