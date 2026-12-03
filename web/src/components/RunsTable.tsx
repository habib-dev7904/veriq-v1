import { Link } from 'react-router-dom';
import { fmtDuration, timeAgo } from '../lib/format';
import type { RunListItem } from '../types';
import { Card, StatusBadge } from './ui';

export default function RunsTable({ runs }: { runs: RunListItem[] }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th className="px-4 py-2.5 font-medium">Test</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 font-medium">Duration</th>
            <th className="px-4 py-2.5 text-right font-medium">Started</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
              <td className="px-4 py-2.5">
                <Link to={`/runs/${r.id}`} className="font-medium hover:underline">{r.test.name}</Link>
                <span className="ml-2 text-xs text-dim">{r.test.agent.name}</span>
              </td>
              <td className="px-4 py-2.5"><StatusBadge status={r.status} /></td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted">{fmtDuration(r.durationMs)}</td>
              <td className="px-4 py-2.5 text-right text-xs text-muted">{timeAgo(r.startedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
