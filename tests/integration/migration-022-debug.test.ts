import { test } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { MigrationRegistry } from '../../src/migration-runner/registry.js';
import { MigrationLedger } from '../../src/migration-runner/ledger.js';
import { BackupManager } from '../../src/migration-runner/backup.js';
import { Validator } from '../../src/migration-runner/validator.js';
import { MigrationExecutor, ConsoleLogger } from '../../src/migration-runner/executor.js';

test('debug migration 022 batch execution', async () => {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  // Same setup as Scenario 6 but WITH credential_id column (no DEFAULT for created_at)
  db.exec('CREATE TABLE runtime_sessions (runtime TEXT PRIMARY KEY, session_id TEXT UNIQUE NOT NULL, connection_status TEXT NOT NULL DEFAULT "disconnected", generation INTEGER DEFAULT 0, credential_id TEXT, created_at TEXT, updated_at TEXT);');
  db.exec('CREATE TABLE runtime_session_history (original_session_id TEXT PRIMARY KEY, runtime TEXT NOT NULL, session_id TEXT NOT NULL, connection_status TEXT NOT NULL, generation INTEGER DEFAULT 0, credential_id TEXT, disconnected_at TEXT NOT NULL, created_at TEXT, updated_at TEXT);');
  
  const registry = new MigrationRegistry({ directory: 'migrations' });
  const ledger = new MigrationLedger(db);
  ledger.initialize();
  const executor = new MigrationExecutor(db, registry, ledger, new BackupManager('data/backups'), new Validator(db), new ConsoleLogger());

  // Apply 021 first
  const m021 = registry.getById('021')!;
  ledger.recordSuccess('021', m021.filename, m021.checksum, 100, '', 'system');
  
  console.log('Before 022:');
  console.log('rs cols:', db.prepare('PRAGMA table_info(runtime_sessions)').all().map(c => c.name));
  console.log('rsh cols:', db.prepare('PRAGMA table_info(runtime_session_history)').all().map(c => c.name));
  
  // Now batch execute 022
  const results = await executor.executeAll(['022'], { createBackup: false });
  
  console.log('Results:', results.map(r => ({ success: r.success, error: r.error?.message })));
  
  console.log('After 022:');
  console.log('rs cols:', db.prepare('PRAGMA table_info(runtime_sessions)').all().map(c => c.name));
  console.log('rsh cols:', db.prepare('PRAGMA table_info(runtime_session_history)').all().map(c => c.name));
  
  db.close();
});
