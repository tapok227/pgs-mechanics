'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Check, Printer } from 'lucide-react';
import { KatexFormula } from '@/components/ui/KatexFormula';
import { MathText } from '@/components/ui/MathText';

type SheetSectionId = 'statics' | 'kinematics' | 'dynamics1' | 'dynamics2';

interface CheatBlock {
  title: string;
  theoryId?: string;
  solverHref?: string;
  accent: 'emerald' | 'blue' | 'amber' | 'indigo' | 'slate';
  items: Array<{
    label?: string;
    math?: string;
    text?: string;
  }>;
}

const SHEET_PAGES: Array<{
  id: SheetSectionId;
  badge: string;
  title: string;
  subtitle: string;
  accentText: string;
  accentBorder: string;
  blocks: CheatBlock[];
}> = [
  {
    id: 'statics',
    badge: 'Лист 1 / 4 · Раздел I',
    title: 'СТАТИКА — Справочная шпаргалка A4',
    subtitle: '§1–10 · PDF с. 7–51 · Р.Н. Букаткин, Д.В. Корнеев (КубГАУ, 2012)',
    accentText: 'text-[#065F46]',
    accentBorder: 'border-[#065F46]',
    blocks: [
      {
        title: '1. Связи и распределённые нагрузки (§1)',
        theoryId: 'stat-1',
        solverHref: '/statics/equilibrium-systems',
        accent: 'emerald',
        items: [
          { text: 'Гладкая опора / подвижный шарнир: 1 реакция (⊥ опоре). Гибкая нить: 1 (вдоль, растяж.).' },
          { text: 'Неподвижный шарнир: 2 реакции (Rx, Ry). Жёсткая заделка: 3 (Rx, Ry, MA).' },
          { label: 'Равномерная:', math: 'Q = ql,\\quad x_Q = l/2' },
          { label: 'Треугольная:', math: 'Q = \\tfrac{1}{2}q_{\\max}l,\\quad x_Q = \\tfrac{2}{3}l' },
        ],
      },
      {
        title: '2. Сходящиеся силы 2D / 3D (§2)',
        theoryId: 'stat-2',
        solverHref: '/statics/convergent-forces',
        accent: 'emerald',
        items: [
          { math: 'R_x=\\sum P_{ix},\\; R_y=\\sum P_{iy},\\; R_z=\\sum P_{iz}' },
          { math: 'R=\\sqrt{R_x^2+R_y^2+R_z^2},\\quad \\cos\\alpha=R_x/R' },
          { label: 'Равновесие:', math: '\\sum P_{ix}=0,\\; \\sum P_{iy}=0,\\; \\sum P_{iz}=0' },
          { text: 'Теорема 3 сил: линии действия 3 непараллельных уравновеш. сил пересекаются в 1 точке.' },
        ],
      },
      {
        title: '3. Момент силы и теорема Вариньона (§3)',
        theoryId: 'stat-3',
        solverHref: '/statics/moments-varignon',
        accent: 'emerald',
        items: [
          { math: 'M_O(\\bar{P})=\\pm P\\cdot d,\\quad d=|M_O|/P' },
          { math: '\\bar{M}_O(\\bar{P})=\\bar{r}\\times\\bar{P},\\quad M_O^{2D}=xP_y-yP_x' },
          { label: 'Вариньон:', math: 'M_O(\\bar{R})=\\sum M_O(\\bar{P}_i)' },
          { label: 'Линия действия R:', math: 'R_y x - R_x y - M_O = 0' },
        ],
      },
      {
        title: '4. Пары и приведение Пуансо (§4–5)',
        theoryId: 'stat-5',
        solverHref: '/statics/couples-reduction',
        accent: 'emerald',
        items: [
          { math: 'M=\\pm P\\cdot d,\\quad \\bar{R}^*=\\sum\\bar{P}_i,\\quad \\bar{M}_O^*=\\sum\\bar{M}_O(\\bar{P}_i)' },
          { text: '1) R*=0, M*=0 → равновесие. 2) R*=0, M*≠0 → пара сил.' },
          { text: '3) R*≠0, M*=0 → сила через O. 4) R*⊥M* → сила, d = |M*|/R*.' },
          { text: '5) R*·M*≠0 → силовой винт (динама), M_min = |R*·M*|/R*.' },
        ],
      },
      {
        title: '5. 3 формы равновесия и устойчивость (§6, §8)',
        theoryId: 'stat-6',
        solverHref: '/statics/equilibrium-systems',
        accent: 'emerald',
        items: [
          { label: '1-я:', math: '\\sum P_{ix}=0,\\; \\sum P_{iy}=0,\\; \\sum M_A=0' },
          { label: '2-я:', math: '\\sum M_A=0,\\; \\sum M_B=0,\\; \\sum P_{ix}=0' },
          { label: '3-я:', math: '\\sum M_A=0,\\; \\sum M_B=0,\\; \\sum M_C=0' },
          { label: 'Устойчивость / рычаг:', math: 'k=\\dfrac{M_{\\text{уд}}}{M_{\\text{опр}}},\\quad P_1 l_1 = P_2 l_2' },
        ],
      },
      {
        title: '6. Фермы и нулевые стержни (§7)',
        theoryId: 'stat-7',
        solverHref: '/statics/truss-analysis',
        accent: 'emerald',
        items: [
          { label: 'Определимость:', math: 'k = 2m - 3' },
          { text: 'Лемма 1: ненагруж. узел из 2 неколлин. стержней → оба = 0.' },
          { text: 'Лемма 2: ненагруж. узел из 3 (2 на прямой) → 3-й = 0, пара равны.' },
          { text: 'Лемма 3: 2 стержня + сила вдоль 1-го → 2-й = 0, 1-й = −P.' },
        ],
      },
      {
        title: '7. Трение скольжения и качения (§9)',
        theoryId: 'stat-9',
        solverHref: '/statics/friction',
        accent: 'emerald',
        items: [
          { math: '0\\le F_{\\text{тр}}\\le fN,\\quad F_{\\text{ск}}=f_{\\text{ск}}N,\\quad \\operatorname{tg}\\varphi=f' },
          { math: 'R=\\sqrt{N^2+F_{\\text{тр}}^2},\\quad \\text{покой на уклоне: }\\alpha\\le\\varphi' },
          { label: 'Качение vs сдвиг:', math: 'P_{\\text{кач}}=\\dfrac{\\delta N}{R},\\quad P_{\\text{сдв}}=fN' },
          { label: 'Опрокидывание:', math: 'P_{\\text{опр}} = G\\dfrac{b}{2h}' },
        ],
      },
      {
        title: '8. Центр тяжести и простые фигуры (§10)',
        theoryId: 'stat-10',
        solverHref: '/statics/center-of-gravity',
        accent: 'emerald',
        items: [
          { math: 'x_C=\\dfrac{\\sum x_i F_i}{\\sum F_i},\\quad y_C=\\dfrac{\\sum y_i F_i}{\\sum F_i}' },
          { text: 'Вырез / отверстие → отрицательная площадь (−F₂).' },
          { label: 'Треугольник / полукруг:', math: 'y_\\triangle=\\tfrac{h}{3},\\quad y_{\\text{п/кр}}=\\tfrac{4R}{3\\pi},\\quad y_{\\text{дуги}}=\\tfrac{2R}{\\pi}' },
          { label: 'Взвешивание:', math: 'x_C = R_B L / G,\\quad G=R_A+R_B' },
        ],
      },
    ],
  },
  {
    id: 'kinematics',
    badge: 'Лист 2 / 4 · Раздел II',
    title: 'КИНЕМАТИКА — Справочная шпаргалка A4',
    subtitle: '§1–4 · PDF с. 52–82 · Координатный, естественный способы, МЦС/МЦУ, Кориолис',
    accentText: 'text-[#1D4ED8]',
    accentBorder: 'border-[#1D4ED8]',
    blocks: [
      {
        title: '1. Координатный способ движения точки (§1)',
        theoryId: 'kin-1',
        solverHref: '/kinematics/point-kinematics',
        accent: 'blue',
        items: [
          { math: 'v_x=\\dot{x},\\; v_y=\\dot{y},\\; v_z=\\dot{z},\\quad v=\\sqrt{v_x^2+v_y^2+v_z^2}' },
          { math: 'a_x=\\ddot{x},\\; a_y=\\ddot{y},\\; a_z=\\ddot{z},\\quad a=\\sqrt{a_x^2+a_y^2+a_z^2}' },
          { text: 'Траектория получается исключением времени t из x(t), y(t).' },
          { text: 'Ускорение a всегда направлено по касательной к годографу скорости.' },
        ],
      },
      {
        title: '2. Естественный способ и связь способов (§1)',
        theoryId: 'kin-1',
        solverHref: '/kinematics/point-kinematics',
        accent: 'blue',
        items: [
          { math: 'v=|\\dot{s}|,\\quad a_\\tau=\\dfrac{dv}{dt}=\\ddot{s}=\\dfrac{\\bar{v}\\cdot\\bar{a}}{v}' },
          { math: 'a_n=\\dfrac{v^2}{\\rho}=\\sqrt{a^2-a_\\tau^2},\\quad \\rho=\\dfrac{v^2}{a_n}' },
          { math: 'a=\\sqrt{a_\\tau^2+a_n^2}' },
          { text: 'v·a_τ > 0 — ускоренное; v·a_τ < 0 — замедленное; прямая → a_n = 0.' },
        ],
      },
      {
        title: '3. Поступательное и вращательное движение (§2)',
        theoryId: 'kin-2',
        solverHref: '/kinematics/rigid-body-basic',
        accent: 'blue',
        items: [
          { math: '\\omega=\\dot{\\varphi}=\\dfrac{\\pi n}{30},\\quad \\varepsilon=\\dot{\\omega}=\\ddot{\\varphi}' },
          { math: 'v=|\\omega|R,\\quad a_\\tau=|\\varepsilon|R,\\quad a_n=\\omega^2 R' },
          { math: 'a=R\\sqrt{\\varepsilon^2+\\omega^4},\\quad \\operatorname{tg}\\mu=\\dfrac{|\\varepsilon|}{\\omega^2}' },
          { text: 'Равнопеременное: φ = φ₀ + ω₀t + εt²/2. ω·ε > 0 — ускор., < 0 — замедл.' },
        ],
      },
      {
        title: '4. Плоскопараллельное движение — МЦС (§3)',
        theoryId: 'kin-3',
        solverHref: '/kinematics/planar-motion',
        accent: 'blue',
        items: [
          { math: '\\bar{v}_B=\\bar{v}_A+\\bar{v}_{BA},\\quad \\omega=\\dfrac{v_A}{AP}=\\dfrac{v_B}{BP},\\quad v_P=0' },
          { text: '1) Перпенд. к v_A, v_B пересекаются → P в точке пересечения.' },
          { text: '2) v_A∥v_B (разные стороны) → P внутри AB. 3) В одну → P вне AB.' },
          { text: '4) v_A=v_B → ω=0 (P=∞). 5) Качение без скольж. → P в контакте.' },
        ],
      },
      {
        title: '5. Ускорения в плоском движении и МЦУ (§3)',
        theoryId: 'kin-3',
        solverHref: '/kinematics/planar-motion',
        accent: 'blue',
        items: [
          { math: '\\bar{a}_B=\\bar{a}_A+\\bar{a}_{BA}^\\tau+\\bar{a}_{BA}^n' },
          { math: 'a_{BA}^\\tau=\\varepsilon\\cdot AB,\\quad a_{BA}^n=\\omega^2\\cdot AB' },
          { math: 'AQ=\\dfrac{a_A}{\\sqrt{\\varepsilon^2+\\omega^4}},\\quad \\operatorname{tg}\\mu=\\dfrac{|\\varepsilon|}{\\omega^2}' },
          { text: 'Для равномерно катящегося колеса: v_O=ωR, v_верх=2ωR, a_P=ω²R↑.' },
        ],
      },
      {
        title: '6. Сложное движение и Кориолис (§4)',
        theoryId: 'kin-4',
        solverHref: '/kinematics/compound-motion',
        accent: 'blue',
        items: [
          { math: '\\bar{v}_a=\\bar{v}_r+\\bar{v}_e,\\qquad \\bar{a}_a=\\bar{a}_r+\\bar{a}_e+\\bar{a}_k' },
          { math: '\\bar{a}_k=2(\\bar{\\omega}_e\\times\\bar{v}_r),\\quad a_k=2\\omega_e v_r\\sin\\alpha' },
          { text: 'Правило Жуковского: проекцию v_r (⊥ оси ω_e) повернуть на 90° по ω_e.' },
          { text: 'a_k = 0, если ω_e = 0, либо v_r = 0, либо v_r ∥ ω_e.' },
        ],
      },
    ],
  },
  {
    id: 'dynamics1',
    badge: 'Лист 3 / 4 · Раздел III (ч.1)',
    title: 'ДИНАМИКА (ч. 1) — Шпаргалка A4',
    subtitle: '§1–5 · PDF с. 83–100 · Основные задачи, колебания, НИСО, моменты инерции',
    accentText: 'text-[#B45309]',
    accentBorder: 'border-[#B45309]',
    blocks: [
      {
        title: '1. Законы Ньютона и ОДУ движения (§1–2)',
        theoryId: 'dyn-2',
        solverHref: '/dynamics/dynamics-main-tasks',
        accent: 'amber',
        items: [
          { math: 'm\\bar{a}=\\bar{R},\\quad m\\ddot{x}=R_x,\\quad m\\ddot{y}=R_y,\\quad m\\ddot{z}=R_z' },
          { label: 'Естеств.:', math: 'm\\dfrac{dv}{dt}=R_\\tau,\\quad m\\dfrac{v^2}{\\rho}=R_n,\\quad R_b=0' },
          { text: '1-я (прямая): дано r(t), найти R = m·r̈ (дифференцирование).' },
          { text: '2-я (обратная): дано R, НУ, найти r(t) (интегрирование).' },
        ],
      },
      {
        title: '2. 4 случая интегрирования прямолин. движения (§2)',
        theoryId: 'dyn-2',
        solverHref: '/dynamics/dynamics-main-tasks',
        accent: 'amber',
        items: [
          { text: '1) R = const: v = v₀ + (R/m)t; x = x₀ + v₀t + (R/2m)t².' },
          { text: '2) R = R(t): dv = (R(t)/m)dt → интегрировать дважды по t.' },
          { label: '3) R(x):', math: 'mv\\dfrac{dv}{dx}=R(x)\\Rightarrow \\tfrac{m}{2}(v^2-v_0^2)=\\int R(x)\\,dx' },
          { label: '4) R(v):', math: '\\dfrac{m\\,dv}{R(v)}=dt,\\qquad \\dfrac{mv\\,dv}{R(v)}=dx' },
        ],
      },
      {
        title: '3. Гармонические колебания (§3)',
        theoryId: 'dyn-3',
        solverHref: '/dynamics/harmonic-oscillations',
        accent: 'amber',
        items: [
          { math: '\\ddot{x}+k^2x=0,\\quad k=\\sqrt{\\dfrac{c}{m}},\\quad T=\\dfrac{2\\pi}{k}=2\\pi\\sqrt{\\dfrac{m}{c}}' },
          { math: 'x(t)=x_0\\cos(kt)+\\dfrac{v_0}{k}\\sin(kt)=A\\sin(kt+\\beta)' },
          { math: 'A=\\sqrt{x_0^2+\\left(\\dfrac{v_0}{k}\\right)^2},\\quad \\operatorname{tg}\\beta=\\dfrac{kx_0}{v_0}' },
          { text: 'Вертикальная пружина: λ_ст = mg/c, отсчёт от положения равновесия.' },
        ],
      },
      {
        title: '4. Относительное движение — НИСО (§4)',
        theoryId: 'dyn-4',
        solverHref: '/dynamics/relative-dynamics',
        accent: 'amber',
        items: [
          { math: 'm\\bar{a}_r=\\bar{P}^a+\\bar{N}+\\bar{\\Phi}_e+\\bar{\\Phi}_k' },
          { math: '\\Phi_e^\\tau=m\\varepsilon_e h,\\quad \\Phi_e^n=m\\omega_e^2 h\\text{ (от оси)}' },
          { math: '\\Phi_k=2m\\omega_e v_r\\sin\\alpha\\text{ (против }a_k\\text{)}' },
          { label: 'Относит. покой:', math: '\\bar{P}^a+\\bar{N}+\\bar{\\Phi}_e=0\\quad (\\Phi_k=0)' },
        ],
      },
      {
        title: '5. Центр масс и теорема Гюйгенса–Штейнера (§5)',
        theoryId: 'dyn-5',
        solverHref: '/dynamics/inertia-moments',
        accent: 'amber',
        items: [
          { math: 'x_C=\\dfrac{\\sum m_i x_i}{M},\\quad y_C=\\dfrac{\\sum m_i y_i}{M},\\quad M=\\sum m_i' },
          { math: 'J_z=\\sum m_i r_i^2=M\\rho_z^2,\\quad \\rho_z=\\sqrt{\\dfrac{J_z}{M}}' },
          { label: 'Штейнер:', math: 'J_z=J_{z_C}+Md^2' },
          { text: 'Относительно центральной оси момент инерции всегда минимален.' },
        ],
      },
      {
        title: '6. Таблица моментов инерции однородных тел (§5)',
        theoryId: 'dyn-5',
        solverHref: '/dynamics/inertia-moments',
        accent: 'amber',
        items: [
          { label: 'Стержень (центр / конец):', math: 'J_C=\\dfrac{ml^2}{12},\\quad J_A=\\dfrac{ml^2}{3}' },
          { label: 'Диск / цилиндр:', math: 'J_C=\\dfrac{mR^2}{2}' },
          { label: 'Кольцо / тонкий обод:', math: 'J_C=mR^2' },
          { label: 'Однородный шар:', math: 'J_C=\\dfrac{2}{5}mR^2' },
        ],
      },
    ],
  },
  {
    id: 'dynamics2',
    badge: 'Лист 4 / 4 · Раздел III (ч.2)',
    title: 'ДИНАМИКА (ч. 2) — Шпаргалка A4',
    subtitle: '§6–10 · PDF с. 101–117 · Общие теоремы, работа/энергия, д’Аламбер, Лагранж и СИ',
    accentText: 'text-[#4338CA]',
    accentBorder: 'border-[#4338CA]',
    blocks: [
      {
        title: '1. Общие теоремы: Q, центр масс, K_z (§6)',
        theoryId: 'dyn-6',
        solverHref: '/dynamics/general-theorems',
        accent: 'indigo',
        items: [
          { label: 'Центр масс:', math: 'M\\bar{a}_C=\\sum\\bar{P}_i^e' },
          { label: 'Колич. движения:', math: '\\bar{Q}=M\\bar{v}_C,\\quad \\bar{Q}-\\bar{Q}_0=\\sum\\bar{S}_i^e' },
          { label: 'Вращение тела:', math: 'K_z=J_z\\omega,\\quad J_z\\varepsilon=\\sum M_z(\\bar{P}_i^e)' },
          { text: 'Внутр. силы в Q, M·a_C и K_z НЕ входят. ΣP^e=0→Q=const; ΣM^e=0→K=const.' },
        ],
      },
      {
        title: '2. Работа силы, пружины и момента (§7)',
        theoryId: 'dyn-7',
        solverHref: '/dynamics/work-energy',
        accent: 'indigo',
        items: [
          { label: 'Пост. сила:', math: 'A=Ps\\cos\\alpha' },
          { label: 'Сила тяжести:', math: 'A_G=\\pm Gh' },
          { label: 'Пружина:', math: 'A_{\\text{пр}}=\\dfrac{c}{2}(\\lambda_0^2-\\lambda^2)' },
          { label: 'Момент:', math: 'A_M=M(\\varphi-\\varphi_0)' },
        ],
      },
      {
        title: '3. Мощность и кинетическая энергия (§7)',
        theoryId: 'dyn-7',
        solverHref: '/dynamics/work-energy',
        accent: 'indigo',
        items: [
          { label: 'Мощность:', math: 'N=\\dfrac{dA}{dt}=Pv\\cos\\alpha=M_z\\omega' },
          { label: 'Пост. / вращ.:', math: 'T_{\\text{пост}}=\\dfrac{mv^2}{2},\\quad T_{\\text{вращ}}=\\dfrac{J_z\\omega^2}{2}' },
          { label: 'Плоское:', math: 'T_{\\text{плоск}}=\\dfrac{mv_C^2}{2}+\\dfrac{J_C\\omega^2}{2}' },
          { label: 'Теорема:', math: 'T-T_0=\\sum A_i^e+\\sum A_i^j' },
        ],
      },
      {
        title: '4. Принцип д’Аламбера — кинетостатика (§8)',
        theoryId: 'dyn-8',
        solverHref: '/dynamics/dalembert-lagrange',
        accent: 'indigo',
        items: [
          { math: '\\sum(\\bar{P}_i^a+\\bar{N}_i+\\bar{\\Phi}_i)=0,\\quad \\sum M_O=0' },
          { label: 'Поступательное:', math: '\\bar{\\Phi}=-m\\bar{a}_C' },
          { label: 'Вращательное:', math: 'M^\\Phi=-J_z\\varepsilon' },
          { label: 'Плоское:', math: '\\bar{\\Phi}=-m\\bar{a}_C,\\quad M_C^\\Phi=-J_C\\varepsilon' },
        ],
      },
      {
        title: '5. Возможные перемещения и д’Аламбер–Лагранж (§9–10)',
        theoryId: 'dyn-9',
        solverHref: '/dynamics/dalembert-lagrange',
        accent: 'indigo',
        items: [
          { label: 'Принцип Лагранжа:', math: '\\sum\\delta A_i^a=\\sum\\bar{P}_i^a\\cdot\\delta\\bar{r}_i=0' },
          { label: 'Общее ур. динамики:', math: '\\sum\\delta A_i^a+\\sum\\delta A_i^\\Phi=0' },
          { text: 'Реакции идеальных связей в δA НЕ входят (выпадают автоматически).' },
          { text: 'Типы связей: удержив./неудержив., стационарные, голономные, идеальные.' },
        ],
      },
      {
        title: '6. Константы и единицы СИ (памятка)',
        accent: 'slate',
        items: [
          { math: 'g \\approx 9{,}81 \\text{ м/с}^2,\\quad 1\\text{ об/мин}=\\dfrac{\\pi}{30}\\text{ рад/с}' },
          { text: 'Сила: 1 кН = 10³ Н = 10³ кг·м/с². Момент / работа: 1 Н·м = 1 Дж.' },
          { text: 'Мощность: 1 кВт = 10³ Вт = 10³ Дж/с. Ускорение: 1 м/с². Момент инерции: кг·м².' },
          { text: '1 рад ≈ 57,3° · 1° ≈ 0,01745 рад · π ≈ 3,1416.' },
        ],
      },
    ],
  },
];

const BLOCK_ACCENT: Record<CheatBlock['accent'], string> = {
  emerald: 'border-emerald-200/90 bg-emerald-50/25',
  blue: 'border-blue-200/90 bg-blue-50/25',
  amber: 'border-amber-200/90 bg-amber-50/25',
  indigo: 'border-indigo-200/90 bg-indigo-50/25',
  slate: 'border-slate-300 bg-slate-50/60',
};

export default function CheatSheetPage() {
  const [selected, setSelected] = useState<Set<SheetSectionId>>(
    () => new Set(['statics', 'kinematics', 'dynamics1', 'dynamics2'])
  );
  const [compact, setCompact] = useState(true);

  const toggleSection = (id: SheetSectionId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id) && next.size > 1) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visiblePages = SHEET_PAGES.filter((p) => selected.has(p.id));

  return (
    <div className="cheat-sheet-root space-y-5">
      {/* Панель управления (скрыта при печати) */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs md:p-5 print:hidden">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link
                href="/theory"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3 w-3" />
                К главам теории
              </Link>
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#4338CA]">
                Формат A4 · {visiblePages.length} стр.
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 md:text-2xl">
              Шпаргалка формул для печати A4
            </h1>
            <p className="text-xs text-slate-600">
              Компактная вёрстка с жёсткими разрывами страниц — каждый раздел курса умещается ровно
              на один лист A4 (портрет, поля 8 мм).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Плотность: {compact ? 'Компактная' : 'Обычная'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4338CA] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-800"
            >
              <Printer className="h-4 w-4" />
              <span>Печать A4 / PDF</span>
            </button>
          </div>
        </div>

        {/* Переключатели листов */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Листы для печати:
          </span>
          {SHEET_PAGES.map((p) => {
            const active = selected.has(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleSection(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                <span>{p.title.split('—')[0].trim()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Печатные листы A4 */}
      <div className="space-y-6 print:space-y-0">
        {visiblePages.map((page, pageIdx) => (
          <section
            key={page.id}
            className={`mx-auto max-w-[210mm] rounded-xl border border-slate-300 bg-white shadow-sm print:max-w-none print:rounded-none print:border-none print:shadow-none ${
              compact ? 'p-4 md:p-5 print:p-0' : 'p-5 md:p-7 print:p-1'
            } ${pageIdx > 0 ? 'print-page-break' : ''}`}
          >
            {/* Шапка листа A4 */}
            <header className={`mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b-2 pb-1.5 ${page.accentBorder}`}>
              <div>
                <div className={`text-[10px] font-bold uppercase tracking-wider ${page.accentText}`}>
                  {page.badge}
                </div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900 md:text-lg print:text-[15px]"><MathText>
                  {page.title}
                </MathText></h2>
              </div>
              <div className="text-[10px] font-medium text-slate-500"><MathText>{page.subtitle}</MathText></div>
            </header>

            {/* Сетка блоков формул */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 print:grid-cols-2 print:gap-2">
              {page.blocks.map((block) => (
                <div
                  key={block.title}
                  className={`rounded-lg border break-inside-avoid ${BLOCK_ACCENT[block.accent]} ${
                    compact ? 'p-2.5 print:p-2' : 'p-3.5 print:p-2.5'
                  }`}
                >
                  <div className="mb-1.5 flex items-start justify-between gap-1.5 border-b border-slate-200/80 pb-1">
                    <h3 className="text-[11px] font-extrabold leading-tight text-slate-900"><MathText>
                      {block.title}
                    </MathText></h3>
                    {(block.theoryId || block.solverHref) && (
                      <div className="flex shrink-0 items-center gap-1 print:hidden">
                        {block.theoryId && (
                          <Link
                            href={`/theory#${block.theoryId}`}
                            title="Открыть полную главу"
                            className="rounded border border-slate-200 bg-white p-0.5 text-slate-500 hover:text-indigo-700"
                          >
                            <BookOpen className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={compact ? 'space-y-1 text-[10.5px] leading-snug' : 'space-y-1.5 text-xs leading-snug'}>
                    {block.items.map((item, idx) => (
                      <div key={idx} className="text-slate-800">
                        {item.label && (
                          <span className="mr-1 font-bold text-slate-900"><MathText>{item.label}</MathText></span>
                        )}
                        {item.text && <span><MathText>{item.text}</MathText></span>}
                        {item.math && (
                          <div className="mt-0.5 rounded border border-white/80 bg-white/80 px-1.5 py-0.5">
                            <KatexFormula math={item.math} inline={false} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Нижний колонтитул листа */}
            <footer className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-1 text-[9px] text-slate-500">
              <span>ИнжМех • ПГС · Полный справочник теории и решебник</span>
              <span>
                Лист {pageIdx + 1} из {visiblePages.length}
              </span>
            </footer>
          </section>
        ))}
      </div>
    </div>
  );
}
