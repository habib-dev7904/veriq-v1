import { Prisma } from '@prisma/client';
import { db } from '../db.js';
import { env } from '../env.js';
import { HttpError } from '../lib/http.js';
import { getPath } from '../lib/jsonPath.js';
import { maskHeaders } from '../lib/mask.js';
import { assertSafeUrl, UnsafeUrlError } from '../lib/safeFetch.js';
import type { Assertion } from '../lib/schemas.js';
import { evaluate, normalizeToolCalls } from './evaluator.js';

/** Replaces {{task}} inside string values only, so the task can never break out of the JSON structure. */
function render(node: unknown, task: string): unknown {
  if (typeof node === 'string') return node.split('{{task}}').join(task);
  if (Array.isArray(node)) return node.map((n) => render(n, task));
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, render(v, task)]));
  }
  return node;
}

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

export async function executeRun(testId: string) {
  const test = await db.testCase.findUnique({ where: { id: testId }, include: { agent: true } });
  if (!test) throw new HttpError(404, 'Test not found');
  const agent = test.agent;

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
    ...(agent.headers as Record<string, string>),
  };
  const body = render(JSON.parse(agent.bodyTemplate), test.task);

  const run = await db.testRun.create({
    data: {
      testId,
      status: 'RUNNING',
      // Snapshot is stored with credentials masked.
      requestSnapshot: asJson({ method: agent.method, url: agent.url, headers: maskHeaders(headers), body }),
    },
  });

  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);
  const finish = (data: Prisma.TestRunUpdateInput) =>
    db.testRun.update({ where: { id: run.id }, data: { durationMs: elapsed(), ...data } });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), agent.timeoutMs);
  try {
    await assertSafeUrl(agent.url);
    const res = await fetch(agent.url, {
      method: agent.method,
      headers,
      body: JSON.stringify(body),
      signal: ctrl.signal,
      redirect: 'manual',
    });
    const text = await res.text();
    const duration = elapsed();

    if (text.length > env.maxResponseChars) {
      return await finish({ status: 'ERROR', httpStatus: res.status, errorType: 'response_too_large',
        errorMessage: `Agent response exceeded ${env.maxResponseChars.toLocaleString()} characters.` });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = undefined;
    }
    const root = parsed ?? text;

    if (res.status < 200 || res.status >= 300) {
      return await finish({ status: 'ERROR', httpStatus: res.status, responseBody: asJson(root), errorType: 'http',
        errorMessage: res.status >= 300 && res.status < 400
          ? `Agent responded with a redirect (HTTP ${res.status}); redirects are not followed.`
          : `Agent responded with HTTP ${res.status}.` });
    }

    const mapped = getPath(root, agent.outputPath);
    if (mapped === undefined || mapped === null) {
      return await finish({ status: 'ERROR', httpStatus: res.status, responseBody: asJson(root), errorType: 'mapping',
        errorMessage: `Output path "${agent.outputPath}" was not found in the agent response. Check the response mapping on the agent connection.` });
    }
    const output = typeof mapped === 'string' ? mapped : JSON.stringify(mapped, null, 2);
    const toolCalls = agent.toolCallsPath ? normalizeToolCalls(getPath(root, agent.toolCallsPath)) : [];

    const ev = evaluate(test.expectedOutcome, test.assertions as Assertion[], { output, toolCalls, durationMs: duration });
    return await finish({
      status: ev.passed ? 'PASSED' : 'FAILED',
      httpStatus: res.status,
      responseBody: asJson(root),
      output,
      toolCalls: asJson(toolCalls),
      assertionResults: asJson(ev.results),
      summary: ev.summary,
    });
  } catch (err) {
    const e = err as Error & { cause?: { message?: string } };
    if (e.name === 'AbortError') {
      return await finish({ status: 'ERROR', errorType: 'timeout', errorMessage: `Agent did not respond within ${agent.timeoutMs} ms.` });
    }
    if (e instanceof UnsafeUrlError) {
      return await finish({ status: 'ERROR', errorType: 'blocked_url', errorMessage: e.message });
    }
    return await finish({ status: 'ERROR', errorType: 'network', errorMessage: `Could not reach the agent: ${e.cause?.message ?? e.message}` });
  } finally {
    clearTimeout(timer);
  }
}
