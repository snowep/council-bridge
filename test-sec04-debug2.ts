process.env.AUTH_MODE = 'production';
process.env.SESSION_SECRET = 'a'.repeat(32);
process.env.LOCAL_SINGLE_USER_MODE = 'false';
const fs = await import('fs/promises');
const path = '.secrets/founder-keys.json';

// Test 1: Corrupted key file
await fs.writeFile(path, '{ invalid json', 'utf8');
const mod1 = await import('./src/auth/index.js');
const result1 = mod1.validateFounderKeyConfiguration();
console.log('Corrupted file test:', JSON.stringify(result1, null, 2));

// Test 2: Incomplete key structure
await fs.writeFile(path, JSON.stringify({ public_key: 'test' }), 'utf8');
const mod2 = await import('./src/auth/index.js');
const result2 = mod2.validateFounderKeyConfiguration();
console.log('Incomplete structure test:', JSON.stringify(result2, null, 2));

// Restore
await fs.writeFile(path, JSON.stringify({ publicKey: 'test', privateKey: 'test', key_id: 'test' }), 'utf8');