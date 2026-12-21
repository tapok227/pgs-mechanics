'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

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

  return (
    <span
      className={
        inline
          ? `inline-block max-w-full overflow-x-auto align-middle ${className}`
          : `my-1.5 block max-w-full overflow-x-auto py-1 ${className}`
      }
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
