import 'dotenv/config';
import { prisma, disconnectDatabase } from '../src/config/database.js';

try {
  const tables = await prisma.$queryRaw`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;
  console.log('TABLES:', JSON.stringify(tables, null, 2));

  const userCount = await prisma.user.count().catch((e) => ({ error: e.message }));
  console.log('USER_COUNT:', userCount);
} catch (error) {
  console.error('CHECK_FAILED:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
