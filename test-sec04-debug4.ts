const fsPromises = await import('fs/promises');
const fs = await import('fs');
const path = '.secrets/founder-keys.json';

process.env.AUTH_MODE = 'production';
process.env.SESSION_SECRET = 'a'.repeat(32);
process.env.LOCAL_SINGLE_USER_MODE = 'false';

// Step 1: Generate valid keys (like previous test)
const { generateFounderKeyPair } = await import('./src/auth/founder.js');
generateFounderKeyPair();
console.log('After generateFounderKeyPair, keys exist:', fs.existsSync(path));

// Step 2: Clean secrets dir (like beforeEach)
await fsPromises.rm('.secrets', { recursive: true, force: true });
console.log('After rm, keys exist:', fs.existsSync(path));

// Step 3: Write corrupted file
await fsPromises.mkdir('.secrets', { recursive: true });
await fsPromises.writeFile(path, '{ invalid json', 'utf8');
console.log('After write corrupted, keys exist:', fs.existsSync(path));

// Step 4: Fresh import and test
const mod = await import('./src/auth/index.js');
const result = mod.validateFounderKeyConfiguration();
console.log('Corrupted test result:', JSON.stringify(result));