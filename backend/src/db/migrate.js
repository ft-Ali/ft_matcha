import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from '../config/db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const schemaPath = join(__dirname, 'schema.sql');
  const sql = await readFile(schemaPath, 'utf-8');

  console.log('Application du schema...');
  await pool.query(sql);
  console.log('Schema applique avec succes.');
}

migrate()
  .catch((err) => {
    console.error('Echec de la migration :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
