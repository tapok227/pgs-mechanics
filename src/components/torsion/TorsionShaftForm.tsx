'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TorsionShaftProblemInput, TorsionShaftSegmentInput } from '@/types/mechanics';
import { RangeField } from '@/components/ui/RangeField';
import { MathText } from '@/components/ui/MathText';

interface TorsionShaftFormProps {
  input: TorsionShaftProblemInput;
  onChange: (updated: TorsionShaftProblemInput) => void;
}

type Section = TorsionShaftSegmentInput['section'];

const SECTION_TYPES: Array<{ id: Section['type']; label: string }> = [
  { id: 'solid_circle', label: 'Сплошной круг' },
  { id: 'hollow_circle', label: 'Кольцо' },
  { id: 'rectangle', label: 'Прямоугольник' },
];

const outerSize = (s: Section) => (s.type === 'rectangle' ? Math.max(s.b_mm, s.h_mm) : s.D_mm);

function convertSection(section: Section, type: Section['type']): Section {
  const size = outerSize(section);
  if (type === 'solid_circle') return { type, D_mm: size };
  if (type === 'hollow_circle') return { type, D_mm: size, d_mm: Math.round(size / 2) };
  return { type, b_mm: size, h_mm: size };
}

/** Моменты не должны оставаться за пределами укороченного вала */
function keepMomentsOnShaft(input: TorsionShaftProblemInput): TorsionShaftProblemInput {
  const total = Number(input.segments.reduce((acc, s) => acc + s.length_m, 0).toFixed(6));
  return {
    ...input,
    moments: input.moments.map((m) => (m.x_m > total ? { ...m, x_m: total } : m)),
  };
}

export const TorsionShaftForm: React.FC<TorsionShaftFormProps> = ({ input, onChange }) => {
  const totalLength = Number(input.segments.reduce((acc, s) => acc + s.length_m, 0).toFixed(6));

  const updateSegment = (id: string, patch: Partial<TorsionShaftSegmentInput>) =>
    onChange(
      keepMomentsOnShaft({
        ...input,
        segments: input.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      })
    );

  const addSegment = () => {
    const last = input.segments[input.segments.length - 1];
    onChange({
      ...input,
      segments: [
        ...input.segments,
        { ...structuredClone(last), id: `shaft-${Date.now()}`, label: `Ступень ${input.segments.length + 1}` },
      ],
    });
  };

  const updateMoment = (id: string, patch: { x_m?: number; moment_kNm?: number }) =>
    onChange({
      ...input,
      moments: input.moments.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });

  const addMoment = () => {
    const used = new Set(input.moments.map((m) => m.label));
    let n = 1;
    while (used.has(`M_${n}`)) n++;
    onChange({
      ...input,
      moments: [
        ...input.moments,
        {
          id: `moment-${Date.now()}`,
          label: `M_${n}`,
          x_m: input.fixedEnd === 'left' ? totalLength : 0,
          moment_kNm: 5,
        },
      ],
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 text-xs lg:grid-cols-12">
      <div className="space-y-3 rounded-lg border border-gray-300 bg-white p-4 shadow-sm lg:col-span-12">
        <h4 className="border-b border-gray-200 pb-1.5 font-bold uppercase tracking-wider text-[#1F2937]">
          Закрепление и допуски
        </h4>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-slate-500">Жесткая заделка</span>
            <select
              value={input.fixedEnd}
              onChange={(e) => onChange({ ...input, fixedEnd: e.target.value as 'left' | 'right' })}
              className="mt-1 w-full rounded border border-slate-200 bg-white px-2 py-1.5"
            >
              <option value="left">Слева</option>
              <option value="right">Справа</option>
            </select>
          </label>
          <RangeField
            label="[τ], МПа"
            value={input.allowableShearStress_MPa}
            min={1}
            max={2000}
            step={5}
            onValue={(v) => onChange({ ...input, allowableShearStress_MPa: v })}
          />
          <RangeField
            label="[θ], град/м"
            value={input.allowableTwistDegPerMeter ?? 2}
            min={0.01}
            max={100}
            step={0.1}
            onValue={(v) => onChange({ ...input, allowableTwistDegPerMeter: v })}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-gray-300 bg-white p-4 shadow-sm lg:col-span-7">
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-1.5">
          <h4 className="font-bold uppercase tracking-wider text-[#2563EB]">Ступени вала (слева направо)</h4>
          <button
            type="button"
            onClick={addSegment}
            className="inline-flex shrink-0 items-center gap-1 rounded bg-[#2563EB] px-2.5 py-1.5 font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Добавить ступень</span>
          </button>
        </div>

        {input.segments.map((seg, idx) => {
          const sec = seg.section;
          const setSection = (section: Section) => updateSegment(seg.id, { section });
          return (
            <div key={seg.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800">{idx + 1}.</span>
                <select
                  value={sec.type}
                  aria-label={`Сечение ступени ${idx + 1}`}
                  onChange={(e) => setSection(convertSection(sec, e.target.value as Section['type']))}
                  className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 font-semibold"
                >
                  {SECTION_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onChange(
                      keepMomentsOnShaft({ ...input, segments: input.segments.filter((s) => s.id !== seg.id) })
                    )
                  }
                  disabled={input.segments.length <= 1}
                  aria-label={`Удалить ступень ${idx + 1}`}
                  className="shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <RangeField
                  label="Длина l, м"
                  value={seg.length_m}
                  min={0.05}
                  max={100}
                  step={0.1}
                  onValue={(v) => updateSegment(seg.id, { length_m: v })}
                />
                <RangeField
                  label="G, МПа"
                  value={seg.G_MPa}
                  min={1000}
                  max={200000}
                  step={1000}
                  onValue={(v) => updateSegment(seg.id, { G_MPa: v })}
                />
                {sec.type === 'rectangle' ? (
                  <>
                    <RangeField
                      label="b, мм"
                      value={sec.b_mm}
                      min={5}
                      max={1000}
                      step={5}
                      onValue={(v) => setSection({ ...sec, b_mm: v })}
                    />
                    <RangeField
                      label="h, мм"
                      value={sec.h_mm}
                      min={5}
                      max={1000}
                      step={5}
                      onValue={(v) => setSection({ ...sec, h_mm: v })}
                    />
                  </>
                ) : (
                  <RangeField
                    label="D, мм"
                    value={sec.D_mm}
                    min={5}
                    max={1000}
                    step={5}
                    onValue={(v) =>
                      setSection(
                        sec.type === 'hollow_circle'
                          ? { ...sec, D_mm: v, d_mm: Math.min(sec.d_mm, v - 1) }
                          : { ...sec, D_mm: v }
                      )
                    }
                  />
                )}
                {sec.type === 'hollow_circle' && (
                  <RangeField
                    label="d отв., мм"
                    value={sec.d_mm}
                    min={1}
                    max={sec.D_mm - 1}
                    step={5}
                    onValue={(v) => setSection({ ...sec, d_mm: v })}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 rounded-lg border border-gray-300 bg-white p-4 shadow-sm lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-1.5">
          <h4 className="font-bold uppercase tracking-wider text-[#DC2626]">Внешние моменты</h4>
          <button
            type="button"
            onClick={addMoment}
            className="inline-flex shrink-0 items-center gap-1 rounded bg-[#DC2626] px-2.5 py-1.5 font-semibold text-white hover:bg-red-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Добавить момент</span>
          </button>
        </div>
        <p className="text-[11px] text-slate-500">
          «+» — против часовой стрелки, если смотреть с правого торца; «−» — по часовой. Длина вала {totalLength} м.
        </p>

        {input.moments.length === 0 && <p className="text-slate-500">Моменты не заданы.</p>}
        {input.moments.map((m) => (
          <div key={m.id} className="flex items-start gap-2">
            <span className="mt-6 w-9 shrink-0 font-bold text-slate-800">
              <MathText>{m.label}</MathText>
            </span>
            <RangeField
              label="x, м"
              value={m.x_m}
              min={0}
              max={totalLength}
              step={0.1}
              onValue={(v) => updateMoment(m.id, { x_m: v })}
              className="flex-1"
            />
            <RangeField
              label="M, кН·м"
              value={m.moment_kNm}
              min={-100000}
              max={100000}
              step={1}
              onValue={(v) => updateMoment(m.id, { moment_kNm: v })}
              className="flex-1"
            />
            <button
              type="button"
              onClick={() => onChange({ ...input, moments: input.moments.filter((x) => x.id !== m.id) })}
              aria-label={`Удалить момент ${m.label}`}
              className="mt-5 shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
