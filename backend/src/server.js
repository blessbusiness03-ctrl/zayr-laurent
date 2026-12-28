import {config} from './config.js';
import {initDb,pool} from './db.js';
import app from './app.js';
try {
  await initDb();
} catch (err) {
  console.error('✗ Could not connect to the database:', err.message);
  console.error('  Check DATABASE_URL and that the Neon project is running.');
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`✓ Zayr Laurent API running at http://localhost:${config.port}/api`);
  console.log(`  Allowed frontend: ${config.clientOrigins.join(', ')}`);
});

// Render deploy/restart par aaram se band ho
process.on('SIGTERM', () => {
  server.close(() => pool.end().then(() => process.exit(0)));
});
