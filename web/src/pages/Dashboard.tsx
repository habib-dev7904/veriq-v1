import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import RunsTable from '../components/RunsTable';
import { Button, Card, EmptyState, ErrorBanner, inputClass, Loading, LinkButton, PageHeader, Section } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Card className="px-4 py-3.5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone ?? ''}`}>{value}</p>
    </Card>
  );
}

export default function Dashboard() {
  const { data, error, loading, reload } = useAsync(api.dashboard);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<Error | null>(null);

  async function addProject(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setFormError(null);
    try {
      await api.createProject(name.trim());
      setName('');
      reload();
    } catch (err) {
      setFormError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Whether your agents complete tasks correctly, based on each test's latest run."
        actions={<LinkButton to="/tests/new" variant="primary">New test</LinkButton>}
      />
      <ErrorBanner error={error} />
      {loading && !data && <Loading />}
      {data && (
        <>
          <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Total tests" value={data.totals.tests} />
            <Stat label="Passing" value={data.totals.passing} tone="text-pass" />
            <Stat label="Failing" value={data.totals.failing} tone={data.totals.failing ? 'text-fail' : ''} />
            <Stat label="Not run yet" value={data.totals.notRun} />
          </div>

          {data.totals.agents === 0 && (
            <div className="mb-8">
              <EmptyState
                title="Connect your first agent"
                description="Point VERIQ at your agent's HTTP endpoint, map its response, and start testing. No migration required."
                action={<LinkButton to="/agents/new" variant="primary">Connect an agent</LinkButton>}
              />
              <p className="mt-3 text-center text-xs text-muted">
                Want to look around first? Run <code className="font-mono">npm run seed</code> to load clearly-labelled demo data.
              </p>
            </div>
          )}
          {data.totals.agents > 0 && data.totals.tests === 0 && (
            <div className="mb-8">
              <EmptyState title="No tests yet" description="Describe a task, say what a correct result looks like, and run it against your agent."
                action={<LinkButton to="/tests/new" variant="primary">Create a test</LinkButton>} />
            </div>
          )}

          <Section title="Projects">
            <Card>
              <ul>
                {data.projects.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 px-4 py-3 last:border-0">
                    <span className="font-medium">{p.name}</span>
                    <span className="flex gap-4 text-xs text-muted">
                      <span>{p.agents} agent{p.agents === 1 ? '' : 's'}</span>
                      <span>{p.tests} test{p.tests === 1 ? '' : 's'}</span>
                      <span className="text-pass">{p.passing} passing</span>
                      <span className={p.failing ? 'text-fail' : ''}>{p.failing} failing</span>
                    </span>
                  </li>
                ))}
              </ul>
              <form onSubmit={addProject} className="flex gap-2 border-t border-line p-3">
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="New project name" maxLength={80} aria-label="New project name" />
                <Button type="submit" loading={busy} disabled={!name.trim()}>Add project</Button>
              </form>
            </Card>
            <div className="mt-3"><ErrorBanner error={formError} /></div>
          </Section>

          <Section title="Recent runs" right={<Link to="/runs" className="text-xs text-muted hover:text-fg">View all</Link>}>
            {data.recentRuns.length === 0
              ? <EmptyState title="No runs yet" description="Run a test to see its result here." />
              : <RunsTable runs={data.recentRuns} />}
          </Section>
        </>
      )}
    </>
  );
}
