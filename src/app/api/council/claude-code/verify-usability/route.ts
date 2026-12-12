// POST /api/council/claude-code/verify-usability
// Explicit verification trigger — runs claude -p "Hello" once, caches result.
// Protected endpoint: requires authentication, rate limiting, and concurrency guard.

import { requirePrincipal } from '@/lib/auth'
import { claudeCodeAdapter } from '@/src/domains/council/runtime/claude-code-adapter'

// Rate limiting: cooldown window between verification triggers (60 seconds)
const VERIFY_COOLDOWN_MS = 60 * 1000

// In-flight guard: prevents concurrent verification requests
let verifyInFlight = false

// Last verification timestamp for rate limiting
let lastVerifyTimestamp = 0

export async function POST(request: Request) {
  // 1. Authorization check — must come first
  let principal
  try {
    principal = requirePrincipal(request)
  } catch (error) {
    const err = error as Error & { statusCode?: number; code?: string }
    return new Response(
      JSON.stringify({
        error: err.message,
        code: err.code ?? 'AUTH_ERROR',
      }),
      {
        status: err.statusCode ?? 401,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }

  // 2. In-flight guard — reject concurrent verification requests
  if (verifyInFlight) {
    return new Response(
      JSON.stringify({
        error: 'Verification already in progress',
        code: 'VERIFY_IN_PROGRESS',
      }),
      {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }

  // 3. Rate limiting / cooldown — prevent repeated execution triggers
  const now = Date.now()
  if (now - lastVerifyTimestamp < VERIFY_COOLDOWN_MS) {
    const remaining = Math.ceil((VERIFY_COOLDOWN_MS - (now - lastVerifyTimestamp)) / 1000)
    return new Response(
      JSON.stringify({
        error: `Verification rate limited. Try again in ${remaining}s`,
        code: 'VERIFY_RATE_LIMITED',
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(remaining),
        },
      }
    )
  }

  // 4. Execute verification — mark in-flight and update timestamp
  verifyInFlight = true
  lastVerifyTimestamp = now

  try {
    const verified = await claudeCodeAdapter.verifyUsability()

    return new Response(
      JSON.stringify({
        verified,
        executionReady: claudeCodeAdapter.executionReady,
        lastVerification: claudeCodeAdapter.lastVerificationAt,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    // 5. Sanitized error — never expose raw process error messages
    return new Response(
      JSON.stringify({
        error: 'Verification failed',
        code: 'VERIFY_FAILED',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } finally {
    verifyInFlight = false
  }
}

// --- Testing hook: resets rate-limiting and concurrency state ---------------
/**
 * Resets module-level rate limiting and concurrency guard state.
 * Intended for test use only — not part of the public API.
 */
export function __resetForTesting(): void {
  verifyInFlight = false
  lastVerifyTimestamp = 0
}
