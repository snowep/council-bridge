const fs = await import('fs/promises');
const path = '.secrets/founder-keys.json';

process.env.AUTH_MODE = 'production';
process.env.SESSION_SECRET = 'a'.repeat(32);
process.env.LOCAL_SINGLE_USER_MODE = 'false';

// First run - no keys
let mod = await import('./src/auth/index.js');
let result = mod.validateFounderKeyConfiguration();
console.log('No keys:', JSON.stringify(result));

// Write corrupted file
await fs.mkdir('.secrets', { recursive: true });
await fs.writeFile(path, '{ invalid json', 'utf8');

mod = await import('./src/auth/index.js');
result = mod.validateFounderKeyConfiguration();
console.log('Corrupted:', JSON.stringify(result));

// Write valid keys
await fs.writeFile(path, JSON.stringify({ public_key: 'test', private_key_pem: 'test', key_id: 'test' }), 'utf8');

mod = await import('./src/auth/index.js');
result = mod.validateFounderKeyConfiguration();
console.log('Valid:', JSON.stringify(result));