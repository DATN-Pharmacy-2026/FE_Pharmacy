const UUID_V4_LIKE_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isValidUuid = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const normalized = value.trim();
  if (!normalized) return false;
  return UUID_V4_LIKE_REGEX.test(normalized);
};

export const toValidUuidOrUndefined = (value: unknown): string | undefined =>
  isValidUuid(value) ? value : undefined;

