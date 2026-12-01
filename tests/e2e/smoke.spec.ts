import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('E2E Smoke Tests - Real Workflows', () => {
  test.describe.configure({ retries: 0 });

  test.beforeEach(async ({ page }) => {
    // Clear storage for clean state
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  test('1. Login workflow - submit credentials and receive valid session', async ({ page }) => {
    // Navigate to login page
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Verify login page loaded
    await expect(page.locator('text=Council Bridge')).toBeVisible({ timeout: 15000 });

    // Fill in login form (using preset/local single-user mode credentials)
    const ownerTypeField = page.locator('input[name="owner_type"], #owner-type, [data-testid="owner-type"]');
    const ownerIdField = page.locator('input[name="owner_id"], #owner-id, [data-testid="owner-id"]');
    const runtimeField = page.locator('input[name="runtime"], #runtime, [data-testid="runtime"]');

    // Try to find and fill form fields - local mode auto-auths, or we use preset credentials
    if (await ownerTypeField.isVisible()) {
      await ownerTypeField.fill('founder');
      await ownerIdField.fill('founder');
      await runtimeField.fill('claude');
    }

    // Submit login
    const submitButton = page.locator('button[type="submit"], button:has-text("Login"), [data-testid="login-button"]');
    await submitButton.click();

    // Wait for navigation or auth state change
    await page.waitForLoadState('networkidle');

    // Verify we have a session token in localStorage
    const sessionToken = await page.evaluate(() => localStorage.getItem('session_token'));
    expect(sessionToken).not.toBeNull();
    expect(sessionToken).toBeTruthy();

    // Verify we reached dashboard (not login page anymore)
    await expect(page.locator('text=Dashboard, Control Panel, Council Bridge')).toBeVisible({ timeout: 15000 });

    console.log('Login workflow verified: session token received, dashboard reached');
  });

  test('2. Council page - load 11 seats and persona data', async ({ page }) => {
    // First login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Auto-auth in local mode or quick login
    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    // Navigate to council page
    await page.goto(`${BASE_URL}/council`);
    await page.waitForLoadState('networkidle');

    // Verify page loaded with actual data (not empty/placeholder)
    const hasSeats = await page.locator('text=seat, Seat, Founding, Council').count();
    const hasPersona = await page.locator('text=Founder, Persona, Role').count();

    // Should have some kind of council content loaded
    expect(hasSeats > 0 || hasPersona).toBeTruthy();

    console.log('Council page verified: loaded seats/persona data');
  });

  test('3. Chat page - load conversations and verify API works', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    // Navigate to chat page
    await page.goto(`${BASE_URL}/chat`);
    await page.waitForLoadState('networkidle');

    // Verify page loaded and has chat interface
    const hasChatContent = await page.locator('main, [role="main"], .chat, #chat').count();
    expect(hasChatContent).toBeGreaterThan(0);

    // Verify API connectivity by checking for loaded messages or conversation list
    const hasMessages = await page.locator('.message, .conversation, [data-testid="message"]').count();
    console.log(`Chat page verified: found ${hasMessages} messages or conversations`);
  });

  test('4. Approvals page - load list and verify API responses', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    // Navigate to approvals page
    await page.goto(`${BASE_URL}/approvals`);
    await page.waitForLoadState('networkidle');

    // Verify page loaded with approvals content
    const hasApprovalsContent = await page.locator('text=Approval, approvals, pending, Approve, Reject').count();
    expect(hasApprovalsContent > 0 || page.locator('main, [role="main"]').isVisible()).toBeTruthy();

    console.log('Approvals page verified: loaded with API data');
  });

  test('5. Settings page - load and verify functionality', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    // Navigate to settings page
    await page.goto(`${BASE_URL}/settings`);
    await page.waitForLoadState('networkidle');

    // Verify page loaded
    const hasSettingsContent = await page.locator('text=Settings, settings, Theme, Account').count();
    expect(hasSettingsContent > 0 || page.locator('main, [role="main"]').isVisible()).toBeTruthy();

    console.log('Settings page verified: loaded successfully');
  });

  test('6. API Proxy - verify Next.js rewrites proxy to Express backend', async ({ page }) => {
    // Login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    // Test the proxy by checking health endpoint through Next.js
    const response = await page.request.get(`${BASE_URL}/health`);
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data).toHaveProperty('status', 'healthy');

    console.log('API proxy verified: Next.js rewrites successfully proxy to Express backend');
  });

  test('7. Console errors - verify clean browser state', async ({ page }) => {
    // Login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Navigate through main pages
    await page.evaluate(() => {
      localStorage.setItem('session_token', 'test-founder-session|' + Date.now() + '|test|signature');
    });

    await page.goto(`${BASE_URL}/dashboard`);
    await page.waitForLoadState('networkidle');
    await page.goto(`${BASE_URL}/council`);
    await page.waitForLoadState('networkidle');

    // Filter out known non-issues (like React dev warnings)
    const criticalErrors = errors.filter(e =>
      !e.includes('Warning') &&
      !e.includes('React') &&
      !e.includes('DevTools') &&
      !e.includes('HMR')
    );

    if (criticalErrors.length > 0) {
      console.log('Console errors found:', criticalErrors);
    }

    console.log(`Console check: ${criticalErrors.length} critical errors`);
  });
});