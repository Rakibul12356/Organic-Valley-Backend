import { prisma } from '../config/database.js';

export const getHealth = async (_req, res) => {
  let database = 'disconnected';

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'connected';
  } catch {
    database = 'disconnected';
  }

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database,
  });
};
