import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { generateBeamAcademicSolution } from '@/core/academic/solutionGenerator';
import { solveBeamProblem } from '@/core/solver/beamSolver';
import { solveFrameProblem } from '@/core/solver/frameSolver';
import type { FrameLoad, FrameProblemInput } from '@/types/frame';
import type { BeamLoad, BeamProblemInput, SupportNode } from '@/types/mechanics';
import { close } from './helpers';

const pinned = (x: number): SupportNode => ({ id: 'A', label: 'A', x, type: 'pinned' });
const roller = (x: number): SupportNode => ({ id: 'B', label: 'B', x, type: 'roller' });

const force = (x: number, magnitude: number): BeamLoad => ({
  id: 'P', kind: 'point_force', label: 'P', x, magnitude, angleDeg: -90,
});

const udl = (xStart: number, xEnd: number, q: number): BeamLoad => ({
  id: 'q', kind: 'distributed', label: 'q', xStart, xEnd, qStart: q, qEnd: q,
});

const beam = (length: number, supports: SupportNode[], loads: BeamLoad[]): BeamProblemInput => ({
  length, supports, loads, E_MPa: 2e5, allowableStress_MPa: 160,
});

const reaction = (out: ReturnType<typeof solveBeamProblem>, id: string) =>
  out.reactions.find((r) => r.supportId === id)!;

describe('Балка', () => {
  test('сила в середине пролета: реакции P/2, момент PL/4', () => {
    const out = solveBeamProblem(beam(6, [pinned(0), roller(6)], [force(3, 12)]));
    close(reaction(out, 'A').Ry_kN, 6);
    close(reaction(out, 'B').Ry_kN, 6);
    close(out.extremaAndMax.M_max_abs, 18);
    close(out.extremaAndMax.x_M_max, 3);
    // Wтреб = 18·1000/160 = 112,5 см³: №16 (109) мал, нужен №18 (143)
    assert.equal(out.sectionDesign.selectedIBeam.profileNumber, '18');
    close(out.sectionDesign.selectedIBeam.actualStress_MPa, 18000 / 143, 0.01);
  });

  test('равномерная нагрузка: реакции qL/2, момент qL²/8', () => {
    const out = solveBeamProblem(beam(4, [pinned(0), roller(4)], [udl(0, 4, 10)]));
    close(reaction(out, 'A').Ry_kN, 20);
    close(reaction(out, 'B').Ry_kN, 20);
    close(out.extremaAndMax.M_max_abs, 20);
    close(out.extremaAndMax.x_M_max, 2);
  });

  test('консоль: реакция и момент в заделке', () => {
    const wall: SupportNode = { id: 'A', label: 'A', x: 0, type: 'fixed' };
    const out = solveBeamProblem(beam(2, [wall], [force(2, 10)]));
    close(reaction(out, 'A').Ry_kN, 10);
    close(reaction(out, 'A').M_kNm, 20);
    close(out.segments[0].M_start, -20);
    close(out.segments[0].M_end, 0);
  });

  test('составная балка с шарниром C', () => {
    const out = solveBeamProblem(
      beam(9, [
        { id: 'A', label: 'A', x: 0, type: 'fixed' },
        { id: 'C', label: 'C', x: 4, type: 'internal_hinge' },
        roller(9),
      ], [udl(4, 9, 6)])
    );
    close(reaction(out, 'B').Ry_kN, 15);
    close(reaction(out, 'A').Ry_kN, 15);
    close(reaction(out, 'A').M_kNm, 60);
  });

  test('при M = 80 кН·м подбирается двутавр №33', () => {
    const out = solveBeamProblem(beam(8, [pinned(0), roller(8)], [force(4, 40)]));
    close(out.extremaAndMax.M_max_abs, 80);
    assert.equal(out.sectionDesign.selectedIBeam.profileNumber, '33');
  });

  test('перегрузка крупнейшего №60 не выдается за выполненную прочность', () => {
    const input = beam(10, [pinned(0), roller(10)], [force(5, 400)]); // M = 1000 кН·м
    const out = solveBeamProblem(input);
    assert.equal(out.sectionDesign.selectedIBeam.profileNumber, '60');
    assert.equal(generateBeamAcademicSolution(input, out).strengthSection.isStrengthOk, false);
  });

  test('нагрузка за пределами балки отклоняется', () => {
    const out = solveBeamProblem(beam(4, [pinned(0), roller(4)], [force(5, 10)]));
    assert.equal(out.isStaticallyDeterminate, false);
    assert.match(out.errorMessage ?? '', /за пределами/);
  });

  test('лишняя связь: система статически неопределима', () => {
    const wall: SupportNode = { id: 'A', label: 'A', x: 0, type: 'fixed' };
    const out = solveBeamProblem(beam(4, [wall, roller(4)], [force(2, 10)]));
    assert.equal(out.isStaticallyDeterminate, false);
  });
});

/** Горизонтальный стержень длиной 4 м на двух опорах, заданный как рама */
const frame = (loads: FrameLoad[]): FrameProblemInput => ({
  title: 'тест',
  nodes: [
    { id: 'A', label: 'A', x: 0, y: 0, support: 'pinned' },
    { id: 'B', label: 'B', x: 4, y: 0, support: 'roller_x' },
  ],
  elements: [
    { id: 'e', label: 'AB', nodeStartId: 'A', nodeEndId: 'B', E_MPa: 2e5, A_cm2: 26.8, Iz_cm4: 1840 },
  ],
  loads,
  allowableStress_MPa: 160,
});

describe('Рама', () => {
  test('равномерная нагрузка на стержне: реакции qL/2, момент qL²/8', () => {
    const out = solveFrameProblem(frame([
      { id: 'q', kind: 'member_distributed', elementId: 'e', label: 'q', qStart_kNm: -10, qEnd_kNm: -10, direction: 'local_perp' },
    ]));
    assert.equal(out.isStable, true);
    for (const r of out.reactions) close(r.Ry_kN, 20, 0.01);
    close(out.maxAbs.M_kNm, 20, 0.01);
  });

  for (const tPosition of [0.01, 0.5, 0.99]) {
    test(`сила на стержне при t = ${tPosition} не теряется`, () => {
      const out = solveFrameProblem(frame([
        { id: 'P', kind: 'member_point_force', elementId: 'e', label: 'P', tPosition, magnitude_kN: -10 },
      ]));
      const at = (id: string) => out.reactions.find((r) => r.nodeId === id)!.Ry_kN;
      close(at('A'), 10 * (1 - tPosition), 0.01);
      close(at('B'), 10 * tPosition, 0.01);
    });
  }
});

describe('Рама с неверными опорами', () => {
  for (const tPosition of [0.01, 0.5, 0.99]) {
    test(`механизм распознается при силе в t = ${tPosition}`, () => {
      const input = frame([
        { id: 'P', kind: 'member_point_force', elementId: 'e', label: 'P', tPosition, magnitude_kN: -10 },
      ]);
      // подвижная опора B держит только по горизонтали — балка вращается вокруг A
      input.nodes[1].support = 'roller_y';
      const out = solveFrameProblem(input);
      assert.equal(out.isStable, false);
      assert.deepEqual(out.reactions, []);
    });
  }
});
