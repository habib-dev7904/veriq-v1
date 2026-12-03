import type { Agent, DashboardData, Project, Run, RunDetailData, RunListItem, TestDetailData, TestListItem } from '../types';

export class ApiError extends Error {
  constructor(message: string, public issues?: { path: (string | number)[]; message: string }[]) {
    super(message);
  }
}

const API_BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      ...init,
    });
  } catch {
    throw new ApiError('Cannot reach the VERIQ API. Check your API server connection.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error?.message ?? `Request failed (${res.status})`, data?.error?.issues);
  return data as T;
}

const post = <T>(path: string, body?: unknown) =>
  req<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export type AuthUser = { id: string; email: string; name: string | null };

export const api = {
  me: () => req<{ user: AuthUser }>('/auth/me'),
  register: (body: { email: string; password: string; name?: string }) => post<{ user: AuthUser }>('/auth/register', body),
  login: (body: { email: string; password: string }) => post<{ user: AuthUser }>('/auth/login', body),
  googleLogin: (credential: string) => post<{ user: AuthUser }>('/auth/google', { credential }),
  logout: () => post<void>('/auth/logout'),
  dashboard: () => req<DashboardData>('/dashboard'),
  projects: () => req<Project[]>('/projects'),
  createProject: (name: string) => post<Project>('/projects', { name }),
  agents: () => req<Agent[]>('/agents'),
  createAgent: (body: unknown) => post<Agent>('/agents', body),
  deleteAgent: (id: string) => req<void>(`/agents/${id}`, { method: 'DELETE' }),
  tests: () => req<TestListItem[]>('/tests'),
  test: (id: string) => req<TestDetailData>(`/tests/${id}`),
  createTest: (body: unknown) => post<{ id: string }>('/tests', body),
  deleteTest: (id: string) => req<void>(`/tests/${id}`, { method: 'DELETE' }),
  runTest: (id: string) => post<Run>(`/tests/${id}/run`),
  runs: () => req<RunListItem[]>('/runs?limit=100'),
  run: (id: string) => req<RunDetailData>(`/runs/${id}`),
};
