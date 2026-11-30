#!/usr/bin/env node
/**
 * Seed Runner Script
 * Seeds the canonical organization into the database
 *
 * Usage: node run-seed.mjs
 */

import { createDatabase, setDatabaseInstance } from './src/infrastructure/database/database.js';
import { seedOrganization } from './scripts/seed/initialize-organization.js';
import { initializeCouncil } from './scripts/seed/initialize-council.js';

async function main() {
  console.log('=== Canonical Organization Seed Runner ===\n');

  // P2-05: Integrate database seeding guard - validate before proceeding
  const seedGuard = await import('./src/security/database-seeding-guard.js');
  const dbPath = process.env.DATABASE_PATH || ':memory:';

  let canonicalPath = 'in-memory';
  let targetType = 'development';
  try {
    const guardResult = seedGuard.guardDatabaseAccess(dbPath, {
      operation: 'seed',
      environment: 'development'
    });
    canonicalPath = guardResult.canonicalPath;
    targetType = guardResult.targetType;
    console.log(`[seed] Database target: ${targetType} (${canonicalPath})`);
  } catch (e) {
    console.error('Seed guard rejected:', e.message);
    process.exit(1);
  }

  // Initialize database
  const db = createDatabase(dbPath);
  setDatabaseInstance(db);
  console.log('[seed] Database initialized\n');

  try {
    // Initialize council first (seats and personas)
    console.log('[seed] Initializing council...');
    initializeCouncil(db);

    // Seed organization (divisions, heads, specialists)
    console.log('[seed] Seeding organization...');
    const result = seedOrganization();

    console.log('\nSeed Results:');
    console.log(`  Inserted: ${result.inserted}`);
    console.log(`  Reused: ${result.reused}`);
    console.log(`  Errors: ${result.errors.length}`);

    // P2-02/P2-05: Fail if seed errors occur
    if (result.errors.length > 0) {
      console.log('\nErrors:');
      result.errors.forEach(e => console.log(`  - ${e.entity} ${e.id}: ${e.error}`));
      console.log('\nSeeding failed - see errors above');
      process.exit(1);
    }

    console.log('\n=== Verification ===');

    // Verify counts
    const seats = db.query('SELECT COUNT(*) as count FROM council_seats');
    console.log(`Council seats: ${seats[0].count}`);

    const personas = db.query('SELECT COUNT(*) as count FROM personas');
    console.log(`Council personas: ${personas[0].count}`);

    const divisions = db.query('SELECT COUNT(*) as count FROM divisions');
    console.log(`Divisions: ${divisions[0].count}`);

    // Staff agents includes heads and specialists
    const headCount = db.query('SELECT COUNT(*) as count FROM staff_agents WHERE role = ?', ['head']);
    const specialistCount = db.query('SELECT COUNT(*) as count FROM staff_agents WHERE role = ?', ['specialist']);
    const staff = { count: headCount[0].count + specialistCount[0].count };
    console.log(`Staff agents (heads + specialists): ${staff.count}`);

    const divisionMembers = db.query('SELECT COUNT(*) as count FROM division_members');
    console.log(`Division members: ${divisionMembers[0].count}`);

    const runtimePersonas = db.query('SELECT COUNT(*) as count FROM runtime_personas');
    console.log(`Council runtime personas: ${runtimePersonas[0].count}`);

    const staffRuntimePersonas = db.query('SELECT COUNT(*) as count FROM staff_runtime_personas');
    console.log(`Staff runtime personas: ${staffRuntimePersonas[0].count}`);

    // Verify expected counts
    const expected = {
      seats: 11,
      personas: 4,
      divisions: 6,
      heads: 6,
      specialists: 45,
      staff: 51, // 6 division heads + 45 specialists
      divisionMembers: 51, // 6 heads + 45 specialists (1 per staff member, one division each)
      councilRuntimePersonas: 8, // 4 personas x 2 runtimes
      staffRuntimePersonas: 102 // 51 staff x 2 runtimes
    };

    console.log('\nExpected vs Actual:');
    const checks = [
      { name: 'Seats', expected: expected.seats, actual: seats[0].count },
      { name: 'Personas', expected: expected.personas, actual: personas[0].count },
      { name: 'Divisions', expected: expected.divisions, actual: divisions[0].count },
      { name: 'Heads', expected: expected.heads, actual: headCount[0].count },
      { name: 'Specialists', expected: expected.specialists, actual: specialistCount[0].count },
      { name: 'Staff Total', expected: expected.staff, actual: staff.count },
      { name: 'Division Members', expected: expected.divisionMembers, actual: divisionMembers[0].count },
      { name: 'Council Runtime Personas', expected: expected.councilRuntimePersonas, actual: runtimePersonas[0].count },
      { name: 'Staff Runtime Personas', expected: expected.staffRuntimePersonas, actual: staffRuntimePersonas[0].count }
    ];

    let allPassed = true;
    for (const check of checks) {
      const status = check.expected === check.actual ? '✓' : '✗';
      console.log(`  ${status} ${check.name}: expected ${check.expected}, got ${check.actual}`);
      if (check.expected !== check.actual) allPassed = false;
    }

    if (allPassed) {
      console.log('\n✓ All verifications passed!');
    } else {
      console.log('\n✗ Some verifications failed!');
      process.exit(1);
    }

  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

main();