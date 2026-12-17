// lib/auth.ts
// Authentication principal extraction for Next.js App Router route handlers.
// Provides requirePrincipal() — the canonical auth guard for protected endpoints.
// Provides origin validation helpers for same-origin security on state-changing requests.

import { validateSessionToken } from '@/src/auth/index.js'

export interface Principal {
  owner_type: string
  owner_id: string
  session_id: string
  runtime: string
  permissions: string[]
  founder_signed: boolean
}

/**
 * Extract and validate the authenticated principal from a Next.js Request.
 *
 * Expects an `Authorization: Bearer <session_token>` header.
 * Validates the session token via validateSessionToken().
 *
 * Throws an Error with .statusCode and .code properties on failure —
 * callers should catch and return the appropriate HTTP response.
 *
 * Never exposes raw session internals or token contents in the thrown error.
 */
export function requirePrincipal(request: Request): Principal {
  const authHeader = request.headers.get('authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Authentication required') as Error & {
      statusCode?: number
      code?: string
    }
    err.statusCode = 401
    err.code = 'AUTH_REQUIRED'
    throw err
  }

  const token = authHeader.substring(7)
  const session = validateSessionToken(token)

  if (!session) {
    const err = new Error('Invalid or expired session token') as Error & {
      statusCode?: number
      code?: string
    }
    err.statusCode = 401
    err.code = 'INVALID_SESSION'
    throw err
  }

  return {
    owner_type: session.owner_type,
    owner_id: session.owner_id,
    session_id: session.session_id,
    runtime: session.runtime,
    permissions: session.permissions,
    founder_signed: session.owner_type === 'founder',
  }
}

// --- Same-origin validation ------------------------------------------------

/**
 * Parse an origin string into { scheme, hostname, port }.
 * Returns null if the origin is malformed.
 */
export function parseOrigin(origin: string): { scheme: string; hostname: string; port: string } | null {
  try {
    const url = new URL(origin)
    return {
      scheme: url.protocol,        // e.g. "https:"
      hostname: url.hostname,      // e.g. "example.com"
      port: url.port,              // e.g. "443" or "" (default)
    }
  } catch {
    return null
  }
}

/**
 * Compare two origins exactly: scheme + hostname + port must all match.
 * Does NOT normalize localhost/127.0.0.1/::1 — those are distinct origins.
 * Use isLocalHost() separately if local development needs an allowlist.
 */
export function originsEqual(a: string, b: string): boolean {
  const pa = parseOrigin(a)
  const pb = parseOrigin(b)
  if (!pa || !pb) return false
  return pa.scheme === pb.scheme && pa.hostname === pb.hostname && pa.port === pb.port
}

/**
 * Check if a hostname is a local development host.
 * Independent allowlist — not used by originsEqual().
 * Includes: localhost, 127.0.0.1, ::1, and 127.x.x.x range.
 */
export function isLocalHost(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true
  if (hostname === '::ffff:127.0.0.1') return true
  if (hostname.startsWith('127.')) return true
  return false
}

/**
 * Local development origin allowlist. These origins are permitted for
 * state-changing requests in non-production mode even if they don't
 * exactly match the expected origin.
 */
export const LOCAL_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
])

/**
 * Determine whether a state-changing request passes same-origin validation.
 *
 * In production: Origin header must exactly match the expected origin
 * (scheme + hostname + port). Missing or malformed Origin → reject.
 *
 * In local development: exact match OR an entry in LOCAL_ORIGINS allowlist.
 *
 * @param request - the incoming HTTP Request
 * @param expectedOrigin - the server's canonical origin (e.g. "https://app.example.com")
 * @param isProduction - whether the server is running in production mode
 * @returns true if the request is allowed, false if it should be rejected
 */
export function validateStateChangingOrigin(
  request: Request,
  expectedOrigin: string,
  isProduction: boolean = false,
): boolean {
  const origin = request.headers.get('origin')

  // Missing Origin header on state-changing request → reject
  if (!origin) return false

  // Malformed Origin → reject
  const parsed = parseOrigin(origin)
  if (!parsed) return false

  // Exact match → allow
  if (originsEqual(origin, expectedOrigin)) return true

  // In local development, allow independent local-host origins
  if (!isProduction && isLocalHost(parsed.hostname) && LOCAL_ORIGINS.has(origin)) {
    return true
  }

  return false
}
