import { Button, inputClass } from './ui';

export interface Pair { k: string; v: string }

export default function KeyValueEditor({ value, onChange }: { value: Pair[]; onChange: (v: Pair[]) => void }) {
  const set = (i: number, patch: Partial<Pair>) => onChange(value.map((p, n) => (n === i ? { ...p, ...patch } : p)));
  return (
    <div className="space-y-2">
      {value.map((p, i) => (
        <div key={i} className="flex gap-2">
          <input className={inputClass} placeholder="Header name" value={p.k} onChange={(e) => set(i, { k: e.target.value })} aria-label="Header name" />
          <input className={inputClass} placeholder="Value" value={p.v} onChange={(e) => set(i, { v: e.target.value })} aria-label="Header value" autoComplete="off" />
          <Button type="button" variant="ghost" onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label="Remove header">✕</Button>
        </div>
      ))}
      <Button type="button" onClick={() => onChange([...value, { k: '', v: '' }])}>Add header</Button>
    </div>
  );
}
