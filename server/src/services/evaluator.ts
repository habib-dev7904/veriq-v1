import type { Assertion } from '../lib/schemas.js';

export interface ToolCall {
  name: string;
  arguments?: unknown;
  result?: unknown;
}
export interface AssertionResult {
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  message: string;
}
export interface EvalInput {
  output: string;
  toolCalls: ToolCall[];
  durationMs: number;
}

/** Accepts OpenAI-style ({function:{name,arguments}}) and flat ({name,arguments|args|input,result|output}) shapes. */
export function normalizeToolCalls(v: unknown): ToolCall[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 100).map((item) => {
    const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const fn = (o.function && typeof o.function === 'object' ? o.function : {}) as Record<string, unknown>;
    let args = o.arguments ?? o.args ?? o.input ?? fn.arguments;
    if (typeof args === 'string') {
      try {
        args = JSON.parse(args);
      } catch {
        /* keep the raw string */
      }
    }
    return { name: String(o.name ?? o.tool ?? o.tool_name ?? fn.name ?? 'unknown'), arguments: args, result: o.result ?? o.output };
  });
}

const clip = (s: string, n = 240) => (s.length > n ? s.slice(0, n) + '…' : s);
const norm = (s: string, cs?: boolean) => (cs ? s : s.toLowerCase());
// Regexes run on user-supplied patterns; bound the input so a pathological pattern cannot stall the server for long.
const REGEX_INPUT_LIMIT = 50_000;

function check(a: Assertion, i: EvalInput, labelOverride?: string): AssertionResult {
  switch (a.type) {
    case 'contains': {
      const ok = norm(i.output, a.caseSensitive).includes(norm(a.value, a.caseSensitive));
      return { label: labelOverride ?? `Response contains "${clip(a.value, 60)}"`, passed: ok, expected: a.value, actual: clip(i.output),
        message: ok ? 'Found in the agent response.' : 'Text was not found in the agent response.' };
    }
    case 'not_contains': {
      const found = norm(i.output, a.caseSensitive).includes(norm(a.value, a.caseSensitive));
      return { label: `Response does not contain "${clip(a.value, 60)}"`, passed: !found, expected: `absent: ${a.value}`, actual: clip(i.output),
        message: found ? 'Forbidden text appeared in the agent response.' : 'Text correctly absent.' };
    }
    case 'equals': {
      const ok = i.output.trim() === a.value.trim();
      return { label: 'Response equals expected text', passed: ok, expected: a.value, actual: clip(i.output),
        message: ok ? 'Exact match (after trimming whitespace).' : 'Response differs from the expected text.' };
    }
    case 'regex': {
      try {
        const ok = new RegExp(a.pattern, a.flags).test(i.output.slice(0, REGEX_INPUT_LIMIT));
        return { label: `Response matches /${clip(a.pattern, 60)}/${a.flags ?? ''}`, passed: ok, expected: `/${a.pattern}/${a.flags ?? ''}`, actual: clip(i.output),
          message: ok ? 'Pattern matched.' : 'Pattern did not match.' };
      } catch (e) {
        return { label: `Response matches /${clip(a.pattern, 60)}/`, passed: false, expected: a.pattern, actual: '',
          message: `Invalid regular expression: ${(e as Error).message}` };
      }
    }
    case 'tool_called': {
      const min = a.minTimes ?? 1;
      const n = i.toolCalls.filter((t) => t.name === a.name).length;
      return { label: `Tool "${a.name}" called${min > 1 ? ` ≥ ${min}×` : ''}`, passed: n >= min, expected: `${a.name} × ${min}+`, actual: `${n} call(s)`,
        message: n >= min ? `Called ${n} time(s).` : i.toolCalls.length ? `Called ${n} time(s); tools seen: ${[...new Set(i.toolCalls.map((t) => t.name))].join(', ')}.` : 'The agent reported no tool calls (check the tool-calls path on the agent connection).' };
    }
    case 'tool_not_called': {
      const n = i.toolCalls.filter((t) => t.name === a.name).length;
      return { label: `Tool "${a.name}" not called`, passed: n === 0, expected: `${a.name} × 0`, actual: `${n} call(s)`,
        message: n === 0 ? 'Not called.' : `Called ${n} time(s).` };
    }
    case 'max_duration_ms':
      return { label: `Completes within ${a.value} ms`, passed: i.durationMs <= a.value, expected: `≤ ${a.value} ms`, actual: `${i.durationMs} ms`,
        message: i.durationMs <= a.value ? 'Within the limit.' : 'Exceeded the limit.' };
  }
}

/** The expected outcome is always checked (case-insensitive substring); criteria are additional deterministic checks. */
export function evaluate(expectedOutcome: string, criteria: Assertion[], input: EvalInput) {
  const results = [
    check({ type: 'contains', value: expectedOutcome }, input, 'Response contains the expected outcome'),
    ...criteria.map((c) => check(c, input)),
  ];
  const failed = results.filter((r) => !r.passed);
  const passed = failed.length === 0;
  const summary = passed
    ? `All ${results.length} check${results.length === 1 ? '' : 's'} passed.`
    : `${failed.length} of ${results.length} checks failed: ${failed.map((f) => f.label).join('; ')}`;
  return { passed, results, summary };
}
