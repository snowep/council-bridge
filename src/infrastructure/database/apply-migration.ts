// Migration script to add rejected_at columns to deliverables table
// This fixes the schema mismatch between code and database

import Database from 'better-sqlite3';

const db = new Database('data/council.db');

console.log('Applying migration 024 - adding rejected_at columns...');

// Check if rejected_at exists
const cols = db.pragma('table_info(deliverables)') as any[];
const hasRejectedAt = cols.some((c: any) => c.name === 'rejected_at');
console.log('Has rejected_at:', hasRejectedAt);

if (!hasRejectedAt) {
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('BEGIN IMMEDIATE TRANSACTION;');

  db.exec("ALTER TABLE deliverables ADD COLUMN rejected_at TEXT;");
  db.exec("ALTER TABLE deliverables ADD COLUMN rejected_by_type TEXT CHECK (rejected_by_type IN ('founder', 'council', 'division_head'));");
  db.exec("ALTER TABLE deliverables ADD COLUMN rejected_by_id TEXT;");

  db.exec('COMMIT;');
  db.exec('PRAGMA foreign_keys = ON;');

  console.log('Migration applied successfully');
}

// Verify
const newCols = db.pragma('table_info(deliverables)') as any[];
console.log('\nVerifying columns:');
['rejected_at', 'rejected_by_type', 'rejected_by_id', 'designated_by_type', 'designated_by_id', 'designated_at'].forEach(name => {
  const col = newCols.find((c: any) => c.name === name);
  console.log(' ', name + ':', col ? 'OK' : 'MISSING');
});

db.close();