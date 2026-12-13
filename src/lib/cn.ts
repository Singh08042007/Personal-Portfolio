/**
 * Minimal class name concatenation utility.
 * Joins truthy class strings without pulling in external runtime dependencies.
 */
export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(' ');
}
