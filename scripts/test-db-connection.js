import 'dotenv/config';
import { prisma, disconnectDatabase } from '../src/config/database.js';

try {
  const result = await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log('CONNECTION_OK', result);
} catch (error) {
  console.error('CONNECTION_FAILED:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
