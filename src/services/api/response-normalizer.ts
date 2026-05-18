export type MaybeWrapped<T> =
  | T
  | {
      data?: T;
      success?: boolean;
      message?: string;
    };

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function isPaginated<T>(value: unknown): value is PaginatedResponse<T> {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return Array.isArray(candidate.items) && !!candidate.meta;
}

export function unwrapResponse<T>(payload: MaybeWrapped<T>): T {
  if (payload && typeof payload === 'object' && 'data' in (payload as Record<string, unknown>)) {
    const wrapped = payload as { data?: T };
    if (wrapped.data !== undefined) return wrapped.data;
  }
  return payload as T;
}

export function unwrapPaginatedResponse<T>(payload: MaybeWrapped<PaginatedResponse<T>>): PaginatedResponse<T> {
  const unwrapped = unwrapResponse(payload);
  if (!isPaginated<T>(unwrapped)) {
    throw new Error('Invalid paginated response shape');
  }
  return unwrapped;
}
