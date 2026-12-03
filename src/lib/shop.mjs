/** @typedef {{id:number, price:number, stock:number|null, hasInventory:boolean|null, variantCount:number, optionCount:number, status:string, hidePrice:boolean}} Product */
/** @typedef {{id:number, quantity:number}} CartLine */
export const money = (/** @type {number} */ value) => new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 0 }).format(value) + ' ₮';
export const cartKey = 'erdenesiinorgil:cart:v1';
export const favoritesKey = 'erdenesiinorgil:favorites:v1';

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
  return normalizeCart(lines, products).reduce((sum, line) => sum + (products.find(p => p.id === line.id)?.price || 0) * line.quantity, 0);
}
/** @param {string|null} raw @param {Product[]} products @returns {number[]} */
export function parseFavorites(raw, products) {
  try {
    const value = JSON.parse(raw || '[]');
    return Array.isArray(value) ? [...new Set(value.filter(id => Number.isSafeInteger(id) && products.some(p => p.id === id)))] : [];
  } catch { return []; }
}
