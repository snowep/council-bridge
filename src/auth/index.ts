// Auth Module Exports - Phase 8 Hardened
// Import config for validateAuthMode - use dynamic import to avoid circular issues
import { getAuthConfig } from './config.js';
import { DatabaseInstance } from '../database.js';
import { getFounderKeyId, getFounderPublicKey, loadFounderKeyPairFresh } from './founder.js';

export * from './config.js';
export * from './session.js';
export * from './founder.js';
export * from './middleware.js';
export * from './runtime-credentials.js';
export * from './identity-credentials.js';

export interface AuthContext {
  owner_type: 'founder' | 'staff' | 'division' | 'seat' | 'runtime';
  owner_id: string;
  runtime: 'claude' | 'hermes';
  session_id: string;
  permissions: string[];
  expires_at: number;
  issued_at: number;
  generation?: number;  // P1-06: Optional generation for stale session detection
  founder_signed?: boolean;
  client_ip?: string;
  // For runtime identity: the resolved persona_id or staff_id
  // This allows operations to authorize against the actual operator identity
  resolved_identity?: { owner_type: 'staff' | 'division' | 'seat'; owner_id: string };
}

/**
 * Resolve runtime identity to the associated persona/operator identity.
 * Runtime credentials are bound to either staff (via staff_runtime_personas)
 * or personas/seats (via runtime_personas), which represent the actual
 * operator that the runtime is acting on behalf of.
 */
export function resolveRuntimeIdentity(
  db: DatabaseInstance,
  runtime: 'claude' | 'hermes'
): { owner_type: 'staff' | 'division' | 'seat'; owner_id: string } | null {
  // First check staff_runtime_personas (staff agents)
  const staffPersona = db.stmt.getStaffRuntimePersonas.get(runtime) as { staff_id: string } | undefined;
  if (staffPersona && staffPersona.staff_id) {
    return { owner_type: 'staff', owner_id: staffPersona.staff_id };
  }

  // Then check runtime_personas (personas/seats)
  const runtimePersona = db.stmt.getRuntimePersonas.get(runtime) as { persona_id: string } | undefined;
  if (runtimePersona && runtimePersona.persona_id) {
    // Look up the seat for this persona
    const persona = db.stmt.getPersonaById.get(runtimePersona.persona_id) as { seat_id: string } | undefined;
    if (persona && persona.seat_id) {
      // Check if the seat is the founder seat
      const seat = db.stmt.getSeatById.get(persona.seat_id) as { is_founder: number } | undefined;
      if (seat?.is_founder) {
        return { owner_type: 'division', owner_id: 'founder' };
      }
      return { owner_type: 'seat', owner_id: persona.seat_id };
    }
  }

  return null;
}

export function requirePermission(
  permission: string,
  getSession: () => AuthContext | null
): boolean {
  const session = getSession();
  if (!session) return false;

  if (session.owner_type === 'founder') return true;
  if (session.permissions.includes(permission)) return true;

  return false;
}

export function requireFounder(ctx: AuthContext): boolean {
  return ctx.owner_type === 'founder';
}

export function requireDivisionHead(
  ctx: AuthContext,
  divisionId: string,
  getDivisionById: (id: string) => { head_staff_id?: string } | null
): boolean {
  if (ctx.owner_type === 'founder') return true;
  if (ctx.owner_type !== 'division') return false;

  const division = getDivisionById(divisionId);
  // Division context acts as head
  return ctx.owner_id === divisionId;
}

export function validateSessionOwnership(
  ctx: AuthContext,
  resourceOwnerId: string
): boolean {
  if (ctx.owner_type === 'founder') return true;
  if (ctx.owner_type === 'staff') return ctx.owner_id === resourceOwnerId;
  if (ctx.owner_type === 'division') return ctx.owner_id === resourceOwnerId;
  return false;
}

export function validateAuthMode(): { valid: boolean; errors: string[] } {
  const config = getAuthConfig();
  const errors: string[] = [];

  if (config.mode === 'production') {
    if (config.allow_hardcoded_fallback) {
      errors.push('Hardcoded fallback must be disabled in production');
    }
    if (!process.env.SESSION_SECRET) {
      errors.push('SESSION_SECRET must be set in production');
    } else if (process.env.SESSION_SECRET.length < 32) {
      errors.push('SESSION_SECRET must be at least 32 characters in production');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * SEC-04: Validate Founder key configuration at startup
 * Must be called before any founder-signed operations are accepted
 * Returns { valid, errors } where valid is true when keys are properly configured
 * Uses fresh load from disk (bypasses cache) for security-critical validation
 */
export function validateFounderKeyConfiguration(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const config = getAuthConfig();

  // Use fresh load from disk for security validation
  const keyPair = loadFounderKeyPairFresh();
  const hasKeyMaterial = keyPair !== null;

  if (config.mode === 'production') {
    if (!hasKeyMaterial) {
      errors.push('Founder keys must be initialized (founder-keys.json must exist with valid key material)');
    }

    if (config.local_single_user_mode) {
      errors.push('Local single-user mode cannot be enabled in production with founder keys');
    }
  }

  return { valid: errors.length === 0, errors };
}

export async function validateIdentityForSession(
  db: DatabaseInstance,
  owner_type: string,
  owner_id: string,
  runtime: string
): Promise<boolean> {
  // Validate owner exists and is active based on type
  switch (owner_type) {
    case 'founder':
      return owner_id === 'founder';
    case 'staff': {
      const staff = db.query('SELECT * FROM staff_agents WHERE staff_id = ?', [owner_id])[0] as any;
      return Boolean(staff && staff.status === 'active');
    }
    case 'division': {
      const division = db.query('SELECT * FROM divisions WHERE division_id = ?', [owner_id])[0] as any;
      return Boolean(division !== undefined);
    }
    case 'seat': {
      const seat = db.query('SELECT * FROM council_seats WHERE seat_id = ?', [owner_id])[0] as any;
      return Boolean(seat !== undefined);
    }
    default:
      return false;
  }
}