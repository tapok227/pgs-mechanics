'use client';

import React, { useMemo, useRef } from 'react';
import katex from 'katex';
import { useFitFormula } from './useFitFormula';

interface KatexFormulaProps {
  math: string;
  inline?: boolean;
  className?: string;
}

export const KatexFormula: React.FC<KatexFormulaProps> = ({
  math,
  inline = false,
  className = '',
}) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: !inline,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return math;
    }
  }, [math, inline]);

  // один и тот же объект, чтобы React не затирал подогнанную формулу при перерисовке
  const inner = useMemo(() => ({ __html: html }), [html]);
  const ref = useRef<HTMLSpanElement>(null);
  useFitFormula(ref, math, html, inline);

  return (
    <span
      ref={ref}
      className={
        inline
          ? `-my-1 inline-block max-w-full overflow-x-auto overflow-y-hidden px-0.5 py-1 align-middle ${className}`
          : `my-1.5 block max-w-full overflow-x-auto py-1 ${className}`
      }
      dangerouslySetInnerHTML={inner}
    />
  );
};
