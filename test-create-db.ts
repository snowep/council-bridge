import { createDatabase } from './src/infrastructure/database/database.js';
const db = createDatabase(':memory:');
console.log('Keys:', Object.keys(db));
console.log('Has query:', typeof db.query);
console.log('Has runPreparedStatement:', typeof db.runPreparedStatement);
console.log('Has stmt:', typeof db.stmt);
db.close();
