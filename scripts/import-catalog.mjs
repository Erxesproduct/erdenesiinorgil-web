// Read-only public catalog capture. Never persist the raw shop/page payload:
// the upstream can include payment configuration unrelated to the public catalog.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'https://erdenesiinorgil.com';
const sourcePages = [];
async function page(path) {
  const response = await fetch(source + path, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
  const html = await response.text();
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) throw new Error('Public catalog payload missing');
  sourcePages.push({ url: source + path, sha256: createHash('sha256').update(html).digest('hex') });
  const payload = JSON.parse(match[1]);
  return { ...payload.props.pageProps, publicBanners: payload.props.initialReduxState?.core?.banners || [] };
}
const first = await page('/products?page=1');
const home = await page('/');
const salePage = await page('/saled-products');
const saleListed = [...salePage.products];
for (let n = 2; n <= Math.ceil(Number(salePage.totalCount) / Math.max(1, salePage.products.length)); n++) {
  const next = await page(`/saled-products?page=${n}`);
  if (Number(next.totalCount) !== Number(salePage.totalCount) || next.shop.id !== 37341) throw new Error('Sale catalog changed during capture');
  saleListed.push(...next.products);
}
if (saleListed.length !== Number(salePage.totalCount) || new Set(saleListed.map(p => p.id)).size !== saleListed.length) throw new Error('Sale catalog count mismatch');
const activeSaleIds = new Set(saleListed.map(p => p.id));
if (home.shop.id !== 37341 || salePage.shop.id !== 37341) throw new Error('Home/sale account mismatch');
if (first.shop.id !== 37341 || first.shop.currency !== 'MNT') throw new Error('Source account/currency mismatch');
const total = Number(first.totalCount);
const listed = [...first.products];
if (!Number.isInteger(total) || total < 1 || !listed.length) throw new Error('Invalid public catalog count');
for (let n = 2; n <= Math.ceil(total / first.products.length); n++) {
  const next = await page(`/products?page=${n}`);
  if (Number(next.totalCount) !== total || next.shop.id !== 37341) throw new Error('Catalog changed during capture');
  listed.push(...next.products);
}
if (listed.length !== total || new Set(listed.map(p => p.id)).size !== total) throw new Error('Missing/duplicated products');

const categories = [];
function flatten(nodes, parentId = null) {
  for (const c of nodes) {
    categories.push({ id: c.id, name: c.name, parentId, status: c.status, image: c.image || null });
    flatten(c.children || [], c.id);
  }
}
flatten(first.categories);
const known = new Set(categories.map(c => c.id));
const issues = [];
const products = [];
for (const listedProduct of listed) {
  let p = listedProduct;
  if (p.variants?.length || p.all_options?.length) {
    p = (await page(`/products/${p.category_id || 0}/${p.id}`)).product;
    if (p.id !== listedProduct.id) throw new Error('Product detail mismatch');
  }
  if (p.shop_id !== 37341) throw new Error('Product account mismatch');
  const images = typeof p.images === 'string' ? JSON.parse(p.images) : (p.images || []);
  const imageUrls = [...new Set([p.image, ...images.map(i => typeof i === 'string' ? i : i.url)].filter(Boolean))];
  for (const image of imageUrls) {
    if (new URL(image).hostname !== 'cdn.zochil.shop') throw new Error('Unexpected image host');
  }
  const price = Number(p.price);
  if (p.price == null || !Number.isFinite(price) || price < 0) throw new Error('Invalid product price');
  const unresolvedCategory = p.category_id == null || !known.has(p.category_id);
  if (unresolvedCategory) issues.push({ productId: p.id, reason: p.category_id == null ? 'No primary category' : 'Primary category absent from public tree', sourceCategoryId: p.category_id });
  if (p.variants?.length || p.all_options?.length) issues.push({ productId: p.id, reason: 'Variant mapping needs review; purchase disabled' });
  products.push({
    id: p.id, name: p.name, status: p.status, sourceSku: p.sku || null,
    categoryId: unresolvedCategory ? null : p.category_id, sourceCategoryId: p.category_id,
    sourceCategoryIds: p.category_ids || [], price, sourcePrice: p.price,
    salePrice: p.sale_price, saleDiscountPrice: p.sale_discount_price, saleCampaignPrice: p.sale_campaign_price,
    saleStartAt: p.sale_start_at, saleExpireAt: p.sale_expire_at,
    saleVerified: activeSaleIds.has(p.id) && saleListed.some(s => s.id === p.id && s.sale_price === p.sale_price && s.price === p.price),
    hidePrice: Boolean(p.hide_price), stock: p.stock, totalStock: p.total_stock,
    hasInventory: p.has_inventory, variantCount: p.variants?.length || 0, optionCount: p.all_options?.length || 0,
    unit: null, images: imageUrls,
    sourceUrl: `${source}/products/${p.category_id || 0}/${p.id}`,
  });
}
const catalog = {
  capturedAt: new Date().toISOString(), source, sourceShopId: 37341, currency: 'MNT',
  account: first.shop.name, expectedProductCount: total, sourcePages,
  contact: { phone: first.shop.phone, email: first.shop.email, address: first.shop.address, facebook: first.shop.facebook_url, logo: first.shop.logo },
  categories, products, reviewIssues: issues,
  broadcasts: home.publicBanners.filter(b => b.shop_id === 37341 && b.status === 'enabled').map(b => ({ id: b.id, title: b.title.trim(), image: b.image, url: b.url || null })),
  deliveryForReview: (first.shop.delivery_options || []).map(d => ({ title: d.delivery_title, description: d.delivery_description, publishedFee: d.delivery_price, threshold: d.delivery_price_limit })),
};
const csv = rows => '\uFEFF' + [Object.keys(rows[0]), ...rows.map(Object.values)].map(row => row.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
await mkdir(join(root, 'src/data'), { recursive: true });
await mkdir(join(root, 'data'), { recursive: true });
await writeFile(join(root, 'src/data/catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
await writeFile(join(root, 'data/categories-review.csv'), csv(categories.map(c => ({ sourceId: c.id, name: c.name, sourceParentId: c.parentId, status: c.status }))));
await writeFile(join(root, 'data/products-review.csv'), csv(products.map(p => ({ sourceId: p.id, name: p.name, sourceSku: p.sourceSku, sourceCategoryId: p.sourceCategoryId, sourceCategoryIds: JSON.stringify(p.sourceCategoryIds), price: p.sourcePrice, currency: 'MNT', unit: '', salePrice: p.salePrice, saleDiscountPrice: p.saleDiscountPrice, saleCampaignPrice: p.saleCampaignPrice, sourceStock: p.stock, totalStock: p.totalStock, imageUrl: p.images[0], sourceUrl: p.sourceUrl }))));
console.info(`Captured ${products.length} products, ${categories.length} categories; ${issues.length} mapping issues retained for review. No erxes writes.`);
