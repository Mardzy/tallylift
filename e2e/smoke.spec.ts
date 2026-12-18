import { expect, test } from '@playwright/test';
import { chip, heading, setRow, appHooks } from './helpers';

// Smoke: the core journey, run on every PR whatever it touches (the `smoke` job in .github/workflows/check.yml).
// Keep it to this one fast test; behaviour detail belongs in the silo specs. Run alone with `pnpm e2e --grep @smoke`.
appHooks(); // opens the demo on the sample data, and fails on any console error

test.describe('Smoke: log a set', { tag: '@smoke' }, () => {
  test('open Today, log a set, see it done, and it survives a reload', async ({ page }) => {
    const train = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Train' });
    await train.click();
    await expect(train).toHaveAttribute('aria-current', 'page');
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(chip(page, 1)).toContainText('0/3');

    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByRole('status')).toContainText('Saved set 1: 62.5 × 8');
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible(); // logged, not just planned
    await expect(chip(page, 1)).toContainText('1/3');

    await page.reload();
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    await expect(chip(page, 1)).toContainText('1/3');
  });
});
