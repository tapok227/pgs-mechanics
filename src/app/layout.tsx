import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'ИнжМех & САПР ПГС — Решебник по теоретической механике и сопромату',
  description:
    'Интерактивный портал-решебник по статике, кинематике, динамике и сопротивлению материалов с полным справочником теории.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="antialiased bg-[#F4F6F8] text-slate-900">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
