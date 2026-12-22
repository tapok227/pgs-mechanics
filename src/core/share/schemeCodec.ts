/**
 * Упаковка схемы в ссылку и проверка того, что пришло по ней.
 *
 * Схема лежит во фрагменте адреса (после «#»): он не отправляется на сервер.
 * Ссылку мог прислать кто угодно, поэтому данные сверяются с образцом —
 * готовыми примерами того же калькулятора.
 */

export const LINK_PREFIX = '#s=';

/** Защита от ссылок, от которых вкладка зависла бы */
const LIMITS = { text: 100_000, json: 200_000, string: 2000, array: 500, number: 1e9, depth: 12 };

export interface SharedScheme {
  kind: string;
  data: unknown;
}

// ---------------------------------------------------------------------------
// Кодирование
// ---------------------------------------------------------------------------

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Читает поток не дальше предела: маленькая ссылка может распаковаться в гигабайты */
async function readLimited(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > LIMITS.json) {
      await reader.cancel();
      throw new Error('too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

/** «z…» — сжатый JSON, «j…» — несжатый (для браузеров без CompressionStream) */
export async function encodeScheme({ kind, data }: SharedScheme): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify({ v: 1, k: kind, d: data }));
  if (typeof CompressionStream === 'undefined') return `j${toBase64Url(json)}`;
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return `z${toBase64Url(new Uint8Array(await new Response(stream).arrayBuffer()))}`;
}

/** null — ссылка обрезана или испорчена */
export async function decodeScheme(text: string): Promise<SharedScheme | null> {
  try {
    if (text.length > LIMITS.text) return null;
    let bytes: Uint8Array = fromBase64Url(text.slice(1));
    if (text[0] === 'z') {
      const stream = new Blob([bytes as Uint8Array<ArrayBuffer>])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = await readLimited(stream);
    } else if (text[0] !== 'j') {
      return null;
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed?.v !== 1 || typeof parsed.k !== 'string') return null;
    return { kind: parsed.k, data: parsed.d };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Проверка по образцу
// ---------------------------------------------------------------------------

type Type = 'number' | 'string' | 'boolean' | 'null' | 'array' | 'object';

export interface Shape {
  types: Set<Type>;
  fields: Map<string, Shape>;
  /** Поля, которые есть во всех примерах; у элементов списков не требуются */
  required: Set<string> | null;
  items: Shape | null;
}

const typeOf = (v: unknown): Type =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : (typeof v as Type);

const emptyShape = (): Shape => ({ types: new Set(), fields: new Map(), required: null, items: null });

function learn(shape: Shape, value: unknown, inList: boolean) {
  const type = typeOf(value);
  shape.types.add(type);

  if (type === 'array') {
    shape.items ??= emptyShape();
    for (const item of value as unknown[]) learn(shape.items, item, true);
    return;
  }
  if (type !== 'object') return;

  const entries = Object.entries(value as object).filter(([, v]) => v !== undefined);
  if (!inList) {
    const keys = new Set(entries.map(([k]) => k));
    shape.required = shape.required
      ? new Set([...shape.required].filter((k) => keys.has(k)))
      : keys;
  }
  for (const [key, v] of entries) {
    let field = shape.fields.get(key);
    if (!field) shape.fields.set(key, (field = emptyShape()));
    learn(field, v, inList);
  }
}

export function shapeOf(examples: readonly unknown[]): Shape {
  const shape = emptyShape();
  for (const example of examples) learn(shape, example, false);
  return shape;
}

export function matchesShape(value: unknown, shape: Shape | null, depth = 0): boolean {
  if (depth > LIMITS.depth) return false;
  const type = typeOf(value);
  // Без образца (необязательное поле, которого нет в примерах) проверяются только пределы
  if (shape && shape.types.size > 0 && !shape.types.has(type)) return false;

  switch (type) {
    case 'number':
      return Number.isFinite(value) && Math.abs(value as number) <= LIMITS.number;
    case 'string':
      return (value as string).length <= LIMITS.string;
    case 'boolean':
    case 'null':
      return true;
    case 'array': {
      const list = value as unknown[];
      return (
        list.length <= LIMITS.array &&
        list.every((item) => matchesShape(item, shape?.items ?? null, depth + 1))
      );
    }
    case 'object': {
      const record = value as Record<string, unknown>;
      for (const key of shape?.required ?? []) {
        if (!Object.hasOwn(record, key)) return false;
      }
      return Object.entries(record).every(
        ([key, v]) => key !== '__proto__' && matchesShape(v, shape?.fields.get(key) ?? null, depth + 1)
      );
    }
    default:
      return false;
  }
}
