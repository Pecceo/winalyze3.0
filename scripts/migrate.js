/* eslint-disable @typescript-eslint/no-require-imports */
/* File: scripts/migrate.js
 * Usage: node scripts/migrate.js
 *
 * Requires:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - RPC exec_sql(sql text) if you want to run migrations programmatically.
 */

const fs = require('fs');
const path = require('path');

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

async function main() {
  const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const migrationFiles = [
    '20260213_0001_predictions_eval.sql',
    '20260214_0001_predictions_runtime_calibration.sql',
  ];

  for (const file of migrationFiles) {
    const sqlPath = path.join(__dirname, '..', 'supabase', 'migrations', file);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const { error } = await client.rpc('exec_sql', { sql });
    if (error) {
      console.error('Migration failed via RPC exec_sql.');

      console.error('If RPC is unavailable, run SQL manually from Supabase SQL editor / CLI.');

      console.error(error.message);
      process.exit(1);
    }

    // eslint-disable-next-line no-console
    console.log('Migration applied:', path.basename(sqlPath));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
