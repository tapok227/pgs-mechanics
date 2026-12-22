/** Схемы, сохраненные пользователем в этом браузере */

export interface SavedScheme {
  id: string;
  kind: string;
  name: string;
  savedAt: number;
  data: unknown;
}

const KEY = 'pgs-schemes:v1';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function readSaved(store: Store): SavedScheme[] {
  try {
    const list: unknown = JSON.parse(store.getItem(KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.filter(
      (s): s is SavedScheme =>
        typeof s?.id === 'string' &&
        typeof s.kind === 'string' &&
        typeof s.name === 'string' &&
        typeof s.savedAt === 'number'
    );
  } catch {
    return [];
  }
}

/** Бросает исключение, если браузер не дает записать (приватный режим, нет места) */
export function writeSaved(store: Store, list: SavedScheme[]) {
  store.setItem(KEY, JSON.stringify(list));
}

/** Схема с тем же названием того же калькулятора заменяется */
export function addSaved(list: SavedScheme[], scheme: SavedScheme): SavedScheme[] {
  return [scheme, ...list.filter((s) => s.kind !== scheme.kind || s.name !== scheme.name)];
}
