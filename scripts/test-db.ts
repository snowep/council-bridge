import { createDatabase } from '../src/database.js';
try {
  const db = createDatabase(':memory:');
  console.log('Database created successfully');
  db.close();
} catch(e: any) {
  console.error('Error:', e.message);
  console.error('Stack:', e.stack);
}
