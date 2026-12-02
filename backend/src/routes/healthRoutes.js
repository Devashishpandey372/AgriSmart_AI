import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  const database = getDatabaseStatus();
  const isHealthy = database.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'agrismart-ai-backend',
    phase: 1,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  });
});

export default router;
