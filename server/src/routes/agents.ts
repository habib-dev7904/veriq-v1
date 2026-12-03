import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { db } from '../db.js';
import { ah, HttpError } from '../lib/http.js';
import { maskHeaders } from '../lib/mask.js';
import { agentInput } from '../lib/schemas.js';

export const agentsRouter = Router();

const present = <T extends { headers: unknown }>(agent: T) => ({
  ...agent,
  headers: maskHeaders(agent.headers as Record<string, string>),
});

agentsRouter.get('/', ah(async (req, res) => {
  const agents = await db.agentConnection.findMany({
    where: { project: { userId: req.user!.id } },
    orderBy: { createdAt: 'desc' },
    include: { project: { select: { id: true, name: true } }, _count: { select: { tests: true } } },
  });
  res.json(agents.map(present));
}));

agentsRouter.post('/', ah(async (req, res) => {
  const data = agentInput.parse(req.body);
  const project = await db.project.findFirst({ where: { id: data.projectId, userId: req.user!.id } });
  if (!project) throw new HttpError(404, 'Project not found');
  const agent = await db.agentConnection.create({
    data: { ...data, headers: data.headers as Prisma.InputJsonValue },
  });
  res.status(201).json(present(agent));
}));

agentsRouter.delete('/:id', ah(async (req, res) => {
  const agent = await db.agentConnection.findFirst({
    where: { id: req.params.id, project: { userId: req.user!.id } },
    select: { id: true },
  });
  if (!agent) throw new HttpError(404, 'Agent not found');
  await db.agentConnection.delete({ where: { id: agent.id } });
  res.status(204).end();
}));
