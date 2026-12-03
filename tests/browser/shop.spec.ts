import { test, expect, type Page } from '@playwright/test';

async function addBroccoli(page: Page) { await page.getByRole('button', { name: 'Брокли сагсанд нэмэх', exact: true }).click(); }
async function openCart(page: Page) { await page.getByRole('button', { name: /^Сагс,/ }).click(); }

test('catalog images load, mobile fits and all 55 products are reachable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByTestId('product-card')).toHaveCount(12);
  while (await page.getByRole('button', { name: 'Илүү олон бүтээгдэхүүн' }).isVisible()) await page.getByRole('button', { name: 'Илүү олон бүтээгдэхүүн' }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(55);
  const images = page.locator('.product-image img');
  for (const image of await images.all()) { await image.scrollIntoViewIfNeeded(); await expect(image).toHaveJSProperty('complete', true); await expect(image).not.toHaveJSProperty('naturalWidth', 0); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('search, empty state and reset work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('Киви');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.locator('.product-name')).toHaveText('Киви');
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('searchbox').fill('zz_no_matching_product');
  await expect(page.getByRole('heading', { name: 'Тохирох бүтээгдэхүүн олдсонгүй' })).toBeVisible();
  await page.getByRole('button', { name: 'Бүгдийг үзэх' }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(12);
});
test('category tree includes children and preserves unassigned products', async ({ page }) => {
  await page.goto('/?category=324599');
  await expect(page.locator('.result-line b')).toHaveText('32');
  await page.getByRole('button', { name: /^Жимс 5$/ }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(5);
  await page.getByRole('button', { name: /^Бусад 20$/ }).click();
  await expect(page.locator('.result-line b')).toHaveText('20');
});
test('sort uses numeric prices', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption('price-low');
  await expect(page.locator('.product-name').first()).toHaveText('Автомат кофены машин');
  await expect(page.locator('.price-row strong').first()).toContainText('1,000');
  await page.getByRole('combobox').selectOption('price-high');
  await expect(page.locator('.price-row strong').first()).toContainText('2,000');
});
test('favorites persist and filter on both screen sizes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Брокли хадгалах', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Шүүлтүүр', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Хадгалсан бүтээгдэхүүн' }).check();
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.locator('.product-name')).toHaveText('Брокли');
  await page.getByRole('button', { name: 'Брокли хадгалах', exact: true }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(0);
});
test('product link reloads and Escape closes the focused dialog', async ({ page }) => {
  await page.goto('/?product=877949');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Брокли', exact: true })).toBeVisible();
  await page.reload();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page).not.toHaveURL(/product=/);
  const trigger = page.getByRole('button', { name: 'Брокли дэлгэрэнгүй', exact: true });
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
test('cart quantities, removal and persistence reconcile the subtotal', async ({ page }) => {
  await page.goto('/');
  await addBroccoli(page);
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await page.reload();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await openCart(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Брокли тоог нэмэх' }).click();
  await expect(dialog.getByTestId('cart-subtotal')).toContainText('4,000');
  await dialog.getByRole('button', { name: 'Брокли тоог хасах' }).click();
  await expect(dialog.getByTestId('cart-subtotal')).toContainText('2,000');
  await dialog.getByRole('button', { name: 'Брокли сагснаас хасах' }).click();
  await expect(dialog.getByRole('heading', { name: 'Сагс тань хоосон байна' })).toBeVisible();
});
test('low stock cannot exceed the source limit', async ({ page }) => {
  await page.goto('/?product=921697');
  const dialog = page.getByRole('dialog');
  for (let i = 0; i < 3; i++) await dialog.getByRole('button', { name: 'Сагсанд нэмэх', exact: true }).click();
  await dialog.getByRole('button', { name: 'Хаах' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await openCart(page);
  await expect(page.getByRole('button', { name: 'Луугийн жимс тоог нэмэх' })).toBeDisabled();
});
test('corrupt local storage recovers without breaking browsing', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('erdenesiinorgil:cart:v1', '{invalid'); localStorage.setItem('erdenesiinorgil:favorites:v1', '[null,{},"bad"]'); });
  await page.goto('/');
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByTestId('product-card')).toHaveCount(12);
  await openCart(page);
  await expect(page.getByRole('heading', { name: 'Сагс тань хоосон байна' })).toBeVisible();
});
test('cart-to-review excludes unconfirmed delivery and creates no payment or receipt', async ({ page }) => {
  const mutations: string[] = [];
  page.on('request', request => { if (!['GET', 'HEAD'].includes(request.method())) mutations.push(`${request.method()} ${request.url()}`); });
  await page.goto('/');
  await addBroccoli(page);
  await openCart(page);
  await page.getByRole('button', { name: 'Сонголтоо нягтлах', exact: true }).click();
  const review = page.getByRole('dialog');
  await expect(review.locator('.review-total')).toContainText('2,000');
  await expect(review.getByText('Хүргэлтийн төлбөр урьдчилсан дүнд ороогүй.', { exact: false })).toBeVisible();
  await expect(review.getByRole('button', { name: 'QPay-ээр төлөх' })).toBeDisabled();
  await expect(review.getByText('Захиалга үүсээгүй. Төлбөр хийгдээгүй. eBarimt баримт олгогдоогүй.', { exact: true })).toBeVisible();
  await expect(review.getByRole('link', { name: /99036977/ })).toHaveAttribute('href', 'tel:+97699036977');
  await review.getByRole('button', { name: 'Сагс руу буцах' }).click();
  await expect(page.getByTestId('cart-subtotal')).toContainText('2,000');
  expect(mutations).toEqual([]);
});
test('copy selection has a working clipboard action', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/'); await addBroccoli(page); await openCart(page);
  await page.getByRole('button', { name: 'Сонголтоо нягтлах', exact: true }).click();
  await page.getByRole('button', { name: 'Сонголтоо хуулах' }).click();
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('Сонголтын жагсаалт хуулагдлаа.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Брокли × 1');
});
test('mobile menu opens and navigates to contact', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile navigation only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Цэс', exact: true }).click();
  const menu = page.getByRole('navigation', { name: 'Гар утасны цэс' });
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: 'Холбоо барих' }).click();
  await expect(menu).not.toBeVisible();
  await expect(page).toHaveURL(/#contact$/);
});
