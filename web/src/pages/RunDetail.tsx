import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CompareView from '../components/CompareView';
import { Button, Card, CodeBlock, ErrorBanner, Loading, PageHeader, Section, StatusBadge } from '../components/ui';
import { api } from '../lib/api';
import { describeAssertion, fmtDate, fmtDuration, pretty } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const HINTS: Record<string, string> = {
  timeout: 'Raise the timeout on the agent connection, or check that your agent is responding.',
  mapping: 'Open the raw response below and update the output path on the agent connection to match.',
  http: 'Check the URL, authentication headers, and request body template on the agent connection.',
  network: 'Check that the agent URL is reachable from the machine running the VERIQ server.',
  blocked_url: 'This server blocks private/loopback targets. Use a public URL or set BLOCK_PRIVATE_HOSTS=false for local development.',
};

export default function RunDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { data: run, error, loading } = useAsync(() => api.run(id), [id]);
  const [rerunning, setRerunning] = useState(false);
  const [actionError, setActionError] = useState<Error | null>(null);

  async function rerun() {
    if (!run) return;
    setRerunning(true);
    setActionError(null);
    try { nav(`/runs/${(await api.runTest(run.testId)).id}`); } catch (e) { setActionError(e as Error); } finally { setRerunning(false); }
  }

  if (loading && !run) return <Loading />;
  if (error) return <ErrorBanner error={error} />;
  if (!run) return null;

  return (
    <>
      <PageHeader
        title={run.test.name}
        description={`${fmtDate(run.startedAt)} · ${run.test.agent.name}`}
        actions={<><Link to={`/tests/${run.testId}`} className="text-xs text-muted hover:text-fg">All runs</Link><Button variant="primary" onClick={rerun} loading={rerunning}>Re-run</Button></>}
      />
      <ErrorBanner error={actionError} />

      <div className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-2">
        <StatusBadge status={run.status} />
        <span className="text-xs text-muted">Duration <span className="font-mono text-fg">{fmtDuration(run.durationMs)}</span></span>
        <span className="text-xs text-muted">HTTP <span className="font-mono text-fg">{run.httpStatus ?? '—'}</span></span>
        <span className="text-xs text-muted">Tool calls <span className="font-mono text-fg">{run.toolCalls.length}</span></span>
      </div>

      {run.errorMessage && (
        <div role="alert" className="mb-8 rounded-md border border-warn/30 bg-warn/10 px-4 py-3">
          <p className="font-medium text-warn">Execution error{run.errorType ? ` · ${run.errorType}` : ''}</p>
          <p className="mt-1 text-[13px]">{run.errorMessage}</p>
          {run.errorType && HINTS[run.errorType] && <p className="mt-2 text-xs text-muted">{HINTS[run.errorType]}</p>}
        </div>
      )}

      {run.assertionResults.length > 0 && (
        <Section title="Evaluation">
          <Card>
            <p className="border-b border-line px-4 py-3 text-[13px]">{run.summary}</p>
            <ul>
              {run.assertionResults.map((r, i) => (
                <li key={i} className="flex gap-3 border-b border-line/60 px-4 py-3 last:border-0">
                  <span className={`mt-0.5 font-mono text-xs ${r.passed ? 'text-pass' : 'text-fail'}`}>{r.passed ? 'PASS' : 'FAIL'}</span>
                  <div className="min-w-0">
                    <p className="text-[13px]">{r.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{r.message}</p>
                    {!r.passed && <p className="mt-1 break-words font-mono text-xs text-dim">expected: {r.expected} · actual: {r.actual}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      <Section title="Task"><CodeBlock>{run.test.task}</CodeBlock></Section>

      <Section title="Agent response">
        {run.output != null ? <CodeBlock>{run.output}</CodeBlock> : <p className="text-muted">No response was captured for this run.</p>}
      </Section>

      <Section title={`Tool calls (${run.toolCalls.length})`}>
        {run.toolCalls.length === 0 ? (
          <p className="text-muted">None reported. If your agent uses tools, set a tool calls path on its connection so VERIQ can capture them.</p>
        ) : (
          <ol className="space-y-2">
            {run.toolCalls.map((t, i) => (
              <li key={i}>
                <Card className="p-3">
                  <p className="mb-2 font-mono text-xs"><span className="mr-2 text-dim">{i + 1}</span>{t.name}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><p className="mb-1 text-xs text-muted">Arguments</p><CodeBlock className="max-h-40">{t.arguments === undefined ? '—' : pretty(t.arguments)}</CodeBlock></div>
                    <div><p className="mb-1 text-xs text-muted">Result</p><CodeBlock className="max-h-40">{t.result === undefined ? '—' : pretty(t.result)}</CodeBlock></div>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {run.previous && (
        <Section title="Compared with previous run"><CompareView older={run.previous} newer={run} /></Section>
      )}

      <Section title="Raw data">
        <div className="space-y-2">
          <details className="rounded-md border border-line bg-panel px-3 py-2">
            <summary className="cursor-pointer text-[13px] text-muted">Request sent (credentials masked)</summary>
            <CodeBlock className="mt-2">{pretty(run.requestSnapshot)}</CodeBlock>
          </details>
          <details className="rounded-md border border-line bg-panel px-3 py-2" open={run.errorType === 'mapping' || run.errorType === 'http'}>
            <summary className="cursor-pointer text-[13px] text-muted">Raw response body</summary>
            <CodeBlock className="mt-2">{run.responseBody === null || run.responseBody === undefined ? 'No response body.' : pretty(run.responseBody)}</CodeBlock>
          </details>
        </div>
      </Section>
    </>
  );
}
