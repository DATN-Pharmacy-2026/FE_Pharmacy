export const createSafeId = (prefix = 'id'): string => {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
};

const isUsableRuntimeValue = (value: unknown): value is string => {
  return typeof value === 'string' && value.length > 0 && !value.startsWith('${') && !value.endsWith('}');
};

export const getRuntimeEnv = (key: string, fallback = ''): string => {
  const runtimeValue =
    typeof window !== 'undefined' && window.env
      ? (window.env as Record<string, unknown>)[key]
      : undefined;

  if (isUsableRuntimeValue(runtimeValue)) {
    return runtimeValue;
  }

  return fallback;
};
