// `npm run reset-db` — saare orders mita kar products ko shuruaati haalat mein le aata hai.
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { freshState } from '../db.js';

await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
await fs.writeFile(config.dataFile, JSON.stringify(freshState(), null, 2), 'utf8');
console.log('✓ Database reset ho gayi:', config.dataFile);
