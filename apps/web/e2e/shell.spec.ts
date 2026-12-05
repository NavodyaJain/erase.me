// "Sign out" moved to "Your data" (ADR 0016): it stays reachable in at most two taps from any signed-in screen.
import { API, copy, draftFor, expect, firstRequestId, signIn, test, toOverview } from './helpers';

const WEB = 'http://localhost:3100';

// ADR 0016: signing out is at most two taps away. The product tab bar has no "Your data", so the phone Overview has a
// button for it beside the inbox pill.
test('sign out is two taps from the phone Overview, and from the account screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await toOverview(page);
  await draftFor(page, 'E2E Bank');
  const id = await firstRequestId(page);
  for (const path of ['/overview', `/requests/${id}`, '/connect', '/your-data']) {
    await page.goto(path);
    if (path === '/overview') await page.locator('.your-data-link').click();
    else if (path !== '/your-data') await page.getByRole('navigation', { name: copy.nav.main }).getByRole('link', { name: copy.nav.yourData }).click();
    const signOut = page.getByRole('button', { name: copy.common.signOut });
    await expect(signOut).toBeInViewport();
    await signOut.click();
    await page.waitForURL(`${WEB}/`);
    expect((await page.request.get(`${API}/v1/me`)).status(), path).toBe(401);
    await signIn(page);
  }
});

test('on desktop every title bar stacks the title above what describes it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await toOverview(page);
  await draftFor(page, 'E2E Bank');
  const id = await firstRequestId(page);
  for (const path of ['/overview', '/requests', '/requests/review', `/requests/${id}`, '/connect', '/your-data']) {
    await page.goto(path);
    const head = page.locator('.page-head');
    const title = head.getByRole('heading', { level: 1 });
    const below = title.locator('xpath=following-sibling::*[1]');
    await expect(below, path).toBeVisible();
    const [t, b, bar] = await Promise.all([title.boundingBox(), below.boundingBox(), head.boundingBox()]);
    expect(b!.y, path).toBeGreaterThanOrEqual(t!.y + t!.height - 1);
    expect(Math.abs(b!.x - t!.x), path).toBeLessThanOrEqual(1);
    expect(bar!.x, path).toBe(248); // edge to edge, right of the side bar
    expect(bar!.width, path).toBeGreaterThan(1100);
  }
});

test('the install hint sits at the foot of the sign-in screen on an iPhone', async ({ browser }) => {
  const iphone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await iphone.newPage();
  await page.goto(`${WEB}/`);
  const hint = page.locator('.pwa-chrome');
  await expect(hint).toBeVisible();
  const box = await hint.boundingBox();
  expect(844 - (box!.y + box!.height)).toBeLessThanOrEqual(24); // no tab bar here, so no gap for one
  await iphone.close();
});
