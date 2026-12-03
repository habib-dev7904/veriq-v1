import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { db } from '../db.js';
import { ah, HttpError } from '../lib/http.js';
import { testInput } from '../lib/schemas.js';
import { executeRun } from '../services/runner.js';

export const testsRouter = Router();

testsRouter.get('/', ah(async (req, res) => {
  const tests = await db.testCase.findMany({
    where: { project: { userId: req.user!.id } },
    orderBy: { createdAt: 'desc' },
    include: {
      agent: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
      runs: { orderBy: { startedAt: 'desc' }, take: 1, select: { id: true, status: true, startedAt: true, durationMs: true } },
      _count: { select: { runs: true } },
    },
  });
  res.json(tests.map(({ runs, ...test }) => ({ ...test, lastRun: runs[0] ?? null })));
}));

testsRouter.get('/:id', ah(async (req, res) => {
  const test = await db.testCase.findFirst({
    where: { id: req.params.id, project: { userId: req.user!.id } },
    include: {
      agent: { select: { id: true, name: true, url: true, method: true } },
      project: { select: { id: true, name: true } },
      runs: { orderBy: { startedAt: 'desc' }, take: 50 },
    },
  });
  if (!test) throw new HttpError(404, 'Test not found');
  res.json(test);
}));

testsRouter.post('/', ah(async (req, res) => {
  const data = testInput.parse(req.body);
  const agent = await db.agentConnection.findFirst({
    where: { id: data.agentId, project: { userId: req.user!.id } },
  });
  if (!agent) throw new HttpError(404, 'Agent connection not found');
  const test = await db.testCase.create({
    data: { ...data, projectId: agent.projectId, assertions: data.assertions as Prisma.InputJsonValue },
  });
  res.status(201).json(test);
}));

testsRouter.delete('/:id', ah(async (req, res) => {
  const test = await db.testCase.findFirst({
    where: { id: req.params.id, project: { userId: req.user!.id } },
    select: { id: true },
  });
  if (!test) throw new HttpError(404, 'Test not found');
  await db.testCase.delete({ where: { id: test.id } });
  res.status(204).end();
}));

testsRouter.post('/:id/run', ah(async (req, res) => {
  const test = await db.testCase.findFirst({
    where: { id: req.params.id, project: { userId: req.user!.id } },
    select: { id: true },
  });
  if (!test) throw new HttpError(404, 'Test not found');
  res.status(201).json(await executeRun(test.id));
}));
