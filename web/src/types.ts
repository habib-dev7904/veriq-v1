export type RunStatus = 'RUNNING' | 'PASSED' | 'FAILED' | 'ERROR';

export type Assertion =
  | { type: 'contains' | 'not_contains'; value: string; caseSensitive?: boolean }
  | { type: 'equals'; value: string }
  | { type: 'regex'; pattern: string; flags?: string }
  | { type: 'tool_called'; name: string; minTimes?: number }
  | { type: 'tool_not_called'; name: string }
  | { type: 'max_duration_ms'; value: number };

export interface ToolCall { name: string; arguments?: unknown; result?: unknown }
export interface AssertionResult { label: string; passed: boolean; expected: string; actual: string; message: string }

export interface Run {
  id: string;
  testId: string;
  status: RunStatus;
  startedAt: string;
  durationMs: number | null;
  httpStatus: number | null;
  requestSnapshot: { method: string; url: string; headers: Record<string, string>; body: unknown };
  responseBody: unknown;
  output: string | null;
  toolCalls: ToolCall[];
  assertionResults: AssertionResult[];
  summary: string | null;
  errorType: string | null;
  errorMessage: string | null;
}

export interface RunListItem {
  id: string;
  status: RunStatus;
  startedAt: string;
  durationMs: number | null;
  summary?: string | null;
  errorMessage?: string | null;
  test: { id: string; name: string; agent: { name: string } };
}

export interface Project { id: string; name: string }
export interface DashboardData {
  totals: { tests: number; passing: number; failing: number; notRun: number; agents: number };
  projects: { id: string; name: string; agents: number; tests: number; passing: number; failing: number }[];
  recentRuns: RunListItem[];
}
export interface Agent {
  id: string; name: string; url: string; method: string; headers: Record<string, string>;
  timeoutMs: number; outputPath: string; toolCallsPath: string | null;
  project: Project; _count: { tests: number };
}
export interface TestListItem {
  id: string; name: string; task: string; expectedOutcome: string;
  agent: { id: string; name: string }; project: Project; _count: { runs: number };
  lastRun: { id: string; status: RunStatus; startedAt: string; durationMs: number | null } | null;
}
export interface TestDetailData {
  id: string; name: string; task: string; expectedOutcome: string; assertions: Assertion[];
  agent: { id: string; name: string; url: string; method: string }; project: Project; runs: Run[];
}
export interface RunDetailData extends Run {
  test: { id: string; name: string; task: string; expectedOutcome: string; assertions: Assertion[]; agent: { id: string; name: string; url: string } };
  previous: Run | null;
}
