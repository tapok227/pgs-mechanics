// Каждый готовый пример решебника должен считаться без ошибок и NaN,
// а все его формулы — отрисовываться KaTeX (иначе на странице виден красный исходный текст).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import katex from 'katex';
import { DALEMBERT_LAGRANGE_PRESETS, solveDalembertLagrange } from '@/core/dynamics/dalembertLagrange';
import { DYNAMICS_MAIN_PRESETS, solveDynamicsMainTasks } from '@/core/dynamics/dynamicsMainTasks';
import { GENERAL_THEOREMS_PRESETS, solveGeneralTheorems } from '@/core/dynamics/generalTheorems';
import { HARMONIC_OSC_PRESETS, solveHarmonicOscillations } from '@/core/dynamics/harmonicOscillations';
import { INERTIA_PRESETS, solveInertiaMoments } from '@/core/dynamics/inertiaMoments';
import { RELATIVE_PRESETS, solveRelativeDynamics } from '@/core/dynamics/relativeDynamics';
import { solveWorkEnergy, WORK_ENERGY_PRESETS } from '@/core/dynamics/workEnergy';
import { COMPOUND_MOTION_PRESETS, solveCompoundMotion } from '@/core/kinematics/compoundMotion';
import { PLANAR_MOTION_PRESETS, solvePlanarMotion } from '@/core/kinematics/planarMotion';
import { POINT_KINEMATICS_PRESETS, solvePointKinematics } from '@/core/kinematics/pointKinematics';
import { RIGID_BODY_PRESETS, solveRigidBodyBasic } from '@/core/kinematics/rigidBodyBasic';
import { CONVERGENT_PRESETS, solveConvergentForces } from '@/core/statics/convergentForces';
import { COUPLES_PRESETS, solveCouplesSum, solveParallelForces, solvePoinsot } from '@/core/statics/couplesReduction';
import { MOMENTS_PRESETS, solveMomentsVarignon } from '@/core/statics/momentsVarignon';

/** Все строки из полей formulas, где бы они ни лежали в результате */
function collectFormulas(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => collectFormulas(v, found));
  else if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      if (key === 'formulas' && Array.isArray(v)) found.push(...(v as string[]));
      else collectFormulas(v, found);
    }
  }
  return found;
}

/** Пути ко всем NaN и бесконечностям в результате */
function badNumbers(value: unknown, path = '', found: string[] = []): string[] {
  if (typeof value === 'number' && !Number.isFinite(value)) found.push(`${path} = ${value}`);
  else if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) badNumbers(v, `${path}.${key}`, found);
  }
  return found;
}

function check<S>(name: string, presets: Array<{ id: string; value: S }>, solve: (s: S) => unknown) {
  describe(name, () => {
    for (const preset of presets) {
      test(preset.id, () => {
        const out = solve(structuredClone(preset.value)) as { ok?: boolean; error?: string };
        assert.notEqual(out.ok, false, out.error);
        assert.equal(out.error, undefined);
        assert.deepEqual(badNumbers(out), []);
        const formulas = collectFormulas(out);
        assert.ok(formulas.length > 0, 'решение без формул');
        for (const f of formulas) {
          assert.doesNotThrow(() => katex.renderToString(f, { throwOnError: true, strict: 'ignore' }), f);
        }
      });
    }
  });
}

check('Сходящиеся силы', CONVERGENT_PRESETS, solveConvergentForces);
check('Моменты и Вариньон', MOMENTS_PRESETS, solveMomentsVarignon);
check('Приведение сил', COUPLES_PRESETS, (s) =>
  s.mode === 'poinsot' ? solvePoinsot(s.poinsot) : s.mode === 'parallel' ? solveParallelForces(s.parallel) : solveCouplesSum(s.couplesSum)
);
check('Кинематика точки', POINT_KINEMATICS_PRESETS, solvePointKinematics);
check('Вращение и поступательное движение', RIGID_BODY_PRESETS, solveRigidBodyBasic);
check('Плоское движение', PLANAR_MOTION_PRESETS, solvePlanarMotion);
check('Сложное движение', COMPOUND_MOTION_PRESETS, solveCompoundMotion);
check('Две задачи динамики', DYNAMICS_MAIN_PRESETS, solveDynamicsMainTasks);
check('Гармонические колебания', HARMONIC_OSC_PRESETS, solveHarmonicOscillations);
check('Относительное движение', RELATIVE_PRESETS, solveRelativeDynamics);
check('Моменты инерции', INERTIA_PRESETS, solveInertiaMoments);
check('Общие теоремы', GENERAL_THEOREMS_PRESETS, solveGeneralTheorems);
check('Работа и энергия', WORK_ENERGY_PRESETS, solveWorkEnergy);
check('Даламбер и Лагранж', DALEMBERT_LAGRANGE_PRESETS, solveDalembertLagrange);
