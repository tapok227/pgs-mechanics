'use client';

import React, { useMemo, useState } from 'react';
import { getSectionMeta, SOLVERS } from '@/data/catalog';
import {
  AcademicStepCard,
  MetricCard,
  MetricGrid,
  PresetBar,
  SolverShell,
  SvgDiagramFrame,
} from '@/components/ui/SolverPrimitives';
import {
  createViewport,
  SvgArrowDefs,
  SvgPinSupport,
  SvgRollerSupport,
  SvgVector,
} from '@/components/statics/SvgHelpers';
import { solveTruss, TRUSS_PRESETS, TrussNode } from '@/core/statics/trussAnalysis';
import { fmtNum } from '@/core/math';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText, SvgMathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'truss-analysis')!;
const sectionMeta = getSectionMeta('statics');

export default function TrussAnalysisPage() {
  const [activePresetId, setActivePresetId] = useState(TRUSS_PRESETS[0].id);
  const [nodes, setNodes] = useState<TrussNode[]>(() => structuredClone(TRUSS_PRESETS[0].nodes));
  const preset = TRUSS_PRESETS.find((p) => p.id === activePresetId) ?? TRUSS_PRESETS[0];

  const result = useMemo(
    () => solveTruss(nodes, preset.members, preset.ritterCuts),
    [nodes, preset.members, preset.ritterCuts]
  );

  const zeroSet = useMemo(
    () => new Set(result.zeroMembers.map((z) => z.memberId)),
    [result.zeroMembers]
  );

  const vp = useMemo(() => {
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    const minX = Math.min(...xs) - 1;
    const maxX = Math.max(...xs) + 1;
    const minY = Math.min(...ys) - 1.2;
    const maxY = Math.max(...ys) + 1.2;
    return createViewport({ minX, maxX, minY, maxY }, 660, 320, 44);
  }, [nodes]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const updateNodeLoad = (id: string, field: 'fx' | 'fy', value: number) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, [field]: value } : n)));
  };

  return (
    <SolverShell
      section={sectionMeta}
      title={solverMeta.title}
      number={solverMeta.number}
      pdfRef={solverMeta.pdfRef}
      description={solverMeta.description}
      theoryHref="/theory#stat-7"
    >
      <PresetBar
        presets={TRUSS_PRESETS.map((p) => ({
          id: p.id,
          label: p.label,
          badge: p.badge,
          description: p.description,
          value: p,
        }))}
        activeId={activePresetId}
        onSelect={(item) => {
          setActivePresetId(item.id);
          setNodes(structuredClone(item.value.nodes));
        }}
      />

      <MetricGrid>
        <MetricCard
          label="Узлы (m) / Стержни (k)"
          value={`${result.m} / ${result.k}`}
          hint={`2m − 3 = ${2 * result.m - 3}`}
          accent="slate"
        />
        <MetricCard
          label="Определимость"
          value={result.isStaticallyDeterminate ? 'Определима' : 'Ошибка'}
          accent={result.isStaticallyDeterminate ? 'emerald' : 'rose'}
          hint={`Опорных связей r = ${result.r}`}
        />
        <MetricCard
          label="Нулевые стержни"
          value={String(result.zeroMembers.length)}
          unit="шт."
          accent="amber"
          hint="По 3 леммам §7"
        />
        <MetricCard
          label="Сечений Риттера"
          value={String(result.ritterResults.length)}
          unit="шт."
          accent="blue"
        />
      </MetricGrid>

      {result.error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800"><MathText>
          {result.error}
        </MathText></div>
      )}

      <SvgDiagramFrame
        title="Схема плоской фермы с цветовой картой усилий"
        subtitle="Усилия в кН: растяжение (+) — синий, сжатие (−) — красный, нулевые стержни — пунктир"
        legend={
          <>
            <span className="font-semibold text-[#1D4ED8]">● Растяжение (+)</span>
            <span className="font-semibold text-[#BE123C]">● Сжатие (−)</span>
            <span className="font-semibold text-slate-500">╌ Нулевой (0)</span>
          </>
        }
      >
        <svg viewBox="0 0 660 320" className="w-full rounded-lg bg-slate-50">
          <SvgArrowDefs prefix="truss" />

          {/* Стержни */}
          {preset.members.map((mem) => {
            const n1 = nodeMap.get(mem.n1);
            const n2 = nodeMap.get(mem.n2);
            if (!n1 || !n2) return null;
            const p1 = vp.toSvg(n1.x, n1.y);
            const p2 = vp.toSvg(n2.x, n2.y);
            const f = result.memberForces[mem.id] ?? 0;
            const isZero = zeroSet.has(mem.id) || Math.abs(f) < 1e-3;
            const stroke = isZero ? '#94A3B8' : f > 0 ? '#1D4ED8' : '#BE123C';
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            return (
              <g key={mem.id}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={stroke}
                  strokeWidth={isZero ? 2.2 : 3.6}
                  strokeDasharray={isZero ? '6 4' : undefined}
                />
                <rect
                  x={mx - 24}
                  y={my - 9}
                  width={48}
                  height={18}
                  rx={4}
                  fill="#FFFFFF"
                  stroke={stroke}
                  strokeWidth="0.9"
                />
                <text
                  x={mx}
                  y={my + 1}
                  fontSize="10"
                  fontWeight="700"
                  fill={stroke}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {isZero ? '0' : `${f > 0 ? '+' : ''}${fmtNum(f, 1)}`}
                </text>
              </g>
            );
          })}

          {/* Опоры и узловые нагрузки */}
          {nodes.map((n) => {
            const p = vp.toSvg(n.x, n.y);
            return (
              <g key={n.id}>
                {n.support === 'pin' && <SvgPinSupport x={p.x} y={p.y} size={14} />}
                {n.support === 'roller-y' && <SvgRollerSupport x={p.x} y={p.y} size={14} />}
                {n.support === 'roller-x' && <SvgRollerSupport x={p.x} y={p.y} size={14} axis="horizontal" />}

                {Math.abs(n.fy) > 1e-3 && (
                  <SvgVector
                    prefix="truss"
                    x1={p.x}
                    y1={n.fy < 0 ? p.y - 44 : p.y + 44}
                    x2={p.x}
                    y2={p.y}
                    color="amber"
                    strokeWidth={2.5}
                    label={`${Math.abs(n.fy)} кН`}
                  />
                )}
                <circle cx={p.x} cy={p.y} r="5.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                <text x={p.x - 12} y={p.y - 10} fontSize="12" fontWeight="800" fill="#0F172A"><SvgMathText>
                  {n.label}
                </SvgMathText></text>
              </g>
            );
          })}
        </svg>
      </SvgDiagramFrame>

      {/* Редактирование узловых нагрузок */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs print:hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800">
          Узловые нагрузки (кН) — можно изменять прямо в таблице
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 text-xs sm:grid-cols-3 md:grid-cols-5">
          {nodes.map((n) => (
            <div key={n.id} className="rounded-lg border border-slate-200 p-2.5">
              <div className="mb-1.5 font-bold text-slate-800"><MathText>
                Узел {n.label}{' '}
                <span className="font-normal text-slate-400">({n.x}; {n.y})</span>
              </MathText></div>
              <div className="grid grid-cols-2 gap-1.5">
                <label>
                  <span className="text-slate-500">Fₓ</span>
                  <NumberInput
                    type="number"
                    step="1"
                    value={n.fx}
                    onChange={(e) => updateNodeLoad(n.id, 'fx', Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                  />
                </label>
                <label>
                  <span className="text-slate-500">Fᵧ</span>
                  <NumberInput
                    type="number"
                    step="1"
                    value={n.fy}
                    onChange={(e) => updateNodeLoad(n.id, 'fy', Number(e.target.value) || 0)}
                    className="w-full rounded border border-slate-200 px-1.5 py-0.5 font-mono"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Пошаговый разбор */}
      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Пошаговый расчёт фермы</h2>

        <AcademicStepCard
          step={1}
          title="Проверка статической определимости и реакции опор"
          explanation="Необходимое условие геометрической неизменяемости и статической определимости фермы: k = 2m − 3."
          formulas={[
            result.determinacyFormula,
            ...Object.entries(result.reactions)
              .filter(([, rr]) => Math.abs(rr.rx) > 1e-4 || Math.abs(rr.ry) > 1e-4)
              .map(
                ([id, rr]) =>
                  `R_{${id}x} = ${fmtNum(rr.rx, 3)}\\;\\text{кН}, \\quad R_{${id}y} = ${fmtNum(rr.ry, 3)}\\;\\text{кН}`
              ),
          ]}
          status={result.ok ? 'verified' : 'default'}
        />

        {result.zeroMembers.length > 0 && (
          <AcademicStepCard
            step={2}
            title="Автопоиск нулевых стержней (3 леммы §7)"
            explanation="Нулевые стержни определяются без расчёта уравнений по трём леммам о ненагруженных узлах."
          >
            <ul className="space-y-1.5 text-xs text-slate-700">
              {result.zeroMembers.map((z) => {
                const mem = preset.members.find((mm) => mm.id === z.memberId);
                return (
                  <li key={z.memberId} className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2"><MathText>
                    <strong>Стержень {mem ? `${mem.n1}${mem.n2}` : z.memberId}:</strong> {z.explanation}
                  </MathText></li>
                );
              })}
            </ul>
          </AcademicStepCard>
        )}

        {result.ritterResults.map((rr, idx) => (
          <AcademicStepCard
            key={rr.cut.id}
            step={3 + idx}
            title={`Метод Риттера (сечений): ${rr.cut.label}`}
            explanation={`${rr.methodLabel}. Невязка со значением из метода вырезания узлов: ${fmtNum(rr.verifiedDiff, 4)} кН.`}
            formulas={rr.formulas}
            status={rr.verifiedDiff < 1e-2 ? 'verified' : 'default'}
          />
        ))}

        {result.jointSteps.length > 0 && (
          <AcademicStepCard
            step={3 + result.ritterResults.length}
            title="Метод вырезания узлов (последовательный обход)"
            explanation="Вырезаем узлы, в которых не более двух неизвестных усилий."
            formulas={result.jointSteps.flatMap((j) =>
              j.formulas.map((f) => `\\text{Узел } ${j.nodeLabel}:\\quad ${f}`)
            )}
            status="verified"
          />
        )}
      </div>
    </SolverShell>
  );
}
