import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import KeyValueEditor, { Pair } from '../components/KeyValueEditor';
import { Button, Card, ErrorBanner, Field, inputClass, LinkButton, Loading, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export default function NewAgent() {
  const nav = useNavigate();
  const projects = useAsync(api.projects);
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('POST');
  const [headers, setHeaders] = useState<Pair[]>([{ k: 'Authorization', v: '' }]);
  const [bodyTemplate, setBodyTemplate] = useState('{\n  "input": "{{task}}"\n}');
  const [timeoutSec, setTimeoutSec] = useState('30');
  const [outputPath, setOutputPath] = useState('output');
  const [toolCallsPath, setToolCallsPath] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const used = headers.filter((h) => h.k.trim() || h.v.trim());
    if (used.some((h) => !h.k.trim())) return setError(new Error('Every header needs a name.'));
    setBusy(true);
    try {
      const agent = await api.createAgent({
        projectId: projectId || projects.data?.[0]?.id,
        name, url, method,
        headers: Object.fromEntries(used.map((h) => [h.k.trim(), h.v])),
        bodyTemplate,
        timeoutMs: Math.round(Number(timeoutSec) * 1000),
        outputPath,
        toolCallsPath: toolCallsPath || undefined,
      });
      nav('/agents', { state: { created: agent.id } });
    } catch (err) {
      setError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Connect an agent" description="Tell VERIQ how to call your agent and how to read its response." />
      {projects.loading && !projects.data && <Loading />}
      <ErrorBanner error={projects.error} />
      {projects.data && (
        <form onSubmit={submit} className="max-w-2xl space-y-8">
          <ErrorBanner error={error} />
          <Card className="space-y-4 p-5">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted">Endpoint</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Support agent (staging)" maxLength={80} /></Field>
              <Field label="Project">
                <select className={inputClass} value={projectId || projects.data[0]?.id} onChange={(e) => setProjectId(e.target.value)}>
                  {projects.data.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            </div>
            <div className="flex gap-2">
              <div className="w-28 shrink-0">
                <Field label="Method">
                  <select className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
                    <option>POST</option><option>PUT</option><option>PATCH</option>
                  </select>
                </Field>
              </div>
              <div className="flex-1">
                <Field label="URL"><input required type="url" className={inputClass} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.example.com/agent/run" /></Field>
              </div>
            </div>
            <Field label="Headers" hint="Credential-like headers (Authorization, API keys, tokens) are masked after saving and never shown in run history.">
              <KeyValueEditor value={headers} onChange={setHeaders} />
            </Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted">Request body</h2>
            <Field label="JSON template" hint={<>Must be valid JSON. <code className="font-mono">{'{{task}}'}</code> is replaced with each test's task inside string values.</>}>
              <textarea required rows={6} spellCheck={false} className={inputClass + ' font-mono text-xs'} value={bodyTemplate} onChange={(e) => setBodyTemplate(e.target.value)} />
            </Field>
            <Field label="Timeout (seconds)"><input type="number" min={1} max={120} step={1} className={inputClass + ' w-32'} value={timeoutSec} onChange={(e) => setTimeoutSec(e.target.value)} /></Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted">Response mapping</h2>
            <Field label="Output path" hint={<>Dot path to the agent's final answer, e.g. <code className="font-mono">output</code> or <code className="font-mono">choices.0.message.content</code>. Use <code className="font-mono">$</code> for a plain-text response.</>}>
              <input required className={inputClass + ' font-mono'} value={outputPath} onChange={(e) => setOutputPath(e.target.value)} />
            </Field>
            <Field label="Tool calls path (optional)" hint="Path to an array of tool calls, e.g. tool_calls. Each item needs a name; arguments and result are shown when present.">
              <input className={inputClass + ' font-mono'} value={toolCallsPath} onChange={(e) => setToolCallsPath(e.target.value)} placeholder="tool_calls" />
            </Field>
          </Card>

          <div className="flex gap-2">
            <Button type="submit" variant="primary" loading={busy}>Save connection</Button>
            <LinkButton to="/agents" variant="ghost">Cancel</LinkButton>
          </div>
        </form>
      )}
    </>
  );
}
