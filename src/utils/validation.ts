export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function text(value: unknown, max = 100): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= max
  );
}
