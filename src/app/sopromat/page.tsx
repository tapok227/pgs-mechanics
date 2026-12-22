import React from 'react';
import Link from 'next/link';
import { BookOpen, FileSpreadsheet } from 'lucide-react';
import { SopromatPlatform } from '@/components/sopromat/SopromatPlatform';
import { MathText } from '@/components/ui/MathText';

const RELATED_THEORY = [
  { href: '/theory#stat-6', label: 'I.6 Условия равновесия' },
  { href: '/theory#stat-8', label: 'I.8 Составные конструкции' },
  { href: '/theory#stat-10', label: 'I.10 Центр тяжести' },
  { href: '/theory#dyn-5', label: 'III.5 Моменты инерции' },
];

export default function SopromatPage() {
  return (
    <div className="space-y-4">
      <SopromatPlatform />

      {/* Неразрушающий блок сквозных ссылок к теории ТеорМеха */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-xs shadow-xs print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-bold uppercase tracking-wider text-slate-400">
            Связанная теория:
          </span>
          {RELATED_THEORY.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 font-bold text-[#4338CA] transition hover:bg-indigo-100"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span><MathText>{item.label}</MathText></span>
            </Link>
          ))}
        </div>

        <Link
          href="/theory/cheat-sheet"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4338CA]"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Шпаргалка A4 для печати</span>
        </Link>
      </div>
    </div>
  );
}
