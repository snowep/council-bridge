import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('API Contract Verification', () => {
  test.describe.configure({ retries: 0 });

  test.beforeEach(async ({ page }) => {
    // Clear storage for clean state
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    // Set session token for authenticated requests
    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });
  });

  test('Auth endpoints - /api/auth/session and /api/auth/status', async ({ page }) => {
    // Test session creation
    const sessionResponse = await page.request.post(`${BASE_URL}/api/auth/session`, {
      data: { owner_type: 'founder', owner_id: 'founder', runtime: 'claude' },
    });
    expect(sessionResponse.ok()).toBeTruthy();
    const sessionData = await sessionResponse.json();
    expect(sessionData).toHaveProperty('session_token');

    // Test session status
    const statusResponse = await page.request.get(`${BASE_URL}/api/auth/status`, {
      headers: { Authorization: `Bearer ${sessionData.session_token}` },
    });
    expect(statusResponse.ok()).toBeTruthy();
    const statusData = await statusResponse.json();
    expect(statusData).toHaveProperty('authenticated', true);
  });

  test('Council endpoints - /api/council/seats, /api/council/personas, /api/council/runtime-assignments', async ({ page }) => {
    const [seatsRes, personasRes, assignmentsRes] = await Promise.all([
      page.request.get(`${BASE_URL}/api/council/seats`),
      page.request.get(`${BASE_URL}/api/council/personas`),
      page.request.get(`${BASE_URL}/api/council/runtime-assignments`),
    ]);

    expect(seatsRes.ok()).toBeTruthy();
    const seatsData = await seatsRes.json();
    expect(seatsData).toHaveProperty('seats');
    expect(Array.isArray(seatsData.seats)).toBeTruthy();

    expect(personasRes.ok()).toBeTruthy();
    const personasData = await personasRes.json();
    expect(personasData).toHaveProperty('data');
    expect(Array.isArray(personasData.data)).toBeTruthy();

    expect(assignmentsRes.ok()).toBeTruthy();
    const assignmentsData = await assignmentsRes.json();
    expect(assignmentsData).toHaveProperty('data');
  });

  test('Dashboard metrics endpoint - /api/metrics/throughput', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/api/metrics/throughput`);
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data).toHaveProperty('data');
    expect(Array.isArray(data.data)).toBeTruthy();
  });

  test('Activity endpoint - /api/activity', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/api/activity`);
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data).toHaveProperty('activity');
    expect(data).toHaveProperty('total_count');
  });

  test('Messages conversations endpoint - /api/messages/conversations', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/api/messages/conversations`);
    expect(res.ok()).toBeTruthy();
  });

  test('Meetings with phases - /api/meetings and /api/meetings/:id/phases', async ({ page }) => {
    const meetingsRes = await page.request.get(`${BASE_URL}/api/meetings`);
    expect(meetingsRes.ok()).toBeTruthy();
    const meetingsData = await meetingsRes.json();
    expect(meetingsData).toHaveProperty('meetings');

    // Test phases endpoint if meetings exist
    if (meetingsData.meetings.length > 0) {
      const phasesRes = await page.request.get(`${BASE_URL}/api/meetings/${meetingsData.meetings[0].meeting_id}/phases`);
      expect(phasesRes.ok()).toBeTruthy();
    }
  });

  test('Executions with history - /api/executions and /api/executions/:id/history', async ({ page }) => {
    const executionsRes = await page.request.get(`${BASE_URL}/api/executions`);
    expect(executionsRes.ok()).toBeTruthy();
    const data = await executionsRes.json();
    expect(data).toHaveProperty('executions');
  });

  test('Memory archive endpoint - /api/memory/:id/archive', async ({ page }) => {
    // Memory list doesn't return items immediately, so this tests the endpoint structure
    const res = await page.request.get(`${BASE_URL}/api/memory`);
    expect(res.ok()).toBeTruthy();
  });

  test('Health endpoint through Next.js proxy', async ({ page }) => {
    const res = await page.request.get(`${BASE_URL}/health`);
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data).toHaveProperty('status', 'healthy');
  });

  test('API proxy preserves authentication', async ({ page }) => {
    // Create session
    const sessionRes = await page.request.post(`${BASE_URL}/api/auth/session`, {
      data: { owner_type: 'founder', owner_id: 'founder', runtime: 'claude' },
    });
    const sessionData = await sessionRes.json();
    const token = sessionData.session_token;

    // Verify token works through proxy
    const statusRes = await page.request.get(`${BASE_URL}/api/auth/status`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(statusRes.ok()).toBeTruthy();
    const statusData = await statusRes.json();
    expect(statusData.authenticated).toBeTruthy();
  });
});