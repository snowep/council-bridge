import { createDatabase } from '../../src/database.js';
import { createExecutionPermitManager } from '../../src/runtime/runtime-execution-guards.js';
import { RuntimeLifecycleManager } from '../../src/runtime/lifecycle.js';

const db = createDatabase(':memory:');

console.log('Testing runtime_sessions table schema...');
const stmt = db.db.prepare('SELECT sql FROM sqlite_master WHERE type = \'table\' AND name = \'runtime_sessions\'');
const session = stmt.get();
console.log('Table schema:', session?.sql);

// First, connect a runtime session using the lifecycle manager
const lifecycle = new RuntimeLifecycleManager(db);
const connectResult = lifecycle.connect({ runtime: 'claude', clientIp: '127.0.0.1' });
console.log('Connect result:', JSON.stringify(connectResult, null, 2));

if (!connectResult.success) {
  console.error('Failed to connect runtime:', connectResult.error);
  process.exit(1);
}

const sessionId = connectResult.state?.sessionId;
console.log('Session ID:', sessionId);

// Check session row
const sessionRow = db.stmt.getRuntimeSessionBySession.get(sessionId);
console.log('Session row:', JSON.stringify(sessionRow, null, 2));

// Now test the permit manager with the connected session
const permitManager = createExecutionPermitManager(db);

const result = await permitManager.validateGeneration({
  runtime: 'claude',
  session_id: sessionId,
  owner_type: 'founder',
  owner_id: 'test',
  permissions: [],
  expires_at: Date.now() + 60000,
  issued_at: Date.now()
}, undefined);

console.log('Validation result:', JSON.stringify(result, null, 2));

// Test stale generation detection
const staleCheck = permitManager.checkStaleGeneration(sessionId, 0);
console.log('Stale check (gen 0 vs current):', JSON.stringify(staleCheck, null, 2));

const freshCheck = permitManager.checkStaleGeneration(sessionId, 999);
console.log('Stale check (gen 999 vs current):', JSON.stringify(freshCheck, null, 2));

db.close();
