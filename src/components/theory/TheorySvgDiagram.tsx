'use client';

import React from 'react';
import { TheoryDiagramKind } from '@/data/theoryTypes';
import { MathText, SvgMathText } from '@/components/ui/MathText';
import { useTidyLabels } from '@/components/ui/useTidyLabels';

interface TheorySvgDiagramProps {
  kind: TheoryDiagramKind;
  caption?: string;
}

const Defs: React.FC = () => (
  <defs>
    <marker id="th-arrow-em" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <path d="M0,0 L8,3 L0,6 Z" fill="#065f46" />
    </marker>
    <marker id="th-arrow-bl" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <path d="M0,0 L8,3 L0,6 Z" fill="#1d4ed8" />
    </marker>
    <marker id="th-arrow-rd" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <path d="M0,0 L8,3 L0,6 Z" fill="#dc2626" />
    </marker>
    <marker id="th-arrow-am" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <path d="M0,0 L8,3 L0,6 Z" fill="#b45309" />
    </marker>
    <marker id="th-arrow-sl" markerWidth="7" markerHeight="5" refX="6" refY="2.5" orient="auto">
      <path d="M0,0 L7,2.5 L0,5 Z" fill="#475569" />
    </marker>
  </defs>
);

function renderDiagram(kind: TheoryDiagramKind): React.ReactNode {
  switch (kind) {
    case 'supports':
      return (
        <>
          <text x="85" y="22" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Подвижный шарнир (1)</text>
          <polygon points="85,70 67,100 103,100" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
          <line x1="60" y1="108" x2="110" y2="108" stroke="#334155" strokeWidth="2" />
          <circle cx="75" cy="104" r="3" fill="#fff" stroke="#334155" strokeWidth="1.5" />
          <circle cx="95" cy="104" r="3" fill="#fff" stroke="#334155" strokeWidth="1.5" />
          <line x1="85" y1="70" x2="85" y2="34" stroke="#065f46" strokeWidth="2.5" markerEnd="url(#th-arrow-em)" />
          <text x="93" y="45" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>R_y</SvgMathText></text>

          <text x="260" y="22" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Неподвижный шарнир (2)</text>
          <polygon points="260,70 242,102 278,102" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
          <line x1="234" y1="102" x2="286" y2="102" stroke="#334155" strokeWidth="2.5" />
          <line x1="260" y1="70" x2="260" y2="34" stroke="#065f46" strokeWidth="2.5" markerEnd="url(#th-arrow-em)" />
          <line x1="260" y1="70" x2="306" y2="70" stroke="#065f46" strokeWidth="2.5" markerEnd="url(#th-arrow-em)" />
          <text x="268" y="45" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>R_y</SvgMathText></text>
          <text x="294" y="63" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>R_x</SvgMathText></text>

          <text x="435" y="22" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Жёсткая заделка (3)</text>
          <rect x="394" y="40" width="12" height="68" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <line x1="406" y1="74" x2="458" y2="74" stroke="#334155" strokeWidth="5" />
          <line x1="406" y1="74" x2="406" y2="34" stroke="#065f46" strokeWidth="2.5" markerEnd="url(#th-arrow-em)" />
          <line x1="406" y1="74" x2="452" y2="74" stroke="#065f46" strokeWidth="2.5" markerEnd="url(#th-arrow-em)" />
          <path d="M 418 52 A 22 22 0 1 0 426 96" fill="none" stroke="#dc2626" strokeWidth="2" markerEnd="url(#th-arrow-rd)" />
          <text x="413" y="44" className="fill-[#065f46] text-[11px] font-bold"><SvgMathText>R_y</SvgMathText></text>
          <text x="444" y="66" className="fill-[#065f46] text-[11px] font-bold"><SvgMathText>R_x</SvgMathText></text>
          <text x="440" y="102" className="fill-red-600 text-[11px] font-bold"><SvgMathText>M_A</SvgMathText></text>
        </>
      );

    case 'convergent-polygon':
      return (
        <>
          <text x="115" y="20" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">Система сил в точке O</text>
          <circle cx="100" cy="86" r="4" fill="#0f172a" />
          <text x="86" y="100" className="fill-slate-700 text-[11px] font-bold">O</text>
          <line x1="100" y1="86" x2="170" y2="86" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="100" y1="86" x2="145" y2="38" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="100" y1="86" x2="55" y2="52" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="100" y1="86" x2="160" y2="28" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="5,3" markerEnd="url(#th-arrow-rd)" />
          <text x="174" y="90" className="fill-[#1d4ed8] text-[11px] font-bold">P₁</text>
          <text x="148" y="45" className="fill-[#1d4ed8] text-[11px] font-bold">P₂</text>
          <text x="40" y="54" className="fill-[#1d4ed8] text-[11px] font-bold">P₃</text>
          <text x="166" y="30" className="fill-red-600 text-[12px] font-bold">R</text>

          <text x="375" y="20" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">Силовой многоугольник</text>
          <line x1="290" y1="98" x2="360" y2="98" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="360" y1="98" x2="405" y2="50" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="405" y1="50" x2="352" y2="34" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <line x1="290" y1="98" x2="352" y2="34" stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#th-arrow-rd)" />
          <text x="325" y="112" textAnchor="middle" className="fill-[#1d4ed8] text-[11px] font-bold">P₁</text>
          <text x="394" y="80" className="fill-[#1d4ed8] text-[11px] font-bold">P₂</text>
          <text x="380" y="36" className="fill-[#1d4ed8] text-[11px] font-bold">P₃</text>
          <text x="305" y="60" className="fill-red-600 text-[12px] font-bold">R = ΣP</text>
        </>
      );

    case 'moment-varignon':
      return (
        <>
          <line x1="180" y1="108" x2="420" y2="28" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5,4" />
          <line x1="255" y1="83" x2="355" y2="50" stroke="#065f46" strokeWidth="3" markerEnd="url(#th-arrow-em)" />
          <text x="336" y="42" className="fill-[#065f46] text-[13px] font-bold">P</text>
          <circle cx="155" cy="40" r="4" fill="#0f172a" />
          <text x="140" y="38" className="fill-slate-800 text-[12px] font-bold">O</text>
          <line x1="155" y1="40" x2="255" y2="83" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#th-arrow-bl)" />
          <text x="195" y="54" className="fill-[#1d4ed8] text-[12px] font-bold">r</text>
          <line x1="155" y1="40" x2="177" y2="108" stroke="#dc2626" strokeWidth="2" strokeDasharray="4,3" />
          <text x="148" y="82" className="fill-red-600 text-[12px] font-bold">d</text>
          <text x="360" y="106" className="fill-slate-600 text-[11px] font-semibold"><SvgMathText>M_O = r × P = ±P·d</SvgMathText></text>
        </>
      );

    case 'couple':
      return (
        <>
          <rect x="170" y="48" width="180" height="36" rx="8" fill="#f1f5f9" stroke="#475569" strokeWidth="1.8" />
          <line x1="205" y1="66" x2="205" y2="16" stroke="#065f46" strokeWidth="2.8" markerEnd="url(#th-arrow-em)" />
          <line x1="315" y1="66" x2="315" y2="116" stroke="#065f46" strokeWidth="2.8" markerEnd="url(#th-arrow-em)" />
          <line x1="205" y1="66" x2="315" y2="66" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4,3" />
          <text x="184" y="28" className="fill-[#065f46] text-[12px] font-bold">P</text>
          <text x="325" y="110" className="fill-[#065f46] text-[12px] font-bold">P&apos;</text>
          <text x="260" y="61" textAnchor="middle" className="fill-red-600 text-[11px] font-bold">d</text>
          <path d="M 244 80 A 18 18 0 1 1 276 80" fill="none" stroke="#b45309" strokeWidth="2" markerEnd="url(#th-arrow-am)" />
          <text x="415" y="64" className="fill-slate-700 text-[12px] font-bold">M = P·d</text>
          <text x="415" y="80" className="fill-slate-500 text-[10px]">свободный вектор</text>
        </>
      );

    case 'poinsot':
      return (
        <>
          <ellipse cx="145" cy="64" rx="85" ry="42" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="145" cy="64" r="4" fill="#0f172a" />
          <text x="132" y="79" className="fill-slate-800 text-[11px] font-bold">O</text>
          <line x1="145" y1="64" x2="225" y2="64" stroke="#065f46" strokeWidth="2.8" markerEnd="url(#th-arrow-em)" />
          <text x="206" y="54" className="fill-[#065f46] text-[12px] font-bold">R*</text>
          <path d="M 122 44 A 30 30 0 1 1 122 84" fill="none" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#th-arrow-rd)" />
          <text x="82" y="42" className="fill-red-600 text-[11px] font-bold"><SvgMathText>M_O*</SvgMathText></text>

          <g className="text-[11px] fill-slate-700">
            <text x="275" y="24" className="font-bold fill-slate-900">5 случаев Пуансо:</text>
            <text x="275" y="42">1) R*=0, M*=0 → равновесие</text>
            <text x="275" y="58">2) R*=0, M*≠0 → пара сил</text>
            <text x="275" y="74">3) R*≠0, M*=0 → сила через O</text>
            <text x="275" y="90">4) R*⊥M* → сила на плече d</text>
            <text x="275" y="106">5) R*·M*≠0 → силовой винт</text>
          </g>
        </>
      );

    case 'equilibrium-beam':
      return (
        <>
          <line x1="80" y1="68" x2="430" y2="68" stroke="#1e293b" strokeWidth="5" />
          <polygon points="80,70 66,94 94,94" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
          <polygon points="430,70 416,92 444,92" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
          <line x1="414" y1="98" x2="446" y2="98" stroke="#334155" strokeWidth="1.8" />
          <line x1="205" y1="22" x2="205" y2="64" stroke="#dc2626" strokeWidth="2.8" markerEnd="url(#th-arrow-rd)" />
          <text x="213" y="34" className="fill-red-600 text-[12px] font-bold">P</text>
          <rect x="270" y="46" width="130" height="20" fill="#dbeafe" fillOpacity="0.8" stroke="#1d4ed8" strokeWidth="1.2" />
          <line x1="295" y1="46" x2="295" y2="65" stroke="#1d4ed8" strokeWidth="1.4" markerEnd="url(#th-arrow-bl)" />
          <line x1="335" y1="46" x2="335" y2="65" stroke="#1d4ed8" strokeWidth="1.4" markerEnd="url(#th-arrow-bl)" />
          <line x1="375" y1="46" x2="375" y2="65" stroke="#1d4ed8" strokeWidth="1.4" markerEnd="url(#th-arrow-bl)" />
          <text x="335" y="40" textAnchor="middle" className="fill-[#1d4ed8] text-[11px] font-bold">q</text>
          <line x1="80" y1="112" x2="80" y2="74" stroke="#065f46" strokeWidth="2.4" markerEnd="url(#th-arrow-em)" />
          <line x1="430" y1="112" x2="430" y2="74" stroke="#065f46" strokeWidth="2.4" markerEnd="url(#th-arrow-em)" />
          <text x="90" y="110" className="fill-[#065f46] text-[11px] font-bold"><SvgMathText>R_A</SvgMathText></text>
          <text x="396" y="110" className="fill-[#065f46] text-[11px] font-bold"><SvgMathText>R_B</SvgMathText></text>
        </>
      );

    case 'truss-zero':
      return (
        <>
          <text x="85" y="20" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Лемма 1</text>
          <line x1="45" y1="90" x2="85" y2="42" stroke="#dc2626" strokeWidth="2.8" strokeDasharray="4,3" />
          <line x1="85" y1="42" x2="125" y2="90" stroke="#dc2626" strokeWidth="2.8" strokeDasharray="4,3" />
          <circle cx="85" cy="42" r="5" fill="#fff" stroke="#0f172a" strokeWidth="2" />
          <text x="85" y="110" textAnchor="middle" className="fill-red-600 text-[10px] font-bold">N₁ = N₂ = 0</text>

          <text x="260" y="20" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Лемма 2</text>
          <line x1="195" y1="54" x2="325" y2="54" stroke="#065f46" strokeWidth="3" />
          <line x1="260" y1="54" x2="260" y2="94" stroke="#dc2626" strokeWidth="2.8" strokeDasharray="4,3" />
          <circle cx="260" cy="54" r="5" fill="#fff" stroke="#0f172a" strokeWidth="2" />
          <text x="260" y="110" textAnchor="middle" className="fill-red-600 text-[10px] font-bold">N₃ = 0, N₁ = N₂</text>

          <text x="430" y="20" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Лемма 3</text>
          <line x1="380" y1="54" x2="465" y2="54" stroke="#065f46" strokeWidth="3" />
          <line x1="430" y1="54" x2="430" y2="92" stroke="#dc2626" strokeWidth="2.8" strokeDasharray="4,3" />
          <line x1="430" y1="26" x2="430" y2="49" stroke="#1d4ed8" strokeWidth="2.2" markerEnd="url(#th-arrow-bl)" />
          <circle cx="430" cy="54" r="5" fill="#fff" stroke="#0f172a" strokeWidth="2" />
          <text x="430" y="110" textAnchor="middle" className="fill-red-600 text-[10px] font-bold">попер. стержень = −P</text>
        </>
      );

    case 'lever-stability':
      return (
        <>
          <line x1="90" y1="74" x2="420" y2="74" stroke="#1e293b" strokeWidth="5" />
          <polygon points="210,76 194,104 226,104" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <line x1="115" y1="30" x2="115" y2="70" stroke="#065f46" strokeWidth="2.6" markerEnd="url(#th-arrow-em)" />
          <line x1="385" y1="30" x2="385" y2="70" stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#th-arrow-rd)" />
          <text x="123" y="42" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>G_уд</SvgMathText></text>
          <text x="342" y="42" className="fill-red-600 text-[12px] font-bold"><SvgMathText>Q_опр</SvgMathText></text>
          <text x="162" y="90" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">a₁</text>
          <text x="300" y="90" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">a₂</text>
          <text x="210" y="118" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold"><SvgMathText>ребро B · k = M_уд / M_опр</SvgMathText></text>
        </>
      );

    case 'friction-cone':
      return (
        <>
          <line x1="60" y1="98" x2="270" y2="98" stroke="#334155" strokeWidth="2.5" />
          <rect x="135" y="64" width="60" height="34" rx="4" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
          <line x1="165" y1="98" x2="165" y2="24" stroke="#475569" strokeWidth="1.8" strokeDasharray="4,3" markerEnd="url(#th-arrow-sl)" />
          <line x1="165" y1="98" x2="128" y2="28" stroke="#065f46" strokeWidth="2.6" markerEnd="url(#th-arrow-em)" />
          <line x1="165" y1="98" x2="202" y2="28" stroke="#065f46" strokeWidth="1.5" strokeDasharray="3,3" />
          <text x="172" y="34" className="fill-slate-700 text-[11px] font-bold">N</text>
          <text x="115" y="34" className="fill-[#065f46] text-[12px] font-bold">R</text>
          <text x="148" y="48" className="fill-red-600 text-[11px] font-bold">φ</text>
          <line x1="195" y1="81" x2="248" y2="81" stroke="#dc2626" strokeWidth="2.5" markerEnd="url(#th-arrow-rd)" />
          <text x="252" y="85" className="fill-red-600 text-[11px] font-bold">P</text>
          <g className="text-[11px] fill-slate-700">
            <text x="305" y="44" className="font-bold fill-slate-900">tg φ = f</text>
            <text x="305" y="64"><SvgMathText>F_тр ≤ f·N</SvgMathText></text>
            <text x="305" y="84">Качение: P = δ·N/R</text>
          </g>
        </>
      );

    case 'center-of-gravity':
      return (
        <>
          <rect x="120" y="28" width="210" height="72" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
          <circle cx="282" cy="64" r="20" fill="#ffffff" stroke="#dc2626" strokeWidth="2" strokeDasharray="4,2" />
          <text x="282" y="68" textAnchor="middle" className="fill-red-600 text-[10px] font-bold">−F₂</text>
          <circle cx="212" cy="64" r="4.5" fill="#065f46" />
          <text x="195" y="54" className="fill-[#065f46] text-[12px] font-bold">C</text>
          <line x1="120" y1="100" x2="120" y2="14" stroke="#475569" strokeWidth="1.4" markerEnd="url(#th-arrow-sl)" />
          <line x1="120" y1="100" x2="360" y2="100" stroke="#475569" strokeWidth="1.4" markerEnd="url(#th-arrow-sl)" />
          <text x="366" y="104" className="fill-slate-600 text-[11px] font-bold">x</text>
          <text x="108" y="20" className="fill-slate-600 text-[11px] font-bold">y</text>
          <text x="380" y="58" className="fill-slate-700 text-[11px] font-semibold">Смещение ЦТ</text>
          <text x="380" y="74" className="fill-slate-500 text-[10px]">от выреза влево</text>
        </>
      );

    case 'natural-axes':
      return (
        <>
          <path d="M 80 104 Q 210 10 380 96" fill="none" stroke="#475569" strokeWidth="2.2" />
          <circle cx="218" cy="52" r="5" fill="#0f172a" />
          <line x1="218" y1="52" x2="310" y2="48" stroke="#1d4ed8" strokeWidth="2.6" markerEnd="url(#th-arrow-bl)" />
          <text x="315" y="52" className="fill-[#1d4ed8] text-[12px] font-bold"><SvgMathText>v, a_τ</SvgMathText></text>
          <line x1="218" y1="52" x2="215" y2="108" stroke="#065f46" strokeWidth="2.4" markerEnd="url(#th-arrow-em)" />
          <text x="223" y="106" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>a_n = v²/ρ</SvgMathText></text>
          <line x1="218" y1="52" x2="278" y2="92" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#th-arrow-rd)" />
          <text x="284" y="96" className="fill-red-600 text-[12px] font-bold">a</text>
        </>
      );

    case 'rotation-body':
      return (
        <>
          <circle cx="210" cy="64" r="44" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
          <circle cx="210" cy="64" r="4" fill="#0f172a" />
          <text x="195" y="69" className="fill-slate-700 text-[11px] font-bold">O</text>
          <line x1="210" y1="64" x2="254" y2="64" stroke="#475569" strokeWidth="1.6" />
          <text x="232" y="58" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">R</text>
          <circle cx="254" cy="64" r="4" fill="#1d4ed8" />
          <line x1="254" y1="64" x2="254" y2="18" stroke="#1d4ed8" strokeWidth="2.5" markerEnd="url(#th-arrow-bl)" />
          <line x1="254" y1="64" x2="216" y2="64" stroke="#065f46" strokeWidth="2.2" markerEnd="url(#th-arrow-em)" />
          <text x="262" y="26" className="fill-[#1d4ed8] text-[11px] font-bold"><SvgMathText>v=ωR, a_τ=εR</SvgMathText></text>
          <text x="330" y="52" className="fill-slate-700 text-[11px] font-bold">ω·ε &gt; 0: ускоренное</text>
          <text x="330" y="72" className="fill-slate-700 text-[11px] font-bold">ω·ε &lt; 0: замедленное</text>
        </>
      );

    case 'icr-planar':
      return (
        <>
          <circle cx="205" cy="60" r="42" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
          <line x1="80" y1="102" x2="340" y2="102" stroke="#334155" strokeWidth="2.4" />
          <circle cx="205" cy="102" r="4.5" fill="#dc2626" />
          <text x="205" y="118" textAnchor="middle" className="fill-red-600 text-[11px] font-bold"><SvgMathText>P (МЦС, v_P = 0)</SvgMathText></text>
          <circle cx="205" cy="60" r="3.5" fill="#0f172a" />
          <line x1="205" y1="60" x2="262" y2="60" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#th-arrow-bl)" />
          <text x="268" y="64" className="fill-[#1d4ed8] text-[11px] font-bold"><SvgMathText>v_O = ωR</SvgMathText></text>
          <line x1="205" y1="18" x2="318" y2="18" stroke="#065f46" strokeWidth="2.6" markerEnd="url(#th-arrow-em)" />
          <text x="324" y="22" className="fill-[#065f46] text-[11px] font-bold"><SvgMathText>v_B = 2ωR</SvgMathText></text>
        </>
      );

    case 'coriolis':
      return (
        <>
          <line x1="160" y1="66" x2="268" y2="66" stroke="#1d4ed8" strokeWidth="2.6" markerEnd="url(#th-arrow-bl)" />
          <circle cx="160" cy="66" r="4.5" fill="#0f172a" />
          <text x="274" y="70" className="fill-[#1d4ed8] text-[12px] font-bold"><SvgMathText>v_r</SvgMathText></text>
          <line x1="160" y1="66" x2="160" y2="16" stroke="#dc2626" strokeWidth="2.8" markerEnd="url(#th-arrow-rd)" />
          <text x="168" y="26" className="fill-red-600 text-[12px] font-bold"><SvgMathText>a_k = 2ω_e·v_r</SvgMathText></text>
          <path d="M 206 66 A 46 46 0 0 0 160 20" fill="none" stroke="#b45309" strokeWidth="1.8" strokeDasharray="4,3" markerEnd="url(#th-arrow-am)" />
          <text x="198" y="34" className="fill-amber-700 text-[10px] font-bold">поворот 90°</text>
          <text x="340" y="54" className="fill-slate-700 text-[11px] font-bold">Правило Жуковского:</text>
          <text x="340" y="72" className="fill-slate-600 text-[10px]"><SvgMathText>по направлению ω_e</SvgMathText></text>
        </>
      );

    case 'harmonic-osc':
      return (
        <>
          <line x1="60" y1="64" x2="430" y2="64" stroke="#64748b" strokeWidth="1.4" markerEnd="url(#th-arrow-sl)" />
          <line x1="80" y1="112" x2="80" y2="16" stroke="#64748b" strokeWidth="1.4" markerEnd="url(#th-arrow-sl)" />
          <path
            d="M 80 64 Q 120 14 160 64 T 240 64 T 320 64 T 400 64"
            fill="none"
            stroke="#b45309"
            strokeWidth="2.6"
          />
          <line x1="120" y1="39" x2="120" y2="64" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3,2" />
          <text x="125" y="50" className="fill-red-600 text-[11px] font-bold">A</text>
          <line x1="80" y1="102" x2="240" y2="102" stroke="#1d4ed8" strokeWidth="1.8" />
          <text x="160" y="114" textAnchor="middle" className="fill-[#1d4ed8] text-[11px] font-bold">T = 2π/k</text>
          <text x="435" y="68" className="fill-slate-600 text-[11px] font-bold">t</text>
          <text x="64" y="24" className="fill-slate-600 text-[11px] font-bold">x</text>
        </>
      );

    case 'relative-inertia':
      return (
        <>
          <line x1="130" y1="18" x2="130" y2="108" stroke="#334155" strokeWidth="2.2" />
          <line x1="130" y1="64" x2="280" y2="64" stroke="#475569" strokeWidth="3" />
          <circle cx="240" cy="64" r="9" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
          <line x1="249" y1="64" x2="322" y2="64" stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#th-arrow-rd)" />
          <text x="278" y="54" className="fill-red-600 text-[11px] font-bold"><SvgMathText>Φ_e^n = mω²h</SvgMathText></text>
          <line x1="240" y1="73" x2="240" y2="112" stroke="#065f46" strokeWidth="2.4" markerEnd="url(#th-arrow-em)" />
          <text x="248" y="106" className="fill-[#065f46] text-[11px] font-bold">mg</text>
          <text x="120" y="28" textAnchor="end" className="fill-slate-700 text-[11px] font-bold"><SvgMathText>ω_e</SvgMathText></text>
        </>
      );

    case 'inertia-bodies':
      return (
        <>
          <rect x="48" y="54" width="90" height="12" rx="3" fill="#e2e8f0" stroke="#334155" strokeWidth="1.6" />
          <line x1="93" y1="30" x2="93" y2="90" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4,2" />
          <text x="93" y="108" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Стержень: ml²/12</text>

          <circle cx="245" cy="60" r="28" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
          <circle cx="245" cy="60" r="3" fill="#dc2626" />
          <text x="245" y="108" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Диск: mR²/2</text>

          <circle cx="395" cy="60" r="28" fill="none" stroke="#b45309" strokeWidth="6" />
          <circle cx="395" cy="60" r="3" fill="#dc2626" />
          <text x="395" y="108" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">Кольцо: mR²</text>
        </>
      );

    case 'general-theorems':
      return (
        <>
          <rect x="40" y="28" width="128" height="66" rx="10" fill="#ecfdf5" stroke="#065f46" strokeWidth="1.6" />
          <text x="104" y="54" textAnchor="middle" className="fill-[#065f46] text-[12px] font-bold"><SvgMathText>Q = M·v_C</SvgMathText></text>
          <text x="104" y="76" textAnchor="middle" className="fill-slate-600 text-[10px]"><SvgMathText>ΔQ = ΣS_i^e</SvgMathText></text>

          <rect x="186" y="28" width="128" height="66" rx="10" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.6" />
          <text x="250" y="54" textAnchor="middle" className="fill-[#1d4ed8] text-[12px] font-bold"><SvgMathText>K_z = J_z·ω</SvgMathText></text>
          <text x="250" y="76" textAnchor="middle" className="fill-slate-600 text-[10px]"><SvgMathText>J_z·ε = ΣM_z^e</SvgMathText></text>

          <rect x="332" y="28" width="128" height="66" rx="10" fill="#fffbeb" stroke="#b45309" strokeWidth="1.6" />
          <text x="396" y="54" textAnchor="middle" className="fill-amber-700 text-[12px] font-bold"><SvgMathText>M·a_C = ΣP^e</SvgMathText></text>
          <text x="396" y="76" textAnchor="middle" className="fill-slate-600 text-[10px]">центр масс</text>
        </>
      );

    case 'work-energy':
      return (
        <>
          <circle cx="155" cy="64" r="32" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
          <line x1="155" y1="64" x2="215" y2="64" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#th-arrow-bl)" />
          <text x="220" y="68" className="fill-[#1d4ed8] text-[11px] font-bold"><SvgMathText>v_C</SvgMathText></text>
          <path d="M 140 42 A 24 24 0 0 1 174 44" fill="none" stroke="#dc2626" strokeWidth="2" markerEnd="url(#th-arrow-rd)" />
          <text x="155" y="26" textAnchor="middle" className="fill-red-600 text-[11px] font-bold">ω</text>
          <g className="text-[11px] fill-slate-700">
            <text x="275" y="48" className="font-bold fill-slate-900"><SvgMathText>T = ½mv_C² + ½J_Cω²</SvgMathText></text>
            <text x="275" y="72" className="fill-amber-800 font-semibold"><SvgMathText>T − T₀ = ΣA^e + ΣA^j</SvgMathText></text>
          </g>
        </>
      );

    case 'dalembert-lagrange':
      return (
        <>
          <ellipse cx="165" cy="64" rx="70" ry="34" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
          <circle cx="165" cy="64" r="4" fill="#0f172a" />
          <line x1="165" y1="64" x2="232" y2="48" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#th-arrow-bl)" />
          <text x="236" y="48" className="fill-[#1d4ed8] text-[11px] font-bold"><SvgMathText>a_C</SvgMathText></text>
          <line x1="165" y1="64" x2="96" y2="80" stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#th-arrow-rd)" />
          <text x="58" y="88" className="fill-red-600 text-[11px] font-bold"><SvgMathText>Φ = −ma_C</SvgMathText></text>
          <text x="290" y="54" className="fill-slate-900 text-[11px] font-bold"><SvgMathText>Σ(P^a + N + Φ) = 0</SvgMathText></text>
          <text x="290" y="74" className="fill-slate-700 text-[11px] font-semibold"><SvgMathText>Σ(δA^a + δA^Φ) = 0</SvgMathText></text>
        </>
      );
  }
}

export const TheorySvgDiagram: React.FC<TheorySvgDiagramProps> = ({ kind, caption }) => {
  const figureRef = useTidyLabels<HTMLElement>();

  return (
    <figure ref={figureRef} className="overflow-hidden rounded-xl border border-slate-200 bg-white break-inside-avoid">
      <svg
        viewBox="0 0 500 128"
        className="h-auto w-full bg-slate-50/40"
        role="img"
        aria-label={caption ?? 'Схема к главе теории'}
      >
        <Defs />
        {renderDiagram(kind)}
      </svg>
      {caption && (
        <figcaption className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-600">
          <MathText>{caption}</MathText>
        </figcaption>
      )}
    </figure>
  );
};
