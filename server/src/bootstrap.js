import { initDatabase, pool } from './db.js';

try {
  await initDatabase();
  console.log('Database ready');

  await import('./index.js');
} catch (error) {
  console.error('Startup failed:', error);
  await pool.end();
  process.exit(1);
}
