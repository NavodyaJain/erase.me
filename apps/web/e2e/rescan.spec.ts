import { copy, expect, test, toOverview } from './helpers';

test('Scan again from the Overview finishes, and says when it last ran and what a scan reads', async ({ page }) => {
  await toOverview(page);
  await expect(page.getByText(copy.connect.limit('50,000', null))).toBeVisible();
  await expect(page.getByText(/^Last scanned /)).toBeVisible();
  await page.getByRole('button', { name: copy.overview.list.scanAgain }).click();
  await expect(page.getByText(/^Last scanned /)).toBeVisible();
  // Nothing about the person's choices changes: the same companies are still listed, and none is marked new by a rescan of the same mail.
  await expect(page.getByRole('checkbox', { name: copy.overview.company.select('E2E Bank') })).toBeVisible();
  await expect(page.getByText(new RegExp(copy.overview.list.newTitle))).toHaveCount(0);
});

test('the schedule is every 24 hours with a one-time notice; a change and the notice stay after a reload', async ({ page }) => {
  await toOverview(page);
  await page.goto('/connect');
  await expect(page.getByText(copy.connect.auto.noticeTitle)).toBeVisible();
  const select = page.getByLabel(copy.connect.auto.label);
  await expect(select).toHaveValue('24');
  await select.selectOption('6');
  await page.getByRole('button', { name: copy.connect.auto.gotIt }).click();
  await expect(page.getByText(copy.connect.auto.noticeTitle)).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel(copy.connect.auto.label)).toHaveValue('6');
  await expect(page.getByText(copy.connect.auto.noticeTitle)).toHaveCount(0);
  await page.goto('/overview');
  await expect(page.getByText(copy.connect.auto.noticeTitle)).toHaveCount(0);
});

test('"Not mine" is headed "Not mine" and goes back to the page the person came from', async ({ page }) => {
  await toOverview(page);
  await page.getByRole('button', { name: `${copy.overview.notMine.action}: E2E Bank` }).click();
  await page.getByRole('button', { name: copy.overview.notMine.confirm }).click();
  await page.getByRole('link', { name: copy.overview.notMine.listLink(1) }).click();
  await expect(page.getByRole('heading', { level: 1, name: copy.overview.notMine.title })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(copy.overview.notMine.back) }).click();
  await expect(page).toHaveURL(/\/overview$/);
});
