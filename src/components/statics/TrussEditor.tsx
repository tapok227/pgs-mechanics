'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { RitterCut, SupportType, TrussMember, TrussNode } from '@/core/statics/trussAnalysis';
import { RangeField } from '@/components/ui/RangeField';
import { MathText } from '@/components/ui/MathText';

interface TrussEditorProps {
  nodes: TrussNode[];
  members: TrussMember[];
  cuts: RitterCut[];
  onChange: (next: { nodes?: TrussNode[]; members?: TrussMember[]; cuts?: RitterCut[] }) => void;
}

const SUPPORTS: Array<{ id: SupportType; label: string }> = [
  { id: 'none', label: 'Нет опоры' },
  { id: 'pin', label: 'Шарнирно-неподвижная' },
  { id: 'roller-y', label: 'Каток (реакция вертикальна)' },
  { id: 'roller-x', label: 'Каток (реакция горизонтальна)' },
];

/** Первая свободная буква, затем A1, B1, … */
function nextNodeName(nodes: TrussNode[]): string {
  const used = new Set(nodes.map((n) => n.id));
  for (let round = 0; ; round++) {
    for (let i = 0; i < 26; i++) {
      const name = String.fromCharCode(65 + i) + (round || '');
      if (!used.has(name)) return name;
    }
  }
}

const nextNumber = (ids: string[]) => {
  let n = 1;
  while (ids.includes(String(n))) n++;
  return String(n);
};

const selectClass = 'min-w-0 rounded border border-slate-200 bg-white px-1.5 py-1.5 font-semibold';
const addClass =
  'inline-flex items-center gap-1 rounded bg-[#065F46] px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-900 disabled:opacity-40';
const removeClass = 'shrink-0 rounded p-1.5 text-red-600 hover:bg-red-50';

export const TrussEditor: React.FC<TrussEditorProps> = ({ nodes, members, cuts, onChange }) => {
  const memberName = (m: TrussMember) => `${m.n1}${m.n2}`;

  const updateNode = (id: string, patch: Partial<TrussNode>) =>
    onChange({ nodes: nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });

  const addNode = () => {
    const name = nextNodeName(nodes);
    const x = nodes.length ? Math.max(...nodes.map((n) => n.x)) + 2 : 0;
    onChange({ nodes: [...nodes, { id: name, label: name, x, y: 0, support: 'none', fx: 0, fy: 0 }] });
  };

  const dropCutsWith = (removed: Set<string>) =>
    cuts.filter((c) => !c.memberIds.some((id) => removed.has(id)));

  const removeNode = (id: string) => {
    const gone = new Set(members.filter((m) => m.n1 === id || m.n2 === id).map((m) => m.id));
    onChange({
      nodes: nodes.filter((n) => n.id !== id),
      members: members.filter((m) => !gone.has(m.id)),
      cuts: dropCutsWith(gone),
    });
  };

  const addMember = () => {
    // первая пара узлов, которая еще не соединена
    const linked = new Set(members.map((m) => [m.n1, m.n2].sort().join('|')));
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (!linked.has([nodes[i].id, nodes[j].id].sort().join('|'))) {
          onChange({
            members: [...members, { id: nextNumber(members.map((m) => m.id)), n1: nodes[i].id, n2: nodes[j].id }],
          });
          return;
        }
      }
    }
  };

  const addCut = () => {
    const [a, b, c] = members;
    onChange({
      cuts: [
        ...cuts,
        {
          id: `cut-${Date.now()}`,
          label: `Сечение ${cuts.length + 1}`,
          memberIds: [a.id, b.id, c.id],
          targetMemberId: a.id,
          side: 'left',
        },
      ],
    });
  };

  const updateCut = (id: string, patch: Partial<RitterCut>) =>
    onChange({ cuts: cuts.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  return (
    <div className="space-y-4 text-xs print:hidden">
      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs md:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Узлы: координаты (м), опоры и силы (кН)</h3>
          <button type="button" onClick={addNode} className={addClass}>
            <Plus className="h-3.5 w-3.5" /> Узел
          </button>
        </div>
        <p className="mb-3 text-[11px] text-slate-500">
          <MathText>F_x положительна вправо, F_y — вверх.</MathText>
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {nodes.map((n) => (
            <div key={n.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center gap-2">
                <span className="w-8 shrink-0 font-bold text-slate-800">{n.label}</span>
                <select
                  value={n.support}
                  aria-label={`Опора в узле ${n.label}`}
                  onChange={(e) => updateNode(n.id, { support: e.target.value as SupportType })}
                  className={`${selectClass} flex-1`}
                >
                  {SUPPORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => removeNode(n.id)} aria-label={`Удалить узел ${n.label}`} className={removeClass}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <RangeField label="x" value={n.x} min={-1000} max={1000} step={0.5} onValue={(x) => updateNode(n.id, { x })} />
                <RangeField label="y" value={n.y} min={-1000} max={1000} step={0.5} onValue={(y) => updateNode(n.id, { y })} />
                <RangeField label="F_x" value={n.fx} min={-100000} max={100000} step={1} onValue={(fx) => updateNode(n.id, { fx })} />
                <RangeField label="F_y" value={n.fy} min={-100000} max={100000} step={1} onValue={(fy) => updateNode(n.id, { fy })} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs md:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Стержни</h3>
          <button
            type="button"
            onClick={addMember}
            disabled={members.length >= (nodes.length * (nodes.length - 1)) / 2}
            className={addClass}
          >
            <Plus className="h-3.5 w-3.5" /> Стержень
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1.5">
              {(['n1', 'n2'] as const).map((end) => (
                <select
                  key={end}
                  value={m[end]}
                  aria-label={`${end === 'n1' ? 'Начало' : 'Конец'} стержня ${memberName(m)}`}
                  onChange={(e) =>
                    onChange({ members: members.map((x) => (x.id === m.id ? { ...x, [end]: e.target.value } : x)) })
                  }
                  className={`${selectClass} flex-1`}
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange({ members: members.filter((x) => x.id !== m.id), cuts: dropCutsWith(new Set([m.id])) })
                }
                aria-label={`Удалить стержень ${memberName(m)}`}
                className={removeClass}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs md:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Сечения Риттера</h3>
          <button type="button" onClick={addCut} disabled={members.length < 3} className={addClass}>
            <Plus className="h-3.5 w-3.5" /> Сечение
          </button>
        </div>
        <p className="mb-3 text-[11px] text-slate-500">
          Выберите три стержня, которые разрезает сечение, и тот из них, усилие в котором нужно найти.
        </p>
        <div className="space-y-2">
          {cuts.map((cut) => (
            <div key={cut.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <span className="w-full font-semibold text-slate-700 md:w-52">{cut.label}</span>
              {[0, 1, 2].map((slot) => (
                <select
                  key={slot}
                  value={cut.memberIds[slot]}
                  aria-label={`${cut.label}: стержень ${slot + 1}`}
                  onChange={(e) => {
                    const memberIds = [...cut.memberIds] as RitterCut['memberIds'];
                    const wasTarget = memberIds[slot] === cut.targetMemberId;
                    memberIds[slot] = e.target.value;
                    updateCut(cut.id, {
                      memberIds,
                      targetMemberId: wasTarget ? e.target.value : cut.targetMemberId,
                      label: `Сечение (${memberIds
                        .map((id) => members.find((m) => m.id === id))
                        .map((m) => (m ? memberName(m) : '?'))
                        .join(', ')})`,
                    });
                  }}
                  className={selectClass}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {memberName(m)}
                    </option>
                  ))}
                </select>
              ))}
              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-500">ищем</span>
                <select
                  value={cut.targetMemberId}
                  onChange={(e) => updateCut(cut.id, { targetMemberId: e.target.value })}
                  className={selectClass}
                >
                  {cut.memberIds.map((id, i) => {
                    const m = members.find((x) => x.id === id);
                    return (
                      <option key={`${id}-${i}`} value={id}>
                        {m ? memberName(m) : id}
                      </option>
                    );
                  })}
                </select>
              </label>
              <select
                value={cut.side}
                aria-label={`${cut.label}: отсеченная часть`}
                onChange={(e) => updateCut(cut.id, { side: e.target.value as RitterCut['side'] })}
                className={selectClass}
              >
                <option value="left">левая часть</option>
                <option value="right">правая часть</option>
              </select>
              <button
                type="button"
                onClick={() => onChange({ cuts: cuts.filter((c) => c.id !== cut.id) })}
                aria-label={`Удалить ${cut.label}`}
                className={removeClass}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {cuts.length === 0 && <p className="text-slate-500">Сечения не заданы.</p>}
        </div>
      </section>
    </div>
  );
};
