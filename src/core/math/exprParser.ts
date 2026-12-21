import { roundClean } from './vec3';

export type FuncName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'cot'
  | 'sqrt'
  | 'abs'
  | 'exp'
  | 'ln'
  | 'log'
  | 'asin'
  | 'acos'
  | 'atan';

export type ExprNode =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'const'; name: 'pi' | 'e' }
  | { type: 'neg'; arg: ExprNode }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { type: 'fn'; name: FuncName; arg: ExprNode };

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNC_ALIASES: Record<string, FuncName> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  tg: 'tan',
  cot: 'cot',
  ctg: 'cot',
  sqrt: 'sqrt',
  abs: 'abs',
  exp: 'exp',
  ln: 'ln',
  log: 'log',
  asin: 'asin',
  arcsin: 'asin',
  acos: 'acos',
  arccos: 'acos',
  atan: 'atan',
  arctg: 'atan',
  arctan: 'atan',
};

const KNOWN_CONSTS = new Set(['pi', 'π', 'e']);

function isIdentStart(ch: string): boolean {
  return /[a-zA-Zπ]/.test(ch);
}

function isIdentPart(ch: string): boolean {
  return /[a-zA-Z0-9_π]/.test(ch);
}

function tokenize(raw: string): Token[] {
  // Нормализация десятичной запятой и типографских знаков
  const src = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/[−–—]/g, '-')
    .replace(/[·×]/g, '*')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  if (!src) {
    throw new Error('Пустое выражение.');
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < src.length && /[0-9]/.test(src[i + 1]))) {
      const start = i;
      let hasDot = false;
      while (i < src.length) {
        const c = src[i];
        if (c === '.') {
          if (hasDot) break;
          hasDot = true;
          i++;
        } else if (/[0-9]/.test(c)) {
          i++;
        } else {
          break;
        }
      }
      // Научная нотация (например 1.5e-3)
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        const next = src[i + 1];
        if (next && (/[0-9]/.test(next) || ((next === '+' || next === '-') && /[0-9]/.test(src[i + 2] ?? '')))) {
          i++;
          if (src[i] === '+' || src[i] === '-') i++;
          while (i < src.length && /[0-9]/.test(src[i])) i++;
        }
      }
      const value = Number(src.slice(start, i));
      if (!Number.isFinite(value)) {
        throw new Error(`Некорректное число: «${src.slice(start, i)}».`);
      }
      tokens.push({ type: 'num', value });
      continue;
    }

    if (isIdentStart(ch)) {
      const start = i;
      i++;
      while (i < src.length && isIdentPart(src[i])) i++;
      const name = src.slice(start, i);
      tokens.push({ type: 'ident', name });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    throw new Error(`Неизвестный символ: «${ch}».`);
  }

  // Вставка неявного умножения: 4t -> 4*t, 2sin(t) -> 2*sin(t), 2(t+1) -> 2*(t+1), (t+1)(t-1) -> (t+1)*(t-1)
  const out: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    if (out.length > 0) {
      const prev = out[out.length - 1];
      const prevEndsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !(prev.name.toLowerCase() in FUNC_ALIASES));
      const curStartsValue =
        cur.type === 'ident' || cur.type === 'lparen' || cur.type === 'num';

      if (prevEndsValue && curStartsValue) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }

  return out;
}

export function parseExpr(src: string): ExprNode {
  const tokens = tokenize(src);
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(): ExprNode {
    let node = parseTerm();
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseTerm();
        node = { type: 'bin', op: tok.value, left: node, right };
      } else {
        break;
      }
    }
    return node;
  }

  function parseTerm(): ExprNode {
    let node = parseUnary();
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parseUnary();
        node = { type: 'bin', op: tok.value, left: node, right };
      } else {
        break;
      }
    }
    return node;
  }

  function parseUnary(): ExprNode {
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '+') {
      consume();
      return parseUnary();
    }
    if (tok && tok.type === 'op' && tok.value === '-') {
      consume();
      return { type: 'neg', arg: parseUnary() };
    }
    return parsePower();
  }

  function parsePower(): ExprNode {
    const base = parsePrimary();
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      consume();
      // Правоассоциативное возведение в степень; допускает унарный минус в показателе: e^-2t
      const exponent = parseUnary();
      return { type: 'bin', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): ExprNode {
    const tok = peek();
    if (!tok) {
      throw new Error('Неожиданный конец выражения.');
    }

    if (tok.type === 'num') {
      consume();
      return { type: 'num', value: tok.value };
    }

    if (tok.type === 'lparen') {
      consume();
      const expr = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== 'rparen') {
        throw new Error('Не хватает закрывающей скобки «)».');
      }
      consume();
      return expr;
    }

    if (tok.type === 'ident') {
      consume();
      const lower = tok.name.toLowerCase();
      if (lower in FUNC_ALIASES) {
        const fnName = FUNC_ALIASES[lower];
        const next = peek();
        if (!next || next.type !== 'lparen') {
          throw new Error(`Ожидались скобки после функции «${tok.name}».`);
        }
        consume();
        const arg = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== 'rparen') {
          throw new Error(`Не хватает закрывающей скобки после аргумента «${tok.name}».`);
        }
        consume();
        return { type: 'fn', name: fnName, arg };
      }

      if (KNOWN_CONSTS.has(lower)) {
        return { type: 'const', name: lower === 'π' || lower === 'pi' ? 'pi' : 'e' };
      }

      return { type: 'var', name: tok.name };
    }

    throw new Error('Некорректный синтаксис выражения.');
  }

  const ast = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Лишние символы в конце выражения.');
  }
  return ast;
}

export function evalExpr(node: ExprNode, scope: Record<string, number> = {}): number {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'const':
      return node.name === 'pi' ? Math.PI : Math.E;
    case 'var': {
      if (!(node.name in scope)) {
        throw new Error(`Не задана переменная «${node.name}».`);
      }
      return scope[node.name];
    }
    case 'neg':
      return -evalExpr(node.arg, scope);
    case 'bin': {
      const l = evalExpr(node.left, scope);
      const r = evalExpr(node.right, scope);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return l / r;
        case '^':
          return Math.pow(l, r);
      }
    }
    case 'fn': {
      const x = evalExpr(node.arg, scope);
      switch (node.name) {
        case 'sin':
          return Math.sin(x);
        case 'cos':
          return Math.cos(x);
        case 'tan':
          return Math.tan(x);
        case 'cot':
          return 1 / Math.tan(x);
        case 'sqrt':
          return Math.sqrt(x);
        case 'abs':
          return Math.abs(x);
        case 'exp':
          return Math.exp(x);
        case 'ln':
          return Math.log(x);
        case 'log':
          return Math.log10(x);
        case 'asin':
          return Math.asin(x);
        case 'acos':
          return Math.acos(x);
        case 'atan':
          return Math.atan(x);
      }
    }
  }
}

const isNum = (n: ExprNode, val?: number): boolean =>
  n.type === 'num' && (val === undefined || Math.abs(n.value - val) < 1e-12);

const numNode = (value: number): ExprNode => ({ type: 'num', value: roundClean(value, 6) });

export function simplifyExpr(node: ExprNode): ExprNode {
  switch (node.type) {
    case 'num':
      return { type: 'num', value: roundClean(node.value, 6) };
    case 'var':
    case 'const':
      return node;
    case 'neg': {
      const arg = simplifyExpr(node.arg);
      if (arg.type === 'num') return numNode(-arg.value);
      if (arg.type === 'neg') return arg.arg;
      return { type: 'neg', arg };
    }
    case 'fn': {
      const arg = simplifyExpr(node.arg);
      if (node.name === 'ln' && arg.type === 'const' && arg.name === 'e') {
        return numNode(1);
      }
      if (isNum(arg)) {
        const v = evalExpr({ type: 'fn', name: node.name, arg }, {});
        if (Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-10) {
          return numNode(Math.round(v));
        }
      }
      return { type: 'fn', name: node.name, arg };
    }
    case 'bin': {
      const l = simplifyExpr(node.left);
      const r = simplifyExpr(node.right);

      if (isNum(l) && isNum(r)) {
        const v = evalExpr({ type: 'bin', op: node.op, left: l, right: r }, {});
        if (Number.isFinite(v)) return numNode(v);
      }

      if (node.op === '+') {
        if (isNum(l, 0)) return r;
        if (isNum(r, 0)) return l;
        if (r.type === 'neg') return simplifyExpr({ type: 'bin', op: '-', left: l, right: r.arg });
      }

      if (node.op === '-') {
        if (isNum(r, 0)) return l;
        if (isNum(l, 0)) return simplifyExpr({ type: 'neg', arg: r });
        if (r.type === 'neg') return simplifyExpr({ type: 'bin', op: '+', left: l, right: r.arg });
      }

      if (node.op === '*') {
        if (isNum(l, 0) || isNum(r, 0)) return numNode(0);
        if (isNum(l, 1)) return r;
        if (isNum(r, 1)) return l;
        if (isNum(l, -1)) return simplifyExpr({ type: 'neg', arg: r });
        if (isNum(r, -1)) return simplifyExpr({ type: 'neg', arg: l });
        // Выносим унарный минус наружу
        if (l.type === 'neg') {
          return simplifyExpr({ type: 'neg', arg: { type: 'bin', op: '*', left: l.arg, right: r } });
        }
        if (r.type === 'neg') {
          return simplifyExpr({ type: 'neg', arg: { type: 'bin', op: '*', left: l, right: r.arg } });
        }
        // Числовой множитель ставим слева
        if (r.type === 'num' && l.type !== 'num') {
          return simplifyExpr({ type: 'bin', op: '*', left: r, right: l });
        }
        // Свёртка num * (num2 / u) -> (num * num2) / u
        if (l.type === 'num' && r.type === 'bin' && r.op === '/' && r.left.type === 'num') {
          return simplifyExpr({
            type: 'bin',
            op: '/',
            left: numNode(l.value * r.left.value),
            right: r.right,
          });
        }
        // Свёртка числовых коэффициентов: (a * u) * b -> (a*b) * u
        if (l.type === 'num' && r.type === 'bin' && r.op === '*' && r.left.type === 'num') {
          return simplifyExpr({
            type: 'bin',
            op: '*',
            left: numNode(l.value * r.left.value),
            right: r.right,
          });
        }
        if (r.type === 'num' && l.type === 'bin' && l.op === '*' && l.left.type === 'num') {
          return simplifyExpr({
            type: 'bin',
            op: '*',
            left: numNode(r.value * l.left.value),
            right: l.right,
          });
        }
      }

      if (node.op === '/') {
        if (isNum(l, 0)) return numNode(0);
        if (isNum(r, 1)) return l;
        if (isNum(r, -1)) return simplifyExpr({ type: 'neg', arg: l });
      }

      if (node.op === '^') {
        if (isNum(r, 0)) return numNode(1);
        if (isNum(r, 1)) return l;
        if (isNum(l, 0)) return numNode(0);
        if (isNum(l, 1)) return numNode(1);
      }

      return { type: 'bin', op: node.op, left: l, right: r };
    }
  }
}

/** Точное символьное дифференцирование + упрощение */
export function diffExpr(node: ExprNode, variable = 't'): ExprNode {
  const d = (n: ExprNode): ExprNode => diffRaw(n, variable);

  function diffRaw(n: ExprNode, v: string): ExprNode {
    switch (n.type) {
      case 'num':
      case 'const':
        return numNode(0);
      case 'var':
        return numNode(n.name === v ? 1 : 0);
      case 'neg':
        return { type: 'neg', arg: d(n.arg) };
      case 'bin': {
        const u = n.left;
        const w = n.right;
        switch (n.op) {
          case '+':
            return { type: 'bin', op: '+', left: d(u), right: d(w) };
          case '-':
            return { type: 'bin', op: '-', left: d(u), right: d(w) };
          case '*':
            return {
              type: 'bin',
              op: '+',
              left: { type: 'bin', op: '*', left: d(u), right: w },
              right: { type: 'bin', op: '*', left: u, right: d(w) },
            };
          case '/':
            if (w.type === 'num' || w.type === 'const') {
              return { type: 'bin', op: '/', left: d(u), right: w };
            }
            return {
              type: 'bin',
              op: '/',
              left: {
                type: 'bin',
                op: '-',
                left: { type: 'bin', op: '*', left: d(u), right: w },
                right: { type: 'bin', op: '*', left: u, right: d(w) },
              },
              right: { type: 'bin', op: '^', left: w, right: numNode(2) },
            };
          case '^': {
            // Частный случай: u^c
            if (w.type === 'num') {
              return {
                type: 'bin',
                op: '*',
                left: {
                  type: 'bin',
                  op: '*',
                  left: w,
                  right: { type: 'bin', op: '^', left: u, right: numNode(w.value - 1) },
                },
                right: d(u),
              };
            }
            // Общий случай: u^w = u^w * (w'*ln(u) + w*u'/u)
            return {
              type: 'bin',
              op: '*',
              left: n,
              right: {
                type: 'bin',
                op: '+',
                left: { type: 'bin', op: '*', left: d(w), right: { type: 'fn', name: 'ln', arg: u } },
                right: { type: 'bin', op: '*', left: w, right: { type: 'bin', op: '/', left: d(u), right: u } },
              },
            };
          }
        }
      }
      case 'fn': {
        const u = n.arg;
        const du = d(u);
        let outer: ExprNode;
        switch (n.name) {
          case 'sin':
            outer = { type: 'fn', name: 'cos', arg: u };
            break;
          case 'cos':
            outer = { type: 'neg', arg: { type: 'fn', name: 'sin', arg: u } };
            break;
          case 'tan':
            outer = {
              type: 'bin',
              op: '/',
              left: numNode(1),
              right: { type: 'bin', op: '^', left: { type: 'fn', name: 'cos', arg: u }, right: numNode(2) },
            };
            break;
          case 'cot':
            outer = {
              type: 'neg',
              arg: {
                type: 'bin',
                op: '/',
                left: numNode(1),
                right: { type: 'bin', op: '^', left: { type: 'fn', name: 'sin', arg: u }, right: numNode(2) },
              },
            };
            break;
          case 'sqrt':
            outer = {
              type: 'bin',
              op: '/',
              left: numNode(1),
              right: { type: 'bin', op: '*', left: numNode(2), right: { type: 'fn', name: 'sqrt', arg: u } },
            };
            break;
          case 'exp':
            outer = { type: 'fn', name: 'exp', arg: u };
            break;
          case 'ln':
            outer = { type: 'bin', op: '/', left: numNode(1), right: u };
            break;
          case 'log':
            outer = {
              type: 'bin',
              op: '/',
              left: numNode(1),
              right: { type: 'bin', op: '*', left: u, right: { type: 'fn', name: 'ln', arg: numNode(10) } },
            };
            break;
          case 'abs':
            outer = { type: 'bin', op: '/', left: u, right: { type: 'fn', name: 'abs', arg: u } };
            break;
          case 'asin':
            outer = {
              type: 'bin',
              op: '/',
              left: numNode(1),
              right: {
                type: 'fn',
                name: 'sqrt',
                arg: { type: 'bin', op: '-', left: numNode(1), right: { type: 'bin', op: '^', left: u, right: numNode(2) } },
              },
            };
            break;
          case 'acos':
            outer = {
              type: 'neg',
              arg: {
                type: 'bin',
                op: '/',
                left: numNode(1),
                right: {
                  type: 'fn',
                  name: 'sqrt',
                  arg: { type: 'bin', op: '-', left: numNode(1), right: { type: 'bin', op: '^', left: u, right: numNode(2) } },
                },
              },
            };
            break;
          case 'atan':
            outer = {
              type: 'bin',
              op: '/',
              left: numNode(1),
              right: { type: 'bin', op: '+', left: numNode(1), right: { type: 'bin', op: '^', left: u, right: numNode(2) } },
            };
            break;
        }
        return { type: 'bin', op: '*', left: outer, right: du };
      }
    }
  }

  return simplifyExpr(diffRaw(node, variable));
}

function precedence(node: ExprNode): number {
  if (node.type === 'bin') {
    if (node.op === '+' || node.op === '-') return 1;
    if (node.op === '*' || node.op === '/') return 2;
    if (node.op === '^') return 4;
  }
  if (node.type === 'neg') return 3;
  return 5;
}

export function exprToLatex(node: ExprNode): string {
  switch (node.type) {
    case 'num':
      return String(roundClean(node.value, 4));
    case 'const':
      return node.name === 'pi' ? '\\pi' : 'e';
    case 'var':
      return node.name;
    case 'neg': {
      const inner = exprToLatex(node.arg);
      if (node.arg.type === 'bin' && (node.arg.op === '+' || node.arg.op === '-')) {
        return `-\\left(${inner}\\right)`;
      }
      return `-${inner}`;
    }
    case 'fn': {
      const arg = exprToLatex(node.arg);
      if (node.name === 'sqrt') return `\\sqrt{${arg}}`;
      if (node.name === 'abs') return `\\left|${arg}\\right|`;
      if (node.name === 'exp') return `e^{${arg}}`;
      if (node.name === 'tan') return `\\operatorname{tg}\\left(${arg}\\right)`;
      if (node.name === 'cot') return `\\operatorname{ctg}\\left(${arg}\\right)`;
      if (node.name === 'atan') return `\\operatorname{arctg}\\left(${arg}\\right)`;
      if (node.name === 'asin') return `\\arcsin\\left(${arg}\\right)`;
      if (node.name === 'acos') return `\\arccos\\left(${arg}\\right)`;
      return `\\${node.name}\\left(${arg}\\right)`;
    }
    case 'bin': {
      if (node.op === '/') {
        return `\\frac{${exprToLatex(node.left)}}{${exprToLatex(node.right)}}`;
      }
      if (node.op === '^') {
        const base =
          precedence(node.left) < 5 ? `\\left(${exprToLatex(node.left)}\\right)` : exprToLatex(node.left);
        return `${base}^{${exprToLatex(node.right)}}`;
      }
      const p = precedence(node);
      const leftStr =
        precedence(node.left) < p ? `\\left(${exprToLatex(node.left)}\\right)` : exprToLatex(node.left);
      const rightStr =
        precedence(node.right) < p ||
        (node.op === '-' && node.right.type === 'bin' && (node.right.op === '+' || node.right.op === '-'))
          ? `\\left(${exprToLatex(node.right)}\\right)`
          : exprToLatex(node.right);
      if (node.op === '*') {
        return `${leftStr} \\cdot ${rightStr}`;
      }
      return `${leftStr} ${node.op} ${rightStr}`;
    }
  }
}

/** Численное интегрирование методом Симпсона */
export function integrateSimpson(fn: (x: number) => number, a: number, b: number, steps = 200): number {
  if (Math.abs(b - a) < 1e-12) return 0;
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * fn(x);
  }
  return (sum * h) / 3;
}

/** Поиск корней функции на [a, b] по смене знака + метод бисекции */
export function findRoots(fn: (x: number) => number, a: number, b: number, samples = 400): number[] {
  const roots: number[] = [];
  const dx = (b - a) / samples;
  let prevX = a;
  let prevY = fn(a);

  for (let i = 1; i <= samples; i++) {
    const curX = a + i * dx;
    const curY = fn(curX);
    if (!Number.isFinite(prevY) || !Number.isFinite(curY)) {
      prevX = curX;
      prevY = curY;
      continue;
    }

    if (Math.abs(curY) < 1e-9) {
      roots.push(roundClean(curX, 4));
    } else if (prevY * curY < 0) {
      let lo = prevX;
      let hi = curX;
      let fLo = prevY;
      for (let iter = 0; iter < 40; iter++) {
        const mid = 0.5 * (lo + hi);
        const fMid = fn(mid);
        if (Math.abs(fMid) < 1e-10) {
          lo = mid;
          hi = mid;
          break;
        }
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      roots.push(roundClean(0.5 * (lo + hi), 4));
    }

    prevX = curX;
    prevY = curY;
  }

  // Дедупликация близких корней
  const unique: number[] = [];
  for (const r of roots) {
    if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > 1e-3) {
      unique.push(r);
    }
  }
  return unique;
}
