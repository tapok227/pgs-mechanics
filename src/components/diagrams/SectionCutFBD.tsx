import React from 'react';
import {
  BeamLoad,
  BeamSegmentAnalysis,
  SupportReactionResult,
} from '../../types/mechanics';
import { formatNumber, prettyLabel } from '../mobile/MobileUi';
import { PGS_PALETTE } from './svgMathUtils';

interface SectionCutFBDProps {
  segment: BeamSegmentAnalysis;
  reactionsLeft: SupportReactionResult[];
  loads: BeamLoad[];
}

const EPS = 1e-5;
const WIDTH = 540;
const HEIGHT = 210;
const X_LEFT = 90;
const X_CUT = 400;
const Y_BEAM = 108;

type ArrowKind = 'internal' | 'reaction' | 'load';

const COLORS: Record<ArrowKind, string> = {
  internal: PGS_PALETTE.chalkGreen,
  reaction: PGS_PALETTE.reactionBlue,
  load: '#DC2626',
};

/** Стрелка силы, приходящая в точку (x, y): (ux, uy) — направление силы, ось y вверх */
const Arrow: React.FC<{
  x: number;
  y: number;
  ux: number;
  uy: number;
  length: number;
  kind: ArrowKind;
  markerPrefix: string;
  width?: number;
}> = ({ x, y, ux, uy, length, kind, markerPrefix, width = 2 }) => (
  <line
    x1={x - ux * length}
    y1={y + uy * length}
    x2={x}
    y2={y}
    stroke={COLORS[kind]}
    strokeWidth={width}
    markerEnd={`url(#${markerPrefix}-${kind})`}
  />
);

export const SectionCutFBD: React.FC<SectionCutFBDProps> = ({
  segment,
  reactionsLeft,
  loads,
}) => {
  const markerPrefix = `cut-${segment.index}`;
  const a = segment.xStart;
  // Сечение берем внутри участка, чтобы был виден отрезок x_i
  const xSection = a + segment.length * 0.65;

  // Левая часть балки и участок x_i получают каждый не меньше 30% ширины схемы
  const full = X_CUT - X_LEFT;
  const beforeWidth = a > EPS ? full * Math.min(0.7, Math.max(0.3, a / xSection)) : 0;
  const px = (x: number) =>
    x <= a + EPS && beforeWidth > 0
      ? X_LEFT + (x / a) * beforeWidth
      : X_LEFT + beforeWidth + ((x - a) / (xSection - a)) * (full - beforeWidth);

  const pointLoads = loads.filter(
    (l): l is Exclude<BeamLoad, { kind: 'distributed' }> =>
      l.kind !== 'distributed' && l.x <= a + EPS
  );
  const distributed = loads.filter(
    (l): l is Extract<BeamLoad, { kind: 'distributed' }> =>
      l.kind === 'distributed' && l.xStart < xSection - EPS
  );
  const qMax = Math.max(
    1e-9,
    ...distributed.flatMap((l) => [Math.abs(l.qStart), Math.abs(l.qEnd)])
  );

  const momentArc = (cx: number, ccw: boolean, color: string, kind: ArrowKind) => (
    <path
      d={
        ccw
          ? `M ${cx + 10} ${Y_BEAM + 16} A 19 19 0 0 0 ${cx + 10} ${Y_BEAM - 16}`
          : `M ${cx + 10} ${Y_BEAM - 16} A 19 19 0 0 1 ${cx + 10} ${Y_BEAM + 16}`
      }
      fill="none"
      stroke={color}
      strokeWidth="2"
      markerEnd={`url(#${markerPrefix}-${kind})`}
    />
  );

  return (
    <div className="my-2 w-full max-w-[560px] rounded border border-gray-300 bg-[#F8F9FA] p-2 shadow-xs">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full font-mono">
        <defs>
          {(Object.keys(COLORS) as ArrowKind[]).map((kind) => (
            <marker
              key={kind}
              id={`${markerPrefix}-${kind}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={COLORS[kind]} />
            </marker>
          ))}
        </defs>

        <text x={10} y={16} fontSize="11.5" fontWeight="bold" fill={PGS_PALETTE.graphite}>
          {prettyLabel(`Участок ${segment.index}: x_${segment.index}`)} ∈ [0; {segment.length} м]
          (Глоб. [{segment.xStart}; {segment.xEnd}] м)
        </text>

        {/* Отсеченная левая часть балки */}
        <line
          x1={X_LEFT}
          y1={Y_BEAM}
          x2={X_CUT}
          y2={Y_BEAM}
          stroke={PGS_PALETTE.graphite}
          strokeWidth="5"
        />

        {/* Волнистая линия обрыва в сечении x_i */}
        <path
          d={`M ${X_CUT} ${Y_BEAM - 26} Q ${X_CUT - 5} ${Y_BEAM - 13} ${X_CUT} ${Y_BEAM} T ${X_CUT} ${Y_BEAM + 26}`}
          fill="none"
          stroke={PGS_PALETTE.graphite}
          strokeWidth="1.5"
        />

        {/* Распределенные нагрузки: та часть, что попала на отсеченный участок */}
        {distributed.map((l) => {
          const from = l.xStart;
          const to = Math.min(l.xEnd, xSection);
          const qAt = (x: number) =>
            l.qStart + ((x - l.xStart) / (l.xEnd - l.xStart)) * (l.qEnd - l.qStart);
          const height = (q: number) => (q / qMax) * 30;
          const x1 = px(from);
          const x2 = px(to);
          const count = Math.max(2, Math.round((x2 - x1) / 22));

          return (
            <g key={l.id}>
              <line
                x1={x1}
                y1={Y_BEAM - 3 - height(qAt(from))}
                x2={x2}
                y2={Y_BEAM - 3 - height(qAt(to))}
                stroke={COLORS.load}
                strokeWidth="1.5"
              />
              {Array.from({ length: count + 1 }, (_, i) => {
                const x = from + ((to - from) * i) / count;
                const q = qAt(x);
                if (Math.abs(height(q)) < 6) return null;
                return (
                  <Arrow
                    key={i}
                    x={px(x)}
                    y={Y_BEAM - 3 * Math.sign(q)}
                    ux={0}
                    uy={-Math.sign(q)}
                    length={Math.abs(height(q))}
                    kind="load"
                    markerPrefix={markerPrefix}
                    width={1.2}
                  />
                );
              })}
              <text
                x={(x1 + x2) / 2}
                y={Y_BEAM - 38}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="bold"
                fill={COLORS.load}
              >
                {prettyLabel(l.label)} ={' '}
                {l.qStart === l.qEnd ? l.qStart : `${l.qStart}…${l.qEnd}`} кН/м
              </text>
            </g>
          );
        })}

        {/* Сосредоточенные силы и моменты левее участка */}
        {pointLoads.map((l, i) => {
          const x = px(l.x);
          const labelY = Y_BEAM - 56 - (i % 2) * 13;
          if (l.kind === 'point_moment') {
            return (
              <g key={l.id}>
                {momentArc(x, l.direction === 'ccw', COLORS.load, 'load')}
                <text x={x} y={labelY} textAnchor="middle" fontSize="10.5" fontWeight="bold" fill={COLORS.load}>
                  {prettyLabel(l.label)} = {l.magnitude} кН·м
                </text>
              </g>
            );
          }
          const rad = (l.angleDeg * Math.PI) / 180;
          // Подпись ставим у начала стрелки: сверху или снизу от балки
          const sin = Math.sin(rad);
          const textX = x - Math.cos(rad) * 48;
          const textY =
            Math.abs(sin) < 0.2 ? Y_BEAM - 8 : sin < 0 ? labelY : Y_BEAM + sin * 48 + 12;
          return (
            <g key={l.id}>
              <Arrow
                x={x}
                y={Y_BEAM}
                ux={Math.cos(rad)}
                uy={Math.sin(rad)}
                length={48}
                kind="load"
                markerPrefix={markerPrefix}
                width={2.5}
              />
              <text x={textX} y={textY} textAnchor="middle" fontSize="10.5" fontWeight="bold" fill={COLORS.load}>
                {prettyLabel(l.label)} = {l.magnitude} кН
              </text>
            </g>
          );
        })}

        {/* Опорные реакции отсеченной части — в действительном направлении */}
        {reactionsLeft.map((r) => {
          const x = px(r.x);
          const name = r.supportLabel;
          // [символ, нижний индекс, значение]
          const parts: [string, string, string][] = [];
          if (Math.abs(r.Ry_kN) > EPS) parts.push(['R', `${name}y`, `${formatNumber(Math.abs(r.Ry_kN))} кН`]);
          if (Math.abs(r.Rx_kN) > EPS) parts.push(['R', `${name}x`, `${formatNumber(Math.abs(r.Rx_kN))} кН`]);
          if (Math.abs(r.M_kNm) > EPS) parts.push(['M', name, `${formatNumber(Math.abs(r.M_kNm))} кН·м`]);

          return (
            <g key={r.supportId}>
              <circle cx={x} cy={Y_BEAM} r="3" fill={COLORS.reaction} />
              {Math.abs(r.Ry_kN) > EPS && (
                <Arrow
                  x={x}
                  y={r.Ry_kN > 0 ? Y_BEAM + 3 : Y_BEAM + 40}
                  ux={0}
                  uy={Math.sign(r.Ry_kN)}
                  length={37}
                  kind="reaction"
                  markerPrefix={markerPrefix}
                />
              )}
              {Math.abs(r.Rx_kN) > EPS && (
                <Arrow
                  x={r.Rx_kN > 0 ? x - 4 : x - 40}
                  y={Y_BEAM}
                  ux={Math.sign(r.Rx_kN)}
                  uy={0}
                  length={36}
                  kind="reaction"
                  markerPrefix={markerPrefix}
                />
              )}
              {Math.abs(r.M_kNm) > EPS &&
                momentArc(x, r.M_kNm > 0, COLORS.reaction, 'reaction')}
              {parts.map(([symbol, index, val], i) => (
                <text
                  key={symbol + index}
                  x={x}
                  y={Y_BEAM + 54 + i * 13}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="bold"
                  fill={COLORS.reaction}
                >
                  {symbol}
                  <tspan dy="2.5" fontSize="8.5">
                    {index}
                  </tspan>
                  <tspan dy="-2.5"> = {val}</tspan>
                </text>
              ))}
            </g>
          );
        })}

        {/* Внутренняя продольная сила N(x_i) — направлена от сечения вправо */}
        <line
          x1={X_CUT + 2}
          y1={Y_BEAM}
          x2={X_CUT + 54}
          y2={Y_BEAM}
          stroke={COLORS.internal}
          strokeWidth="2"
          markerEnd={`url(#${markerPrefix}-internal)`}
        />
        <text x={X_CUT + 60} y={Y_BEAM + 4} fontSize="11.5" fontWeight="bold" fill={COLORS.internal}>
          {prettyLabel(`N(x_${segment.index})`)}
        </text>

        {/* Внутренняя поперечная сила Q(x_i) — для левой части положительна ВНИЗ (по ч.с.) */}
        <line
          x1={X_CUT + 16}
          y1={Y_BEAM - 22}
          x2={X_CUT + 16}
          y2={Y_BEAM + 28}
          stroke={COLORS.internal}
          strokeWidth="2"
          markerEnd={`url(#${markerPrefix}-internal)`}
        />
        <text x={X_CUT + 22} y={Y_BEAM + 36} fontSize="11.5" fontWeight="bold" fill={COLORS.internal}>
          {prettyLabel(`Q(x_${segment.index})`)}
        </text>

        {/* Внутренний изгибающий момент M(x_i) — для левой части положителен ПРОТИВ ч.с. (растягивает нижние волокна) */}
        <path
          d={`M ${X_CUT + 28} ${Y_BEAM + 18} A 24 24 0 0 0 ${X_CUT + 28} ${Y_BEAM - 22}`}
          fill="none"
          stroke={COLORS.internal}
          strokeWidth="2"
          markerEnd={`url(#${markerPrefix}-internal)`}
        />
        <text x={X_CUT + 36} y={Y_BEAM - 24} fontSize="11.5" fontWeight="bold" fill={COLORS.internal}>
          {prettyLabel(`M(x_${segment.index})`)}
        </text>

        {/* Размерная привязка локальной координаты x_i */}
        {[px(a), X_CUT].map((x) => (
          <line
            key={x}
            x1={x}
            y1={Y_BEAM + 8}
            x2={x}
            y2={HEIGHT - 10}
            stroke={PGS_PALETTE.graphite}
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
        ))}
        <line
          x1={px(a)}
          y1={HEIGHT - 14}
          x2={X_CUT}
          y2={HEIGHT - 14}
          stroke={PGS_PALETTE.graphite}
          strokeWidth="1.1"
        />
        <text
          x={(px(a) + X_CUT) / 2}
          y={HEIGHT - 18}
          textAnchor="middle"
          fontSize="11"
          fontWeight="bold"
          fill={PGS_PALETTE.graphite}
        >
          {prettyLabel(`x_${segment.index}`)}
        </text>
      </svg>
    </div>
  );
};
