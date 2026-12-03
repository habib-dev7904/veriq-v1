import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorBanner, LinkButton, Loading, PageHeader, StatusBadge } from '../components/ui';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export default function Tests() {
  const nav = useNavigate();
  const { data, error, loading } = useAsync(api.tests);
  const [running, setRunning] = useState<string | null>(null);
  const [runError, setRunError] = useState<Error | null>(null);

  async function run(id: string) {
    setRunning(id);
    setRunError(null);
    try { nav(`/runs/${(await api.runTest(id)).id}`); } catch (e) { setRunError(e as Error); setRunning(null); }
  }

  return (
    <>
      <PageHeader title="Tests" description="Tasks your agents should complete correctly."
        actions={<LinkButton to="/tests/new" variant="primary">New test</LinkButton>} />
      <ErrorBanner error={error ?? runError} />
      {loading && !data && <Loading />}
      {data && data.length === 0 && (
        <EmptyState title="No tests yet" description="Create a test with a task and an expected outcome. You need a connected agent first."
          action={<LinkButton to="/tests/new" variant="primary">Create a test</LinkButton>} />
      )}
      {data && data.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Test</th>
                <th className="px-4 py-2.5 font-medium">Last result</th>
                <th className="px-4 py-2.5 font-medium">Runs</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
                  <td className="px-4 py-2.5">
                    <Link to={`/tests/${t.id}`} className="font-medium hover:underline">{t.name}</Link>
                    <p className="text-xs text-dim">{t.agent.name} · {t.project.name}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={t.lastRun?.status} />
                    {t.lastRun && <span className="ml-2 text-xs text-dim">{timeAgo(t.lastRun.startedAt)}</span>}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted">{t._count.runs}</td>
                  <td className="px-4 py-2.5 text-right"><Button onClick={() => run(t.id)} loading={running === t.id} disabled={running !== null}>{t.lastRun ? 'Re-run' : 'Run'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
