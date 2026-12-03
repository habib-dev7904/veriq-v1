import { fmtDuration, fmtDate } from '../lib/format';
import type { Run } from '../types';
import { Card, CodeBlock, StatusBadge } from './ui';

const names = (r: Run) => (r.toolCalls.length ? r.toolCalls.map((t) => t.name).join(' → ') : 'none');

export default function CompareView({ older, newer }: { older: Run; newer: Run }) {
  const delta = older.durationMs != null && newer.durationMs != null ? newer.durationMs - older.durationMs : null;
  const labels = [...new Set([...older.assertionResults, ...newer.assertionResults].map((r) => r.label))];
  const find = (r: Run, label: string) => r.assertionResults.find((x) => x.label === label);
  const mark = (p?: boolean) => (p === undefined ? '—' : p ? 'pass' : 'fail');
  const sameOutput = (older.output ?? '') === (newer.output ?? '');

  return (
    <Card className="p-4">
      <div className="grid gap-4 text-[13px] sm:grid-cols-[120px_1fr_1fr]">
        <span />
        <span className="text-xs text-muted">Earlier · {fmtDate(older.startedAt)}</span>
        <span className="text-xs text-muted">Later · {fmtDate(newer.startedAt)}</span>

        <span className="text-muted">Status</span>
        <StatusBadge status={older.status} />
        <StatusBadge status={newer.status} />

        <span className="text-muted">Duration</span>
        <span className="font-mono text-xs">{fmtDuration(older.durationMs)}</span>
        <span className="font-mono text-xs">
          {fmtDuration(newer.durationMs)}
          {delta !== null && <span className="ml-2 text-muted">({delta >= 0 ? '+' : '−'}{fmtDuration(Math.abs(delta))})</span>}
        </span>

        <span className="text-muted">Tool calls</span>
        <span className="font-mono text-xs">{names(older)}</span>
        <span className="font-mono text-xs">{names(newer)}</span>
      </div>

      {labels.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-xs text-muted">Checks</p>
          <ul className="space-y-1.5 text-[13px]">
            {labels.map((l) => {
              const a = find(older, l)?.passed, b = find(newer, l)?.passed;
              return (
                <li key={l} className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate">{l}</span>
                  <span className={'shrink-0 font-mono text-xs ' + (a !== b ? 'text-warn' : 'text-muted')}>
                    {mark(a)} → {mark(b)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-xs text-muted">Agent response {sameOutput ? '· identical' : '· changed'}</p>
        {!sameOutput && (
          <div className="grid gap-3 sm:grid-cols-2">
            <CodeBlock>{older.output ?? '—'}</CodeBlock>
            <CodeBlock>{newer.output ?? '—'}</CodeBlock>
          </div>
        )}
      </div>
    </Card>
  );
}
