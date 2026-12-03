import { Router } from 'express';
import { db } from '../db.js';
import { ah } from '../lib/http.js';
import { projectInput } from '../lib/schemas.js';

export const dashboardRouter = Router();

async function ensureDefaultProject(userId: string) {
  if ((await db.project.count({ where: { userId } })) === 0) {
    await db.project.create({ data: { name: 'My first project', userId } });
  }
}

dashboardRouter.get('/projects', ah(async (req, res) => {
  const userId = req.user!.id;
  await ensureDefaultProject(userId);
  res.json(await db.project.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true },
  }));
}));

dashboardRouter.post('/projects', ah(async (req, res) => {
  const { name } = projectInput.parse(req.body);
  res.status(201).json(await db.project.create({ data: { name, userId: req.user!.id } }));
}));

dashboardRouter.get('/dashboard', ah(async (req, res) => {
  const userId = req.user!.id;
  await ensureDefaultProject(userId);
  const [projects, tests, recentRuns] = await Promise.all([
    db.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { agents: true, tests: true } } },
    }),
    db.testCase.findMany({
      where: { project: { userId } },
      select: { projectId: true, runs: { orderBy: { startedAt: 'desc' }, take: 1, select: { status: true } } },
    }),
    db.testRun.findMany({
      where: { test: { project: { userId } } },
      orderBy: { startedAt: 'desc' },
      take: 10,
      select: {
        id: true, status: true, startedAt: true, durationMs: true, summary: true, errorMessage: true,
        test: { select: { id: true, name: true, agent: { select: { name: true } } } },
      },
    }),
  ]);

  const byProject = new Map<string, { passing: number; failing: number }>();
  const totals = { tests: tests.length, passing: 0, failing: 0, notRun: 0 };
  for (const t of tests) {
    const status = t.runs[0]?.status;
    const projectTotals = byProject.get(t.projectId) ?? { passing: 0, failing: 0 };
    if (status === 'PASSED') { totals.passing++; projectTotals.passing++; }
    else if (status === 'FAILED' || status === 'ERROR') { totals.failing++; projectTotals.failing++; }
    else totals.notRun++;
    byProject.set(t.projectId, projectTotals);
  }
  const agentCount = projects.reduce((count, project) => count + project._count.agents, 0);

  res.json({
    totals: { ...totals, agents: agentCount },
    projects: projects.map((project) => ({
      id: project.id, name: project.name, agents: project._count.agents, tests: project._count.tests,
      passing: byProject.get(project.id)?.passing ?? 0, failing: byProject.get(project.id)?.failing ?? 0,
    })),
    recentRuns,
  });
}));
