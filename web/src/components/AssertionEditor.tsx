import type { Assertion } from '../types';
import { Button, inputClass } from './ui';

export type DraftType = Assertion['type'];
export interface Draft { type: DraftType; value: string }

const TYPES: { type: DraftType; label: string; placeholder: string }[] = [
  { type: 'contains', label: 'Response contains', placeholder: 'text (case-insensitive)' },
  { type: 'not_contains', label: 'Response does not contain', placeholder: 'text (case-insensitive)' },
  { type: 'equals', label: 'Response equals', placeholder: 'exact text' },
  { type: 'regex', label: 'Response matches regex', placeholder: 'e.g. order\\s#\\d+' },
  { type: 'tool_called', label: 'Tool was called', placeholder: 'tool name' },
  { type: 'tool_not_called', label: 'Tool was not called', placeholder: 'tool name' },
  { type: 'max_duration_ms', label: 'Finishes within (ms)', placeholder: 'e.g. 5000' },
];

/** Returns the assertion or an error message for the row. */
export function draftToAssertion(d: Draft): Assertion | string {
  const v = d.value.trim();
  if (!v) return 'Fill in or remove empty criteria rows.';
  switch (d.type) {
    case 'regex':
      try { new RegExp(v); } catch { return `Invalid regular expression: ${v}`; }
      return { type: 'regex', pattern: v };
    case 'tool_called': case 'tool_not_called': return { type: d.type, name: v };
    case 'max_duration_ms': {
      const n = Number(v);
      return Number.isInteger(n) && n > 0 ? { type: 'max_duration_ms', value: n } : 'Duration must be a positive whole number of milliseconds.';
    }
    default: return { type: d.type, value: v };
  }
}

export default function AssertionEditor({ value, onChange }: { value: Draft[]; onChange: (v: Draft[]) => void }) {
  const set = (i: number, patch: Partial<Draft>) => onChange(value.map((d, n) => (n === i ? { ...d, ...patch } : d)));
  return (
    <div className="space-y-2">
      {value.map((d, i) => (
        <div key={i} className="flex flex-col gap-2 sm:flex-row">
          <select className={inputClass + ' sm:w-56 sm:shrink-0'} value={d.type} onChange={(e) => set(i, { type: e.target.value as DraftType })} aria-label="Criterion type">
            {TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
          </select>
          <input className={inputClass} value={d.value} onChange={(e) => set(i, { value: e.target.value })}
            placeholder={TYPES.find((t) => t.type === d.type)!.placeholder} aria-label="Criterion value" />
          <Button type="button" variant="ghost" onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label="Remove criterion">✕</Button>
        </div>
      ))}
      <Button type="button" onClick={() => onChange([...value, { type: 'tool_called', value: '' }])}>Add criterion</Button>
    </div>
  );
}
