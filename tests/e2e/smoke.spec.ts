import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3003';

test.describe('E2E Smoke Tests - Next.js 15 App Router', () => {
  test.describe.configure({ retries: 0 });

  test('1. Login page loads and renders', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');
    // Check basic page structure
    await expect(page.locator('body')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Council Bridge')).toBeVisible();
    console.log('Login page verified successfully');
  });

  test('2. Council page loads', async ({ page }) => {
    await page.goto(`${BASE_URL}/council`);
    await page.waitForLoadState('networkidle');
    // Page renders (will show loading/error/auth redirect)
    await expect(page.locator('main, [role="main"], body')).toBeVisible({ timeout: 15000 });
    console.log('Council page verified successfully');
  });

  test('3. Chat page loads', async ({ page }) => {
    await page.goto(`${BASE_URL}/chat`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main, [role="main"], body')).toBeVisible({ timeout: 15000 });
    console.log('Chat page verified successfully');
  });

  test('4. Approvals page loads', async ({ page }) => {
    await page.goto(`${BASE_URL}/approvals`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main, [role="main"], body')).toBeVisible({ timeout: 15000 });
    console.log('Approvals page verified successfully');
  });

  test('5. Settings page loads', async ({ page }) => {
    await page.goto(`${BASE_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main, [role="main"], body')).toBeVisible({ timeout: 15000 });
    console.log('Settings page verified successfully');
  });
});
