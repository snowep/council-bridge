import { checkAndConsumeNonceFile, resetNonceLockStore } from './src/auth/founder.js';
import { mkdirSync } from 'fs';
import { join } from 'path';

const TEST_DIR = join(process.cwd(), '.secrets', 'test-race');
const NONCE_STORE_FILE = join(TEST_DIR, 'nonces', 'used-nonces.jsonl');
const LOCK_DB_PATH = join(TEST_DIR, '.nonces-lock.db');

mkdirSync(join(TEST_DIR, 'nonces'), { recursive: true });

process.env.FOUNDER_NONCE_STORE_PATH = NONCE_STORE_FILE;
process.env.FOUNDER_NONCE_LOCK_DB = LOCK_DB_PATH;

resetNonceLockStore();

console.log('loaded:', typeof checkAndConsumeNonceFile);
const r = checkAndConsumeNonceFile('test-key', 'bootstrap', 'nonce-123', Date.now());
console.log('result:', r);