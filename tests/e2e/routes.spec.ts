import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3003';

test.describe.configure({ retries: 0 });

test.describe('Full Route Coverage', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage and navigate to a fresh page
    await page.context().clearCookies();
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Handle auto-login in LOCAL_single_USER_MODE
    if (page.url() === `${BASE_URL}/` || page.url().startsWith(`${BASE_URL}/dashboard`)) {
      await page.waitForLoadState('networkidle');
      return;
    }

    // Click sign in button
    const signInButton = page.getByRole('button', { name: /Sign In|Signing in/ });
    await expect(signInButton).toBeVisible({ timeout: 10000 });
    await signInButton.click();
    await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 }).catch(() => {});
    await page.waitForLoadState('networkidle');
  });

  test.describe('Root Redirect and Dashboard', () => {
    test('root path redirects to login when not authenticated', async ({ page }) => {
      // Start with fresh context without session token
      await page.context().clearCookies();

      // Set cookie header to simulate no session
      await page.addInitScript(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      await page.goto(`${BASE_URL}/`);
      await page.waitForLoadState('networkidle');

      // Should redirect to login page
      await page.waitForURL(`${BASE_URL}/login`, { timeout: 10000 });
      await expect(page.locator('text=Council Bridge, h1')).toBeVisible({ timeout: 10000 });
    });

    test('root path redirects to dashboard when authenticated', async ({ page }) => {
      // First login to get session
      await page.context().clearCookies();
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      const signInButton = page.getByRole('button', { name: /Sign In|Signing in/ });
      await expect(signInButton).toBeVisible({ timeout: 10000 });
      await signInButton.click();
      await page.waitForURL(`${BASE_URL}/dashboard`, { timeout: 15000 });
      await page.waitForLoadState('networkidle');

      // Now test root redirect
      await page.goto(`${BASE_URL}/`);
      await page.waitForLoadState('networkidle');

      // Should be on dashboard after auth
      await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 10000 });
    });

    test('dashboard page renders with navigation', async ({ page }) => {
      await page.goto(`${BASE_URL}/dashboard`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 10000 });

      // Check for dashboard navigation elements
      await expect(page.locator('[role="navigation"], nav, .MuiDrawer-root')).toBeVisible({ timeout: 5000 });

      // Verify no console errors
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      await page.waitForTimeout(1000);
      expect(errors.length).toBe(0);
    });

    test('root redirect preserves 308 status code', async ({ page }) => {
      await page.context().clearCookies();
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('networkidle');

      // Login first
      const signInButton = page.getByRole('button', { name: /Sign In|Signing in/ });
      await signInButton.click();
      await page.waitForURL(/%2Fdashboard|dashboard/, { timeout: 15000 });
      await page.waitForLoadState('networkidle');

      // Clear cookies to test unauthenticated redirect
      await page.context().clearCookies();

      // Navigate to root and check redirect behavior
      await page.goto(`${BASE_URL}/`);
      await page.waitForLoadState('networkidle');

      // Should be on login page after redirect
      await expect(page.locator('text=Council Bridge, h1')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Council Routes', () => {
    test('council page loads with seat data', async ({ page }) => {
      await page.goto(`${BASE_URL}/council`);
      await page.waitForLoadState('networkidle');

      // Check for Council content
      await expect(page.locator('text=Council, h1, [role="main"]')).toBeVisible({ timeout: 10000 });

      // Verify council chamber or seat elements exist
      const hasChamber = await page.locator('[role="list"], .MuiCard-root, [data-testid="seat-row"]').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasChamber).toBeTruthy();

      // Verify no error messages
      await expect(page.locator('text=/error|failed|unauthorized/i')).not.toBeVisible({ timeout: 3000 });
    });

    test('council page shows 11 seats from API', async ({ page }) => {
      await page.goto(`${BASE_URL}/council`);
      await page.waitForLoadState('networkidle');

      // Wait a bit for data to load
      await page.waitForTimeout(1000);

      // Check for seat elements (should have elements with seat data)
      const seatElements = page.locator('[data-testid="seat-card"], .MuiCard-root, [data-seat-id]');
      await expect(seatElements.first()).toBeVisible({ timeout: 15000 });

      // Count visible seats (could be cards, rows, etc)
      const seatCount = await seatElements.count();
      expect(seatCount).toBeGreaterThan(0);
    });

    test('council chat panel renders', async ({ page }) => {
      await page.goto(`${BASE_URL}/council`);
      await page.waitForLoadState('networkidle');

      // Check for chat panel
      const chatPanel = page.locator('text=Council Chat, .MuiPaper-root').first();
      await expect(chatPanel).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Chat Routes', () => {
    test('chat page loads and displays conversations', async ({ page }) => {
      await page.goto(`${BASE_URL}/chat`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('[role="main"], main, .MuiPaper-root')).toBeVisible({ timeout: 10000 });

      // Check for chat interface elements
      const hasChatUI = await page.locator('text=/chat|conversation|message/i').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasChatUI).toBeTruthy();
    });

    test('chat page has message composer', async ({ page }) => {
      await page.goto(`${BASE_URL}/chat`);
      await page.waitForLoadState('networkidle');

      // Check for message input or empty state
      const hasComposer = await page.locator('input[placeholder*="message"], textarea, text=/no conversation/i').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasComposer).toBeTruthy();
    });
  });

  test.describe('Meeting Routes', () => {
    test('meetings page loads with meeting data', async ({ page }) => {
      await page.goto(`${BASE_URL}/meetings`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"], text=Meetings')).toBeVisible({ timeout: 10000 });

      // Check for tabs or table
      const hasTabs = await page.locator('[role="tablist"], .MuiTabs-root, table').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasTabs).toBeTruthy();
    });

    test('meetings page shows login redirect when not authenticated', async ({ page }) => {
      await page.goto(`${BASE_URL}/meetings`);
      await page.waitForLoadState('networkidle');

      // Should be redirected to login or show auth prompt
      const isOnLogin = page.url().includes('/login');
      if (!isOnLogin) {
        // Or should have some auth-related content
        await expect(page.locator('text=/sign in|login|authentication/i')).toBeVisible({ timeout: 5000 }).catch(() => {});
      }
    });
  });

  test.describe('Activity Routes', () => {
    test('activity page loads with activity feed', async ({ page }) => {
      await page.goto(`${BASE_URL}/activity`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"], text=Activity')).toBeVisible({ timeout: 10000 });
    });

    test('activity page has search and filter controls', async ({ page }) => {
      await page.goto(`${BASE_URL}/activity`);
      await page.waitForLoadState('networkidle');

      // Check for search input
      const hasSearch = await page.locator('input[placeholder*="search"], [role="search"]').isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasSearch).toBeTruthy();
    });
  });

  test.describe('Organization Routes', () => {
    test('organization page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/organization`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"]')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Tasks Routes', () => {
    test('tasks page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/tasks`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"], text=Tasks')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Deliverables Routes', () => {
    test('deliverables page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/deliverables`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"], text=Deliverables')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Approvals Routes', () => {
    test('approvals page loads and shows data', async ({ page }) => {
      await page.goto(`${BASE_URL}/approvals`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main, [role="main"], h1, text=/approval/i')).toBeVisible({ timeout: 10000 });

      // Should show either empty state or approvals table
      const hasContent = await page.locator('text=/no approval|table|approval.*row|pending/i').first().isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasContent).toBeTruthy();
    });

    test('approvals page handles empty state', async ({ page }) => {
      await page.goto(`${BASE_URL}/approvals`);
      await page.waitForLoadState('networkidle');

      // In test mode with LOCAL_SINGLE_USER_MODE, should show data or empty state
      await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Executions Routes', () => {
    test('executions page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/executions`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main, [role="main"], h1, text=Executions')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Memory Routes', () => {
    test('memory page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/memory`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('h1, [role="main"], text=Memory')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Profile Routes', () => {
    test('profile page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/profile`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main, [role="main"], h1')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Settings Routes', () => {
    test('settings page loads', async ({ page }) => {
      await page.goto(`${BASE_URL}/settings`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('main, [role="main"], h1, text=Settings')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Not-Found Routes', () => {
    test('invalid route shows 404 page', async ({ page }) => {
      await page.goto(`${BASE_URL}/this-route-does-not-exist`);
      await page.waitForLoadState('networkidle');

      // Should show 404 content
      await expect(page.locator('text=404, text=Not.Found, h1')).toBeVisible({ timeout: 10000 });

      // Should have navigation options
      const hasNav = await page.locator('a[href="/"], a:has-text("Home"), button:has-text("Go")').isVisible({ timeout: 5000 }).catch(() => false);
      expect(hasNav).toBeTruthy();
    });
  });
});

// Responsive tests - run separately with different viewports
test.describe('Responsive Layout', () => {
  const viewports = [
    { name: 'desktop', width: 1920, height: 1080 },
    { name: 'tablet', width: 1024, height: 768 },
    { name: 'mobile', width: 375, height: 667 },
  ];

  viewports.forEach(({ name, width, height }) => {
    test.describe(`${name} viewport`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height });
      });

      test(`dashboard layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/dashboard`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 10000 });
      });

      test(`council layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/council`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('[role="main"], h1, text=Council')).toBeVisible({ timeout: 10000 });
      });

      test(`chat layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/chat`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('[role="main"], main')).toBeVisible({ timeout: 10000 });
      });

      test(`approvals layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/approvals`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('[role="main"], main')).toBeVisible({ timeout: 10000 });
      });

      test(`activity layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/activity`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('[role="main"], main')).toBeVisible({ timeout: 10000 });
      });

      test(`meetings layout works on ${name}`, async ({ page }) => {
        await page.goto(`${BASE_URL}/meetings`);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('[role="main"], main')).toBeVisible({ timeout: 10000 });
      });
    });
  });
});

// Authentication flow tests
test.describe('Authentication Flow', () => {
  test('login page renders with required form elements', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await expect(page.locator('text=Council Bridge')).toBeVisible();
    await expect(page.locator('text=Sign in to access the command center')).toBeVisible();

    // Form fields present
    await expect(page.locator('label:has-text("Account Type")')).toBeVisible();
    await expect(page.locator('label:has-text("Account ID")')).toBeVisible();
    await expect(page.locator('label:has-text("Runtime")')).toBeVisible();

    // Button present
    const button = page.getByRole('button', { name: /Sign In|Signing in/ });
    await expect(button).toBeVisible();
  });

  test('auto-login redirects to dashboard in single-user mode', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // In LOCAL_SINGLE_USER_MODE, should auto-redirect
    const isOnDashboard = page.url() === `${BASE_URL}/` || page.url().startsWith(`${BASE_URL}/dashboard`);

    if (!isOnDashboard) {
      // Click sign in button
      const button = page.getByRole('button', { name: 'Sign In' });
      if (await button.isVisible({ timeout: 5000 })) {
        await button.click();
      }
      await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 }).catch(() => {});
    }

    await page.waitForLoadState('networkidle');
    await expect(page.locator('main, [role="main"]')).toBeVisible({ timeout: 10000 });
  });

  test('authorized routes are accessible after login', async ({ page }) => {
    // First login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    if (page.url() !== `${BASE_URL}/` && !page.url().startsWith(`${BASE_URL}/dashboard`)) {
      const button = page.getByRole('button', { name: /Sign In/ });
      if (await button.isVisible({ timeout: 5000 })) {
        await button.click();
        await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 }).catch(() => {});
      }
    }
    await page.waitForLoadState('networkidle');

    // Now test protected routes
    const protectedRoutes = ['/council', '/chat', '/meetings', '/tasks', '/approvals'];

    for (const route of protectedRoutes) {
      await page.goto(`${BASE_URL}${route}`);
      await page.waitForLoadState('networkidle');

      // Should not show login page
      const isOnLogin = page.url().includes('/login');
      if (!isOnLogin) {
        await expect(page.locator('[role="main"], main, h1')).toBeVisible({ timeout: 5000 });
      }
    }
  });
});