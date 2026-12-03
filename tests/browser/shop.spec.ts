import { test, expect, type Page } from '@playwright/test';

async function addBroccoli(page: Page) { await page.getByRole('button', { name: 'Брокли сагсанд нэмэх', exact: true }).click(); }
async function openCart(page: Page) { await page.getByRole('button', { name: /^Сагс,/ }).click(); }

test('home uses the merchant logo, real discounts and broadcast without the old filler', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Шинэ ногоо.Амтат жимс.');
  await expect(page.locator('.brand img')).toHaveAttribute('src', '/images/merchant-lockup.webp');
  await expect(page.locator('.brand img')).toHaveJSProperty('complete', true);
  await expect(page.locator('.brand img')).not.toHaveJSProperty('naturalWidth', 0);
  expect(await page.locator('.header').evaluate(el => el.getBoundingClientRect().height)).toBeLessThanOrEqual(68);
  await expect(page.getByRole('heading', { name: 'Хямдралтай бүтээгдэхүүн', exact: true })).toBeVisible();
  await expect(page.getByTestId('product-card')).toHaveCount(4);
  await expect(page.locator('.discount-badge').first()).toHaveText('−10%');
  await expect(page.locator('.price strong').first()).toContainText('1,800');
  await expect(page.locator('.price del').first()).toContainText('2,000');
  await page.locator('.merchant-broadcast').scrollIntoViewIfNeeded();
  await expect(page.locator('.merchant-broadcast')).toHaveJSProperty('complete', true);
  await expect(page.locator('.merchant-broadcast')).not.toHaveJSProperty('naturalWidth', 0);
  await expect(page.getByText('Ногоо, жимсний сонголт', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Өдөр тутмын хэрэгцээнд', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Бүс, нөхцөлийг утсаар лавлаарай', { exact: true })).toHaveCount(0);
  await expect(page.locator('.save-product, .favorites-button, .brand-symbol')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('catalog is a separate page and all 55 products and photos are reachable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/products');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бүтээгдэхүүн');
  await expect(page.locator('.home-hero, .merchant-broadcast')).toHaveCount(0);
  await expect(page.getByTestId('product-card')).toHaveCount(12);
  while (await page.getByRole('button', { name: 'Илүү олон бүтээгдэхүүн' }).isVisible()) await page.getByRole('button', { name: 'Илүү олон бүтээгдэхүүн' }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(55);
  for (const image of await page.locator('.product-image img').all()) { await image.scrollIntoViewIfNeeded(); await expect(image).toHaveJSProperty('complete', true); await expect(image).not.toHaveJSProperty('naturalWidth', 0); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('header shortcuts open vegetable and fruit catalogs and Home returns to home', async ({ page }, testInfo) => {
  await page.goto('/');
  async function nav(name: string) {
    if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Цэс', exact: true }).click();
    await page.getByRole('navigation', { name: testInfo.project.name === 'mobile' ? 'Гар утасны цэс' : 'Үндсэн цэс' }).getByRole('link', { name, exact: true }).click();
  }
  await nav('Ногоо');
  await expect(page).toHaveURL(/\/products\?category=vegetables$/);
  await expect(page.locator('.result-line b')).toHaveText('35');
  await nav('Жимс');
  await expect(page).toHaveURL(/\/products\?category=fruit$/);
  await expect(page.locator('.result-line b')).toHaveText('17');
  await nav('Нүүр');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.home-hero')).toBeVisible();
});
test('search, empty state and reset work on the catalog page', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('searchbox').fill('Киви');
  await expect(page.getByTestId('product-card')).toHaveCount(1);
  await expect(page.locator('.product-name')).toHaveText('Киви');
  await expect(page).toHaveURL(/q=/);
  await page.getByRole('searchbox').fill('zz_no_matching_product');
  await expect(page.getByRole('heading', { name: 'Тохирох бүтээгдэхүүн олдсонгүй' })).toBeVisible();
  await page.getByRole('button', { name: 'Бүгдийг үзэх' }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(12);
});
test('category controls and direct category links preserve all records', async ({ page }) => {
  await page.goto('/products?category=vegetables');
  await expect(page.locator('.result-line b')).toHaveText('35');
  await page.getByRole('button', { name: /^Жимс 17$/ }).click();
  await expect(page.locator('.result-line b')).toHaveText('17');
  await page.getByRole('button', { name: /^Тоног төхөөрөмж 3$/ }).click();
  await expect(page.getByTestId('product-card')).toHaveCount(3);
  await page.reload();
  await expect(page.getByTestId('product-card')).toHaveCount(3);
});
test('discount filter and numeric price sort use actual sale amounts', async ({ page }) => {
  await page.goto('/products?discount=1');
  await expect(page.locator('.result-line b')).toHaveText('22');
  await expect(page.getByRole('checkbox', { name: 'Хямдралтай', exact: true })).toBeChecked();
  await expect(page.locator('.price strong').first()).toContainText('1,800');
  await page.getByRole('checkbox', { name: 'Хямдралтай', exact: true }).uncheck();
  await page.getByRole('combobox').selectOption('price-low');
  await expect(page.locator('.product-name').first()).toHaveText('Автомат кофены машин');
  await expect(page.locator('.price strong').first()).toContainText('1,000');
  await page.getByRole('combobox').selectOption('price-high');
  await expect(page.locator('.price strong').first()).toContainText('2,000');
});
test('product opens on its own route with refresh and browser Back support', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('link', { name: 'Брокли дэлгэрэнгүй', exact: true }).click();
  await expect(page).toHaveURL(/\/products\/877949$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Брокли');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.detail-copy .price strong')).toContainText('1,800');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Брокли');
  await page.goBack();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бүтээгдэхүүн');
});
test('old shared product and filter links still reach their separate pages', async ({ page }) => {
  await page.goto('/?product=877949');
  await expect(page).toHaveURL(/\/products\/877949$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Брокли');
  await page.goto('/?category=330401');
  await expect(page).toHaveURL(/\/products\?category=330401$/);
  await expect(page.locator('.result-line b')).toHaveText('5');
});
test('cart quantities, removal and cross-page persistence use the discounted subtotal', async ({ page }) => {
  await page.goto('/products'); await addBroccoli(page);
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await page.goto('/');
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await openCart(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Брокли тоог нэмэх' }).click();
  await expect(dialog.getByTestId('cart-subtotal')).toContainText('3,600');
  await dialog.getByRole('button', { name: 'Брокли тоог хасах' }).click();
  await expect(dialog.getByTestId('cart-subtotal')).toContainText('1,800');
  await dialog.getByRole('button', { name: 'Брокли сагснаас хасах' }).click();
  await expect(dialog.getByRole('heading', { name: 'Сагс тань хоосон байна' })).toBeVisible();
});
test('stock limits and cart Escape focus still work', async ({ page }) => {
  await page.goto('/products/921697');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Сагсанд нэмэх', exact: true }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await openCart(page);
  await expect(page.getByRole('button', { name: 'Луугийн жимс тоог нэмэх' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: /^Сагс,/ })).toBeFocused();
});
test('corrupt local storage and unknown product routes recover safely', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('erdenesiinorgil:cart:v1', '{invalid'));
  await page.goto('/products');
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await expect(page.getByTestId('product-card')).toHaveCount(12);
  await page.goto('/products/999999999');
  await expect(page.getByRole('heading', { name: 'Бүтээгдэхүүн олдсонгүй' })).toBeVisible();
  await page.getByRole('link', { name: 'Бүтээгдэхүүн рүү буцах' }).click();
  await expect(page).toHaveURL(/\/products$/);
});
test('cart review uses the sale total and creates no payment or receipt', async ({ page }) => {
  const mutations: string[] = [];
  page.on('request', request => { if (!['GET', 'HEAD'].includes(request.method())) mutations.push(`${request.method()} ${request.url()}`); });
  await page.goto('/products'); await addBroccoli(page); await openCart(page);
  await page.getByRole('button', { name: 'Сонголтоо нягтлах', exact: true }).click();
  const review = page.getByRole('dialog');
  await expect(review.locator('.review-total')).toContainText('1,800');
  await expect(review.getByText('Хүргэлтийн төлбөр урьдчилсан дүнд ороогүй.', { exact: false })).toBeVisible();
  await expect(review.getByRole('button', { name: 'QPay-ээр төлөх' })).toBeDisabled();
  await expect(review.getByText('Захиалга үүсээгүй. Төлбөр хийгдээгүй. eBarimt баримт олгогдоогүй.', { exact: true })).toBeVisible();
  await review.getByRole('button', { name: 'Сагс руу буцах' }).click();
  await expect(page.getByTestId('cart-subtotal')).toContainText('1,800');
  expect(mutations).toEqual([]);
});
test('copy selection uses the same discounted amount', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/products'); await addBroccoli(page); await openCart(page);
  await page.getByRole('button', { name: 'Сонголтоо нягтлах', exact: true }).click();
  await page.getByRole('button', { name: 'Сонголтоо хуулах' }).click();
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('Сонголтын жагсаалт хуулагдлаа.');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Брокли × 1'); expect(text).toContain('1,800');
});
