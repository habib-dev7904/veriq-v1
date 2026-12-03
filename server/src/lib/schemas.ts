import { z } from 'zod';

const isJsonWithTask = (s: string) => {
  try {
    JSON.parse(s);
  } catch {
    return false;
  }
  return s.includes('{{task}}');
};

const text = z.string().trim().min(1).max(2000);

export const assertionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('contains'), value: text, caseSensitive: z.boolean().optional() }),
  z.object({ type: z.literal('not_contains'), value: text, caseSensitive: z.boolean().optional() }),
  z.object({ type: z.literal('equals'), value: text }),
  z.object({
    type: z.literal('regex'),
    pattern: z.string().min(1).max(200),
    flags: z.string().regex(/^[gimsuy]*$/).max(6).optional(),
  }),
  z.object({ type: z.literal('tool_called'), name: text, minTimes: z.number().int().min(1).max(100).optional() }),
  z.object({ type: z.literal('tool_not_called'), name: text }),
  z.object({ type: z.literal('max_duration_ms'), value: z.number().int().min(1).max(600000) }),
]);
export type Assertion = z.infer<typeof assertionSchema>;

export const projectInput = z.object({ name: z.string().trim().min(1).max(80) });

export const agentInput = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  url: z.string().trim().url().refine((u) => /^https?:\/\//i.test(u), 'URL must start with http:// or https://'),
  method: z.enum(['POST', 'PUT', 'PATCH']).default('POST'),
  headers: z
    .record(z.string().regex(/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/, 'Invalid header name'), z.string().max(4000))
    .default({}),
  bodyTemplate: z.string().max(20000).refine(isJsonWithTask, 'Body template must be valid JSON and include {{task}}'),
  timeoutMs: z.number().int().min(1000).max(120000).default(30000),
  outputPath: z.string().trim().min(1).max(200),
  toolCallsPath: z.string().trim().max(200).optional().transform((v) => v || undefined),
});

export const testInput = z.object({
  name: z.string().trim().min(1).max(120),
  agentId: z.string().min(1),
  task: z.string().trim().min(1).max(10000),
  expectedOutcome: z.string().trim().min(1).max(2000),
  assertions: z.array(assertionSchema).max(20).default([]),
});
