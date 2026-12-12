// Integration tests for POST /api/council/claude-code/verify-usability
// Verifies: auth (401), success (200), rate limiting (429), concurrency guard (409)

import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import { POST, __resetForTesting } from '../../src/app/api/council/claude-code/verify-usability/route.js'
import { claudeCodeAdapter } from '../../src/domains/council/runtime/claude-code-adapter.js'
import { generateSessionToken } from '../../src/auth/session.js'

// Save original verifyUsability for restoration
const originalVerifyUsability = claudeCodeAdapter.verifyUsability.bind(claudeCodeAdapter)

beforeEach(() => {
  __resetForTesting()
  // Default: verifyUsability resolves quickly without spawning claude,
  // and mirrors what the real adapter does: caches executionReady
  claudeCodeAdapter.verifyUsability = async () => {
    claudeCodeAdapter.executionReady = true
    claudeCodeAdapter.lastVerificationAt = Date.now()
    return true
  }
})

afterEach(() => {
  __resetForTesting()
  claudeCodeAdapter.verifyUsability = originalVerifyUsability
})

function makeRequest(token?: string): Request {
  const headers: HeadersInit = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return new Request('http://localhost/api/council/claude-code/verify-usability', {
    method: 'POST',
    headers,
  })
}

describe('POST /api/council/claude-code/verify-usability', () => {
  it('should return 401 when no Authorization header is provided', async () => {
    const request = makeRequest()
    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 401)
    assert.equal(body.code, 'AUTH_REQUIRED')
  })

  it('should return 401 when Authorization header is malformed', async () => {
    const request = new Request('http://localhost/api/council/claude-code/verify-usability', {
      method: 'POST',
      headers: { 'Authorization': 'InvalidToken' },
    })
    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 401)
    assert.equal(body.code, 'AUTH_REQUIRED')
  })

  it('should return 401 when session token is invalid', async () => {
    const request = makeRequest('invalid-token-format')
    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 401)
    assert.equal(body.code, 'INVALID_SESSION')
  })

  it('should return 200 when valid session token is provided', async () => {
    const token = generateSessionToken({
      owner_type: 'founder',
      owner_id: 'founder',
      runtime: 'claude',
    })
    const request = makeRequest(token)
    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.code, undefined)
    assert.equal(typeof body.verified, 'boolean')
    assert.equal(typeof body.executionReady, 'boolean')
    assert.equal(typeof body.lastVerification, 'number')
  })

  it('should return 429 when rate limit is exceeded (cooldown window)', async () => {
    const token = generateSessionToken({
      owner_type: 'founder',
      owner_id: 'founder',
      runtime: 'claude',
    })

    // First request — should succeed
    const firstResponse = await POST(makeRequest(token))
    assert.equal(firstResponse.status, 200)

    // Second request immediately — should be rate limited
    const secondResponse = await POST(makeRequest(token))
    assert.equal(secondResponse.status, 429)
    const secondBody = await secondResponse.json()
    assert.equal(secondBody.code, 'VERIFY_RATE_LIMITED')
    assert.ok(secondResponse.headers.get('Retry-After'))
  })

  it('should return 409 for concurrent verification requests', async () => {
    const token = generateSessionToken({
      owner_type: 'founder',
      owner_id: 'founder',
      runtime: 'claude',
    })

    // Make verifyUsability return a pending promise so first request stays in-flight
    let resolvePending: () => void = () => {}
    const pendingPromise = new Promise<boolean>((resolve) => {
      resolvePending = resolve
    })
    claudeCodeAdapter.verifyUsability = async () => pendingPromise

    // First request — starts verification, sets verifyInFlight = true
    const firstPromise = POST(makeRequest(token))

    // Give the event loop a tick so verifyInFlight is set
    await new Promise((resolve) => setTimeout(resolve, 10))

    // Second request — should be rejected due to in-flight guard
    const secondResponse = await POST(makeRequest(token))
    assert.equal(secondResponse.status, 409)
    assert.equal((await secondResponse.json()).code, 'VERIFY_IN_PROGRESS')

    // Resolve the first request
    resolvePending(true)
    const firstResponse = await firstPromise
    assert.equal(firstResponse.status, 200)
  })

  it('should return sanitized error (not raw process error) on verification failure', async () => {
    const token = generateSessionToken({
      owner_type: 'founder',
      owner_id: 'founder',
      runtime: 'claude',
    })

    // Make verifyUsability throw
    claudeCodeAdapter.verifyUsability = async () => {
      throw new Error('Raw process error: spawn claude ENOENT')
    }

    const request = makeRequest(token)
    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 500)
    assert.equal(body.code, 'VERIFY_FAILED')
    assert.equal(body.error, 'Verification failed')
    // Should NOT contain raw error details
    assert.ok(!body.error.includes('ENOENT'))
    assert.ok(!body.error.includes('spawn'))
  })
})
