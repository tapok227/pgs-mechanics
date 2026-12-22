'use client';

import React, { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { solveCompositeSection } from '@/core/solver/rodAndShaftSolver';
import {
  createPart,
  GOST_8240_CHANNELS,
  IBEAM_NUMBERS,
  partGeometry,
  SECTION_PRESETS,
  SectionPart,
  SectionShapeType,
  SHAPE_NAMES,
  toCompositePart,
} from '@/core/sections/profiles';
import { fmtNum } from '@/core/math';
import { AcademicStepCard, MetricCard, MetricGrid } from '@/components/ui/SolverPrimitives';
import { createViewport, SvgArrowDefs, SvgVector } from '@/components/statics/SvgHelpers';
import { RangeField } from '@/components/ui/RangeField';
import { MathText, SvgMathText } from '@/components/ui/MathText';

interface SectionBuilderProps {
  parts: SectionPart[];
  onChange: (parts: SectionPart[]) => void;
}

const FILLS = ['#BFDBFE', '#A7F3D0', '#FDE68A', '#DDD6FE', '#FBCFE8', '#BAE6FD'];
const WIDTH = 660;
const HEIGHT = 500;

const signed = (v: number) => (v < 0 ? `(${fmtNum(v, 2)})` : fmtNum(v, 2));

export const SectionBuilder: React.FC<SectionBuilderProps> = ({ parts, onChange }) => {
  const geometries = useMemo(() => parts.map(partGeometry), [parts]);
  const rows = useMemo(() => parts.map(toCompositePart), [parts]);
  const out = useMemo(() => solveCompositeSection(rows), [rows]);
  const valid = out.totalArea_cm2 > 1e-6 && out.Imin_cm4 > -1e-6;

  const update = (id: string, patch: Partial<SectionPart>) =>
    onChange(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const addPart = (type: SectionShapeType) => {
    const right = Math.max(0, ...parts.map((p, i) => p.z_cm + geometries[i].w));
    let n = parts.length + 1;
    while (parts.some((p) => p.id === `part-${n}`)) n++;
    onChange([
      ...parts,
      createPart({
        id: `part-${n}`,
        type,
        z_cm: Number(right.toFixed(2)),
        ...(type === 'angle' ? { h_mm: 100, b_mm: 100 } : {}),
      }),
    ]);
  };

  // Границы чертежа по всем фигурам
  const bounds = {
    minX: Math.min(...parts.map((p) => p.z_cm), 0),
    maxX: Math.max(...parts.map((p, i) => p.z_cm + geometries[i].w), 1),
    minY: Math.min(...parts.map((p) => p.y_cm), 0),
    maxY: Math.max(...parts.map((p, i) => p.y_cm + geometries[i].h), 1),
  };
  const vp = createViewport(bounds, WIDTH, HEIGHT, 56);
  const c = vp.toSvg(out.zc_cm, out.yc_cm);
  const reach = (Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * vp.scale) / 2 + 30;
  const alpha = (out.alpha0_deg * Math.PI) / 180;
  const axisEnd = (angle: number) => ({
    x: Math.min(WIDTH - 24, Math.max(24, c.x + Math.cos(angle) * reach)),
    y: Math.min(HEIGHT - 16, Math.max(16, c.y - Math.sin(angle) * reach)),
  });
  const u = axisEnd(alpha);
  const v = axisEnd(alpha + Math.PI / 2);

  // сначала тело, затем отверстия поверх него
  const drawOrder = parts.map((_, i) => i).sort((a, b) => Number(parts[a].hole) - Number(parts[b].hole));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-lg border border-gray-300 bg-white p-3 shadow-xs print:hidden">
        <span className="w-full text-[11px] font-bold uppercase tracking-wider text-gray-600 md:w-auto md:self-center">
          Примеры:
        </span>
        {SECTION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange(structuredClone(preset.parts))}
            className="rounded border border-gray-300 bg-[#F8F9FA] px-3 py-2 text-xs font-semibold hover:border-[#065F46] md:py-1.5"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 rounded-lg border border-gray-300 bg-white p-3 text-xs shadow-sm lg:col-span-5 print:hidden">
          <h4 className="border-b border-gray-200 pb-1.5 font-bold uppercase tracking-wider text-[#2563EB]">
            Фигуры сечения
          </h4>
          <p className="text-[11px] text-slate-500">
            z, y — левый нижний угол габарита фигуры, см. Ось z направлена вправо, y — вверх.
          </p>

          {parts.map((p, idx) => {
            const g = geometries[idx];
            const isBasic = p.type === 'rect' || p.type === 'circle';
            return (
              <div key={p.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded font-bold text-slate-900"
                    style={{ background: p.hole ? '#FFFFFF' : FILLS[idx % FILLS.length] }}
                  >
                    {idx + 1}
                  </span>
                  <select
                    value={p.type}
                    aria-label={`Тип фигуры ${idx + 1}`}
                    onChange={(e) => {
                      const type = e.target.value as SectionShapeType;
                      const number = type === 'channel' || type === 'ibeam' ? '20' : p.profile;
                      update(p.id, {
                        type,
                        profile: number,
                        hole: type === 'rect' || type === 'circle' ? p.hole : false,
                      });
                    }}
                    className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 font-semibold"
                  >
                    {(Object.keys(SHAPE_NAMES) as SectionShapeType[]).map((t) => (
                      <option key={t} value={t}>
                        {SHAPE_NAMES[t]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onChange(parts.filter((x) => x.id !== p.id))}
                    disabled={parts.length <= 1}
                    aria-label={`Удалить фигуру ${idx + 1}`}
                    className="shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(p.type === 'ibeam' || p.type === 'channel') && (
                    <label className="block">
                      <span className="text-slate-500">Номер</span>
                      <select
                        value={p.profile}
                        onChange={(e) => update(p.id, { profile: e.target.value })}
                        className="mt-1 w-full rounded border border-slate-200 bg-white px-2 py-1.5 font-mono"
                      >
                        {(p.type === 'ibeam' ? IBEAM_NUMBERS : GOST_8240_CHANNELS.map((x) => x.number)).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {p.type === 'rect' && (
                    <>
                      <RangeField label="b, мм" value={p.b_mm} min={1} max={5000} step={10} onValue={(b_mm) => update(p.id, { b_mm })} />
                      <RangeField label="h, мм" value={p.h_mm} min={1} max={5000} step={10} onValue={(h_mm) => update(p.id, { h_mm })} />
                    </>
                  )}
                  {p.type === 'circle' && (
                    <RangeField label="d, мм" value={p.d_mm} min={1} max={5000} step={10} onValue={(d_mm) => update(p.id, { d_mm })} />
                  )}
                  {p.type === 'angle' && (
                    <>
                      <RangeField label="B верт., мм" value={p.h_mm} min={20} max={300} step={5} onValue={(h_mm) => update(p.id, { h_mm })} />
                      <RangeField label="b гор., мм" value={p.b_mm} min={20} max={300} step={5} onValue={(b_mm) => update(p.id, { b_mm })} />
                      <RangeField
                        label="t, мм"
                        value={p.t_mm}
                        min={1}
                        max={Math.min(p.b_mm, p.h_mm) - 1}
                        step={1}
                        onValue={(t_mm) => update(p.id, { t_mm })}
                      />
                    </>
                  )}
                  <RangeField label="z, см" value={p.z_cm} min={-1000} max={1000} step={0.5} onValue={(z_cm) => update(p.id, { z_cm })} />
                  <RangeField label="y, см" value={p.y_cm} min={-1000} max={1000} step={0.5} onValue={(y_cm) => update(p.id, { y_cm })} />
                  {p.type !== 'circle' && (
                    <label className="block">
                      <span className="text-slate-500">Поворот</span>
                      <select
                        value={p.rotation}
                        onChange={(e) => update(p.id, { rotation: Number(e.target.value) as SectionPart['rotation'] })}
                        className="mt-1 w-full rounded border border-slate-200 bg-white px-2 py-1.5 font-mono"
                      >
                        {[0, 90, 180, 270].map((deg) => (
                          <option key={deg} value={deg}>
                            {deg}°
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {(p.type === 'channel' || p.type === 'angle') && (
                    <label className="inline-flex items-center gap-1.5 py-1">
                      <input type="checkbox" checked={p.mirror} onChange={(e) => update(p.id, { mirror: e.target.checked })} />
                      Отразить зеркально
                    </label>
                  )}
                  {isBasic && (
                    <label className="inline-flex items-center gap-1.5 py-1">
                      <input type="checkbox" checked={p.hole} onChange={(e) => update(p.id, { hole: e.target.checked })} />
                      Это отверстие
                    </label>
                  )}
                  <span className="text-[11px] text-slate-500">
                    Габарит {fmtNum(g.w, 2)}×{fmtNum(g.h, 2)} см, характеристики: {g.source}
                  </span>
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SHAPE_NAMES) as SectionShapeType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addPart(t)}
                className="inline-flex items-center gap-1 rounded bg-[#2563EB] px-2.5 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {SHAPE_NAMES[t].split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 self-start rounded-lg border border-gray-300 bg-white p-2 shadow-sm lg:col-span-7">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full rounded bg-slate-50" role="img" aria-label="Чертеж составного сечения">
            <SvgArrowDefs prefix="sec" />
            {drawOrder.map((i) => {
              const p = parts[i];
              const g = geometries[i];
              const style = {
                fill: p.hole ? '#F8FAFC' : FILLS[i % FILLS.length],
                stroke: '#0F172A',
                strokeWidth: 1.6,
                strokeDasharray: p.hole ? '6 4' : undefined,
              };
              if (!g.points) {
                const center = vp.toSvg(p.z_cm + g.cz, p.y_cm + g.cy);
                return <circle key={p.id} cx={center.x} cy={center.y} r={(g.w / 2) * vp.scale} {...style} />;
              }
              const points = g.points
                .map(([z, y]) => {
                  const q = vp.toSvg(p.z_cm + z, p.y_cm + y);
                  return `${q.x},${q.y}`;
                })
                .join(' ');
              return <polygon key={p.id} points={points} strokeLinejoin="round" {...style} />;
            })}

            {parts.map((p, i) => {
              const q = vp.toSvg(rows[i].z_c_cm, rows[i].y_c_cm);
              return (
                <g key={p.id}>
                  <circle cx={q.x} cy={q.y} r="2.8" fill="#0F172A" />
                  <text x={q.x + 9} y={q.y - 7} fontSize="12" fontWeight="bold" fill="#0F172A">
                    <SvgMathText>{`C_${i + 1}`}</SvgMathText>
                  </text>
                </g>
              );
            })}

            {valid && (
              <g>
                <SvgVector prefix="sec" x1={Math.max(20, c.x - reach)} y1={c.y} x2={Math.min(WIDTH - 24, c.x + reach)} y2={c.y} color="slate" strokeWidth={1.4} label="z_C" />
                <SvgVector prefix="sec" x1={c.x} y1={Math.min(HEIGHT - 12, c.y + reach)} x2={c.x} y2={Math.max(20, c.y - reach)} color="slate" strokeWidth={1.4} label="y_C" />
                {Math.abs(out.alpha0_deg) > 0.05 && Math.abs(Math.abs(out.alpha0_deg) - 90) > 0.05 && (
                  <>
                    <SvgVector prefix="sec" x1={c.x} y1={c.y} x2={u.x} y2={u.y} color="rose" strokeWidth={1.8} dashed label="max" />
                    <SvgVector prefix="sec" x1={c.x} y1={c.y} x2={v.x} y2={v.y} color="emerald" strokeWidth={1.8} dashed label="min" />
                  </>
                )}
                <circle cx={c.x} cy={c.y} r="5" fill="#BE123C" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={c.x - 12} y={c.y + 18} fontSize="13" fontWeight="800" fill="#BE123C">C</text>
              </g>
            )}
          </svg>
          <p className="px-1 pt-1 text-[11px] text-slate-500">
            <MathText>Пунктирные стрелки «max» и «min» — главные центральные оси. Если их нет, главные оси совпадают с z_C и y_C. Наложение фигур друг на друга не проверяется.</MathText>
          </p>
        </div>
      </div>

      {!valid ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          Расчет невозможен: площадь отверстий не меньше площади тела или отверстие выходит за его пределы.
        </div>
      ) : (
        <>
          <MetricGrid>
            <MetricCard label="Площадь A" value={fmtNum(out.totalArea_cm2, 2)} unit="см²" accent="slate" />
            <MetricCard label="Центр тяжести (z_C; y_C)" value={`${fmtNum(out.zc_cm, 2)}; ${fmtNum(out.yc_cm, 2)}`} unit="см" accent="indigo" />
            <MetricCard label="I_max" value={fmtNum(out.Imax_cm4, 1)} unit="см⁴" accent="rose" />
            <MetricCard label="I_min" value={fmtNum(out.Imin_cm4, 1)} unit="см⁴" accent="emerald" />
          </MetricGrid>

          <div className="space-y-3">
            <AcademicStepCard step={1} title="Характеристики фигур" explanation="Площадь, координаты центра тяжести и собственные центральные моменты инерции каждой фигуры. Отверстия входят со знаком «−».">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-right font-mono text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1 pr-2 text-left font-sans">Фигура</th>
                      {['A, см²', 'z_i, см', 'y_i, см', 'I_z, см⁴', 'I_y, см⁴', 'I_zy, см⁴'].map((h) => (
                        <th key={h} className="px-2 py-1 font-sans">
                          <MathText>{h}</MathText>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-1 pr-2 text-left font-sans">{r.label}</td>
                        {[r.A_cm2, r.z_c_cm, r.y_c_cm, r.Iz_own_cm4, r.Iy_own_cm4, r.Izy_own_cm4].map((value, i) => (
                          <td key={i} className="px-2 py-1">
                            {fmtNum(value, 2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AcademicStepCard>

            <AcademicStepCard
              step={2}
              title="Центр тяжести сечения"
              formulas={[
                `z_C = \\frac{\\sum A_i z_i}{\\sum A_i} = \\frac{${fmtNum(out.Sy_cm3, 2)}}{${fmtNum(out.totalArea_cm2, 2)}} = ${fmtNum(out.zc_cm, 3)}\\;\\text{см}`,
                `y_C = \\frac{\\sum A_i y_i}{\\sum A_i} = \\frac{${fmtNum(out.Sz_cm3, 2)}}{${fmtNum(out.totalArea_cm2, 2)}} = ${fmtNum(out.yc_cm, 3)}\\;\\text{см}`,
              ]}
            />

            <AcademicStepCard
              step={3}
              title="Перенос на центральные оси сечения"
              explanation="a_i = y_i − y_C и k_i = z_i − z_C — смещения центров тяжести фигур."
              formulas={[
                ...rows.map(
                  (r, i) =>
                    `a_{${i + 1}} = ${fmtNum(r.y_c_cm - out.yc_cm, 2)}, \\; k_{${i + 1}} = ${fmtNum(r.z_c_cm - out.zc_cm, 2)}\\;\\text{см}`
                ),
                `I_{z_C} = \\sum (I_{z,i} + a_i^2 A_i) = ${rows
                  .map((r) => signed(r.Iz_own_cm4 + r.A_cm2 * (r.y_c_cm - out.yc_cm) ** 2))
                  .join(' + ')} = ${fmtNum(out.Iz_central_cm4, 1)}\\;\\text{см}^4`,
                `I_{y_C} = \\sum (I_{y,i} + k_i^2 A_i) = ${rows
                  .map((r) => signed(r.Iy_own_cm4 + r.A_cm2 * (r.z_c_cm - out.zc_cm) ** 2))
                  .join(' + ')} = ${fmtNum(out.Iy_central_cm4, 1)}\\;\\text{см}^4`,
                `I_{z_C y_C} = \\sum (I_{zy,i} + a_i k_i A_i) = ${rows
                  .map((r) => signed(r.Izy_own_cm4 + r.A_cm2 * (r.y_c_cm - out.yc_cm) * (r.z_c_cm - out.zc_cm)))
                  .join(' + ')} = ${fmtNum(out.Izy_central_cm4, 1)}\\;\\text{см}^4`,
              ]}
            />

            <AcademicStepCard
              step={4}
              title="Главные центральные оси и главные моменты инерции"
              explanation="Угол α₀ отсчитывается от оси z_C до оси максимального момента инерции, положительный — против часовой стрелки."
              formulas={[
                `\\alpha_0 = \\frac12\\operatorname{arctg}\\left(-\\frac{2 I_{zy}}{I_z - I_y}\\right) = ${fmtNum(out.alpha0_deg, 2)}^\\circ`,
                `I_{\\max,\\min} = \\frac{I_z + I_y}{2} \\pm \\frac12\\sqrt{(I_z - I_y)^2 + 4 I_{zy}^2}`,
                `I_{\\max} = ${fmtNum(out.Imax_cm4, 1)}\\;\\text{см}^4, \\quad I_{\\min} = ${fmtNum(out.Imin_cm4, 1)}\\;\\text{см}^4`,
              ]}
              result={`Проверка: I_max + I_min = ${fmtNum(out.Imax_cm4 + out.Imin_cm4, 1)} = I_z + I_y = ${fmtNum(out.Iz_central_cm4 + out.Iy_central_cm4, 1)} см⁴.`}
              status="verified"
            />
          </div>
        </>
      )}
    </div>
  );
};
