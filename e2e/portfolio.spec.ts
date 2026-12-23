import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('loads without errors, policy violations or outside requests', async ({ page, baseURL }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    // Software rendering reports its own speed. That is not a problem of the page.
    if (message.text().includes('GL Driver Message')) return;
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL ?? '')) problems.push(`Outside: ${request.url()}`);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Jose Fretel');
  await expect(page.locator('canvas.is-ready')).toBeVisible({ timeout: 20_000 });
  expect(problems).toEqual([]);
});

test('tells the story while scrolling, then lets the visitor play', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await expect(page.locator('canvas.is-ready')).toBeVisible({ timeout: 20_000 });
  const scrollTo = (screens: number) =>
    page.evaluate((count) => {
      window.scrollTo({ top: window.innerHeight * count, behavior: 'instant' });
    }, screens);

  await scrollTo(2);
  await expect
    .poll(async () => Number(await page.getByTestId('waiting').textContent()), { timeout: 30_000 })
    .toBeGreaterThan(5);
  await expect(page.getByTestId('lost')).toHaveText('0');

  await scrollTo(3);
  await expect(page.getByText('Tap a building. It will introduce itself.')).toBeVisible();
  const risk = page.getByRole('button', { name: /Risk/ });
  await expect(async () => {
    // Clicks on a point, because an ordinary click may scroll and leave this chapter
    // while the camera is still arriving.
    await scrollTo(3);
    const box = await risk.boundingBox();
    if (!box) throw new Error('The label is not on the screen yet.');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByText('Nobody skips me')).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 45_000 });
  // Pushing payments many times must not lose any.
  for (const name of ['Payments .NET', 'Messages RabbitMQ', 'Ledger SQL Server']) {
    // Without a graphics card, labels take long to settle. The click above covers the pointer.
    for (let push = 0; push < 3; push++) {
      await page.getByRole('button', { name }).dispatchEvent('click');
    }
  }
  await expect(page.getByTestId('lost')).toHaveText('0');
});

test('offers the payment console first, in both versions', async ({ page }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Try my offline cash register' });
    await expect(link).toBeInViewport({ ratio: 1 });
    // The menu stays in one line, so it does not cover the name.
    const menu = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
    expect(menu?.height).toBeLessThan(60);
    await expect(link).toHaveAttribute('href', 'https://jafs2020.github.io/payments/');
    // Checks that nothing covers it.
    await link.click({ trial: true });
  }
});

test('shows how mistakes of the AI are caught', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#ai');
  await expect(section.getByRole('listitem')).toHaveCount(3);
  await expect(section).toContainText('Real physics');
});

test('has no detectable accessibility problems in the 3D version', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas.is-ready')).toBeVisible({ timeout: 20_000 });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});

test('starts servers for a crowd and stops them when it leaves', async ({ page }) => {
  await page.goto('/');
  const arrivals = page.getByLabel('Send more students');
  const servers = page.getByTestId('workers');
  await arrivals.scrollIntoViewIfNeeded();
  await arrivals.fill('40');
  await expect
    .poll(async () => Number(await servers.textContent()), { timeout: 15_000 })
    .toBeGreaterThan(5);
  await arrivals.fill('0');
  await expect(servers).toHaveText('0', { timeout: 20_000 });
});

test('each drawing opens its real system', async ({ page }) => {
  await page.goto('/');
  const site = 'https://jafs2020.github.io';
  for (const [drawing, address] of [
    ['.system-exam', `${site}/exams/`],
    ['.system-migration', `${site}/modernization/`],
  ] as const) {
    const link = page.locator(drawing).getByRole('link', { name: 'Open the real one' });
    await expect(link).toHaveAttribute('href', address);
  }
  const systems = page.locator('.blueprints').getByRole('link');
  await expect(systems).toHaveText(['Open Payments', 'Open Exams with AI', 'Open Modernization']);
  await expect(systems.first()).toHaveAttribute('href', `${site}/payments/`);
});

test('throws requests and students only when motion is welcome', async ({ page }) => {
  await page.goto('/');
  await page.locator('.system-migration').scrollIntoViewIfNeeded();
  await expect(page.locator('.system-migration .flight')).toHaveCount(6);
  await page.locator('.system-exam').scrollIntoViewIfNeeded();
  await expect(page.locator('.system-exam .flight').first()).toBeAttached();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.system-exam .flight').first()).toHaveCSS('opacity', '0');
  await expect(page.locator('.system-exam .flight').first()).toHaveCSS('animation-name', 'none');
});

test('moves an old system one part at a time', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Move one part' }).click();
  await page.getByRole('button', { name: 'Reports' }).click();
  await expect(page.getByTestId('moved')).toHaveText('2');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('moved')).toHaveText('1');
});

test('shows real code from the repository', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Nobody pays twice.' }).click();
  await expect(page.locator('pre')).toContainText('acceptedKeys.has(message.idempotencyKey)');
  await expect(page.locator('figcaption a')).toHaveAttribute(
    'href',
    'https://github.com/JAFS2020/jafs2020.github.io/blob/main/src/app/domain/payment-flow.ts',
  );
});

test.describe('flat version', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('introduces each service and blocks a second charge', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Ledger/ }).click();
    await expect(page.getByText('I never erase')).toBeVisible();
    await page.getByRole('button', { name: 'Try to pay twice' }).click();
    await expect(page.getByTestId('blocked')).toHaveText('1', { timeout: 15_000 });
    await expect(page.getByTestId('lost')).toHaveText('0');
  });

  test('stops moving when paused', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: 'Pause' }).click();
    const settled = await page.getByTestId('settled').textContent();
    await page.waitForTimeout(3_000);
    await expect(page.getByTestId('settled')).toHaveText(settled ?? '');
  });

  test('shows where a skill was used', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Vue.js' }).click();
    await expect(page.getByText('A shopping cart for an online store.')).toBeVisible();
  });

  test('has no detectable accessibility problems', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Ledger/ }).click();
    for (const summary of await page.locator('summary').all()) await summary.click();
    await page.waitForTimeout(700);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations).toEqual([]);
  });

  test('fits the screen width', async ({ page }) => {
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('keeps working after the browser translates the page', async ({ page }) => {
    await page.goto('/');
    // Browser translators replace each text node with a new <font> element.
    await page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode as Text);
      for (const text of texts) {
        if (!text.data.trim() || text.parentElement?.closest('[translate="no"], script')) continue;
        const font = document.createElement('font');
        font.textContent = `~${text.data.trim()}`;
        text.replaceWith(font);
      }
    });
    await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('~');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jose Fretel');

    const ledger = page.getByRole('button', { name: /Ledger/ });
    await ledger.click();
    await expect(page.getByText('I never erase')).toBeVisible();
    await page.getByRole('button', { name: 'Payments .NET' }).click();
    await expect(page.getByText('I never charge you twice')).toBeVisible();
    await expect(page.getByText('I never erase')).toHaveCount(0);
    await page.getByRole('button', { name: /Play/ }).click();
    await expect(page.getByTestId('waiting')).not.toHaveText('0', { timeout: 10_000 });
    await page.getByRole('button', { name: 'Oracle' }).click();
    await expect(page.locator('.proof')).toHaveText('A data migration to SQL Server.');
  });
});
