import { fmtNum, roundClean, solve3x3, solveLinearSystem } from '@/core/math';

export type SupportType = 'none' | 'pin' | 'roller-y' | 'roller-x';

export interface TrussNode {
  id: string;
  label: string;
  x: number;
  y: number;
  support: SupportType;
  fx: number;
  fy: number;
}

export interface TrussMember {
  id: string;
  n1: string;
  n2: string;
}

export interface RitterCut {
  id: string;
  label: string;
  memberIds: [string, string, string];
  targetMemberId: string;
  side: 'left' | 'right';
}

export interface TrussPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  nodes: TrussNode[];
  members: TrussMember[];
  ritterCuts: RitterCut[];
}

export interface ZeroMemberInfo {
  memberId: string;
  lemma: 1 | 2 | 3;
  nodeLabel: string;
  explanation: string;
}

export interface JointStep {
  nodeId: string;
  nodeLabel: string;
  unknownMembers: string[];
  formulas: string[];
}

export interface RitterResult {
  cut: RitterCut;
  targetForce: number;
  methodLabel: string;
  pointLabel: string;
  formulas: string[];
  verifiedDiff: number;
}

export interface TrussAnalysisResult {
  ok: boolean;
  error?: string;
  m: number; // число узлов
  k: number; // число стержней
  r: number; // число опорных связей
  isStaticallyDeterminate: boolean;
  determinacyFormula: string;
  reactions: Record<string, { rx: number; ry: number }>;
  memberForces: Record<string, number>;
  zeroMembers: ZeroMemberInfo[];
  jointSteps: JointStep[];
  ritterResults: RitterResult[];
  /** Почему какое-то из заданных сечений не посчитано */
  ritterErrors: string[];
}

export const TRUSS_PRESETS: TrussPreset[] = [
  {
    id: 'triangular-roof',
    label: 'Треугольная стропильная',
    badge: '§7',
    description: 'Классическая 5-узловая ферма (7 стержней) с узловой нагрузкой и нулевым подвесом.',
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 0, support: 'pin', fx: 0, fy: 0 },
      { id: 'B', label: 'B', x: 6, y: 0, support: 'roller-y', fx: 0, fy: 0 },
      { id: 'C', label: 'C', x: 3, y: 0, support: 'none', fx: 0, fy: 0 },
      { id: 'D', label: 'D', x: 1.5, y: 2, support: 'none', fx: 0, fy: -12 },
      { id: 'E', label: 'E', x: 4.5, y: 2, support: 'none', fx: 0, fy: -12 },
    ],
    members: [
      { id: '1', n1: 'A', n2: 'C' },
      { id: '2', n1: 'C', n2: 'B' },
      { id: '3', n1: 'A', n2: 'D' },
      { id: '4', n1: 'D', n2: 'E' },
      { id: '5', n1: 'E', n2: 'B' },
      { id: '6', n1: 'C', n2: 'D' },
      { id: '7', n1: 'C', n2: 'E' },
    ],
    ritterCuts: [
      {
        id: 'cut-1',
        label: 'Сечение I–I (DE, CE, CB)',
        memberIds: ['4', '7', '2'],
        targetMemberId: '4',
        side: 'left',
      },
    ],
  },
  {
    id: 'parallel-chord',
    label: 'С параллельными поясами',
    badge: 'Риттер',
    description: 'Двухпанельная мостовая ферма (6 узлов, 9 стержней) — наглядный метод Риттера.',
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 0, support: 'pin', fx: 0, fy: 0 },
      { id: 'B', label: 'B', x: 4, y: 0, support: 'none', fx: 0, fy: -20 },
      { id: 'C', label: 'C', x: 8, y: 0, support: 'roller-y', fx: 0, fy: 0 },
      { id: 'D', label: 'D', x: 0, y: 3, support: 'none', fx: 0, fy: -10 },
      { id: 'E', label: 'E', x: 4, y: 3, support: 'none', fx: 0, fy: -10 },
      { id: 'F', label: 'F', x: 8, y: 3, support: 'none', fx: 0, fy: 0 },
    ],
    members: [
      { id: '1', n1: 'A', n2: 'B' },
      { id: '2', n1: 'B', n2: 'C' },
      { id: '3', n1: 'D', n2: 'E' },
      { id: '4', n1: 'E', n2: 'F' },
      { id: '5', n1: 'A', n2: 'D' },
      { id: '6', n1: 'B', n2: 'E' },
      { id: '7', n1: 'C', n2: 'F' },
      { id: '8', n1: 'D', n2: 'B' },
      { id: '9', n1: 'B', n2: 'F' },
    ],
    ritterCuts: [
      {
        id: 'cut-p1',
        label: 'Сечение I–I (DE, DB, AB)',
        memberIds: ['3', '8', '1'],
        targetMemberId: '3',
        side: 'left',
      },
      {
        id: 'cut-p2',
        label: 'Сечение I–I (раскос DB)',
        memberIds: ['3', '8', '1'],
        targetMemberId: '8',
        side: 'left',
      },
    ],
  },
  {
    id: 'cantilever-zero',
    label: 'Консольная с нулевыми стержнями',
    badge: 'Леммы 1–3',
    description: 'Пять узлов (7 стержней): демонстрация автоматического поиска нулевых стержней.',
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 3, support: 'pin', fx: 0, fy: 0 },
      { id: 'B', label: 'B', x: 0, y: 0, support: 'roller-x', fx: 0, fy: 0 },
      { id: 'C', label: 'C', x: 3, y: 3, support: 'none', fx: 0, fy: 0 },
      { id: 'D', label: 'D', x: 3, y: 0, support: 'none', fx: 0, fy: -15 },
      { id: 'E', label: 'E', x: 6, y: 0, support: 'none', fx: 0, fy: 0 },
    ],
    members: [
      { id: '1', n1: 'A', n2: 'C' },
      { id: '2', n1: 'B', n2: 'D' },
      { id: '3', n1: 'A', n2: 'D' },
      { id: '4', n1: 'C', n2: 'D' },
      { id: '5', n1: 'C', n2: 'E' },
      { id: '6', n1: 'D', n2: 'E' },
      { id: '7', n1: 'B', n2: 'A' },
    ],
    ritterCuts: [],
  },
  {
    id: 'three-panel',
    label: 'Трёхпанельная ферма',
    badge: '8 узлов',
    description: 'Устойчивая трёхпанельная ферма (8 узлов, 13 стержней) с двумя сечениями Риттера.',
    nodes: [
      { id: 'A', label: 'A', x: 0, y: 0, support: 'pin', fx: 0, fy: 0 },
      { id: 'B', label: 'B', x: 3, y: 0, support: 'none', fx: 0, fy: -15 },
      { id: 'C', label: 'C', x: 6, y: 0, support: 'none', fx: 0, fy: -15 },
      { id: 'D', label: 'D', x: 9, y: 0, support: 'roller-y', fx: 0, fy: 0 },
      { id: 'E', label: 'E', x: 0, y: 3, support: 'none', fx: 0, fy: 0 },
      { id: 'F', label: 'F', x: 3, y: 3, support: 'none', fx: 0, fy: -10 },
      { id: 'G', label: 'G', x: 6, y: 3, support: 'none', fx: 0, fy: -10 },
      { id: 'H', label: 'H', x: 9, y: 3, support: 'none', fx: 0, fy: 0 },
    ],
    members: [
      { id: '1', n1: 'A', n2: 'B' },
      { id: '2', n1: 'B', n2: 'C' },
      { id: '3', n1: 'C', n2: 'D' },
      { id: '4', n1: 'E', n2: 'F' },
      { id: '5', n1: 'F', n2: 'G' },
      { id: '6', n1: 'G', n2: 'H' },
      { id: '7', n1: 'A', n2: 'E' },
      { id: '8', n1: 'B', n2: 'F' },
      { id: '9', n1: 'C', n2: 'G' },
      { id: '10', n1: 'D', n2: 'H' },
      { id: '11', n1: 'A', n2: 'F' },
      { id: '12', n1: 'F', n2: 'C' },
      { id: '13', n1: 'C', n2: 'H' },
    ],
    ritterCuts: [
      {
        id: 'cut-3p-1',
        label: 'Сечение I–I (FG, FC, BC)',
        memberIds: ['5', '12', '2'],
        targetMemberId: '5',
        side: 'left',
      },
      {
        id: 'cut-3p-2',
        label: 'Сечение I–I (раскос FC)',
        memberIds: ['5', '12', '2'],
        targetMemberId: '12',
        side: 'left',
      },
    ],
  },
];

function unitDir(from: TrussNode, to: TrussNode): { ux: number; uy: number; len: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return { ux: 1, uy: 0, len: 0 };
  return { ux: dx / len, uy: dy / len, len };
}

function areCollinear(a: { ux: number; uy: number }, b: { ux: number; uy: number }): boolean {
  return Math.abs(a.ux * b.uy - a.uy * b.ux) < 1e-3;
}

function findZeroMembersByLemmas(
  nodes: TrussNode[],
  members: TrussMember[]
): ZeroMemberInfo[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const zeroMap = new Map<string, ZeroMemberInfo>();

  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard++;

    for (const node of nodes) {
      if (node.support !== 'none') continue;
      const activeMembers = members.filter(
        (m) => (m.n1 === node.id || m.n2 === node.id) && !zeroMap.has(m.id)
      );
      const hasLoad = Math.hypot(node.fx, node.fy) > 1e-6;

      // Лемма 1: в ненагруженном узле сходятся 2 неколлинеарных стержня => оба нулевые
      if (!hasLoad && activeMembers.length === 2) {
        const m1 = activeMembers[0];
        const m2 = activeMembers[1];
        const o1 = nodeMap.get(m1.n1 === node.id ? m1.n2 : m1.n1)!;
        const o2 = nodeMap.get(m2.n1 === node.id ? m2.n2 : m2.n1)!;
        const d1 = unitDir(node, o1);
        const d2 = unitDir(node, o2);
        if (!areCollinear(d1, d2)) {
          for (const mm of [m1, m2]) {
            zeroMap.set(mm.id, {
              memberId: mm.id,
              lemma: 1,
              nodeLabel: node.label,
              explanation: `Узел ${node.label} без нагрузки и опор с 2 неколлинеарными стержнями (Лемма 1).`,
            });
          }
          changed = true;
        }
      }

      // Лемма 2: в узле с 2 коллинеарными стержнями и 1 примыкающим без нагрузки (или сила вдоль коллинеарных)
      if (activeMembers.length === 3) {
        const dirs = activeMembers.map((m) => {
          const other = nodeMap.get(m.n1 === node.id ? m.n2 : m.n1)!;
          return { m, d: unitDir(node, other) };
        });
        const pairs: [number, number, number][] = [
          [0, 1, 2],
          [0, 2, 1],
          [1, 2, 0],
        ];
        for (const [i, j, k] of pairs) {
          if (areCollinear(dirs[i].d, dirs[j].d) && !areCollinear(dirs[i].d, dirs[k].d)) {
            // проекция внешней силы на нормаль к коллинеарной паре
            const nx = -dirs[i].d.uy;
            const ny = dirs[i].d.ux;
            const loadPerp = Math.abs(node.fx * nx + node.fy * ny);
            if (!hasLoad) {
              zeroMap.set(dirs[k].m.id, {
                memberId: dirs[k].m.id,
                lemma: 2,
                nodeLabel: node.label,
                explanation: `В ненагруженном узле ${node.label} два стержня на одной прямой — третий нулевой (Лемма 2).`,
              });
              changed = true;
            } else if (loadPerp < 1e-5) {
              zeroMap.set(dirs[k].m.id, {
                memberId: dirs[k].m.id,
                lemma: 3,
                nodeLabel: node.label,
                explanation: `В узле ${node.label} сила направлена вдоль коллинеарных стержней — примыкающий стержень нулевой (Лемма 3).`,
              });
              changed = true;
            }
          }
        }
      }
    }
  }

  return Array.from(zeroMap.values());
}

/** Ошибки геометрии, при которых расчет не имеет смысла */
function findGeometryError(nodes: TrussNode[], members: TrussMember[]): string | null {
  if (nodes.length < 3 || members.length === 0) return 'Задайте не менее трех узлов и соединяющие их стержни.';
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 1e-6) {
        return `Узлы ${nodes[i].label} и ${nodes[j].label} находятся в одной точке.`;
      }
    }
  }
  const ids = new Set(nodes.map((n) => n.id));
  const pairs = new Set<string>();
  for (const m of members) {
    if (!ids.has(m.n1) || !ids.has(m.n2)) return 'Есть стержень с удаленным узлом.';
    if (m.n1 === m.n2) return `Стержень ${m.n1}${m.n2} соединяет узел сам с собой.`;
    const key = [m.n1, m.n2].sort().join('|');
    if (pairs.has(key)) return `Стержень ${m.n1}${m.n2} задан дважды.`;
    pairs.add(key);
  }
  const lonely = nodes.find((n) => !members.some((m) => m.n1 === n.id || m.n2 === n.id));
  if (lonely) return `К узлу ${lonely.label} не присоединен ни один стержень.`;
  return null;
}

/** Узлы, достижимые из start по стержням, не попавшим в сечение */
function reachableNodes(start: string, members: TrussMember[], cut: Set<string>): Set<string> {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const current = queue.pop()!;
    for (const m of members) {
      if (cut.has(m.id) || (m.n1 !== current && m.n2 !== current)) continue;
      const next = m.n1 === current ? m.n2 : m.n1;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

export function solveTruss(
  nodes: TrussNode[],
  members: TrussMember[],
  ritterCuts: RitterCut[] = []
): TrussAnalysisResult {
  const m = nodes.length;
  const k = members.length;

  const reactionUnknowns: { nodeId: string; dir: 'x' | 'y' }[] = [];
  for (const n of nodes) {
    if (n.support === 'pin') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'x' }, { nodeId: n.id, dir: 'y' });
    } else if (n.support === 'roller-y') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'y' });
    } else if (n.support === 'roller-x') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'x' });
    }
  }
  const r = reactionUnknowns.length;
  const isStaticallyDeterminate = k === 2 * m - 3 && k + r === 2 * m;
  const determinacyFormula = `k = 2m - 3 \\implies ${k} ${k === 2 * m - 3 ? '=' : '\\neq'} 2\\cdot${m} - 3 = ${2 * m - 3}, \\quad r = ${r}`;

  const geometryError = findGeometryError(nodes, members);
  const zeroMembers = geometryError ? [] : findZeroMembersByLemmas(nodes, members);
  const fail = (
    error: string,
    reactions: Record<string, { rx: number; ry: number }> = {}
  ): TrussAnalysisResult => ({
    ok: false,
    error,
    m,
    k,
    r,
    isStaticallyDeterminate: false,
    determinacyFormula,
    reactions,
    memberForces: {},
    zeroMembers,
    jointSteps: [],
    ritterResults: [],
    ritterErrors: [],
  });

  if (geometryError) return fail(geometryError);

  if (r !== 3 || k + r !== 2 * m) {
    return fail(
      `Система не является статически определимой (m=${m}, k=${k}, r=${r}). Требуется r=3 и k+r=2m.`
    );
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // 1. Глобальные реакции опор (3×3)
  const A3: [[number, number, number], [number, number, number], [number, number, number]] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const ref = nodes[0];
  reactionUnknowns.forEach((ru, col) => {
    const n = nodeMap.get(ru.nodeId)!;
    if (ru.dir === 'x') {
      A3[0][col] = 1;
      A3[2][col] = -(n.y - ref.y);
    } else {
      A3[1][col] = 1;
      A3[2][col] = n.x - ref.x;
    }
  });
  const sumFx = nodes.reduce((s, n) => s + n.fx, 0);
  const sumFy = nodes.reduce((s, n) => s + n.fy, 0);
  const sumM = nodes.reduce((s, n) => s + (n.x - ref.x) * n.fy - (n.y - ref.y) * n.fx, 0);

  const reactRes = solve3x3(A3, [-sumFx, -sumFy, -sumM]);
  const reactions: Record<string, { rx: number; ry: number }> = {};
  nodes.forEach((n) => {
    reactions[n.id] = { rx: 0, ry: 0 };
  });

  if (!reactRes.ok) {
    return fail('Опорные реакции образуют вырожденную систему — проверьте опоры.', reactions);
  }

  reactionUnknowns.forEach((ru, idx) => {
    const val = roundClean(reactRes.x[idx], 4);
    if (ru.dir === 'x') reactions[ru.nodeId].rx = val;
    else reactions[ru.nodeId].ry = val;
  });

  // 2. Полная система уравнений равновесия узлов 2m × (k + r)
  const nEq = 2 * m;
  const A: number[][] = Array.from({ length: nEq }, () => new Array(nEq).fill(0));
  const b: number[] = new Array(nEq).fill(0);

  nodes.forEach((n, i) => {
    const rowX = 2 * i;
    const rowY = 2 * i + 1;
    b[rowX] = -n.fx;
    b[rowY] = -n.fy;

    members.forEach((mem, j) => {
      if (mem.n1 === n.id || mem.n2 === n.id) {
        const other = nodeMap.get(mem.n1 === n.id ? mem.n2 : mem.n1)!;
        const { ux, uy } = unitDir(n, other);
        // Растяжение (+) тянет узел к противоположному концу
        A[rowX][j] = ux;
        A[rowY][j] = uy;
      }
    });

    reactionUnknowns.forEach((ru, idx) => {
      if (ru.nodeId === n.id) {
        const col = k + idx;
        if (ru.dir === 'x') A[rowX][col] = 1;
        else A[rowY][col] = 1;
      }
    });
  });

  const sysRes = solveLinearSystem(A, b);
  if (!sysRes.ok) {
    return fail(sysRes.error || 'Ферма геометрически изменяема.', reactions);
  }

  const memberForces: Record<string, number> = {};
  members.forEach((mem, j) => {
    memberForces[mem.id] = roundClean(sysRes.x[j], 3);
  });

  // 3. Автовосстановление последовательности обхода узлов (по ≤2 неизвестных)
  const solvedMembers = new Set<string>();
  const visitedNodes = new Set<string>();
  const jointSteps: JointStep[] = [];
  for (let pass = 0; pass < m; pass++) {
    const candidate = nodes.find((n) => {
      if (visitedNodes.has(n.id)) return false;
      const unk = members.filter(
        (mem) => (mem.n1 === n.id || mem.n2 === n.id) && !solvedMembers.has(mem.id)
      );
      return unk.length > 0 && unk.length <= 2;
    });
    if (!candidate) break;
    visitedNodes.add(candidate.id);
    const unk = members.filter(
      (mem) => (mem.n1 === candidate.id || mem.n2 === candidate.id) && !solvedMembers.has(mem.id)
    );
    const formulas = unk.map((mem) => {
      const f = memberForces[mem.id];
      const stateText =
        Math.abs(f) < 1e-3 ? '\\text{нулевой}' : f > 0 ? '\\text{раст.}' : '\\text{сж.}';
      return `S_{${mem.n1}${mem.n2}} = ${fmtNum(f, 3)}\\;\\text{кН}\\;(${stateText})`;
    });
    unk.forEach((mem) => solvedMembers.add(mem.id));
    jointSteps.push({
      nodeId: candidate.id,
      nodeLabel: candidate.label,
      unknownMembers: unk.map((u) => `${u.n1}${u.n2}`),
      formulas,
    });
  }

  // 4. Расчёт сечений Риттера (если заданы в пресете)
  const ritterResults: RitterResult[] = [];
  const ritterErrors: string[] = [];
  for (const cut of ritterCuts) {
    const target = members.find((mm) => mm.id === cut.targetMemberId);
    const others = cut.memberIds
      .filter((id) => id !== cut.targetMemberId)
      .map((id) => members.find((mm) => mm.id === id))
      .filter(Boolean) as TrussMember[];
    if (!target || others.length !== 2 || new Set(cut.memberIds).size !== 3) {
      ritterErrors.push(`${cut.label}: выберите три разных стержня.`);
      continue;
    }

    const tN1 = nodeMap.get(target.n1)!;
    const tN2 = nodeMap.get(target.n2)!;

    // Сечение должно делить ферму ровно на две части и пересекать все три стержня
    const cutSet = new Set<string>(cut.memberIds);
    const partA = reachableNodes(target.n1, members, cutSet);
    const partB = reachableNodes(target.n2, members, cutSet);
    const splits =
      !partA.has(target.n2) &&
      partA.size + partB.size === nodes.length &&
      [target, ...others].every((mm) => partA.has(mm.n1) !== partA.has(mm.n2));
    if (!splits) {
      ritterErrors.push(`${cut.label}: эти три стержня не делят ферму на две части.`);
      continue;
    }
    const meanX = (ids: Set<string>) =>
      [...ids].reduce((acc, id) => acc + nodeMap.get(id)!.x, 0) / ids.size;
    const [leftPart, rightPart] = meanX(partA) <= meanX(partB) ? [partA, partB] : [partB, partA];
    const sidePart = cut.side === 'left' ? leftPart : rightPart;
    const sideNodes = nodes.filter((n) => sidePart.has(n.id));

    // Находим точку пересечения двух других стержней
    const mA = others[0];
    const mB = others[1];
    const a1 = nodeMap.get(mA.n1)!;
    const a2 = nodeMap.get(mA.n2)!;
    const b1 = nodeMap.get(mB.n1)!;
    const b2 = nodeMap.get(mB.n2)!;

    const dAx = a2.x - a1.x;
    const dAy = a2.y - a1.y;
    const dBx = b2.x - b1.x;
    const dBy = b2.y - b1.y;
    const det = dAx * (-dBy) - dAy * (-dBx);

    const sideSet = new Set(sideNodes.map((n) => n.id));
    const targetFrom = sideSet.has(target.n1) ? tN1 : tN2;
    const targetTo = sideSet.has(target.n1) ? tN2 : tN1;
    const { ux: tux, uy: tuy } = unitDir(targetFrom, targetTo);

    if (Math.abs(det) > 1e-6) {
      // Пересечение есть → классическая точка Риттера ΣM_R = 0
      const rhsX = b1.x - a1.x;
      const rhsY = b1.y - a1.y;
      const t = (rhsX * (-dBy) - rhsY * (-dBx)) / det;
      const rxP = a1.x + t * dAx;
      const ryP = a1.y + t * dAy;

      let mExt = 0;
      for (const n of sideNodes) {
        const fx = n.fx + reactions[n.id].rx;
        const fy = n.fy + reactions[n.id].ry;
        mExt += (n.x - rxP) * fy - (n.y - ryP) * fx;
      }
      const coeffS = (targetFrom.x - rxP) * tuy - (targetFrom.y - ryP) * tux;
      if (Math.abs(coeffS) <= 1e-6) {
        ritterErrors.push(`${cut.label}: все три стержня пересекаются в одной точке, метод моментов неприменим.`);
      } else {
        const sVal = roundClean(-mExt / coeffS, 3);
        const diff = roundClean(Math.abs(sVal - memberForces[target.id]), 4);
        const matchNode = nodes.find((n) => Math.hypot(n.x - rxP, n.y - ryP) < 1e-3);
        const pLabel = matchNode ? matchNode.label : `R(${fmtNum(rxP, 2)}; ${fmtNum(ryP, 2)})`;
        ritterResults.push({
          cut,
          targetForce: sVal,
          methodLabel: `Момент относительно точки Риттера ${pLabel}`,
          pointLabel: pLabel,
          formulas: [
            `\\sum M_{${pLabel}}^{\\text{${cut.side === 'left' ? 'лев' : 'прав'}}} = 0`,
            `M_{\\text{внеш}} = ${fmtNum(mExt, 3)}\\;\\text{кН}\\cdot\\text{м}, \\quad S_{${target.n1}${target.n2}} = ${fmtNum(sVal, 3)}\\;\\text{кН}`,
          ],
          verifiedDiff: diff,
        });
      }
    } else {
      // Два пояса параллельны → проекция на ось, перпендикулярную им (ΣY = 0 для горизонтальных поясов)
      const lenA = Math.hypot(dAx, dAy);
      const nx = -dAy / lenA;
      const ny = dAx / lenA;
      let fExt = 0;
      for (const n of sideNodes) {
        const fx = n.fx + reactions[n.id].rx;
        const fy = n.fy + reactions[n.id].ry;
        fExt += fx * nx + fy * ny;
      }
      const coeffS = tux * nx + tuy * ny;
      if (Math.abs(coeffS) <= 1e-6) {
        ritterErrors.push(`${cut.label}: все три стержня параллельны, метод проекций неприменим.`);
      } else {
        const sVal = roundClean(-fExt / coeffS, 3);
        const diff = roundClean(Math.abs(sVal - memberForces[target.id]), 4);
        ritterResults.push({
          cut,
          targetForce: sVal,
          methodLabel: 'Проекция на нормаль к параллельным поясам (ΣY = 0)',
          pointLabel: 'Y',
          formulas: [
            `\\sum Y^{\\text{${cut.side === 'left' ? 'лев' : 'прав'}}} = 0`,
            `Q_{\\text{отсеч}} = ${fmtNum(fExt, 3)}\\;\\text{кН} \\implies S_{${target.n1}${target.n2}} = ${fmtNum(sVal, 3)}\\;\\text{кН}`,
          ],
          verifiedDiff: diff,
        });
      }
    }
  }

  return {
    ok: true,
    m,
    k,
    r,
    isStaticallyDeterminate,
    determinacyFormula,
    reactions,
    memberForces,
    zeroMembers,
    jointSteps,
    ritterResults,
    ritterErrors,
  };
}
