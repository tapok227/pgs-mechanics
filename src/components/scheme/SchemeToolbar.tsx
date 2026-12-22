'use client';

import React, { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';
import { Bookmark, Link2, Redo2, Trash2, Undo2, X } from 'lucide-react';
import { addSaved, readSaved, SavedScheme, writeSaved } from '@/core/share/savedSchemes';
import {
  decodeScheme,
  encodeScheme,
  LINK_PREFIX,
  matchesShape,
  shapeOf,
} from '@/core/share/schemeCodec';
import type { Scheme } from '@/hooks/useScheme';

/** То, что нужно, чтобы открыть чужую схему в одном из калькуляторов страницы */
interface LinkTarget {
  kind: string;
  examples: readonly unknown[];
  load: (next: never) => void;
}

interface SchemeToolbarProps<T> {
  scheme: Scheme<T>;
  /** Все калькуляторы страницы, если их несколько: ссылка может вести в любой */
  targets?: LinkTarget[];
  /** Переключиться на калькулятор, схема которого открыта по ссылке */
  onOpenKind?: (kind: string) => void;
}

interface Panel {
  kind: string;
  type: 'saved' | 'link';
  url?: string;
}

const BUTTON =
  'inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 sm:px-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40';

/** Поля, где Ctrl+Z должен отменять набранный текст, а не действие со схемой */
const TEXT_FIELDS =
  'textarea, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="range"])';

function open(target: LinkTarget, data: unknown): boolean {
  if (!matchesShape(data, shapeOf(target.examples))) return false;
  target.load(data as never);
  return true;
}

async function linkTo(kind: string, data: unknown): Promise<string> {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${LINK_PREFIX}${await encodeScheme({ kind, data })}`;
}

export function SchemeToolbar<T>({ scheme, targets, onOpenKind }: SchemeToolbarProps<T>) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [message, setMessage] = useState<{ kind: string; text: string } | null>(null);
  const [saved, setSaved] = useState<SavedScheme[]>([]);
  const [name, setName] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const { kind, undo, redo } = scheme;
  const shown = panel?.kind === kind ? panel : null;
  const list = saved.filter((s) => s.kind === kind);
  const say = (text: string, forKind = kind) => setMessage({ kind: forKind, text });

  // Страница при уходе на другую не размонтируется, а прячется — панель закрываем
  useLayoutEffect(
    () => () => {
      setPanel(null);
      setMessage(null);
    },
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(null);
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      // e.code не зависит от раскладки: в русской на этой клавише «я»
      const isUndo = e.code === 'KeyZ' && !e.shiftKey;
      const isRedo = (e.code === 'KeyZ' && e.shiftKey) || e.code === 'KeyY';
      if (!isUndo && !isRedo) return;
      if ((e.target as HTMLElement).closest?.(TEXT_FIELDS)) return;
      e.preventDefault();
      (isUndo ? undo : redo)();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const openShared = useEffectEvent((shared: { kind: string; data: unknown } | null) => {
    const target = (targets ?? [scheme as LinkTarget]).find((t) => t.kind === shared?.kind);
    if (shared && target && open(target, shared.data)) {
      onOpenKind?.(target.kind);
      say('Открыта схема из ссылки. Прежнюю вернет «Отменить».', target.kind);
    } else {
      say('Не удалось открыть схему: ссылка неполная или от другого калькулятора.');
    }
  });

  useEffect(() => {
    let cancelled = false;
    const openFromHash = async () => {
      const { hash, pathname, search } = window.location;
      if (!hash.startsWith(LINK_PREFIX)) return;
      const shared = await decodeScheme(hash.slice(LINK_PREFIX.length));
      if (cancelled || window.location.hash !== hash) return;
      // убираем схему из адреса, чтобы обновление страницы не затерло правки
      window.history.replaceState(null, '', pathname + search);
      openShared(shared);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', openFromHash);
    };
  }, []);

  const toggleSaved = () => {
    setMessage(null);
    setConfirmId(null);
    if (shown?.type === 'saved') return setPanel(null);
    const all = readSaved(window.localStorage);
    setSaved(all);
    setName(`Схема ${all.filter((s) => s.kind === kind).length + 1}`);
    setPanel({ kind, type: 'saved' });
  };

  const store = (next: SavedScheme[], done: string) => {
    try {
      writeSaved(window.localStorage, next);
      setSaved(next);
      say(done);
    } catch {
      say('Браузер не дал сохранить (приватный режим или нет места). Скопируйте ссылку.');
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const title = name.trim();
    if (!title) return;
    const replaced = list.some((s) => s.name === title);
    store(
      addSaved(readSaved(window.localStorage), {
        id: `s-${Date.now()}`,
        kind,
        name: title,
        savedAt: Date.now(),
        data: scheme.data,
      }),
      replaced ? `«${title}» перезаписана.` : `«${title}» сохранена в этом браузере.`
    );
  };

  const share = async (data: unknown) => {
    const url = await linkTo(kind, data);
    setPanel({ kind, type: 'link', url });
    try {
      await navigator.clipboard.writeText(url);
      say('Ссылка скопирована — отправьте ее, и схема откроется у получателя.');
    } catch {
      say('Скопируйте ссылку из поля.');
    }
  };

  return (
    <div className="sticky top-14 z-30 md:top-16 print:hidden">
      <div className="relative rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xs backdrop-blur">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={undo} disabled={!scheme.canUndo} title="Отменить (Ctrl+Z)" className={BUTTON}>
            <Undo2 className="h-4 w-4" />
            <span>Отменить</span>
          </button>
          <button type="button" onClick={redo} disabled={!scheme.canRedo} title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить" className={BUTTON}>
            <Redo2 className="h-4 w-4" />
            <span className="hidden sm:inline">Повторить</span>
          </button>
          <span className="flex-1" />
          <button type="button" onClick={toggleSaved} aria-expanded={shown?.type === 'saved'} className={BUTTON}>
            <Bookmark className="h-4 w-4" />
            <span className="sm:hidden">Схемы</span>
            <span className="hidden sm:inline">Мои схемы</span>
          </button>
          <button type="button" onClick={() => share(scheme.data)} title="Скопировать ссылку на эту схему" className={BUTTON}>
            <Link2 className="h-4 w-4" />
            <span>Ссылка</span>
          </button>
        </div>

        {(shown || message?.kind === kind) && (
          <div className="absolute inset-x-0 top-full z-10 mt-1 ml-auto max-h-[60vh] max-w-md space-y-2 overflow-y-auto rounded-xl border border-slate-300 bg-white p-3 text-xs shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <p role="status" className="font-semibold text-[#065F46]">
                {message?.kind === kind ? message.text : 'Схемы, сохраненные в этом браузере'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPanel(null);
                  setMessage(null);
                }}
                aria-label="Закрыть"
                className="-m-1 shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {shown?.type === 'link' && (
              <input
                readOnly
                value={shown.url}
                aria-label="Ссылка на схему"
                onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
              />
            )}

            {shown?.type === 'saved' && (
              <>
                <form onSubmit={save} className="flex gap-1.5">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={80}
                    aria-label="Название схемы"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5"
                  />
                  <button type="submit" disabled={!name.trim()} className={BUTTON}>
                    Сохранить
                  </button>
                </form>

                {list.length === 0 && (
                  <p className="text-slate-500">Сохраненных схем этого калькулятора пока нет.</p>
                )}
                <ul className="divide-y divide-slate-100">
                  {list.map((s) => (
                    <li key={s.id} className="flex items-center gap-1.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (open(scheme as LinkTarget, s.data)) {
                            setPanel(null);
                            setMessage(null);
                          } else {
                            say(`«${s.name}» сохранена в старом формате и не открывается.`);
                          }
                        }}
                        className="min-w-0 flex-1 rounded px-1 py-1 text-left hover:bg-slate-100"
                      >
                        <span className="block truncate font-bold text-slate-800">{s.name}</span>
                        <span className="block text-[11px] text-slate-500">
                          {new Date(s.savedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </button>
                      <button type="button" onClick={() => share(s.data)} aria-label={`Ссылка на «${s.name}»`} title="Ссылка" className={BUTTON}>
                        <Link2 className="h-4 w-4" />
                      </button>
                      {confirmId === s.id ? (
                        <button
                          type="button"
                          onClick={() => store(readSaved(window.localStorage).filter((x) => x.id !== s.id), `«${s.name}» удалена.`)}
                          className={`${BUTTON} !border-rose-300 !text-rose-700`}
                        >
                          Удалить?
                        </button>
                      ) : (
                        <button type="button" onClick={() => setConfirmId(s.id)} aria-label={`Удалить «${s.name}»`} title="Удалить" className={BUTTON}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
