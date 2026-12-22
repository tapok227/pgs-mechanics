import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { EQUILIBRIUM_PRESETS, solveBeamEquilibrium, solveCompound } from '@/core/statics/equilibriumSystems';
import {
  FRICTION_PRESETS,
  solveInclineFriction,
  solveRollingFriction,
  solveTippingFriction,
} from '@/core/statics/friction';
import { solveTruss, TRUSS_PRESETS } from '@/core/statics/trussAnalysis';
import { close } from './helpers';

describe('Ферма', () => {
  const roof = TRUSS_PRESETS.find((p) => p.id === 'triangular-roof')!;

  test('реакции и усилия стропильной фермы (метод вырезания узлов вручную)', () => {
    const out = solveTruss(roof.nodes, roof.members, roof.ritterCuts);
    assert.equal(out.ok, true);
    close(out.reactions.A.ry, 12);
    close(out.reactions.B.ry, 12);
    close(out.memberForces['1'], 9); // AC растянут
    close(out.memberForces['3'], -15); // AD сжат
    close(out.memberForces['4'], -9); // DE сжат
    close(out.memberForces['6'], 0); // CD нулевой
  });

  test('метод Риттера совпадает с вырезанием узлов во всех пресетах', () => {
    for (const p of TRUSS_PRESETS) {
      const out = solveTruss(p.nodes, p.members, p.ritterCuts);
      assert.equal(out.ok, true, p.id);
      assert.deepEqual(out.ritterErrors, [], p.id);
      assert.equal(out.ritterResults.length, p.ritterCuts.length, p.id);
      for (const r of out.ritterResults) {
        close(r.targetForce, out.memberForces[r.cut.targetMemberId], 0.01, `${p.id}, ${r.cut.label}:`);
      }
    }
  });

  test('найденные по леммам нулевые стержни действительно без усилия', () => {
    for (const p of TRUSS_PRESETS) {
      const out = solveTruss(p.nodes, p.members);
      for (const z of out.zeroMembers) close(out.memberForces[z.memberId], 0, 1e-3, `${p.id}, ${z.memberId}:`);
    }
  });

  test('без одного стержня расчет не выполняется', () => {
    const out = solveTruss(roof.nodes, roof.members.slice(1));
    assert.equal(out.ok, false);
    assert.ok(out.error);
  });
});

describe('Равновесие', () => {
  test('реакции балки и три формы уравнений равновесия', () => {
    const { beam } = EQUILIBRIUM_PRESETS.find((p) => p.id === 'beam-pdf')!.value;
    const out = solveBeamEquilibrium(beam);
    const fx = 12 * 0.5; // P = 12 кН под углом −60°
    const fy = 12 * Math.sin(Math.PI / 3);
    const YB = (18 * 1.5 + 12 * 5 + fy * 7.5 - 10) / 6;
    close(out.XA, -fx);
    close(out.YB, YB);
    close(out.YA, 18 + 12 + fy - YB);
    assert.ok(out.checks.every((c) => c.ok));
  });

  test('трехшарнирная рама: реакции уравновешивают нагрузку', () => {
    const { compound } = EQUILIBRIUM_PRESETS.find((p) => p.id === 'arch-3hinge')!.value;
    const out = solveCompound(compound);
    close(out.XA + out.XB, -10);
    close(out.YA + out.YB, 20 + 5 * 4);
    close(8 * out.YB, 20 * 2 + 20 * 6 - 10 * 2);
  });
});

describe('Трение', () => {
  const preset = (id: string) => FRICTION_PRESETS.find((p) => p.id === id)!.value;

  test('покой или скольжение определяется сравнением tg α с f', () => {
    for (const id of ['incline-rest', 'incline-slide']) {
      const s = preset(id).incline;
      const holds = Math.tan((s.alphaDeg * Math.PI) / 180) <= s.fStatic;
      assert.equal(solveInclineFriction(s).status, holds ? 'rest' : 'slide-down', id);
    }
  });

  test('пресет «покой» действительно покоится, «соскальзывание» — скользит', () => {
    assert.equal(solveInclineFriction(preset('incline-rest').incline).status, 'rest');
    assert.equal(solveInclineFriction(preset('incline-slide').incline).status, 'slide-down');
  });

  test('опрокидывание: P = Gb/2h, сдвиг: P = fG', () => {
    const out = solveTippingFriction(preset('block-tipping').tipping);
    close(out.pSlide, 0.4 * 500);
    close(out.pTip, (500 * 0.6) / (2 * 1.0));
    assert.equal(out.verdict, 'tip');
  });

  test('качение: P = δN/R', () => {
    const out = solveRollingFriction(preset('steel-wheel').rolling);
    close(out.pRoll, (0.00005 / 0.25) * 10000);
    assert.equal(out.state, 'roll');
  });
});
