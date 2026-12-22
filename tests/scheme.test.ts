// Отмена действий и ссылки на схемы.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createHistory, pushHistory, redoHistory, undoHistory } from '@/core/history';
import { addSaved, readSaved, writeSaved } from '@/core/share/savedSchemes';
import { decodeScheme, encodeScheme, matchesShape, shapeOf } from '@/core/share/schemeCodec';
import { BEAM_PRESETS, DEFAULT_STEPPED_ROD_PRESET, DEFAULT_TORSION_PRESET, FRAME_PRESETS, TEXTBOOK_TORSION_PRESET } from '@/data/presets';
import { DALEMBERT_LAGRANGE_PRESETS } from '@/core/dynamics/dalembertLagrange';
import { DYNAMICS_MAIN_PRESETS } from '@/core/dynamics/dynamicsMainTasks';
import { GENERAL_THEOREMS_PRESETS } from '@/core/dynamics/generalTheorems';
import { HARMONIC_OSC_PRESETS } from '@/core/dynamics/harmonicOscillations';
import { INERTIA_PRESETS } from '@/core/dynamics/inertiaMoments';
import { RELATIVE_PRESETS } from '@/core/dynamics/relativeDynamics';
import { WORK_ENERGY_PRESETS } from '@/core/dynamics/workEnergy';
import { COMPOUND_MOTION_PRESETS } from '@/core/kinematics/compoundMotion';
import { PLANAR_MOTION_PRESETS } from '@/core/kinematics/planarMotion';
import { POINT_KINEMATICS_PRESETS } from '@/core/kinematics/pointKinematics';
import { RIGID_BODY_PRESETS } from '@/core/kinematics/rigidBodyBasic';
import { SECTION_PRESETS } from '@/core/sections/profiles';
import { COG_PRESETS } from '@/core/statics/centerOfGravity';
import { CONVERGENT_PRESETS } from '@/core/statics/convergentForces';
import { COUPLES_PRESETS } from '@/core/statics/couplesReduction';
import { EQUILIBRIUM_PRESETS } from '@/core/statics/equilibriumSystems';
import { FRICTION_PRESETS } from '@/core/statics/friction';
import { MOMENTS_PRESETS } from '@/core/statics/momentsVarignon';
import { TRUSS_PRESETS } from '@/core/statics/trussAnalysis';

const values = (presets: readonly { value: unknown }[]) => presets.map((p) => p.value);

/** Все калькуляторы с их готовыми примерами */
const CALCULATORS: Record<string, unknown[]> = {
  beam: BEAM_PRESETS.map((p) => p.data),
  frame: FRAME_PRESETS.map((p) => p.data),
  stepped_rod: [DEFAULT_STEPPED_ROD_PRESET],
  torsion_shaft: [DEFAULT_TORSION_PRESET, TEXTBOOK_TORSION_PRESET],
  cross_section: SECTION_PRESETS.map((p) => p.parts),
  'truss-analysis': TRUSS_PRESETS.map((p) => ({ nodes: p.nodes, members: p.members, cuts: p.ritterCuts })),
  'dalembert-lagrange': values(DALEMBERT_LAGRANGE_PRESETS),
  'dynamics-main-tasks': values(DYNAMICS_MAIN_PRESETS),
  'general-theorems': values(GENERAL_THEOREMS_PRESETS),
  'harmonic-oscillations': values(HARMONIC_OSC_PRESETS),
  'inertia-moments': values(INERTIA_PRESETS),
  'relative-dynamics': values(RELATIVE_PRESETS),
  'work-energy': values(WORK_ENERGY_PRESETS),
  'compound-motion': values(COMPOUND_MOTION_PRESETS),
  'planar-motion': values(PLANAR_MOTION_PRESETS),
  'point-kinematics': values(POINT_KINEMATICS_PRESETS),
  'rigid-body-basic': values(RIGID_BODY_PRESETS),
  'center-of-gravity': values(COG_PRESETS),
  'convergent-forces': values(CONVERGENT_PRESETS),
  'couples-reduction': values(COUPLES_PRESETS),
  'equilibrium-systems': values(EQUILIBRIUM_PRESETS),
  'friction': values(FRICTION_PRESETS),
  'moments-varignon': values(MOMENTS_PRESETS),
};

describe('Отмена действий', () => {
  const start = createHistory({ loads: [1, 2], x: 0 });

  test('удаленная нагрузка возвращается и удаляется повтором', () => {
    const removed = pushHistory(start, { loads: [1], x: 0 }, 1);
    const undone = undoHistory(removed);
    assert.deepEqual(undone.present, start.present);
    assert.deepEqual(redoHistory(undone).present, removed.present);
  });

  test('перетаскивание — один шаг, сколько бы раз ни менялась координата', () => {
    let h = start;
    for (const x of [1, 2, 3]) h = pushHistory(h, { loads: [1, 2], x }, 5);
    assert.equal(h.past.length, 1);
    assert.equal(undoHistory(h).present.x, 0);
  });

  test('разные жесты — разные шаги', () => {
    const h = pushHistory(pushHistory(start, { loads: [1], x: 0 }, 1), { loads: [], x: 0 }, 2);
    assert.equal(h.past.length, 2);
    assert.deepEqual(undoHistory(h).present.loads, [1]);
  });

  test('без изменений и с возвратом на место шагов не появляется', () => {
    assert.equal(pushHistory(start, { loads: [1, 2], x: 0 }, 1), start);
    const back = pushHistory(pushHistory(start, { loads: [1, 2], x: 4 }, 1), { loads: [1, 2], x: 0 }, 1);
    assert.equal(back.past.length, 0);
  });

  test('новое изменение после отмены стирает повтор', () => {
    const undone = undoHistory(pushHistory(start, { loads: [], x: 0 }, 1));
    assert.equal(pushHistory(undone, { loads: [1], x: 9 }, 1).future.length, 0);
  });
});

describe('Ссылка на схему', () => {
  for (const [kind, examples] of Object.entries(CALCULATORS)) {
    test(`${kind}: все примеры проходят через ссылку без потерь`, async () => {
      const shape = shapeOf(examples);
      for (const example of examples) {
        const link = await encodeScheme({ kind, data: example });
        assert.match(link, /^z[A-Za-z0-9_-]+$/);
        const shared = await decodeScheme(link);
        assert.equal(shared?.kind, kind);
        assert.deepEqual(shared?.data, JSON.parse(JSON.stringify(example)));
        assert.ok(matchesShape(shared?.data, shape));
      }
    });
  }

  test('несжатая ссылка тоже читается', async () => {
    const json = JSON.stringify({ v: 1, k: 'beam', d: { a: 'ы' } });
    const shared = await decodeScheme(`j${Buffer.from(json).toString('base64url')}`);
    assert.deepEqual(shared, { kind: 'beam', data: { a: 'ы' } });
  });

  test('обрезанная и чужая строка не открывается', async () => {
    const link = await encodeScheme({ kind: 'beam', data: CALCULATORS.beam[0] });
    for (const broken of [link.slice(0, link.length / 2), 'zzzz', 'x123', '', 'j!!']) {
      assert.equal(await decodeScheme(broken), null, broken);
    }
  });

  test('распаковка ограничена по размеру', async () => {
    const huge = await encodeScheme({ kind: 'beam', data: 'a'.repeat(5_000_000) });
    assert.equal(await decodeScheme(huge), null);
  });

  test('данные не той формы отклоняются', () => {
    const shape = shapeOf(CALCULATORS.beam);
    const beam = BEAM_PRESETS[0].data;
    for (const bad of [
      null,
      [],
      {},
      { ...beam, length: '10' },
      { ...beam, length: 1e12 },
      { ...beam, loads: {} },
      { ...beam, loads: [5] },
      { ...beam, loads: Array(10_000).fill(beam.loads[0]) },
      CALCULATORS.frame[0],
    ]) {
      assert.equal(matchesShape(bad, shape), false, JSON.stringify(bad)?.slice(0, 80));
    }
  });

  test('отредактированная схема остается допустимой', () => {
    const beam = BEAM_PRESETS[0].data;
    const edited = { ...beam, loads: [], supports: beam.supports.map((s) => ({ ...s, x: 1.5 })) };
    assert.ok(matchesShape(edited, shapeOf(CALCULATORS.beam)));
  });
});

describe('Сохраненные схемы', () => {
  const memory = () => {
    const map = new Map<string, string>();
    return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  };
  const item = (id: string, name: string, kind = 'beam') => ({ id, kind, name, savedAt: 1, data: { id } });

  test('записываются и читаются; одноименная заменяется только у своего калькулятора', () => {
    const store = memory();
    let list = addSaved([item('1', 'A'), item('2', 'A', 'frame')], item('3', 'A'));
    writeSaved(store, list);
    list = readSaved(store);
    assert.deepEqual(list.map((s) => s.id), ['3', '2']);
  });

  test('испорченное хранилище не ломает страницу', () => {
    const store = memory();
    for (const raw of ['{', '{"a":1}', '[1,null]']) {
      store.setItem('pgs-schemes:v1', raw);
      assert.deepEqual(readSaved(store), []);
    }
  });
});
