import { expect, test } from '@playwright/test';

test('the deployment build shows the login screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a failed application bundle leaves a visible retry screen', async ({ page }) => {
  await page.route('**/assets/App-*.js', route => route.abort());

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'SKL Pro belum bisa dibuka' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Muat ulang' })).toBeVisible();
});
