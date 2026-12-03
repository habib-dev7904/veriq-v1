// DEMO DATA — creates a clearly labelled demo project pointing at the built-in demo agent (/demo/agent).
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const port = process.env.PORT ?? 3001;

async function main() {
  if (await db.project.findFirst({ where: { name: '[Demo] Support agent' } })) {
    console.log('Demo data already present.');
    return;
  }
  const firstUser = await db.user.findFirst({ orderBy: { createdAt: 'asc' }, select: { id: true } });
  const project = await db.project.create({
    data: { name: '[Demo] Support agent', ...(firstUser ? { userId: firstUser.id } : {}) },
  });
  const agent = await db.agentConnection.create({
    data: {
      projectId: project.id,
      name: '[Demo] Built-in demo agent',
      url: `http://localhost:${port}/demo/agent`,
      method: 'POST',
      headers: {},
      bodyTemplate: JSON.stringify({ input: '{{task}}' }, null, 2),
      timeoutMs: 10000,
      outputPath: 'output',
      toolCallsPath: 'tool_calls',
    },
  });
  const base = { projectId: project.id, agentId: agent.id };
  await db.testCase.createMany({
    data: [
      { ...base, name: '[Demo] Weather lookup', task: 'What is the weather in Lisbon?', expectedOutcome: '18°C',
        assertions: [{ type: 'tool_called', name: 'get_weather' }, { type: 'max_duration_ms', value: 2000 }] },
      { ...base, name: '[Demo] Refund order 48213', task: 'Please refund order #48213', expectedOutcome: 'Refund of $42 issued',
        assertions: [{ type: 'tool_called', name: 'lookup_order' }, { type: 'tool_called', name: 'issue_refund' }] },
      { ...base, name: '[Demo] Refund order 48210 (expected to fail)', task: 'Please refund order #48210', expectedOutcome: 'Refund of $42 issued',
        assertions: [{ type: 'tool_called', name: 'issue_refund' }] },
    ],
  });
  console.log('Seeded demo project, agent, and 3 tests.');
}

main().finally(() => db.$disconnect());
