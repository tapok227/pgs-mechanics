'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Anchor,
  BookOpen,
  Compass,
  Gauge,
  Home,
  Layers,
  Search,
} from 'lucide-react';
import { CommandSearch } from './CommandSearch';

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Главная', shortLabel: 'Главная', icon: Home },
  {
    href: '/statics',
    label: 'Статика',
    shortLabel: 'Статика',
    icon: Anchor,
    matchPrefix: '/statics',
  },
  {
    href: '/kinematics',
    label: 'Кинематика',
    shortLabel: 'Кинемат.',
    icon: Activity,
    matchPrefix: '/kinematics',
  },
  {
    href: '/dynamics',
    label: 'Динамика',
    shortLabel: 'Динам.',
    icon: Gauge,
    matchPrefix: '/dynamics',
  },
  {
    href: '/theory',
    label: 'Теория',
    shortLabel: 'Теория',
    icon: BookOpen,
    matchPrefix: '/theory',
  },
  {
    href: '/sopromat',
    label: 'Сопромат',
    shortLabel: 'Сопромат',
    icon: Layers,
    matchPrefix: '/sopromat',
  },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isActive = (item: NavItem) => {
    if (item.href === '/') return pathname === '/';
    return item.matchPrefix ? pathname.startsWith(item.matchPrefix) : pathname === item.href;
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F6F8] text-slate-900">
      {/* Верхняя навигация */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 md:h-16 md:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 lg:shrink-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#065F46] text-white shadow-xs md:h-9 md:w-9">
              <Compass className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-extrabold tracking-tight text-slate-900 md:text-[15px]">
                ИнжМех <span className="text-[#065F46]">• ПГС</span>
              </div>
              <div className="hidden truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block lg:hidden xl:block">
                Решебник и справочник теории
              </div>
            </div>
          </Link>

          {/* Десктоп-меню */}
          <nav
            aria-label="Основная навигация"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Кнопка поиска Ctrl+K */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 md:px-3"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline lg:hidden xl:inline">Поиск тем и задач</span>
            <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 md:inline-block">
              Ctrl+K
            </kbd>
          </button>
        </div>
      </header>

      {/* Основной контент */}
      <main className="mx-auto max-w-7xl px-3 py-5 pb-24 md:px-6 md:py-7 lg:pb-10">
        {children}
      </main>

      {/* Мобильная нижняя навигация */}
      <nav
        aria-label="Мобильная навигация"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
      >
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  active ? 'text-[#065F46]' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Футер */}
      <footer className="hidden border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 lg:block print:hidden">
        <div className="mx-auto max-w-7xl px-6">
          Инженерная механика и САПР ПГС · По курсу лекций Р.Н. Букаткина, Д.В. Корнеева (КубГАУ, 2012)
        </div>
      </footer>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
