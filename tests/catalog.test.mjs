import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { normalizeCart, parseCart, subtotal, limitFor, priceFor } from '../src/lib/shop.mjs';

const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const { products, categories } = catalog;

test('capture reconciles source count, IDs, prices and local images', () => {
  assert.equal(products.length, catalog.expectedProductCount);
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
  assert.equal(catalog.sourceShopId, 37341);
  assert.equal(catalog.currency, 'MNT');
  for (const p of products) {
    assert.ok(p.name.trim());
    assert.ok(Number.isFinite(p.price) && p.price >= 0);
    assert.ok(existsSync(new URL(`../public/images/${p.id}.webp`, import.meta.url)));
    assert.ok(p.images.every(url => new URL(url).hostname === 'cdn.zochil.shop'));
  }
});
test('category parents exist and unresolved assignments retain source IDs', () => {
  const known = new Set(categories.map(c => c.id));
  for (const c of categories) assert.ok(c.parentId === null || known.has(c.parentId));
  for (const p of products) {
    assert.ok(p.categoryId === null || known.has(p.categoryId));
    if (p.categoryId === null) assert.ok(catalog.reviewIssues.some(issue => issue.productId === p.id));
  }
  assert.equal(products.filter(p => p.categoryId === null).length, catalog.reviewIssues.length);
});
test('untrusted cart storage cannot add unknown IDs or unsafe quantities', () => {
  const p = products.find(p => limitFor(p) > 1);
  assert.ok(p);
  assert.deepEqual(normalizeCart([null, {}, { id: -1, quantity: 1 }, { id: p.id, quantity: -2 }, { id: p.id, quantity: 1.5 }, { id: p.id, quantity: Number.MAX_VALUE }], products), []);
  assert.deepEqual(parseCart('{invalid', products), []);
  assert.deepEqual(parseCart('{"id":1}', products), []);
  assert.deepEqual(normalizeCart([{ id: p.id, quantity: 1 }, { id: p.id, quantity: 1 }], products), [{ id: p.id, quantity: 2 }]);
  assert.equal(normalizeCart([{ id: p.id, quantity: 1000000 }], products)[0].quantity, limitFor(p));
});
test('subtotal uses catalog prices and excludes unknown delivery charges', () => {
  const p = products.find(p => limitFor(p) > 1);
  assert.ok(p);
  assert.equal(subtotal([{ id: p.id, quantity: 2 }, { id: -1, quantity: 100 }], products), p.price * 2);
  assert.equal(subtotal([], products), 0);
});
test('unavailable, hidden-price and variant products cannot enter the cart', () => {
  const base = products[0];
  for (const change of [{ stock: 0 }, { stock: null }, { hidePrice: true }, { status: 'disabled' }, { variantCount: 1 }, { optionCount: 1 }]) assert.equal(limitFor({ ...base, ...change }), 0);
});
test('verified sale prices drive cart totals and reject inactive or invalid discounts', () => {
  const p = products.find(p => p.saleVerified);
  assert.ok(p);
  assert.equal(priceFor(p), 1800);
  assert.equal(subtotal([{ id: p.id, quantity: 2 }], products), 3600);
  assert.equal(priceFor({ ...p, saleVerified: false }), p.price);
  for (const value of ['not-a-price', '-1', '0', String(p.price), String(p.price + 1)]) assert.equal(priceFor({ ...p, salePrice: value }), p.price);
  const now = Date.parse('2026-12-03T00:00:00Z');
  assert.equal(priceFor({ ...p, saleStartAt: '2026-12-04T00:00:00Z' }, now), p.price);
  assert.equal(priceFor({ ...p, saleExpireAt: '2026-12-03T00:00:00Z' }, now), p.price);
  assert.equal(priceFor({ ...p, saleExpireAt: 'invalid' }, now), p.price);
});
test('merchant sale-page membership and home banner have source provenance', () => {
  assert.equal(products.filter(p => p.saleVerified).length, 22);
  assert.ok(catalog.sourcePages.some(p => p.url.endsWith('/saled-products')));
  assert.ok(catalog.broadcasts.length > 0);
  assert.equal(new URL(catalog.contact.logo).hostname, 'cdn.zochil.shop');
  assert.ok(existsSync(new URL('../public/images/merchant-lockup.webp', import.meta.url)));
  assert.ok(existsSync(new URL('../public/images/merchant-broadcast.webp', import.meta.url)));
});
