import { createApp } from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';
import { initDatabase } from './db/init.js';

async function start() {
  try {
    await initDatabase();
  } catch (err) {
    console.warn(
      `Warning: Could not initialize PostgreSQL on startup (${err.message}). Verify DATABASE_URL in server/.env.`
    );
  }

  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`Received ${signal}, closing server...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
