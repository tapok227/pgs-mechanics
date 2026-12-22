'use client';

import React from 'react';
import { TorsionShaftProblemInput } from '@/types/mechanics';
import { TorsionSolverOutput } from '@/core/solver/rodAndShaftSolver';
import { fmtNum } from '@/core/math';
import { SvgMathText } from '@/components/ui/MathText';

interface TorsionShaftDiagramsProps {
  input: TorsionShaftProblemInput;
  output: TorsionSolverOutput;
}

const WIDTH = 880;
const HEIGHT = 560;
const PAD_LEFT = 110;
const PAD_RIGHT = 70;
const Y_SHAFT = 90;
const Y_MK = 250;
const Y_TAU = 390;
const Y_PHI = 490;
const AMP = 46;

export const TorsionShaftDiagrams: React.FC<TorsionShaftDiagramsProps> = ({ input, output }) => {
  const total = input.segments.reduce((acc, s) => acc + s.length_m, 0);
  const xPx = (x: number) => PAD_LEFT + (x / Math.max(total, 1e-6)) * (WIDTH - PAD_LEFT - PAD_RIGHT);

  const sizeOf = (i: number) => {
    const s = input.segments[i].section;
    return s.type === 'rectangle' ? s.h_mm : s.D_mm;
  };
  const maxSize = Math.max(...input.segments.map((_, i) => sizeOf(i)), 1);

  // ступени вала с координатами
  const geometry = input.segments.reduce<Array<{ x1: number; x2: number; i: number }>>((acc, s, i) => {
    const x1 = acc.length ? acc[acc.length - 1].x2 : 0;
    return [...acc, { x1, x2: x1 + s.length_m, i }];
  }, []);

  const maxMk = Math.max(...output.segments.map((s) => Math.abs(s.Mk_kNm)), 1e-9);
  const maxTau = Math.max(output.maxShearStress_MPa, input.allowableShearStress_MPa, 1e-9);
  const maxPhi = Math.max(output.maxTwistAngleAbs_deg, 1e-9);

  const yTauAllow = Y_TAU - (input.allowableShearStress_MPa / maxTau) * AMP;
  const xWall = input.fixedEnd === 'left' ? xPx(0) : xPx(total);
  const wallDir = input.fixedEnd === 'left' ? -1 : 1;

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-gray-300 bg-[#F8F9FA] p-3 shadow-sm">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full select-none font-mono"
        role="img"
        aria-label="Расчетная схема вала и эпюры крутящих моментов, напряжений и углов закручивания"
      >
        <text x="12" y={Y_SHAFT + 4} fontSize="13" fontWeight="bold" fill="#1F2937">Схема</text>

        {/* Ступени вала */}
        {geometry.map(({ x1, x2, i }) => {
          const sec = input.segments[i].section;
          const h = 20 + (sizeOf(i) / maxSize) * 44;
          const hole = sec.type === 'hollow_circle' ? h * (sec.d_mm / sec.D_mm) : 0;
          const label =
            sec.type === 'solid_circle'
              ? `Ø${sec.D_mm}`
              : sec.type === 'hollow_circle'
              ? `Ø${sec.D_mm}/${sec.d_mm}`
              : `${sec.b_mm}×${sec.h_mm}`;
          return (
            <g key={input.segments[i].id}>
              <rect
                x={xPx(x1)}
                y={Y_SHAFT - h / 2}
                width={xPx(x2) - xPx(x1)}
                height={h}
                fill={sec.type === 'rectangle' ? '#E0E7FF' : '#E2E8F0'}
                stroke="#0F172A"
                strokeWidth="1.8"
              />
              {hole > 0 &&
                [-1, 1].map((side) => (
                  <line
                    key={side}
                    x1={xPx(x1)}
                    y1={Y_SHAFT + (side * hole) / 2}
                    x2={xPx(x2)}
                    y2={Y_SHAFT + (side * hole) / 2}
                    stroke="#475569"
                    strokeDasharray="5 4"
                  />
                ))}
              <text x={(xPx(x1) + xPx(x2)) / 2} y={Y_SHAFT + 76} textAnchor="middle" fontSize="11" fill="#334155">
                {label}
              </text>
              <text x={(xPx(x1) + xPx(x2)) / 2} y={Y_SHAFT + 91} textAnchor="middle" fontSize="11" fill="#64748B">
                l = {input.segments[i].length_m} м
              </text>
            </g>
          );
        })}
        <line x1={xPx(0) - 14} y1={Y_SHAFT} x2={xPx(total) + 14} y2={Y_SHAFT} stroke="#64748B" strokeDasharray="10 3 2 3" />

        {/* Заделка */}
        <line x1={xWall} y1={Y_SHAFT - 46} x2={xWall} y2={Y_SHAFT + 46} stroke="#0F172A" strokeWidth="3" />
        {[-40, -30, -20, -10, 0, 10, 20, 30, 40].map((dy) => (
          <line key={dy} x1={xWall} y1={Y_SHAFT + dy} x2={xWall + wallDir * 10} y2={Y_SHAFT + dy + 8} stroke="#475569" strokeWidth="1.4" />
        ))}

        {/* Внешние моменты: пара стрелок «на нас / от нас» сверху и снизу вала */}
        {input.moments
          .filter((m) => Math.abs(m.moment_kNm) > 1e-9)
          .map((m) => {
            const x = xPx(Math.min(total, Math.max(0, m.x_m)));
            // против часовой с правого торца: верх уходит от зрителя (⊗), низ идет на зрителя (⊙)
            const positive = m.moment_kNm > 0;
            return (
              <g key={m.id}>
                <line x1={x} y1={Y_SHAFT - 44} x2={x} y2={Y_SHAFT + 44} stroke="#DC2626" strokeWidth="1.6" />
                {[-52, 52].map((dy) => {
                  const towards = positive ? dy > 0 : dy < 0;
                  return (
                    <g key={dy}>
                      <circle cx={x} cy={Y_SHAFT + dy} r="8" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.8" />
                      {towards ? (
                        <circle cx={x} cy={Y_SHAFT + dy} r="2.6" fill="#DC2626" />
                      ) : (
                        <path
                          d={`M ${x - 5} ${Y_SHAFT + dy - 5} L ${x + 5} ${Y_SHAFT + dy + 5} M ${x + 5} ${Y_SHAFT + dy - 5} L ${x - 5} ${Y_SHAFT + dy + 5}`}
                          stroke="#DC2626"
                          strokeWidth="1.8"
                        />
                      )}
                    </g>
                  );
                })}
                <text x={x} y={Y_SHAFT - 68} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#DC2626">
                  <SvgMathText>{`${m.label} = ${fmtNum(m.moment_kNm, 2)}`}</SvgMathText>
                </text>
              </g>
            );
          })}

        {[
          { y: Y_MK, title: 'Mк (кН·м)' },
          { y: Y_TAU, title: 'τmax (МПа)' },
          { y: Y_PHI, title: 'φ (град)' },
        ].map((row) => (
          <g key={row.title}>
            <line x1={xPx(0)} y1={row.y} x2={xPx(total)} y2={row.y} stroke="#1F2937" strokeWidth="1.8" />
            <text x="12" y={row.y - 6} fontSize="13" fontWeight="bold" fill="#1F2937">{row.title}</text>
          </g>
        ))}

        {/* Допускаемое напряжение */}
        <line x1={xPx(0)} y1={yTauAllow} x2={xPx(total)} y2={yTauAllow} stroke="#B45309" strokeWidth="1.4" strokeDasharray="6 4" />
        <text x={xPx(total) + 6} y={yTauAllow + 4} fontSize="11" fontWeight="bold" fill="#B45309">[τ]</text>

        {output.segments.map((seg) => {
          const x1 = xPx(seg.xStart_m);
          const x2 = xPx(seg.xEnd_m);
          const mid = (x1 + x2) / 2;
          const yMk = Y_MK - (seg.Mk_kNm / maxMk) * AMP;
          const yTau = Y_TAU - (seg.tauMax_MPa / maxTau) * AMP;
          const y1 = Y_PHI - (seg.phiStart_deg / maxPhi) * (AMP - 8);
          const y2 = Y_PHI - (seg.phiEnd_deg / maxPhi) * (AMP - 8);
          const over = seg.tauMax_MPa > input.allowableShearStress_MPa;
          const color = seg.Mk_kNm >= 0 ? '#2563EB' : '#DC2626';

          return (
            <g key={seg.segmentId}>
              <polygon
                points={`${x1},${Y_MK} ${x1},${yMk} ${x2},${yMk} ${x2},${Y_MK}`}
                fill={seg.Mk_kNm >= 0 ? 'rgba(37,99,235,0.1)' : 'rgba(220,38,38,0.1)'}
                stroke="#1F2937"
                strokeWidth="1.6"
              />
              <text x={mid} y={seg.Mk_kNm >= 0 ? yMk - 6 : yMk + 15} textAnchor="middle" fontSize="11" fontWeight="bold" fill={color}>
                {fmtNum(seg.Mk_kNm, 2)}
              </text>

              <polygon
                points={`${x1},${Y_TAU} ${x1},${yTau} ${x2},${yTau} ${x2},${Y_TAU}`}
                fill={over ? 'rgba(220,38,38,0.14)' : 'rgba(6,95,70,0.1)'}
                stroke="#1F2937"
                strokeWidth="1.6"
              />
              <text x={mid} y={yTau - 6} textAnchor="middle" fontSize="11" fontWeight="bold" fill={over ? '#DC2626' : '#065F46'}>
                {fmtNum(seg.tauMax_MPa, 1)}
              </text>

              <polygon points={`${x1},${Y_PHI} ${x1},${y1} ${x2},${y2} ${x2},${Y_PHI}`} fill="rgba(6,95,70,0.08)" />
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#065F46" strokeWidth="2.2" />
              <line x1={x1} y1={Y_PHI} x2={x1} y2={y1} stroke="#1F2937" />
              <line x1={x2} y1={Y_PHI} x2={x2} y2={y2} stroke="#1F2937" />
              {/* значение — у свободного конца участка, от заделки оно накапливается */}
              <text
                x={input.fixedEnd === 'left' ? x2 : x1}
                y={(input.fixedEnd === 'left' ? y2 : y1) + ((input.fixedEnd === 'left' ? seg.phiEnd_deg : seg.phiStart_deg) >= 0 ? -6 : 14)}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="bold"
                fill="#065F46"
              >
                {fmtNum(input.fixedEnd === 'left' ? seg.phiEnd_deg : seg.phiStart_deg, 3)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
