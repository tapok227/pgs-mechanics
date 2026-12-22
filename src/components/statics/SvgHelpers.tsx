'use client';

import React from 'react';
import { SvgMathText } from '@/components/ui/MathText';

export type SvgColorKey = 'emerald' | 'blue' | 'rose' | 'amber' | 'slate' | 'indigo';

export const SVG_COLORS: Record<SvgColorKey, string> = {
  emerald: '#065F46',
  blue: '#1D4ED8',
  rose: '#BE123C',
  amber: '#B45309',
  slate: '#334155',
  indigo: '#4338CA',
};

const COLOR_KEYS: SvgColorKey[] = ['emerald', 'blue', 'rose', 'amber', 'slate', 'indigo'];

export const SvgArrowDefs: React.FC<{ prefix: string }> = ({ prefix }) => (
  <defs>
    {COLOR_KEYS.map((key) => (
      <marker
        key={key}
        id={`${prefix}-arrow-${key}`}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="6.5"
        markerHeight="6.5"
        orient="auto-start-reverse"
      >
        <path d="M 0 1.2 L 9 5 L 0 8.8 L 1.8 5 Z" fill={SVG_COLORS[key]} />
      </marker>
    ))}
    <pattern
      id={`${prefix}-hatch`}
      width="8"
      height="8"
      patternTransform="rotate(45 0 0)"
      patternUnits="userSpaceOnUse"
    >
      <line x1="0" y1="0" x2="0" y2="8" stroke="#64748B" strokeWidth="1.4" />
    </pattern>
  </defs>
);

export interface Bounds2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Viewport2D {
  scale: number;
  toSvg: (x: number, y: number) => { x: number; y: number };
  toSvgX: (x: number) => number;
  toSvgY: (y: number) => number;
  width: number;
  height: number;
}

export function createViewport(
  bounds: Bounds2D,
  width: number,
  height: number,
  padding = 48
): Viewport2D {
  const spanX = Math.max(bounds.maxX - bounds.minX, 1e-6);
  const spanY = Math.max(bounds.maxY - bounds.minY, 1e-6);
  const availW = Math.max(width - padding * 2, 20);
  const availH = Math.max(height - padding * 2, 20);
  const scale = Math.min(availW / spanX, availH / spanY);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;

  const toSvgX = (x: number) => width / 2 + (x - cx) * scale;
  const toSvgY = (y: number) => height / 2 - (y - cy) * scale;

  return {
    scale,
    width,
    height,
    toSvgX,
    toSvgY,
    toSvg: (x: number, y: number) => ({ x: toSvgX(x), y: toSvgY(y) }),
  };
}

export function projectIso3D(
  x: number,
  y: number,
  z: number,
  originX: number,
  originY: number,
  scale: number
): { x: number; y: number } {
  // Стандартная учебная аксонометрия: X влево-вниз, Y вправо-вниз, Z вверх
  const cos30 = 0.8660254;
  const sin30 = 0.5;
  const u = (y * cos30 - x * 0.65) * scale;
  const v = (z - x * 0.42 - y * sin30 * 0.65) * scale;
  return { x: originX + u, y: originY - v };
}

interface SvgVectorProps {
  prefix: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: SvgColorKey;
  label?: string;
  strokeWidth?: number;
  dashed?: boolean;
  labelOffset?: { dx?: number; dy?: number };
  labelAt?: 'end' | 'mid';
}

export const SvgVector: React.FC<SvgVectorProps> = ({
  prefix,
  x1,
  y1,
  x2,
  y2,
  color = 'blue',
  label,
  strokeWidth = 2.4,
  dashed = false,
  labelOffset,
  labelAt = 'end',
}) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;

  const ux = dx / len;
  const uy = dy / len;
  const baseLx = labelAt === 'mid' ? (x1 + x2) / 2 - uy * 12 : x2 + ux * 14;
  const baseLy = labelAt === 'mid' ? (y1 + y2) / 2 + ux * 12 : y2 + uy * 14;

  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={SVG_COLORS[color]}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '5 4' : undefined}
        markerEnd={`url(#${prefix}-arrow-${color})`}
      />
      {label && (
        <text
          x={baseLx + (labelOffset?.dx ?? 0)}
          y={baseLy + (labelOffset?.dy ?? 0)}
          fill={SVG_COLORS[color]}
          fontSize="12"
          fontWeight="700"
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

interface SupportProps {
  x: number;
  y: number;
  size?: number;
  label?: string;
  labelPos?: 'bottom' | 'left' | 'top' | 'right';
}

export const SvgPinSupport: React.FC<SupportProps> = ({
  x,
  y,
  size = 16,
  label,
  labelPos = 'bottom',
}) => {
  const h = size * 0.95;
  const w = size * 0.85;
  const lx = labelPos === 'left' ? x - size * 1.4 : labelPos === 'right' ? x + size * 1.4 : x;
  const ly =
    labelPos === 'top'
      ? y - size * 1.1
      : labelPos === 'bottom'
      ? y + h + 18
      : y + 2;
  return (
    <g>
      <polygon
        points={`${x},${y} ${x - w},${y + h} ${x + w},${y + h}`}
        fill="#F8FAFC"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <line x1={x - w - 5} y1={y + h} x2={x + w + 5} y2={y + h} stroke="#0F172A" strokeWidth="2" />
      {[-12, -6, 0, 6, 12].map((off) => (
        <line
          key={off}
          x1={x + off}
          y1={y + h}
          x2={x + off - 4}
          y2={y + h + 6}
          stroke="#475569"
          strokeWidth="1.3"
        />
      ))}
      <circle cx={x} cy={y} r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
      {label && (
        <text
          x={lx}
          y={ly}
          fontSize="12"
          fontWeight="800"
          fill="#0F172A"
          textAnchor="middle"
          dominantBaseline="central"
        >
          <SvgMathText>{label}</SvgMathText>
        </text>
      )}
    </g>
  );
};

interface RollerSupportProps extends SupportProps {
  axis?: 'vertical' | 'horizontal';
}

export const SvgRollerSupport: React.FC<RollerSupportProps> = ({
  x,
  y,
  size = 16,
  label,
  axis = 'vertical',
  labelPos = 'bottom',
}) => {
  const h = size * 0.9;
  const w = size * 0.8;
  const transform = axis === 'horizontal' ? `rotate(-90 ${x} ${y})` : undefined;
  const lx = labelPos === 'left' ? x - size * 1.6 : labelPos === 'right' ? x + size * 1.6 : x;
  const ly = labelPos === 'bottom' ? y + h + 22 : labelPos === 'top' ? y - 16 : y;
  return (
    <g>
      <g transform={transform}>
        <polygon
          points={`${x},${y} ${x - w},${y + h - 4} ${x + w},${y + h - 4}`}
          fill="#F8FAFC"
          stroke="#0F172A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx={x - w * 0.45} cy={y + h} r="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx={x + w * 0.45} cy={y + h} r="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
        <line
          x1={x - w - 5}
          y1={y + h + 4}
          x2={x + w + 5}
          y2={y + h + 4}
          stroke="#0F172A"
          strokeWidth="2"
        />
        {[-12, -6, 0, 6, 12].map((off) => (
          <line
            key={off}
            x1={x + off}
            y1={y + h + 4}
            x2={x + off - 4}
            y2={y + h + 10}
            stroke="#475569"
            strokeWidth="1.3"
          />
        ))}
        <circle cx={x} cy={y} r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
      </g>
      {label && (
        <text
          x={lx}
          y={ly}
          fontSize="12"
          fontWeight="800"
          fill="#0F172A"
          textAnchor="middle"
          dominantBaseline="central"
        >
          <SvgMathText>{label}</SvgMathText>
        </text>
      )}
    </g>
  );
};

export const SvgFixedSupport: React.FC<{
  x: number;
  y: number;
  height?: number;
  side?: 'left' | 'right';
  label?: string;
}> = ({ x, y, height = 44, side = 'left', label }) => {
  const half = height / 2;
  const dir = side === 'left' ? -1 : 1;
  const ticks = [];
  for (let dy = -half; dy <= half; dy += 8) {
    ticks.push(
      <line
        key={dy}
        x1={x}
        y1={y + dy}
        x2={x + dir * 9}
        y2={y + dy + 6}
        stroke="#475569"
        strokeWidth="1.5"
      />
    );
  }
  return (
    <g>
      <line x1={x} y1={y - half} x2={x} y2={y + half} stroke="#0F172A" strokeWidth="3" />
      {ticks}
      {label && (
        <text
          x={x + dir * 18}
          y={y - half - 6}
          fontSize="12"
          fontWeight="800"
          fill="#0F172A"
          textAnchor="middle"
        >
          <SvgMathText>{label}</SvgMathText>
        </text>
      )}
    </g>
  );
};

export const SvgMomentArc: React.FC<{
  prefix: string;
  cx: number;
  cy: number;
  radius?: number;
  value: number;
  label?: string;
  color?: SvgColorKey;
}> = ({ prefix, cx, cy, radius = 18, value, label, color = 'indigo' }) => {
  if (Math.abs(value) < 1e-9) return null;
  const ccw = value > 0; // + против часовой стрелки в матем. СК (в SVG визуально вверх-влево)
  const startAngle = ccw ? Math.PI * 0.25 : -Math.PI * 1.25;
  const endAngle = ccw ? -Math.PI * 0.85 : Math.PI * 0.05;
  const x1 = cx + radius * Math.cos(startAngle);
  const y1 = cy + radius * Math.sin(startAngle);
  const x2 = cx + radius * Math.cos(endAngle);
  const y2 = cy + radius * Math.sin(endAngle);
  const sweepFlag = ccw ? 0 : 1;

  return (
    <g>
      <path
        d={`M ${x1} ${y1} A ${radius} ${radius} 0 1 ${sweepFlag} ${x2} ${y2}`}
        fill="none"
        stroke={SVG_COLORS[color]}
        strokeWidth="2.1"
        markerEnd={`url(#${prefix}-arrow-${color})`}
      />
      {label && (
        <text
          x={cx}
          y={cy - radius - 8}
          fontSize="11.5"
          fontWeight="700"
          fill={SVG_COLORS[color]}
          textAnchor="middle"
        >
          <SvgMathText>{label}</SvgMathText>
        </text>
      )}
    </g>
  );
};

export const SvgIsometricAxes: React.FC<{
  prefix: string;
  originX: number;
  originY: number;
  axisLen: number;
  scale: number;
}> = ({ prefix, originX, originY, axisLen, scale }) => {
  const px = projectIso3D(axisLen, 0, 0, originX, originY, scale);
  const py = projectIso3D(0, axisLen, 0, originX, originY, scale);
  const pz = projectIso3D(0, 0, axisLen, originX, originY, scale);
  return (
    <g opacity={0.8}>
      <SvgVector prefix={prefix} x1={originX} y1={originY} x2={px.x} y2={px.y} color="slate" strokeWidth={1.4} label="x" />
      <SvgVector prefix={prefix} x1={originX} y1={originY} x2={py.x} y2={py.y} color="slate" strokeWidth={1.4} label="y" />
      <SvgVector prefix={prefix} x1={originX} y1={originY} x2={pz.x} y2={pz.y} color="slate" strokeWidth={1.4} label="z" />
      <circle cx={originX} cy={originY} r="3" fill="#0F172A" />
      <text x={originX - 10} y={originY - 8} fontSize="11" fontWeight="700" fill="#475569">
        O
      </text>
    </g>
  );
};
