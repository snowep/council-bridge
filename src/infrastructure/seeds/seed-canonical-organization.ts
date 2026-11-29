// Canonical Organization Seed Script
// Task 5: Seeds Council members, Divisions, Division Heads, and Specialists
// Idempotent: safe to run multiple times

import { databaseInstance as db } from '../../database.js';

export interface SeedResult {
  inserted: number;
  skipped: number;
  reused: number;
  errors: Array<{ entity: string; id: string; error: string }>;
}

// Canonical Council Seats (11 total, 4 permanent)
const PERMANENT_COUNCIL_SEATS = [
  { seat_id: 'seat-jobs', name: 'Steve Jobs', status: 'permanent' as const, is_founder: 1, description: 'Visionary entrepreneur - product design, innovation, market disruption' },
  { seat_id: 'seat-abloh', name: 'Virgil Abloh', status: 'permanent' as const, is_founder: 1, description: 'Cultural translator - fashion, design, streetwear innovation' },
  { seat_id: 'seat-stussy', name: 'Shawn Stüssy', status: 'permanent' as const, is_founder: 1, description: 'Surf culture visionary - rebellion, authenticity, organic brand building' },
  { seat_id: 'seat-gdragon', name: 'G-Dragon / Kwon Ji-yong', status: 'permanent' as const, is_founder: 1, description: 'Cultural alchemist - K-pop, fashion, youth culture, artistic innovation' },
];

// 7 replaceable/vacant seats
const REPLACEABLE_SEATS = [
  { seat_id: 'seat-developer-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-marketing-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-finance-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-creative-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-research-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-operations-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
  { seat_id: 'seat-special-001', name: 'Vacant Seat', status: 'replaceable' as const, is_founder: 0, description: 'Vacant council seat' },
];

// Canonical Council Personas (4 permanent Founders)
const COUNCIL_PERSONAS = [
  { persona_id: 'persona-jobs', seat_id: 'seat-jobs', name: 'Steve Jobs', description: 'Visionary entrepreneur - product design, innovation, market disruption. Technology married with liberal arts.', traits: 'idealist, perfectionist, storytelling, decisive, demanding' },
  { persona_id: 'persona-abloh', seat_id: 'seat-abloh', name: 'Virgil Abloh', description: 'Cultural translator - fashion, design, streetwear innovation. 3% rule: tweak something existing by 3% and you make it new.', traits: 'boundary-blurring, cultural curator, collaborative, aspirational, rebellious' },
  { persona_id: 'persona-stussy', seat_id: 'seat-stussy', name: 'Shawn Stüssy', description: 'Surf culture visionary - rebellion, authenticity, organic brand building. Surfer who turned surf into global brand.', traits: 'rebellious, authentic, organic, counterculture, visionary' },
  { persona_id: 'persona-gdragon', seat_id: 'seat-gdragon', name: 'G-Dragon / Kwon Ji-yong', description: 'Cultural alchemist - K-pop, fashion, youth culture, artistic innovation. Crosses art, fashion, music.', traits: 'cultural alchemist, multimedia, trendsetting, artistic, youthful' },
];

// Canonical Divisions (6 total)
const CANONICAL_DIVISIONS = [
  {
    division_id: 'division-developer',
    name: 'Developer',
    description: 'Software architecture, platform engineering, infrastructure, security, data/ML, developer experience, documentation',
    head_staff_id: 'staff-dev-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'task_delegation', 'cross_division_shares', 'division_management'],
    strategic_objectives: ['architectural excellence', 'system reliability', 'security first', 'documentation culture']
  },
  {
    division_id: 'division-marketing',
    name: 'Marketing',
    description: 'Brand strategy, communications, growth, social, content, events, analytics',
    head_staff_id: 'staff-marketing-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'cross_division_shares', 'brand_management', 'campaign_execution'],
    strategic_objectives: ['brand coherence', 'growth velocity', 'community engagement', 'data-driven marketing']
  },
  {
    division_id: 'division-finance',
    name: 'Finance',
    description: 'Financial planning, analysis, treasury, tax, investor relations, controller',
    head_staff_id: 'staff-finance-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'financial_approvals', 'budget_management', 'cross_division_shares'],
    strategic_objectives: ['financial rigor', 'forecast accuracy', 'capital efficiency', 'compliance']
  },
  {
    division_id: 'division-creative',
    name: 'Creative',
    description: 'Brand storytelling, visual identity, copy, design systems, UX research, creative operations, lore',
    head_staff_id: 'staff-creative-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'brand_guidelines', 'creative_approvals', 'cross_division_shares'],
    strategic_objectives: ['brand coherence', 'creative excellence', 'worldbuilding depth', 'narrative consistency']
  },
  {
    division_id: 'division-research',
    name: 'Research & Intelligence',
    description: 'Market research, competitive intelligence, data analysis, evidence synthesis, citation management',
    head_staff_id: 'staff-research-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'research_evidence', 'synthesis_management', 'cross_division_shares'],
    strategic_objectives: ['evidence quality', 'synthesis accuracy', 'intelligence gathering', 'confidence calibration']
  },
  {
    division_id: 'division-operations',
    name: 'Business Operations',
    description: 'Process design, coordination, legal, procurement, facilities, program management, people ops, chief of staff',
    head_staff_id: 'staff-ops-head-001',
    budget_limit: 100,
    permissions: ['division_memory_access', 'process_management', 'cross_division_coordination', 'staff_management'],
    strategic_objectives: ['operational excellence', 'process efficiency', 'coordination quality', 'information flow']
  },
];

// Division Heads (6 total)
const DIVISION_HEADS = [
  { staff_id: 'staff-dev-head-001', name: 'Platform Engineering Lead', role: 'head', division_id: 'division-developer', permissions: ['division_memory_access', 'task_delegation', 'cross_division_shares', 'division_management'] },
  { staff_id: 'staff-marketing-head-001', name: 'PR & Communications Manager', role: 'head', division_id: 'division-marketing', permissions: ['division_memory_access', 'cross_division_shares', 'brand_management', 'external_communication'] },
  { staff_id: 'staff-finance-head-001', name: 'FP&A Analyst', role: 'head', division_id: 'division-finance', permissions: ['division_memory_access', 'financial_approvals', 'budget_management', 'cross_division_shares'] },
  { staff_id: 'staff-creative-head-001', name: 'Brand Guardian', role: 'head', division_id: 'division-creative', permissions: ['division_memory_access', 'brand_guidelines', 'creative_approvals', 'cross_division_shares'] },
  { staff_id: 'staff-research-head-001', name: 'Research Synthesist', role: 'head', division_id: 'division-research', permissions: ['division_memory_access', 'research_evidence', 'synthesis_management', 'cross_division_shares'] },
  { staff_id: 'staff-ops-head-001', name: 'Chief of Staff', role: 'head', division_id: 'division-operations', permissions: ['division_memory_access', 'process_management', 'cross_division_coordination', 'staff_management'] },
];

// All 45 Specialists
const SPECIALISTS = [
  // Developer Division (9 specialists)
  { staff_id: 'staff-dev-platform-001', name: 'Platform Engineering Lead', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-devops-001', name: 'DevOps/Infrastructure Lead', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-senior-staff-001', name: 'Senior Staff Engineer', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-multiagent-001', name: 'Multi-Agent Systems Lead', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-dx-001', name: 'Developer Experience Lead', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-engmgr-001', name: 'Engineering Manager', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-security-001', name: 'Security Architect', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-data-001', name: 'Data/ML Engineering Lead', role: 'specialist', division_id: 'division-developer' },
  { staff_id: 'staff-dev-techwriter-001', name: 'Technical Writer', role: 'specialist', division_id: 'division-developer' },
  // Marketing Division (7 specialists)
  { staff_id: 'staff-marketing-growth-001', name: 'Growth/Acquisition Lead', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-social-001', name: 'Social/Community Lead', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-content-001', name: 'Content/Brand Storyteller', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-brand-001', name: 'Brand Strategist (Deputy)', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-product-001', name: 'Product Marketing Lead', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-events-001', name: 'Events/Field Marketing Lead', role: 'specialist', division_id: 'division-marketing' },
  { staff_id: 'staff-marketing-analytics-001', name: 'Marketing Analytics/Attribution', role: 'specialist', division_id: 'division-marketing' },
  // Finance Division (7 specialists)
  { staff_id: 'staff-finance-ir-001', name: 'Investor Relations', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-fpamgr-001', name: 'Senior FP&A Manager', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-treasury-001', name: 'Treasury/Cash Management', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-corpfin-001', name: 'Corporate Finance/Valuation', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-tax-001', name: 'Tax Director', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-invest-001', name: 'Investment Analyst', role: 'specialist', division_id: 'division-finance' },
  { staff_id: 'staff-finance-control-001', name: 'Controller/Accounting Lead', role: 'specialist', division_id: 'division-finance' },
  // Creative Division (10 specialists)
  { staff_id: 'staff-creative-lore-001', name: 'Brand Storyteller/Lore Writer', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-copy-001', name: 'Copywriter/Verbal Identity', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-ops-001', name: 'Creative Operations', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-fashion-001', name: 'Fashion Copywriter', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-lore-editor-001', name: 'Lore Editor/Narrative Editor', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-motion-001', name: 'Motion/Video Lead', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-worldbuilding-001', name: 'Worldbuilding Researcher', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-designsys-001', name: 'Design Systems Lead', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-uxr-001', name: 'UX Research Lead', role: 'specialist', division_id: 'division-creative' },
  { staff_id: 'staff-creative-content-001', name: 'Creative Content Lead', role: 'specialist', division_id: 'division-creative' },
  // Research & Intelligence Division (5 specialists)
  { staff_id: 'staff-research-compintel-001', name: 'Competitive Intelligence Lead', role: 'specialist', division_id: 'division-research' },
  { staff_id: 'staff-research-market-001', name: 'Market Research Lead', role: 'specialist', division_id: 'division-research' },
  { staff_id: 'staff-research-data-001', name: 'Data/Quantitative Analyst', role: 'specialist', division_id: 'division-research' },
  { staff_id: 'staff-research-osint-001', name: 'OSINT/Open Source Intelligence', role: 'specialist', division_id: 'division-research' },
  { staff_id: 'staff-research-synthesis-001', name: 'Synthesis/Methodology Deputy', role: 'specialist', division_id: 'division-research' },
  // Business Operations Division (7 specialists)
  { staff_id: 'staff-ops-facilities-001', name: 'Facilities/Workspace Lead', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-legal-001', name: 'Legal/Compliance Lead', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-procurement-001', name: 'Procurement/Vendor Lead', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-process-001', name: 'Operations/Process Lead', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-program-001', name: 'Senior Program Manager', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-creative-001', name: 'Creative Operations Lead', role: 'specialist', division_id: 'division-operations' },
  { staff_id: 'staff-ops-people-001', name: 'People Operations Lead', role: 'specialist', division_id: 'division-operations' },
];

// Main seed function
export function seedCanonicalOrganization(): SeedResult {
  const result: SeedResult = { inserted: 0, skipped: 0, reused: 0, errors: [] };

  // P2-02: Execute entire seed in a transaction for atomicity
  // Begin transaction - if any step fails, rollback all changes
  db.runPreparedStatement('beginTransaction', []);

  try {
    // Seed Council Seats (11 total = 4 permanent + 7 replaceable)
    for (const seat of PERMANENT_COUNCIL_SEATS) {
      const existing = db.query('SELECT * FROM council_seats WHERE seat_id = ?', [seat.seat_id]);
      if (existing.length > 0) {
        const row = existing[0];
        // Validate founder seats strictly
        if (seat.is_founder) {
          if (row.name !== seat.name || row.status !== seat.status || row.is_founder !== seat.is_founder || row.description !== seat.description) {
            result.errors.push({
              entity: 'council_seat',
              id: seat.seat_id,
              error: `Founder seat mismatch: name='${row.name}' vs '${seat.name}', status='${row.status}' vs '${seat.status}'`
            });
            throw new Error(`Founder seat conflict: ${seat.seat_id}`);
          }
        }
        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertSeat', [seat.seat_id, seat.name, seat.status, seat.is_founder, seat.description]);
      result.inserted++;
    }

    for (const seat of REPLACEABLE_SEATS) {
      const existing = db.query('SELECT * FROM council_seats WHERE seat_id = ?', [seat.seat_id]);
      if (existing.length > 0) {
        const row = existing[0];
        // For replaceable seats, validate critical fields but allow updates
        if (row.status !== seat.status || row.is_founder !== seat.is_founder || row.description !== seat.description) {
          // Update to canonical values for replaceable seats
          db.runPreparedStatement('updateSeatDescription', [seat.description, seat.status, seat.is_founder, seat.seat_id]);
          result.skipped++; // Count as skipped because we're updating
        }
        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertSeat', [seat.seat_id, seat.name, seat.status, seat.is_founder, seat.description]);
      result.inserted++;
    }

    // Seed Council Personas (4 permanent Founders) - check each independently
    for (const persona of COUNCIL_PERSONAS) {
      const existing = db.query('SELECT * FROM personas WHERE persona_id = ?', [persona.persona_id]);
      if (existing.length > 0) {
        const row = existing[0];
        // Validate all critical fields
        if (row.seat_id !== persona.seat_id || row.name !== persona.name || row.description !== persona.description || row.traits !== persona.traits) {
          result.errors.push({
            entity: 'persona',
            id: persona.persona_id,
            error: `Persona field mismatch: seat_id='${row.seat_id}' vs '${persona.seat_id}', name='${row.name}' vs '${persona.name}'`
          });
          throw new Error(`Persona conflict: ${persona.persona_id}`);
        }
        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertPersona', [persona.persona_id, persona.seat_id, persona.name, persona.description, persona.traits]);
      result.inserted++;
    }

    // Seed Divisions (6) - check each independently
    for (const division of CANONICAL_DIVISIONS) {
      const existing = db.query('SELECT * FROM divisions WHERE division_id = ?', [division.division_id]);
      if (existing.length > 0) {
        const row = existing[0];
        const existingPermissions = JSON.parse(row.permissions || '[]');
        const canonicalPermissions = division.permissions;
        const existingObjectives = JSON.parse(row.strategic_objectives || '[]');
        const canonicalObjectives = division.strategic_objectives;

        // Check for critical mismatches
        const permMismatch = JSON.stringify(existingPermissions) !== JSON.stringify(canonicalPermissions);
        const objeMismatch = JSON.stringify(existingObjectives) !== JSON.stringify(canonicalObjectives);

        if (permMismatch || objeMismatch) {
          result.errors.push({
            entity: 'division',
            id: division.division_id,
            error: `Division property mismatch: permissions=${permMismatch ? 'changed' : 'ok'}, strategic_objectives=${objeMismatch ? 'changed' : 'ok'}`
          });
          throw new Error(`Division conflict: ${division.division_id} has modified permissions/objectives`);
        }

        // Validate head_staff_id if present
        if (row.head_staff_id && row.head_staff_id !== division.head_staff_id) {
          result.errors.push({
            entity: 'division',
            id: division.division_id,
            error: `head_staff_id mismatch: '${row.head_staff_id}' vs '${division.head_staff_id}'`
          });
          throw new Error(`Division head_staff_id conflict: ${division.division_id}`);
        }

        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertDivision', [
        division.division_id,
        division.name,
        division.description,
        division.head_staff_id,
        division.budget_limit,
        JSON.stringify(division.permissions),
        JSON.stringify(division.strategic_objectives)
      ]);
      result.inserted++;
    }

    // Seed Division Heads (6) - check each independently
    for (const head of DIVISION_HEADS) {
      const existing = db.query('SELECT * FROM staff_agents WHERE staff_id = ?', [head.staff_id]);
      if (existing.length > 0) {
        const row = existing[0];
        const existingPermissions = JSON.parse(row.permissions || '[]');
        const canonicalPermissions = head.permissions;

        // Validate division_id match
        if (row.division_id !== head.division_id) {
          result.errors.push({
            entity: 'division_head',
            id: head.staff_id,
            error: `division_id mismatch: '${row.division_id}' vs '${head.division_id}'`
          });
          throw new Error(`Division head division conflict: ${head.staff_id}`);
        }

        // Specialists have flexible permissions, division heads are stricter
        if (JSON.stringify(existingPermissions) !== JSON.stringify(canonicalPermissions)) {
          result.errors.push({
            entity: 'division_head',
            id: head.staff_id,
            error: `permissions mismatch: '${JSON.stringify(existingPermissions)}' vs '${JSON.stringify(canonicalPermissions)}'`
          });
          throw new Error(`Division head permissions conflict: ${head.staff_id}`);
        }

        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertStaffAgent', [
        head.staff_id,
        head.name,
        head.role,
        head.division_id,
        JSON.stringify(['claude', 'hermes']),
        JSON.stringify(head.permissions),
        'active'
      ]);
      result.inserted++;
    }

    // Seed Specialists (45) - check each independently with flexible validation
    // P1-07: Specialists seeded as active for immediate operational use
    // In production, staff would follow the appointment->activation lifecycle
    for (const specialist of SPECIALISTS) {
      const existing = db.query('SELECT * FROM staff_agents WHERE staff_id = ?', [specialist.staff_id]);
      if (existing.length > 0) {
        const row = existing[0];
        // For specialists, validate division_id is correct but be flexible on other fields
        if (row.division_id !== specialist.division_id) {
          result.errors.push({
            entity: 'specialist',
            id: specialist.staff_id,
            error: `division_id mismatch: '${row.division_id}' vs '${specialist.division_id}'`
          });
          throw new Error(`Specialist division conflict: ${specialist.staff_id}`);
        }

        // Validate role matches
        if (row.role !== specialist.role) {
          result.errors.push({
            entity: 'specialist',
            id: specialist.staff_id,
            error: `role mismatch: '${row.role}' vs '${specialist.role}'`
          });
          throw new Error(`Specialist role conflict: ${specialist.staff_id}`);
        }

        result.reused++;
        continue;
      }
      db.runPreparedStatement('insertStaffAgent', [
        specialist.staff_id,
        specialist.name,
        specialist.role,
        specialist.division_id,
        JSON.stringify(['claude', 'hermes']),
        JSON.stringify(['division_memory_access', 'task_participation']),
        'active'
      ]);
      result.inserted++;
    }

    // Seed Division Memberships
    for (const head of DIVISION_HEADS) {
      const existing = db.query('SELECT 1 FROM division_members WHERE division_id = ? AND staff_id = ?', [head.division_id, head.staff_id]);
      if (existing.length === 0) {
        db.runPreparedStatement('insertDivisionMember', [head.division_id, head.staff_id, 'head']);
        result.inserted++;
      } else {
        result.reused++;
      }
    }

    for (const specialist of SPECIALISTS) {
      const existing = db.query('SELECT 1 FROM division_members WHERE division_id = ? AND staff_id = ?', [specialist.division_id, specialist.staff_id]);
      if (existing.length === 0) {
        db.runPreparedStatement('insertDivisionMember', [specialist.division_id, specialist.staff_id, 'specialist']);
        result.inserted++;
      } else {
        result.reused++;
      }
    }

    // Seed Council Runtime Personas (8 = 4 personas x 2 runtimes)
    for (const persona of COUNCIL_PERSONAS) {
      for (const runtime of ['claude', 'hermes'] as const) {
        const existing = db.query('SELECT * FROM runtime_personas WHERE runtime = ? AND persona_id = ?', [runtime, persona.persona_id]);
        if (existing.length === 0) {
          db.runPreparedStatement('insertRuntimePersona', [runtime, persona.persona_id]);
          result.inserted++;
        } else {
          result.reused++;
        }
      }
    }

    // Seed Staff Runtime Personas (102 = 51 staff x 2 runtimes)
    const allStaff = [...DIVISION_HEADS, ...SPECIALISTS];
    for (const staff of allStaff) {
      for (const runtime of ['claude', 'hermes'] as const) {
        const existing = db.query('SELECT 1 FROM staff_runtime_personas WHERE runtime = ? AND staff_id = ?', [runtime, staff.staff_id]);
        if (existing.length === 0) {
          db.runPreparedStatement('insertStaffRuntimePersona', [runtime, staff.staff_id]);
          result.inserted++;
        } else {
          result.reused++;
        }
      }
    }

    // All inserts succeeded - commit the transaction
    db.runPreparedStatement('commitTransaction', []);
    return result;
  } catch (error) {
    // Transaction failed - rollback all changes
    db.runPreparedStatement('rollbackTransaction', []);
    result.errors.push({
      entity: 'seed',
      id: 'unknown',
      error: error instanceof Error ? error.message : String(error)
    });
    return result;
  }
}

// Helper function to run the seed and print results (for programmatic use)
export function runSeed(): SeedResult {
  console.log('Seeding canonical organization...');
  console.log('  - 11 Council Seats (4 permanent + 7 replaceable)');
  console.log('  - 4 Council Personas');
  console.log('  - 6 Divisions');
  console.log('  - 6 Division Heads');
  console.log('  - 45 Specialists');
  console.log('  - 51 Staff Runtime Personas (Claude + Hermes)');
  console.log('  - 8 Council Runtime Personas (Claude + Hermes)');

  const result = seedCanonicalOrganization();

  console.log('\nSeed results:');
  console.log(`  Inserted: ${result.inserted}`);
  console.log(`  Reused: ${result.reused}`);
  console.log(`  Errors: ${result.errors.length}`);

  if (result.errors.length > 0) {
    console.log('\nErrors:');
    result.errors.forEach(e => console.log(`  - ${e.entity} ${e.id}: ${e.error}`));
    process.exit(1);
  }

  return result;
}