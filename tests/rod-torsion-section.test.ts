import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createPart, SECTION_PRESETS, SectionPart, toCompositePart } from '@/core/sections/profiles';
import { solveCompositeSection, solveSteppedRod, solveTorsionShaft } from '@/core/solver/rodAndShaftSolver';
import { close, closeRel } from './helpers';

describe('Ступенчатый стержень', () => {
  test('усилия, напряжения, удлинение и реакция заделки', () => {
    const segment = (id: string, area_mm2: number) => ({ id, label: id, length_m: 1, area_mm2, E_MPa: 2e5 });
    const out = solveSteppedRod({
      fixedEnd: 'left',
      baseArea_mm2: 500,
      segments: [segment('s1', 1000), segment('s2', 500)],
      axialLoads: [
        { id: 'P1', label: 'P1', x_m: 1, force_kN: -30 },
        { id: 'P2', label: 'P2', x_m: 2, force_kN: 50 },
      ],
      allowableStress_MPa: 160,
      allowableElongation_mm: 1,
    });
    close(out.reactionWall_kN, -20);
    close(out.segments[0].N_kN, 20);
    close(out.segments[1].N_kN, 50);
    close(out.segments[0].sigma_MPa, 20);
    close(out.segments[1].sigma_MPa, 100);
    close(out.totalElongation_mm, 0.1 + 0.5);
    assert.equal(out.isStrengthOk, true);
  });
});

describe('Кручение вала', () => {
  const out = solveTorsionShaft({
    fixedEnd: 'left',
    segments: [{ id: 's', label: 's', length_m: 1, G_MPa: 8e4, section: { type: 'solid_circle', D_mm: 50 } }],
    moments: [{ id: 'M', label: 'M', x_m: 1, moment_kNm: 1 }],
    allowableShearStress_MPa: 60,
    allowableTwistDegPerMeter: 1,
  });
  const Wp_mm3 = (Math.PI * 50 ** 3) / 16;
  const Ip_mm4 = (Math.PI * 50 ** 4) / 32;
  const phiDeg = (1e6 * 1000) / (8e4 * Ip_mm4) * (180 / Math.PI);

  test('напряжение и угол закручивания сплошного вала', () => {
    close(out.maxShearStress_MPa, 1e6 / Wp_mm3, 0.01);
    close(out.maxTwistAngleAbs_deg, phiDeg);
    close(out.reactionMomentWall_kNm, -1);
  });

  test('проверки прочности и жесткости и подбор диаметра', () => {
    assert.equal(out.isStrengthOk, true); // 40,7 ≤ 60 МПа
    assert.equal(out.isStiffnessOk, false); // 1,17 > 1 град/м
    close(out.requiredDiameterStrength_mm, Math.cbrt((16 * 1e6) / (Math.PI * 60)));
    closeRel(out.requiredDiameterStiffness_mm!, 50 * phiDeg ** 0.25, 0.001);
  });
});

const solveSection = (parts: SectionPart[]) => solveCompositeSection(parts.map(toCompositePart));
const preset = (id: string) => SECTION_PRESETS.find((p) => p.id === id)!.parts;

describe('Составное сечение', () => {
  test('пример учебника: лист, швеллер №30 и уголок (с. 67–71)', () => {
    const out = solveSection(preset('textbook'));
    closeRel(out.zc_cm, 11.3, 0.01);
    closeRel(out.yc_cm, 19.8, 0.01);
    closeRel(out.Iz_central_cm4, 16100, 0.01);
    closeRel(out.Iy_central_cm4, 3630, 0.01);
    closeRel(out.Izy_central_cm4, 4440, 0.01);
    close(out.alpha0_deg, -17.73, 0.2);
    closeRel(out.Imax_cm4, 17520, 0.01);
    closeRel(out.Imin_cm4, 2210, 0.01);
  });

  test('отверстие вычитается из площади и момента инерции', () => {
    const out = solveSection(preset('hole'));
    const hole = Math.PI * 25;
    const yc = (600 * 15 - hole * 20) / (600 - hole);
    close(out.totalArea_cm2, 600 - hole);
    close(out.zc_cm, 10);
    close(out.yc_cm, yc);
    const plate = (20 * 30 ** 3) / 12 + 600 * (15 - yc) ** 2;
    const cut = (Math.PI * 10 ** 4) / 64 + hole * (20 - yc) ** 2;
    closeRel(out.Iz_central_cm4, plate - cut, 1e-4);
  });

  test('знак угла главной оси: площадки в I и III четвертях дают −45°', () => {
    const square = (id: string, at: number) => createPart({ id, b_mm: 20, h_mm: 20, z_cm: at, y_cm: at });
    const out = solveSection([square('a', 0), square('b', 4)]);
    assert.ok(out.Izy_central_cm4 > 0);
    close(out.alpha0_deg, -45, 0.01);
  });
});
