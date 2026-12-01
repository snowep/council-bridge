import { createDatabase } from './src/infrastructure/database/database.js';

try {
  const db = createDatabase(':memory:');
  console.log('Database created successfully');
  const result = db.db.prepare('PRAGMA table_info(tasks)').all();
  console.log('Tasks columns:', result.map(r => r.name).join(', '));
  db.close();
} catch (e) {
  console.error('Error:', e.message);
  console.error(e.stack);
}
