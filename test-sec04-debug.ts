process.env.AUTH_MODE = 'production';
process.env.SESSION_SECRET = 'a'.repeat(32);
process.env.LOCAL_SINGLE_USER_MODE = 'false';
const fs = await import('fs/promises');
const path = 'data/founder-keys.json';

// Test 1: Corrupted key file
await fs.writeFile(path, '{ invalid json', 'utf8');
const { validateFounderKeyConfiguration } = await import('./src/auth/index.js');
const result1 = validateFounderKeyConfiguration();
console.log('Corrupted file test:', result1.valid ? 'FAIL - should be invalid' : 'PASS - correctly invalid', '- errors:', result1.errors);

// Test 2: Incomplete key structure
await fs.writeFile(path, '{}', 'utf8');
const { validateFounderKeyConfiguration: v2 } = await import('./src/auth/index.js');
const result2 = v2();
console.log('Incomplete structure test:', result2.valid ? 'FAIL - should be invalid' : 'PASS - correctly invalid', '- errors:', result2.errors);

// Restore
await fs.writeFile(path, JSON.stringify({ publicKey: 'test', privateKey: 'test' }), 'utf8');