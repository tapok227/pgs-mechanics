import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { HARMONIC_OSC_PRESETS, solveHarmonicOscillations } from '@/core/dynamics/harmonicOscillations';
import { POINT_KINEMATICS_PRESETS, solvePointKinematics } from '@/core/kinematics/pointKinematics';
import { RIGID_BODY_PRESETS, solveRigidBodyBasic } from '@/core/kinematics/rigidBodyBasic';
import { diffExpr, evalExpr, parseExpr, simplifyExpr } from '@/core/math/exprParser';
import { texSym } from '@/core/math/katexFormat';
import { solveLinearSystem } from '@/core/math/linearAlgebra';
import { CONVERGENT_PRESETS, solveConvergentForces } from '@/core/statics/convergentForces';
import { close } from './helpers';

describe('Математика', () => {
  test('производная совпадает с численной', () => {
    for (const src of ['3*t^2 - 4*t + 1', 'sin(2*t) * exp(-t)', 'sqrt(t^2 + 1) / (t + 2)', 'ln(t) + cos(t)^2']) {
      const f = parseExpr(src);
      const d = simplifyExpr(diffExpr(f, 't'));
      const h = 1e-6;
      const numeric = (evalExpr(f, { t: 1.3 + h }) - evalExpr(f, { t: 1.3 - h })) / (2 * h);
      close(evalExpr(d, { t: 1.3 }), numeric, 1e-5, `${src}:`);
    }
  });

  test('СЛАУ: решение и вырожденная матрица', () => {
    const solved = solveLinearSystem([[2, 1], [1, -1]], [5, 1]);
    assert.deepEqual(solved.x, [2, 1]);
    assert.equal(solveLinearSystem([[1, 1], [2, 2]], [1, 2]).ok, false);
  });

  test('метка с подчеркиванием не дает двойной индекс', () => {
    assert.equal(texSym('P_1', 'x'), 'P_{1x}');
  });
});

describe('Статика и кинематика', () => {
  test('равнодействующая 3 и 4 под прямым углом равна 5', () => {
    const state = structuredClone(CONVERGENT_PRESETS[0].value);
    state.mode = '2d';
    state.inputMode = 'polar';
    state.forces = [
      { id: 'a', label: 'a', magnitude: 3, angleDeg: 0, px: 0, py: 0, pz: 0 },
      { id: 'b', label: 'b', magnitude: 4, angleDeg: 90, px: 0, py: 0, pz: 0 },
    ];
    const out = solveConvergentForces(state);
    close(out.resultantMag, 5);
    close(out.resultantAngleDeg, 53.13, 0.01);
    assert.equal(out.isEquilibrium, false);
  });

  test('точка на окружности: v = 2, только нормальное ускорение, ρ = 2', () => {
    const out = solvePointKinematics({
      ...POINT_KINEMATICS_PRESETS[0].value, mode: 'coord2d', xExpr: '2*cos(t)', yExpr: '2*sin(t)', t: 1,
    });
    assert.ok(out.ok && out.mode !== 'natural');
    close(out.vMag, 2);
    close(out.aTau, 0);
    close(out.aN, 2);
    close(out.rho!, 2);
  });

  test('вращение φ = t²: ω, ε, v и ускорения обода', () => {
    const out = solveRigidBodyBasic({
      ...RIGID_BODY_PRESETS[0].value, mode: 'rotation', phiExpr: 't^2', radius: 0.5, t: 2,
    });
    assert.ok(out.ok && out.mode === 'rotation');
    close(out.omega, 4);
    close(out.epsilon, 2);
    close(out.v, 2);
    close(out.aTau, 1);
    close(out.aN, 8);
    assert.equal(out.motionType, 'accelerated');
  });
});

describe('Динамика', () => {
  test('колебания: k = √(c/m), T = 2π/k, амплитуда из начальных условий', () => {
    const out = solveHarmonicOscillations({
      ...HARMONIC_OSC_PRESETS[0].value, orientation: 'horizontal', m: 2, c: 200, x0: 0.03, v0: 0.4,
    });
    assert.ok(out.ok);
    close(out.k, 10);
    close(out.T, (2 * Math.PI) / 10);
    close(out.A, 0.05);
  });
});
