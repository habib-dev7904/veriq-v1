import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CompareView from '../components/CompareView';
import { Button, Card, ErrorBanner, Loading, PageHeader, Section, StatusBadge } from '../components/ui';
import { api } from '../lib/api';
import { describeAssertion, fmtDuration, timeAgo } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export default function TestDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { data, error, loading } = useAsync(() => api.test(id), [id]);
  const [running, setRunning] = useState(false);
  const [actionError, setActionError] = useState<Error | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  async function run() {
    setRunning(true);
    setActionError(null);
    try { nav(`/runs/${(await api.runTest(id)).id}`); } catch (e) { setActionError(e as Error); setRunning(false); }
  }
  async function remove() {
    if (!window.confirm('Delete this test and all of its runs?')) return;
    try { await api.deleteTest(id); nav('/tests'); } catch (e) { setActionError(e as Error); }
  }
  const toggle = (rid: string) => setSelected((s) => (s.includes(rid) ? s.filter((x) => x !== rid) : [...s, rid].slice(-2)));

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBanner error={error} />;
  if (!data) return null;

  const picked = data.runs.filter((r) => selected.includes(r.id)).sort((a, b) => +new Date(a.startedAt) - +new Date(b.startedAt));

  return (
    <>
      <PageHeader title={data.name} description={`${data.agent.name} · ${data.project.name}`}
        actions={<><Button variant="danger" onClick={remove}>Delete</Button><Button variant="primary" onClick={run} loading={running}>Run test</Button></>} />
      <ErrorBanner error={actionError} />

      <Section title="Definition">
        <Card className="space-y-4 p-4">
          <div><p className="mb-1 text-xs text-muted">Task</p><p className="whitespace-pre-wrap">{data.task}</p></div>
          <div><p className="mb-1 text-xs text-muted">Expected outcome (response must contain)</p><p className="whitespace-pre-wrap">{data.expectedOutcome}</p></div>
          {data.assertions.length > 0 && (
            <div>
              <p className="mb-1 text-xs text-muted">Additional criteria</p>
              <ul className="list-inside list-disc space-y-0.5">{data.assertions.map((a, i) => <li key={i}>{describeAssertion(a)}</li>)}</ul>
            </div>
          )}
        </Card>
      </Section>

      <Section title="History" right={<span className="text-xs text-muted">Select two runs to compare</span>}>
        {data.runs.length === 0 ? (
          <Card className="p-6 text-center text-muted">This test has not been run yet. Use “Run test” to execute it against {data.agent.name}.</Card>
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left">
              <tbody>
                {data.runs.map((r) => (
                  <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
                    <td className="w-10 px-4 py-2.5">
                      <input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} aria-label="Select run for comparison" className="accent-white" />
                    </td>
                    <td className="px-2 py-2.5"><Link to={`/runs/${r.id}`} className="hover:underline"><StatusBadge status={r.status} /></Link></td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted">{fmtDuration(r.durationMs)}</td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-xs text-muted">{r.summary ?? r.errorMessage}</td>
                    <td className="px-4 py-2.5 text-right text-xs text-muted">{timeAgo(r.startedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </Section>

      {picked.length === 2 && (
        <Section title="Comparison"><CompareView older={picked[0]} newer={picked[1]} /></Section>
      )}
      {picked.length === 1 && <p className="text-xs text-muted">Select one more run to compare.</p>}
    </>
  );
}
