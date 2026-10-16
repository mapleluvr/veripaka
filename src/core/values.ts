export type JsonValue = null | string | boolean | number | JsonValue[] | { [key: string]: JsonValue };

export function requireFilename(filename: string): void {
  if (!filename || /[\\/:<>"|?*]/.test(filename) || /[. ]$/.test(filename) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(filename) || [...filename].some(c => c.charCodeAt(0) < 32)) throw new Error('Use a portable filename without path segments.');
}

export function errorMessage(error: unknown): string {
  const parts: string[] = [];
  const seen = new Set<Error>();
  let current = error;
  while (current instanceof Error && !seen.has(current) && parts.length < 8) {
    seen.add(current);
    const code = 'code' in current && typeof current.code === 'string' ? `${current.code}: ` : '';
    parts.push(`${code}${current.message}`);
    current = current.cause;
  }
  if (!parts.length) return String(error);
  return parts.join(' -> ');
}

/** Reject values JSON would silently change; observations retain the supplied meaning. */
export function jsonBytes(value: unknown): string {
  const ancestors = new Set<object>();
  const visit = (item: unknown): void => {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return;
    if (typeof item === 'number' && Number.isFinite(item)) return;
    if (!item || typeof item !== 'object') throw new Error('Use JSON values without undefined, non-finite numbers, functions or BigInt.');
    if (ancestors.has(item)) throw new Error('Circular JSON value.');
    if (!Array.isArray(item) && Object.getPrototypeOf(item) !== Object.prototype && Object.getPrototypeOf(item) !== null) throw new Error('Use plain JSON objects and arrays.');
    if (Reflect.ownKeys(item).some(key => typeof key === 'symbol')) throw new Error('Symbol keys cannot be saved as JSON.');
    ancestors.add(item);
    if (Array.isArray(item)) {
      for (let i = 0; i < item.length; i++) visit(item[i]);
    } else for (const entry of Object.values(item)) visit(entry);
    ancestors.delete(item);
  };
  visit(value);
  return `${JSON.stringify(value, null, 2)}\n`;
}
export function jsonSnapshot(value: unknown): JsonValue {
  const encoded = jsonBytes(value);
  try { return JSON.parse(encoded) as JsonValue; }
  catch (error) { throw new Error('Could not decode validated JSON.', { cause: error }); }
}
