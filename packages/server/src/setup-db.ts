import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function tableExists(tableName: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('id', { count: 'exact', head: true })
      .limit(1);
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

async function runMigrations() {
  const migrationsDir = path.join(__dirname, '../../supabase/migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  for (const file of files) {
    if (!file.endsWith('.sql')) continue;
    console.log(`Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    for (const stmt of statements) {
      try {
        const { error } = await supabase.rpc('exec_sql', { query: stmt + ';' });
        if (error) {
          console.error(`Error executing: ${stmt.substring(0, 80)}...`);
          console.error(error);
        }
      } catch (e: any) {
        console.error(`Failed to run statement: ${stmt.substring(0, 80)}...`);
        console.error(e?.message || e);
      }
    }
  }
}

async function main() {
  const exists = await tableExists('users');
  if (exists) {
    console.log('Tables already exist, skipping migration');
    return;
  }
  console.log('Tables not found, running migrations...');
  await runMigrations();
}

main().catch(console.error);
