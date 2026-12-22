'use client';

import React from 'react';
import { fmtNum } from '@/core/math';
import { SVG_COLORS, SvgColorKey } from '@/components/statics/SvgHelpers';
import { SvgMathText } from '@/components/ui/MathText';
import { useTidyLabels } from '@/components/ui/useTidyLabels';

export interface PlotPoint {
  t: number;
  y: number;
}

export interface PlotMarker {
  t: number;
  label: string;
}

interface SvgTimePlotProps {
  title: string;
  unit: string;
  color: string;
  points: PlotPoint[];
  currentT: number;
  currentY: number;
  markers?: PlotMarker[];
}

export const SvgTimePlot: React.FC<SvgTimePlotProps> = ({
  title,
  unit,
  color,
  points,
  currentT,
  currentY,
  markers = [],
}) => {
  const plotRef = useTidyLabels();
  const width = 560;
  const height = 190;
  const padL = 54;
  const padR = 24;
  const padT = 26;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const validPoints = points.filter((p) => Number.isFinite(p.t) && Number.isFinite(p.y));
  const tMin = validPoints.length > 0 ? validPoints[0].t : 0;
  const tMax = validPoints.length > 0 ? validPoints[validPoints.length - 1].t : 1;
  const tSpan = Math.max(tMax - tMin, 1e-6);

  const ys = validPoints.map((p) => p.y);
  if (Number.isFinite(currentY)) ys.push(currentY);
  let yMin = ys.length > 0 ? Math.min(...ys) : -1;
  let yMax = ys.length > 0 ? Math.max(...ys) : 1;
  if (Math.abs(yMax - yMin) < 1e-6) {
    yMin -= 1;
    yMax += 1;
  } else {
    const pad = (yMax - yMin) * 0.14;
    yMin -= pad;
    yMax += pad;
  }
  const ySpan = Math.max(yMax - yMin, 1e-6);

  const toX = (t: number) => padL + ((t - tMin) / tSpan) * plotW;
  const toY = (y: number) => padT + (1 - (y - yMin) / ySpan) * plotH;

  // Разбиваем кривую на непрерывные сегменты (пропуская NaN / Infinity)
  const paths: string[] = [];
  let currentSeg: string[] = [];
  for (const p of points) {
    if (!Number.isFinite(p.t) || !Number.isFinite(p.y)) {
      if (currentSeg.length > 1) paths.push(currentSeg.join(' '));
      currentSeg = [];
      continue;
    }
    currentSeg.push(`${currentSeg.length === 0 ? 'M' : 'L'} ${toX(p.t).toFixed(2)} ${toY(p.y).toFixed(2)}`);
  }
  if (currentSeg.length > 1) paths.push(currentSeg.join(' '));

  const zeroYVisible = yMin <= 0 && yMax >= 0;
  const zeroY = toY(0);
  const clampedT = Math.max(tMin, Math.min(tMax, currentT));
  const curX = toX(clampedT);
  const curY = Number.isFinite(currentY) ? toY(currentY) : zeroY;

  const yTicks = [yMin, (yMin + yMax) / 2, yMax];
  const tTicks = [tMin, tMin + tSpan * 0.25, tMin + tSpan * 0.5, tMin + tSpan * 0.75, tMax];

  const badgeOnLeft = curX > width - 140;

  return (
    <div ref={plotRef}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-lg border border-slate-100 bg-slate-50/70">
        {/* Сетка по Y */}
        {yTicks.map((yt, i) => (
          <g key={i}>
            <line x1={padL} y1={toY(yt)} x2={width - padR} y2={toY(yt)} stroke="#E2E8F0" strokeWidth="1" />
            <text
              x={padL - 8}
              y={toY(yt)}
              fontSize="10"
              fill="#64748B"
              textAnchor="end"
              dominantBaseline="central"
              className="font-mono"
            >
              {fmtNum(yt, 2)}
            </text>
          </g>
        ))}

        {/* Сетка по t */}
        {tTicks.map((tt, i) => (
          <g key={i}>
            <line x1={toX(tt)} y1={padT} x2={toX(tt)} y2={height - padB} stroke="#E2E8F0" strokeWidth="1" />
            <text
              x={toX(tt)}
              y={height - padB + 14}
              fontSize="10"
              fill="#64748B"
              textAnchor="middle"
              className="font-mono"
            >
              {fmtNum(tt, 2)}
            </text>
          </g>
        ))}

        {/* Ось нуля y = 0 */}
        {zeroYVisible && (
          <line x1={padL} y1={zeroY} x2={width - padR} y2={zeroY} stroke="#94A3B8" strokeWidth="1.4" />
        )}

        {/* Рамка области графика */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#CBD5E1" strokeWidth="1" />

        {/* Кривая */}
        {paths.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        ))}

        {/* Маркеры особых точек (например ω = 0) */}
        {markers
          .filter((m) => Number.isFinite(m.t) && m.t >= tMin && m.t <= tMax)
          .map((m, idx) => {
            const mx = toX(m.t);
            const my = zeroYVisible ? zeroY : height - padB;
            return (
              <g key={idx}>
                <line x1={mx} y1={padT} x2={mx} y2={height - padB} stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx={mx} cy={my} r="4" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={mx} y={padT - 6} fontSize="9.5" fontWeight="700" fill="#B45309" textAnchor="middle"><SvgMathText>
                  {m.label}
                </SvgMathText></text>
              </g>
            );
          })}

        {/* Текущий момент t */}
        <line x1={curX} y1={padT} x2={curX} y2={height - padB} stroke="#0F172A" strokeWidth="1.2" strokeDasharray="4 3" />
        {Number.isFinite(currentY) && (
          <>
            <circle cx={curX} cy={curY} r="4.8" fill={color} stroke="#FFFFFF" strokeWidth="2" />
            <g transform={`translate(${badgeOnLeft ? curX - 8 : curX + 8}, ${Math.max(padT + 14, Math.min(height - padB - 14, curY))})`}>
              <rect
                x={badgeOnLeft ? -102 : 0}
                y={-11}
                width="102"
                height="22"
                rx="5"
                fill="#0F172A"
                opacity={0.9}
              />
              <text
                x={badgeOnLeft ? -51 : 51}
                y={0}
                fontSize="10"
                fontWeight="700"
                fill="#FFFFFF"
                textAnchor="middle"
                dominantBaseline="central"
                className="font-mono"
              >
                {fmtNum(currentY, 2)} {unit}
              </text>
            </g>
          </>
        )}

        {/* Заголовки осей */}
        <text x={padL} y={14} fontSize="11.5" fontWeight="700" fill="#1E293B">
          <SvgMathText>{title} ({unit})</SvgMathText>
        </text>
        <text x={width - padR} y={height - 4} fontSize="10" fontWeight="600" fill="#475569" textAnchor="end">
          t (с)
        </text>
      </svg>
    </div>
  );
};

interface SvgRotationArcProps {
  prefix: string;
  cx: number;
  cy: number;
  radius: number;
  value: number;
  color: SvgColorKey;
  label?: string;
  startAngleDeg?: number;
  sweepDeg?: number;
  dashed?: boolean;
}

/**
 * Дуга угловой скорости ω или углового ускорения ε вокруг (cx, cy).
 * Положительное значение направлено против часовой стрелки в математической СК (в SVG — уменьшение угла).
 */
export const SvgRotationArc: React.FC<SvgRotationArcProps> = ({
  prefix,
  cx,
  cy,
  radius,
  value,
  color,
  label,
  startAngleDeg = -35,
  sweepDeg = 70,
  dashed = false,
}) => {
  if (Math.abs(value) < 1e-7) return null;
  const ccw = value > 0;
  const a1 = (startAngleDeg * Math.PI) / 180;
  const a2 = ((startAngleDeg + (ccw ? -sweepDeg : sweepDeg)) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(a1);
  const y1 = cy + radius * Math.sin(a1);
  const x2 = cx + radius * Math.cos(a2);
  const y2 = cy + radius * Math.sin(a2);
  const largeArc = Math.abs(sweepDeg) > 180 ? 1 : 0;
  const sweepFlag = ccw ? 0 : 1;

  const midA = (a1 + a2) / 2;
  const lx = cx + (radius + 16) * Math.cos(midA);
  const ly = cy + (radius + 16) * Math.sin(midA);

  return (
    <g>
      <path
        d={`M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`}
        fill="none"
        stroke={SVG_COLORS[color]}
        strokeWidth="2.2"
        strokeDasharray={dashed ? '5 3' : undefined}
        markerEnd={`url(#${prefix}-arrow-${color})`}
      />
      {label && (
        <text
          x={lx}
          y={ly}
          fontSize="11.5"
          fontWeight="700"
          fill={SVG_COLORS[color]}
          textAnchor="middle"
          dominantBaseline="central"
          className="select-none"
        >
          <SvgMathText>{label}</SvgMathText>
        </text>
      )}
    </g>
  );
};
