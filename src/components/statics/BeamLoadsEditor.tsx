'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  BeamDistLoad,
  BeamMomentLoad,
  BeamPointLoad,
  SimpleBeamState,
} from '@/core/statics/equilibriumSystems';
import { RangeField } from '@/components/ui/RangeField';

interface BeamLoadsEditorProps {
  beam: SimpleBeamState;
  onChange: (beam: SimpleBeamState) => void;
}

const SHAPES: Array<{ id: BeamDistLoad['shape']; label: string }> = [
  { id: 'uniform', label: 'Равномерная' },
  { id: 'tri-asc', label: 'Треугольная, max справа' },
  { id: 'tri-desc', label: 'Треугольная, max слева' },
];

const MIN_SPAN = 0.1;
const round = (v: number) => Number(v.toFixed(4));

const addClass =
  'inline-flex items-center gap-1 rounded bg-[#065F46] px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-900';
const rowClass = 'flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2';
const removeClass = 'mt-5 shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50';

export const BeamLoadsEditor: React.FC<BeamLoadsEditorProps> = ({ beam, onChange }) => {
  const { L, pointLoads, moments, distLoads } = beam;

  const updatePoint = (id: string, patch: Partial<BeamPointLoad>) =>
    onChange({ ...beam, pointLoads: pointLoads.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const updateMoment = (id: string, patch: Partial<BeamMomentLoad>) =>
    onChange({ ...beam, moments: moments.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const updateDist = (id: string, patch: Partial<BeamDistLoad>) =>
    onChange({ ...beam, distLoads: distLoads.map((d) => (d.id === id ? { ...d, ...patch } : d)) });

  return (
    <div className="grid grid-cols-1 gap-4 text-xs lg:grid-cols-3 print:hidden">
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Силы P</h3>
          <button
            type="button"
            className={addClass}
            onClick={() =>
              onChange({
                ...beam,
                pointLoads: [...pointLoads, { id: `bp-${Date.now()}`, x: round(L / 2), P: 10, angleDeg: -90 }],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Сила
          </button>
        </div>
        <p className="text-[11px] text-slate-500">Угол от оси балки: −90° — вниз, 90° — вверх, 0° — вправо.</p>
        {pointLoads.map((p) => (
          <div key={p.id} className={rowClass}>
            <RangeField label="x, м" value={p.x} min={0} max={L} step={0.5} onValue={(x) => updatePoint(p.id, { x })} className="flex-1" />
            <RangeField label="P, кН" value={p.P} min={0} max={100000} step={1} onValue={(P) => updatePoint(p.id, { P })} className="flex-1" />
            <RangeField label="Угол, °" value={p.angleDeg} min={-180} max={180} step={15} onValue={(angleDeg) => updatePoint(p.id, { angleDeg })} className="flex-1" />
            <button
              type="button"
              aria-label="Удалить силу"
              className={removeClass}
              onClick={() => onChange({ ...beam, pointLoads: pointLoads.filter((x) => x.id !== p.id) })}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {pointLoads.length === 0 && <p className="text-slate-500">Нет сил.</p>}
      </section>

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Моменты M</h3>
          <button
            type="button"
            className={addClass}
            onClick={() =>
              onChange({ ...beam, moments: [...moments, { id: `bm-${Date.now()}`, x: round(L / 2), M: 10 }] })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Момент
          </button>
        </div>
        <p className="text-[11px] text-slate-500">«+» — против часовой стрелки, «−» — по часовой.</p>
        {moments.map((m) => (
          <div key={m.id} className={rowClass}>
            <RangeField label="x, м" value={m.x} min={0} max={L} step={0.5} onValue={(x) => updateMoment(m.id, { x })} className="flex-1" />
            <RangeField label="M, кН·м" value={m.M} min={-100000} max={100000} step={1} onValue={(M) => updateMoment(m.id, { M })} className="flex-1" />
            <button
              type="button"
              aria-label="Удалить момент"
              className={removeClass}
              onClick={() => onChange({ ...beam, moments: moments.filter((x) => x.id !== m.id) })}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {moments.length === 0 && <p className="text-slate-500">Нет моментов.</p>}
      </section>

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Распределенные q</h3>
          <button
            type="button"
            className={addClass}
            onClick={() =>
              onChange({
                ...beam,
                distLoads: [...distLoads, { id: `bd-${Date.now()}`, x1: 0, x2: L, q: 5, shape: 'uniform' }],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Нагрузка
          </button>
        </div>
        <p className="text-[11px] text-slate-500">q &gt; 0 — вниз, q &lt; 0 — вверх.</p>
        {distLoads.map((d) => (
          <div key={d.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
            <div className="flex items-center gap-2">
              <select
                value={d.shape}
                aria-label="Форма нагрузки"
                onChange={(e) => updateDist(d.id, { shape: e.target.value as BeamDistLoad['shape'] })}
                className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 font-semibold"
              >
                {SHAPES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Удалить нагрузку"
                className="shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50"
                onClick={() => onChange({ ...beam, distLoads: distLoads.filter((x) => x.id !== d.id) })}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <RangeField
                label="от x, м"
                value={d.x1}
                min={0}
                max={round(L - MIN_SPAN)}
                step={0.5}
                onValue={(x1) => updateDist(d.id, { x1, x2: Math.max(d.x2, round(x1 + MIN_SPAN)) })}
              />
              <RangeField
                label="до x, м"
                value={d.x2}
                min={MIN_SPAN}
                max={L}
                step={0.5}
                onValue={(x2) => updateDist(d.id, { x2, x1: Math.min(d.x1, round(x2 - MIN_SPAN)) })}
              />
              <RangeField label="q, кН/м" value={d.q} min={-100000} max={100000} step={1} onValue={(q) => updateDist(d.id, { q })} />
            </div>
          </div>
        ))}
        {distLoads.length === 0 && <p className="text-slate-500">Нет распределенной нагрузки.</p>}
      </section>
    </div>
  );
};
