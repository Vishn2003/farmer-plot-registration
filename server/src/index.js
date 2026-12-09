import { createApp } from './app.js';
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
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${env.port}`);
  });
}

start();
