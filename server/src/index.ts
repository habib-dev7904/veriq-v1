import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import { env } from './env.js';
import { requireAuth, requireTrustedOrigin } from './lib/auth.js';
import { errorHandler, notFound } from './lib/http.js';
import { agentsRouter } from './routes/agents.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { demoRouter } from './routes/demo.js';
import { runsRouter } from './routes/runs.js';
import { testsRouter } from './routes/tests.js';

const app = express();
const allowedOrigins = env.corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', requireTrustedOrigin);
app.use('/api/auth', authRouter);
app.use('/api', requireAuth, dashboardRouter);
app.use('/api/agents', requireAuth, agentsRouter);
app.use('/api/tests', requireAuth, testsRouter);
app.use('/api/runs', requireAuth, runsRouter);
if (env.enableDemoAgent) app.use('/demo', demoRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(env.port, () => console.log(`VERIQ API listening on http://localhost:${env.port}`));
