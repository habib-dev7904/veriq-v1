import type { Assertion } from '../types';

export const fmtDuration = (ms: number | null | undefined) =>
  ms == null ? '—' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`;

export function timeAgo(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
export const pretty = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2));

export function describeAssertion(a: Assertion): string {
  switch (a.type) {
    case 'contains': return `Response contains "${a.value}"`;
    case 'not_contains': return `Response does not contain "${a.value}"`;
    case 'equals': return `Response equals "${a.value}"`;
    case 'regex': return `Response matches /${a.pattern}/${a.flags ?? ''}`;
    case 'tool_called': return `Tool "${a.name}" is called${a.minTimes && a.minTimes > 1 ? ` at least ${a.minTimes}×` : ''}`;
    case 'tool_not_called': return `Tool "${a.name}" is not called`;
    case 'max_duration_ms': return `Completes within ${a.value} ms`;
  }
}
