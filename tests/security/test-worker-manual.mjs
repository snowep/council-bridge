const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const TEST_DIR = path.join(process.cwd(), '.secrets', 'test-race');
const NONCE_STORE_FILE = path.join(TEST_DIR, 'nonces', 'used-nonces.jsonl');
const LOCK_DB_PATH = path.join(TEST_DIR, '.nonces-lock.db');

const script = `import { checkAndConsumeNonceFile } from "./src/auth/founder.js";
import { mkdirSync } from "fs";
import { join } from "path";

mkdirSync(join("${TEST_DIR}", "nonces"), { recursive: true });
process.env.FOUNDER_NONCE_STORE_PATH = "${NONCE_STORE_FILE}";
process.env.FOUNDER_NONCE_LOCK_DB = "${LOCK_DB_PATH}";

try {
  const result = checkAndConsumeNonceFile("k", "op", "n1", Date.now());
  console.log(JSON.stringify({ acquired: result, nonce: "n1" }));
} catch (e) {
  console.log(JSON.stringify({ acquired: false, error: e.message }));
}
process.exit(0);`;

fs.mkdirSync(TEST_DIR, { recursive: true });
fs.mkdirSync(path.join(TEST_DIR, 'nonces'), { recursive: true });
fs.writeFileSync(path.join(TEST_DIR, 'test-worker.mjs'), script);

const res = spawnSync('node', [path.join(TEST_DIR, 'test-worker.mjs')], { encoding: 'utf8' });
console.log('STDOUT:', res.stdout);
console.log('STDERR:', res.stderr);
console.log('EXIT:', res.status);
