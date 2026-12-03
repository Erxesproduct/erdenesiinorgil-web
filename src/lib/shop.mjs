/** @typedef {{id:number, price:number, salePrice?:string|null, saleVerified?:boolean, saleStartAt?:string|null, saleExpireAt?:string|null, stock:number|null, hasInventory:boolean|null, variantCount:number, optionCount:number, status:string, hidePrice:boolean}} Product */
/** @typedef {{id:number, quantity:number}} CartLine */
export const money = (/** @type {number} */ value) => new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 0 }).format(value) + ' ₮';
export const cartKey = 'erdenesiinorgil:cart:v1';

/** Only discounts verified against the merchant's sale page can change totals. */
/** @param {Product} product @param {number} [now] */
export function priceFor(product, now = Date.now()) {
  const sale = Number(product.salePrice);
  if (!product.saleVerified || product.salePrice == null || !Number.isFinite(sale) || sale <= 0 || sale >= product.price) return product.price;
  if (product.saleStartAt && !(Date.parse(product.saleStartAt) <= now)) return product.price;
  if (product.saleExpireAt && !(Date.parse(product.saleExpireAt) > now)) return product.price;
  return sale;
}

/** @param {Product} product */
export function limitFor(product) {
  if (product.status !== 'enabled' || product.hidePrice || product.variantCount || product.optionCount) return 0;
  if (product.hasInventory && (product.stock == null || !Number.isFinite(product.stock))) return 0;
  return product.hasInventory ? Math.max(0, Math.min(99, Math.floor(product.stock ?? 0))) : 99;
}
/** Accept only known products and safe integer quantities; merge duplicate IDs. */
/** @param {unknown} value @param {Product[]} products @returns {CartLine[]} */
export function normalizeCart(value, products) {
  if (!Array.isArray(value)) return [];
  const result = new Map();
  for (const line of value) {
    if (line === null || typeof line !== 'object' || !Number.isSafeInteger(line.id) || !Number.isSafeInteger(line.quantity) || line.quantity < 1) continue;
    const product = products.find(p => p.id === line.id);
    if (!product) continue;
    const quantity = Math.min(limitFor(product), (result.get(line.id) || 0) + line.quantity);
    if (quantity > 0) result.set(line.id, quantity);
  }
  return [...result].map(([id, quantity]) => ({ id, quantity }));
}
/** @param {string|null} raw @param {Product[]} products @returns {CartLine[]} */
export function parseCart(raw, products) {
  try { return normalizeCart(JSON.parse(raw || '[]'), products); } catch { return []; }
}
/** @param {CartLine[]} lines @param {Product[]} products */
export function subtotal(lines, products) {
  return normalizeCart(lines, products).reduce((sum, line) => {
    const product = products.find(p => p.id === line.id);
    return sum + (product ? priceFor(product) : 0) * line.quantity;
  }, 0);
}
