// Готовые задачи раздела «Сопромат»: расчет проходит, а формулы записки отрисовываются KaTeX.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import katex from 'katex';
import {
  generateBeamAcademicSolution,
  generateFrameAcademicSolution,
  generateSteppedRodAcademicSteps,
  generateTorsionAcademicSteps,
} from '@/core/academic/solutionGenerator';
import { solveBeamProblem } from '@/core/solver/beamSolver';
import { solveFrameProblem } from '@/core/solver/frameSolver';
import { solveSteppedRod, solveTorsionShaft } from '@/core/solver/rodAndShaftSolver';
import {
  BEAM_PRESETS,
  DEFAULT_STEPPED_ROD_PRESET,
  DEFAULT_TORSION_PRESET,
  FRAME_PRESETS,
  TEXTBOOK_TORSION_PRESET,
} from '@/data/presets';

/** Все строки из полей katex, где бы они ни лежали */
function collectKatex(value: unknown, found: string[] = []): string[] {
  if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) {
      if (key === 'katex' && typeof v === 'string') found.push(v);
      else collectKatex(v, found);
    }
  }
  return found;
}

function assertRenders(document: unknown) {
  const formulas = collectKatex(document);
  assert.ok(formulas.length > 0, 'записка без формул');
  for (const f of formulas) {
    assert.doesNotThrow(() => katex.renderToString(f, { throwOnError: true, strict: 'ignore' }), f);
  }
}

describe('Балки', () => {
  for (const preset of BEAM_PRESETS) {
    test(preset.id, () => {
      const out = solveBeamProblem(preset.data);
      assert.equal(out.errorMessage, undefined);
      assert.ok(Math.abs(out.staticsLog.verificationResidual) < 1e-3);
      assertRenders(generateBeamAcademicSolution(preset.data, out));
    });
  }
});

describe('Рамы', () => {
  for (const preset of FRAME_PRESETS) {
    test(preset.id, () => {
      const out = solveFrameProblem(preset.data);
      assert.equal(out.isStable, true, out.errorMessage);
      assertRenders(generateFrameAcademicSolution(preset.data, out));
    });
  }
});

describe('Стержни и валы', () => {
  test('ступенчатый стержень', () => {
    const out = solveSteppedRod(DEFAULT_STEPPED_ROD_PRESET);
    assertRenders(generateSteppedRodAcademicSteps(DEFAULT_STEPPED_ROD_PRESET, out));
  });

  for (const [name, preset] of Object.entries({ DEFAULT_TORSION_PRESET, TEXTBOOK_TORSION_PRESET })) {
    test(name, () => {
      assertRenders(generateTorsionAcademicSteps(preset, solveTorsionShaft(preset)));
    });
  }
});
