import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PASSWORD = 'Punnu@Node790';
const PROJECT_REF = 'ltbhqicjtcmttogesllk';

async function runMigrations(connectionParams) {
  const client = new pg.Client({ ...connectionParams, ssl: { rejectUnauthorized: false } });
  await client.connect();
  console.log('Connected to database');

  const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations');
  const files = fs.readdirSync(migrationsDir).sort();
  
  for (const file of files) {
    if (!file.endsWith('.sql')) continue;
    console.log(`Applying: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    try {
      await client.query(sql);
      console.log(`  OK`);
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log(`  Already exists`);
      } else if (err.message.includes('duplicate key')) {
        console.log(`  Already exists (dup key)`);
      } else {
        console.error(`  Error: ${err.message}`);
      }
    }
  }

  await client.end();
  console.log('Migrations complete');
}

async function main() {
  const attempts = [
    { host: 'db.' + PROJECT_REF + '.supabase.co', port: 5432, user: 'postgres', password: PASSWORD, database: 'postgres', connectionTimeoutMillis: 10000 },
    { host: 'aws-0-us-west-1.pooler.supabase.com', port: 6543, user: 'postgres.' + PROJECT_REF, password: PASSWORD, database: 'postgres', connectionTimeoutMillis: 10000 },
    { host: 'aws-0-us-west-1.pooler.supabase.com', port: 6543, user: 'postgres', password: PASSWORD, database: 'postgres', connectionTimeoutMillis: 10000 },
  ];

  for (const params of attempts) {
    try {
      console.log(`Trying: ${params.user}@${params.host}:${params.port}/${params.database}`);
      await runMigrations(params);
      return;
    } catch (err) {
      console.log(`Failed: ${err.message}`);
    }
  }
  console.log('All connection attempts failed');
}

main().catch(console.error);
