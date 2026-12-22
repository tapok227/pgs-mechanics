'use client';

import React, { useEffect, useRef, useState } from 'react';

type NumberInputProps = React.InputHTMLAttributes<HTMLInputElement>;

/**
 * Замена <input type="number"> для управляемых числовых полей.
 *
 * Пока пользователь редактирует поле, в нем остается набранный текст, а onChange
 * вызывается только для законченного числа. Иначе «-» или пустая строка сразу
 * превращались в 0, и ввести отрицательное число с клавиатуры было нельзя.
 * После ухода из поля оно показывает значение из состояния (с учетом ограничений).
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  onBlur,
  ...props
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isEditing = draft !== null;

  // Нажатие вне поля (кнопка «+/−», перетаскивание на схеме) не всегда снимает фокус
  useEffect(() => {
    if (!isEditing) return;
    const stopEditing = (e: PointerEvent) => {
      if (e.target !== inputRef.current) setDraft(null);
    };
    document.addEventListener('pointerdown', stopEditing, true);
    return () => document.removeEventListener('pointerdown', stopEditing, true);
  }, [isEditing]);

  return (
    <input
      {...props}
      ref={inputRef}
      type="number"
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value !== '') onChange?.(e);
      }}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
    />
  );
};
