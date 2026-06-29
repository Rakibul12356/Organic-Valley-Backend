import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';

const startServer = async () => {
  try {
    await connectDatabase();
    console.log('PostgreSQL connected via Prisma');
  } catch (error) {
    console.error('PostgreSQL connection failed:', error.message);
    console.error('Ensure PostgreSQL is running and DATABASE_URL is correct.');
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
    console.log(`API base: http://localhost:${env.port}/api`);
  });
};

startServer();
