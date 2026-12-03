const SENSITIVE = /authorization|api[-_]?key|token|secret|cookie|password/i;

/** Never return or persist raw credentials in API responses or run snapshots. */
export function maskHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k, SENSITIVE.test(k) ? '••••••••' : v]),
  );
}
