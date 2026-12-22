'use client';

import React, { useState } from 'react';
import { NumberInput } from '@/components/ui/NumberInput';
import { MathText } from '@/components/ui/MathText';

interface RangeFieldProps {
  label?: string;
  /** Имя поля для экранных дикторов, когда видимой подписи нет */
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onValue: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Числовое поле с допустимым диапазоном. Значение за его пределами заменяется
 * на ближайшее допустимое, и под полем видно, что именно принято в расчет.
 */
export const RangeField: React.FC<RangeFieldProps> = ({
  label,
  ariaLabel,
  value,
  min,
  max,
  step,
  onValue,
  disabled,
  className = '',
}) => {
  const [clamped, setClamped] = useState<number | null>(null);
  const showHint = clamped !== null && clamped === value;

  return (
    <label className={`block min-w-0 ${className}`}>
      {label && (
        <span className="text-slate-500">
          <MathText>{label}</MathText>
        </span>
      )}
      <NumberInput
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={showHint || undefined}
        onChange={(e) => {
          const raw = Number(e.target.value);
          if (!Number.isFinite(raw)) return;
          const next = Math.min(max, Math.max(min, raw));
          setClamped(next === raw ? null : next);
          onValue(next);
        }}
        className={`mt-1 w-full min-w-0 rounded border px-2 py-1.5 font-mono disabled:opacity-50 ${
          showHint ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-white'
        }`}
      />
      {showHint && (
        <span role="status" className="mt-0.5 block text-[11px] font-semibold text-rose-600">
          Допустимо от {min} до {max}. Принято {value}.
        </span>
      )}
    </label>
  );
};
