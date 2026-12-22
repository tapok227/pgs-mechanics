'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
import { Plus, Trash2 } from 'lucide-react';
import { getSectionMeta, SOLVERS } from '@/data/catalog';
import {
  AcademicStepCard,
  MetricCard,
  MetricGrid,
  PresetBar,
  SolverShell,
  SvgDiagramFrame,
} from '@/components/ui/SolverPrimitives';
import { createViewport, SvgArrowDefs } from '@/components/statics/SvgHelpers';
import {
  COG_PRESETS,
  CogState,
  CompositeShape,
  ShapeKind,
  solveCompositeCog,
  solvePolylineCog,
  solveWeighingCog,
} from '@/core/statics/centerOfGravity';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'center-of-gravity')!;
const sectionMeta = getSectionMeta('statics');

export default function CenterOfGravityPage() {
  const scheme = useScheme<CogState>(
    'center-of-gravity',
    () => structuredClone(COG_PRESETS[0].value),
    COG_PRESETS.map((p) => p.value)
  );
  const { data: state, set: setState } = scheme;
  const activePresetId = findPresetId(COG_PRESETS, state);

  const compRes = useMemo(() => solveCompositeCog(state.shapes), [state.shapes]);
  const lineRes = useMemo(
    () => solvePolylineCog(state.segments, state.is3DLine),
    [state.segments, state.is3DLine]
  );
  const weighRes = useMemo(() => solveWeighingCog(state.weighing), [state.weighing]);

  const activeSteps =
    state.mode === 'composite'
      ? compRes.steps
      : state.mode === 'polyline'
      ? lineRes.steps
      : weighRes.steps;

  const vpComp = useMemo(() => {
    const xs: number[] = [0, 6];
    const ys: number[] = [0, 4];
    for (const s of state.shapes) {
      if (s.kind === 'rect' || s.kind === 'triangle') {
        xs.push(s.x, s.x + s.w);
        ys.push(s.y, s.y + s.h);
      } else {
        xs.push(s.x - s.w, s.x + s.w);
        ys.push(s.y - s.w, s.y + s.w);
      }
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = Math.max(maxX - minX, maxY - minY, 2) * 0.18;
    return createViewport(
      { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad },
      560,
      320,
      36
    );
  }, [state.shapes]);

  const vpLine = useMemo(() => {
    const xs = [0, ...state.segments.flatMap((s) => [s.x1, s.x2])];
    const ys = [0, ...state.segments.flatMap((s) => [s.y1, s.y2])];
    const minX = Math.min(...xs) - 1;
    const maxX = Math.max(...xs) + 1;
    const minY = Math.min(...ys) - 1;
    const maxY = Math.max(...ys) + 1;
    return createViewport({ minX, maxX, minY, maxY }, 560, 300, 40);
  }, [state.segments]);

  const updateShape = (id: string, patch: Partial<CompositeShape>) => {
    setState((prev) => ({
      ...prev,
      shapes: prev.shapes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-10"
    >
      <PresetBar
        presets={COG_PRESETS}
        activeId={activePresetId}
        onSelect={(p) => {
          setState(structuredClone(p.value));
        }}
      />

      <SchemeToolbar scheme={scheme} />

      <div className="flex flex-wrap gap-2 print:hidden">
        {(
          [
            { id: 'composite', label: 'Составная фигура (± площади)' },
            { id: 'polyline', label: 'Ломаная линия (проволока)' },
            { id: 'weighing', label: 'Метод взвешивания' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setState((prev) => ({ ...prev, mode: tab.id }));
            }}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              state.mode === tab.id
                ? 'border-[#065F46] bg-[#065F46] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          ><MathText>
            {tab.label}
          </MathText></button>
        ))}
      </div>

      {state.mode === 'composite' && (
        <>
          <MetricGrid>
            <MetricCard label="x_C" value={compRes.valid ? fmtNum(compRes.xC, 3) : '—'} unit="м" accent="emerald" />
            <MetricCard label="y_C" value={compRes.valid ? fmtNum(compRes.yC, 3) : '—'} unit="м" accent="emerald" />
            <MetricCard label="Площадь ΣF_i" value={fmtNum(compRes.sumF, 3)} unit="м²" accent="blue" />
            <MetricCard label="Элементов" value={String(state.shapes.length)} accent="slate" />
          </MetricGrid>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 print:hidden">
              <div className="text-sm font-bold text-slate-900">Элементарные фигуры</div>
              <div className="space-y-2">
                {state.shapes.map((s) => (
                  <div key={s.id} className="rounded-lg border border-slate-200 p-2.5 text-[11px]">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <select
                        value={s.kind}
                        onChange={(e) => updateShape(s.id, { kind: e.target.value as ShapeKind })}
                        className="rounded border border-slate-200 px-1.5 py-0.5 font-semibold"
                      >
                        <option value="rect">Прямоугольник</option>
                        <option value="triangle">Треугольник</option>
                        <option value="circle">Круг</option>
                        <option value="semicircle">Полукруг</option>
                        <option value="quartercircle">Четверть круга</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => updateShape(s.id, { sign: s.sign === 1 ? -1 : 1 })}
                        className={`rounded px-2 py-0.5 font-bold ${
                          s.sign === 1
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {s.sign === 1 ? '+ площадь' : '− вырез'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            shapes: prev.shapes.filter((item) => item.id !== s.id),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <label>
                        <span className="text-slate-500">x</span>
                        <NumberInput
                          type="number"
                          step="0.5"
                          value={s.x}
                          onChange={(e) => updateShape(s.id, { x: Number(e.target.value) || 0 })}
                          className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                        />
                      </label>
                      <label>
                        <span className="text-slate-500">y</span>
                        <NumberInput
                          type="number"
                          step="0.5"
                          value={s.y}
                          onChange={(e) => updateShape(s.id, { y: Number(e.target.value) || 0 })}
                          className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                        />
                      </label>
                      <label>
                        <span className="text-slate-500">
                          {s.kind === 'rect' || s.kind === 'triangle' ? 'b' : 'r'}
                        </span>
                        <NumberInput
                          type="number"
                          step="0.5"
                          value={s.w}
                          onChange={(e) => updateShape(s.id, { w: Number(e.target.value) || 0 })}
                          className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                        />
                      </label>
                      {(s.kind === 'rect' || s.kind === 'triangle') && (
                        <label>
                          <span className="text-slate-500">h</span>
                          <NumberInput
                            type="number"
                            step="0.5"
                            value={s.h}
                            onChange={(e) => updateShape(s.id, { h: Number(e.target.value) || 0 })}
                            className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    shapes: [
                      ...prev.shapes,
                      {
                        id: `sh-${Date.now()}`,
                        label: `Фигура ${prev.shapes.length + 1}`,
                        kind: 'circle',
                        sign: -1,
                        x: 3,
                        y: 3,
                        w: 1,
                        h: 1,
                      },
                    ],
                  }));
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
              >
                <Plus className="h-3.5 w-3.5" /> Добавить фигуру / вырез
              </button>
            </section>

            <div className="lg:col-span-7">
              <SvgDiagramFrame
                title="Чертёж составной фигуры и точка C"
                subtitle="Синим показаны основные области (+), красным пунктиром — вырезы (−)"
              >
                <svg viewBox="0 0 560 320" className="w-full rounded-lg bg-slate-50">
                  <SvgArrowDefs prefix="cog" />
                  <line x1={20} y1={vpComp.toSvgY(0)} x2={540} y2={vpComp.toSvgY(0)} stroke="#CBD5E1" strokeWidth="1.2" />
                  <line x1={vpComp.toSvgX(0)} y1={300} x2={vpComp.toSvgX(0)} y2={20} stroke="#CBD5E1" strokeWidth="1.2" />

                  {state.shapes.map((s) => {
                    const fill = s.sign === 1 ? '#1D4ED8' : '#FFFFFF';
                    const fillOpacity = s.sign === 1 ? 0.16 : 0.92;
                    const stroke = s.sign === 1 ? '#1D4ED8' : '#BE123C';
                    const dash = s.sign === -1 ? '5 4' : undefined;

                    if (s.kind === 'rect') {
                      const x = Math.min(vpComp.toSvgX(s.x), vpComp.toSvgX(s.x + s.w));
                      const y = Math.min(vpComp.toSvgY(s.y), vpComp.toSvgY(s.y + s.h));
                      const w = Math.abs(s.w * vpComp.scale);
                      const h = Math.abs(s.h * vpComp.scale);
                      return (
                        <rect key={s.id} x={x} y={y} width={w} height={h} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
                      );
                    }
                    if (s.kind === 'triangle') {
                      const p1 = vpComp.toSvg(s.x, s.y);
                      const p2 = vpComp.toSvg(s.x + s.w, s.y);
                      const p3 = vpComp.toSvg(s.x, s.y + s.h);
                      return (
                        <polygon key={s.id} points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
                      );
                    }
                    const c = vpComp.toSvg(s.x, s.y);
                    const rPx = Math.max(2, s.w * vpComp.scale);
                    if (s.kind === 'circle') {
                      return (
                        <circle key={s.id} cx={c.x} cy={c.y} r={rPx} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeWidth="2" strokeDasharray={dash} />
                      );
                    }
                    if (s.kind === 'semicircle') {
                      return (
                        <path
                          key={s.id}
                          d={`M ${c.x - rPx} ${c.y} A ${rPx} ${rPx} 0 0 1 ${c.x + rPx} ${c.y} Z`}
                          fill={fill}
                          fillOpacity={fillOpacity}
                          stroke={stroke}
                          strokeWidth="2"
                          strokeDasharray={dash}
                        />
                      );
                    }
                    return (
                      <path
                        key={s.id}
                        d={`M ${c.x} ${c.y} L ${c.x + rPx} ${c.y} A ${rPx} ${rPx} 0 0 0 ${c.x} ${c.y - rPx} Z`}
                        fill={fill}
                        fillOpacity={fillOpacity}
                        stroke={stroke}
                        strokeWidth="2"
                        strokeDasharray={dash}
                      />
                    );
                  })}

                  {/* Итоговый центр тяжести C */}
                  {compRes.valid && (() => {
                    const cp = vpComp.toSvg(compRes.xC, compRes.yC);
                    return (
                      <g>
                        <circle cx={cp.x} cy={cp.y} r="7" fill="#065F46" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={cp.x + 12} y={cp.y - 10} fontSize="13" fontWeight="800" fill="#065F46">
                          C({fmtNum(compRes.xC, 2)}; {fmtNum(compRes.yC, 2)})
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </SvgDiagramFrame>
            </div>
          </div>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800">
              Расчётная таблица метода разбиения
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="px-4 py-2">Фигура</th>
                    <th className="px-4 py-2"><MathText>F_i, м²</MathText></th>
                    <th className="px-4 py-2"><MathText>x_i, м</MathText></th>
                    <th className="px-4 py-2"><MathText>y_i, м</MathText></th>
                    <th className="px-4 py-2"><MathText>x_i·F_i, м³</MathText></th>
                    <th className="px-4 py-2"><MathText>y_i·F_i, м³</MathText></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {compRes.rows.map((r) => (
                    <tr key={r.shape.id}>
                      <td className="px-4 py-2 font-sans font-semibold text-slate-800"><MathText>{r.shape.label}</MathText></td>
                      <td className={`px-4 py-2 ${r.areaSigned < 0 ? 'text-rose-700' : ''}`}>{fmtNum(r.areaSigned, 3)}</td>
                      <td className="px-4 py-2">{fmtNum(r.cx, 3)}</td>
                      <td className="px-4 py-2">{fmtNum(r.cy, 3)}</td>
                      <td className="px-4 py-2">{fmtNum(r.sx, 3)}</td>
                      <td className="px-4 py-2">{fmtNum(r.sy, 3)}</td>
                    </tr>
                  ))}
                  <tr className="bg-emerald-50/60 font-bold text-emerald-950">
                    <td className="px-4 py-2 font-sans">Итого Σ</td>
                    <td className="px-4 py-2">{fmtNum(compRes.sumF, 3)}</td>
                    <td className="px-4 py-2">—</td>
                    <td className="px-4 py-2">—</td>
                    <td className="px-4 py-2">{fmtNum(compRes.sumSx, 3)}</td>
                    <td className="px-4 py-2">{fmtNum(compRes.sumSy, 3)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {state.mode === 'polyline' && (
        <div className="space-y-4">
          <MetricGrid>
            <MetricCard label="x_C" value={fmtNum(lineRes.xC, 3)} unit="м" accent="emerald" />
            <MetricCard label="y_C" value={fmtNum(lineRes.yC, 3)} unit="м" accent="emerald" />
            <MetricCard label="Длина ΣL" value={fmtNum(lineRes.sumL, 3)} unit="м" accent="blue" />
            <MetricCard label="Отрезков" value={String(state.segments.length)} accent="slate" />
          </MetricGrid>
          <SvgDiagramFrame title="Схема ломаной линии и точка C">
            <svg viewBox="0 0 560 300" className="w-full rounded-lg bg-slate-50">
              {state.segments.map((seg) => {
                const p1 = vpLine.toSvg(seg.x1, seg.y1);
                const p2 = vpLine.toSvg(seg.x2, seg.y2);
                return (
                  <line key={seg.id} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#1D4ED8" strokeWidth="4" strokeLinecap="round" />
                );
              })}
              {lineRes.valid && (() => {
                const cp = vpLine.toSvg(lineRes.xC, lineRes.yC);
                return (
                  <g>
                    <circle cx={cp.x} cy={cp.y} r="7" fill="#065F46" stroke="#FFFFFF" strokeWidth="2" />
                    <text x={cp.x + 10} y={cp.y - 10} fontSize="12" fontWeight="800" fill="#065F46">
                      C({fmtNum(lineRes.xC, 2)}; {fmtNum(lineRes.yC, 2)})
                    </text>
                  </g>
                );
              })()}
            </svg>
          </SvgDiagramFrame>
        </div>
      )}

      {state.mode === 'weighing' && (
        <div className="space-y-4">
          <MetricGrid>
            <MetricCard label="Вес G = N_A + N_B" value={fmtNum(weighRes.G, 2)} unit="кН" accent="blue" />
            <MetricCard label="x_C (от перед. оси)" value={fmtNum(weighRes.xC, 3)} unit="м" accent="emerald" />
            <MetricCard label="Высота h над осью" value={fmtNum(weighRes.hRel, 3)} unit="м" accent="indigo" />
            <MetricCard label="Высота y_C от дороги" value={fmtNum(weighRes.yC, 3)} unit="м" accent="amber" />
          </MetricGrid>
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs md:grid-cols-6 print:hidden">
            {(
              [
                { k: 'wheelbaseL', l: 'База l (м)', step: 0.1 },
                { k: 'nA', l: 'N_A (кН)', step: 0.5 },
                { k: 'nB', l: 'N_B (кН)', step: 0.5 },
                { k: 'tiltAlphaDeg', l: 'Угол α (°)', step: 1 },
                { k: 'nAPrime', l: "N_A' (кН)", step: 0.2 },
                { k: 'wheelRadiusR0', l: 'Радиус r₀ (м)', step: 0.02 },
              ] as const
            ).map((f) => (
              <label key={f.k}>
                <span className="text-slate-500"><MathText>{f.l}</MathText></span>
                <NumberInput
                  type="number"
                  step={f.step}
                  value={state.weighing[f.k]}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      weighing: { ...prev.weighing, [f.k]: Number(e.target.value) || 0 },
                    }))
                  }
                  className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 font-mono"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Пошаговое решение</h2>
        {activeSteps.map((s, idx) => (
          <AcademicStepCard
            key={idx}
            step={idx + 1}
            title={s.title}
            explanation={s.explanation}
            formulas={s.formulas}
            result={s.result}
            status={s.status}
          />
        ))}
      </div>
    </SolverShell>
  );
}
