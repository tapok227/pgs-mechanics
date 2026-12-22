'use client';

import React, { useMemo } from 'react';
import { SchemeToolbar } from '@/components/scheme/SchemeToolbar';
import { findPresetId, useScheme } from '@/hooks/useScheme';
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
import {
  RitterCut,
  solveTruss,
  TRUSS_PRESETS,
  TrussMember,
  TrussNode,
} from '@/core/statics/trussAnalysis';
import { TrussEditor } from '@/components/statics/TrussEditor';
import { fmtNum } from '@/core/math';
import { MathText, SvgMathText } from '@/components/ui/MathText';

const solverMeta = SOLVERS.find((s) => s.id === 'truss-analysis')!;
const sectionMeta = getSectionMeta('statics');

/** То, что в ферме редактируется и сохраняется */
interface TrussScheme {
  nodes: TrussNode[];
  members: TrussMember[];
  cuts: RitterCut[];
}

const SCHEMES = TRUSS_PRESETS.map((p) => ({
  id: p.id,
  value: { nodes: p.nodes, members: p.members, cuts: p.ritterCuts },
}));
const EXAMPLES: TrussScheme[] = SCHEMES.map((s) => s.value);

export default function TrussAnalysisPage() {
  const scheme = useScheme<TrussScheme>(
    'truss-analysis',
    () => structuredClone(EXAMPLES[0]),
    EXAMPLES
  );
  const { nodes, members, cuts } = scheme.data;
  const activePresetId = findPresetId(SCHEMES, scheme.data);

  const result = useMemo(() => solveTruss(nodes, members, cuts), [nodes, members, cuts]);

  const zeroSet = useMemo(
    () => new Set(result.zeroMembers.map((z) => z.memberId)),
    [result.zeroMembers]
  );

  const vp = useMemo(() => {
    if (!nodes.length) return createViewport({ minX: 0, maxX: 1, minY: 0, maxY: 1 }, 660, 320, 44);
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    const minX = Math.min(...xs) - 1;
    const maxX = Math.max(...xs) + 1;
    const minY = Math.min(...ys) - 1.2;
    const maxY = Math.max(...ys) + 1.2;
    return createViewport({ minX, maxX, minY, maxY }, 660, 320, 44);
  }, [nodes]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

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
          const { nodes, members, ritterCuts: cuts } = item.value;
          scheme.set(structuredClone({ nodes, members, cuts }));
        }}
      />

      <SchemeToolbar scheme={scheme} />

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
          {members.map((mem) => {
            const n1 = nodeMap.get(mem.n1);
            const n2 = nodeMap.get(mem.n2);
            if (!n1 || !n2) return null;
            const p1 = vp.toSvg(n1.x, n1.y);
            const p2 = vp.toSvg(n2.x, n2.y);
            const f = result.memberForces[mem.id] ?? 0;
            const isZero = result.ok && (zeroSet.has(mem.id) || Math.abs(f) < 1e-3);
            const stroke = !result.ok ? '#475569' : isZero ? '#94A3B8' : f > 0 ? '#1D4ED8' : '#BE123C';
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
                {result.ok && (
                  <>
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
                  </>
                )}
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
                {Math.abs(n.fx) > 1e-3 && (
                  <SvgVector
                    prefix="truss"
                    x1={n.fx > 0 ? p.x - 44 : p.x + 44}
                    y1={p.y}
                    x2={p.x}
                    y2={p.y}
                    color="amber"
                    strokeWidth={2.5}
                    label={`${Math.abs(n.fx)} кН`}
                    labelAt="mid"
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

      <TrussEditor
        nodes={nodes}
        members={members}
        cuts={cuts}
        onChange={(next) => scheme.set((prev) => ({ ...prev, ...next }))}
      />

      {result.ritterErrors.length > 0 && (
        <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
          {result.ritterErrors.map((message) => (
            <div key={message}>{message}</div>
          ))}
        </div>
      )}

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
                const mem = members.find((mm) => mm.id === z.memberId);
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
            step={(result.zeroMembers.length > 0 ? 3 : 2) + idx}
            title={`Метод Риттера (сечений): ${rr.cut.label}`}
            explanation={`${rr.methodLabel}. Невязка со значением из метода вырезания узлов: ${fmtNum(rr.verifiedDiff, 4)} кН.`}
            formulas={rr.formulas}
            status={rr.verifiedDiff < 1e-2 ? 'verified' : 'default'}
          />
        ))}

        {result.jointSteps.length > 0 && (
          <AcademicStepCard
            step={(result.zeroMembers.length > 0 ? 3 : 2) + result.ritterResults.length}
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
