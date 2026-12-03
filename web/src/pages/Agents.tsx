import { useState } from 'react';
import { Button, Card, EmptyState, ErrorBanner, LinkButton, Loading, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export default function Agents() {
  const { data, error, loading, reload } = useAsync(api.agents);
  const [actionError, setActionError] = useState<Error | null>(null);

  async function remove(id: string, name: string, tests: number) {
    const msg = `Delete "${name}"?` + (tests ? ` Its ${tests} test(s) and their run history will be deleted too.` : '');
    if (!window.confirm(msg)) return;
    setActionError(null);
    try { await api.deleteAgent(id); reload(); } catch (e) { setActionError(e as Error); }
  }

  return (
    <>
      <PageHeader title="Agents" description="HTTP endpoints VERIQ sends tasks to. Your agent stays where it is."
        actions={<LinkButton to="/agents/new" variant="primary">Connect agent</LinkButton>} />
      <ErrorBanner error={error ?? actionError} />
      {loading && !data && <Loading />}
      {data && data.length === 0 && (
        <EmptyState title="No agents connected" description="Add the endpoint, headers and request body your agent expects."
          action={<LinkButton to="/agents/new" variant="primary">Connect an agent</LinkButton>} />
      )}
      <div className="space-y-3">
        {data?.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{a.name}</p>
                <p className="mt-1 break-all font-mono text-xs text-muted"><span className="text-fg">{a.method}</span> {a.url}</p>
              </div>
              <Button variant="danger" onClick={() => remove(a.id, a.name, a._count.tests)}>Delete</Button>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-4">
              <div><dt className="inline">Project: </dt><dd className="inline text-fg">{a.project.name}</dd></div>
              <div><dt className="inline">Output: </dt><dd className="inline font-mono text-fg">{a.outputPath}</dd></div>
              <div><dt className="inline">Tool calls: </dt><dd className="inline font-mono text-fg">{a.toolCallsPath ?? 'not mapped'}</dd></div>
              <div><dt className="inline">Timeout: </dt><dd className="inline text-fg">{a.timeoutMs / 1000}s · {a._count.tests} test(s)</dd></div>
            </dl>
          </Card>
        ))}
      </div>
    </>
  );
}
