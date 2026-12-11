import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { missionsRouter } from './modules/missions/missions.routes.js';
import { challengesRouter } from './modules/challenges/challenges.routes.js';
import { progressRouter } from './modules/progress/progress.routes.js';
import { leaderboardRouter } from './modules/leaderboard/leaderboard.routes.js';
import { certificatesRouter } from './modules/certificates/certificates.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { gameRouter } from './modules/game/game.routes.js';

function sanitizeObject(obj: unknown): void {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    for (const item of obj) sanitizeObject(item);
    return;
  }
  const record = obj as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete record[key];
    } else {
      sanitizeObject(record[key]);
    }
  }
}

function noSqlSanitizer(req: Request, _res: Response, next: NextFunction): void {
  sanitizeObject(req.body);
  sanitizeObject(req.query);
  sanitizeObject(req.params);
  next();
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(noSqlSanitizer);

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 180,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'prompt-quest-api',
        model: env.GEMINI_MODEL,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/missions', missionsRouter);
  app.use('/api/v1/challenges', challengesRouter);
  app.use('/api/v1/progress', progressRouter);
  app.use('/api/v1/leaderboard', leaderboardRouter);
  app.use('/api/v1/certificates', certificatesRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/game', gameRouter);

  // Serve built React frontend in single-service production (e.g., Render)
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const candidateDistPaths = [
    path.resolve(__dirname, '../../client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
  ];
  const clientDistPath = candidateDistPaths.find((p) =>
    fs.existsSync(path.join(p, 'index.html'))
  );
  if (clientDistPath) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
