import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { ah, HttpError } from '../lib/http.js';

export const runsRouter = Router();

const listQuery = z.object({
  testId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

runsRouter.get('/', ah(async (req, res) => {
  const { testId, limit } = listQuery.parse(req.query);
  res.json(await db.testRun.findMany({
    where: {
      ...(testId ? { testId } : {}),
      test: { project: { userId: req.user!.id } },
    },
    orderBy: { startedAt: 'desc' },
    take: limit,
    select: {
      id: true, status: true, startedAt: true, durationMs: true, summary: true, errorType: true, errorMessage: true,
      test: { select: { id: true, name: true, agent: { select: { name: true } } } },
    },
  }));
}));

runsRouter.get('/:id', ah(async (req, res) => {
  const run = await db.testRun.findFirst({
    where: { id: req.params.id, test: { project: { userId: req.user!.id } } },
    include: {
      test: { select: { id: true, name: true, task: true, expectedOutcome: true, assertions: true,
        agent: { select: { id: true, name: true, url: true } } } },
    },
  });
  if (!run) throw new HttpError(404, 'Run not found');
  const previous = await db.testRun.findFirst({
    where: { testId: run.testId, startedAt: { lt: run.startedAt } },
    orderBy: { startedAt: 'desc' },
  });
  res.json({ ...run, previous });
}));
