import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AssertionEditor, { Draft, draftToAssertion } from '../components/AssertionEditor';
import { Button, Card, EmptyState, ErrorBanner, Field, inputClass, LinkButton, Loading, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import type { Assertion } from '../types';

export default function NewTest() {
  const nav = useNavigate();
  const agents = useAsync(api.agents);
  const [name, setName] = useState('');
  const [agentId, setAgentId] = useState('');
  const [task, setTask] = useState('');
  const [expectedOutcome, setExpected] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const assertions: Assertion[] = [];
    for (const d of drafts) {
      const a = draftToAssertion(d);
      if (typeof a === 'string') return setError(new Error(a));
      assertions.push(a);
    }
    setBusy(true);
    try {
      const t = await api.createTest({ name, agentId: agentId || agents.data?.[0]?.id, task, expectedOutcome, assertions });
      nav(`/tests/${t.id}`);
    } catch (err) {
      setError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="New test" description="Describe a task, then define what a correct result looks like." />
      {agents.loading && !agents.data && <Loading />}
      <ErrorBanner error={agents.error} />
      {agents.data?.length === 0 && (
        <EmptyState title="Connect an agent first" description="A test needs an agent connection to send its task to."
          action={<LinkButton to="/agents/new" variant="primary">Connect an agent</LinkButton>} />
      )}
      {agents.data && agents.data.length > 0 && (
        <form onSubmit={submit} className="max-w-2xl space-y-8">
          <ErrorBanner error={error} />
          <Card className="space-y-4 p-5">
            <Field label="Test name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Refund a delivered order" maxLength={120} /></Field>
            <Field label="Agent connection">
              <select className={inputClass} value={agentId || agents.data[0].id} onChange={(e) => setAgentId(e.target.value)}>
                {agents.data.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.project.name}</option>)}
              </select>
            </Field>
            <Field label="Task" hint="Sent to your agent as the natural-language instruction.">
              <textarea required rows={4} className={inputClass} value={task} onChange={(e) => setTask(e.target.value)} placeholder="Please refund order #48213" />
            </Field>
          </Card>

          <Card className="space-y-4 p-5">
            <Field label="Expected outcome" hint="Text the agent's final response must contain (case-insensitive). Always checked.">
              <input required className={inputClass} value={expectedOutcome} onChange={(e) => setExpected(e.target.value)} placeholder="Refund of $42 issued" maxLength={2000} />
            </Field>
            <Field label="Additional criteria (optional)" hint="Deterministic checks on the response text, tool calls, or duration. Tool checks need a tool-calls path on the agent connection.">
              <AssertionEditor value={drafts} onChange={setDrafts} />
            </Field>
          </Card>

          <div className="flex gap-2">
            <Button type="submit" variant="primary" loading={busy}>Create test</Button>
            <LinkButton to="/tests" variant="ghost">Cancel</LinkButton>
          </div>
        </form>
      )}
    </>
  );
}
