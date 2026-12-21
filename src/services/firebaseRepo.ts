export const FIREBASE_REPOSITORY_ID = 'laci';
export const FIREBASE_REPOSITORY_PATH = `repositories/${FIREBASE_REPOSITORY_ID}`;

export type RepoCollectionName =
  | 'settings'
  | 'categories'
  | 'modifierGroups'
  | 'products'
  | 'promos'
  | 'promotionSnapshots'
  | 'heldOrders'
  | 'orders'
  | 'customers'
  | 'analyticsDaily'
  | 'pointRedemptions'
  | 'auditLogs';

export function getRepositoryCollectionPath(name: RepoCollectionName): string {
  return `${FIREBASE_REPOSITORY_PATH}/${name}`;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}
