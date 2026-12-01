import { copy, draftFor, expect, firstRequestId, test, toOverview } from './helpers';

const n = copy.overview.notMine;

test('"not mine": the draft closes, the company moves to its own list, and undo brings it back', async ({ page }) => {
  await toOverview(page);
  await draftFor(page, 'E2E Bank');
  const requestId = await firstRequestId(page);
  await page.goto('/overview');

  await page.getByRole('button', { name: `${n.action}: E2E Bank` }).click();
  await expect(page.getByRole('heading', { name: n.confirmTitle('E2E Bank') })).toBeFocused();
  await page.getByRole('button', { name: n.confirm }).click();
  await expect(page.getByRole('checkbox', { name: copy.overview.company.select('E2E Bank') })).toHaveCount(0);
  const link = page.getByRole('link', { name: n.listLink(1) });
  await expect(link).toBeFocused();

  await page.goto(`/requests/${requestId}`);
  await expect(page.locator('.request-status')).toContainText(copy.labels.requestStatus.closed);

  await page.goto('/overview');
  await page.getByRole('link', { name: n.listLink(1) }).click();
  await expect(page.getByRole('heading', { name: n.listLink(1) })).toBeVisible();
  await expect(page.getByText(n.marked(n.today))).toBeVisible();
  // The tab bar still says where the person is.
  await expect(page.locator('.app-nav [aria-current="page"]')).toHaveText(copy.nav.overview);
  await page.getByRole('button', { name: n.undoFor('E2E Bank') }).click();
  await expect(page.getByText(n.empty)).toBeVisible();

  await page.locator('.back-link').click();
  await expect(page.getByRole('checkbox', { name: copy.overview.company.select('E2E Bank') })).toBeEnabled();
  await page.getByRole('button', { name: `${copy.overview.company.draftOne}: E2E Bank` }).click();
  await expect(page.getByText(copy.overview.draft.created)).toBeVisible();
});
