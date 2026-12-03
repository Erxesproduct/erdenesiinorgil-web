import catalog from '../data/catalog.json';
export { catalog };
export const products = catalog.products;
export type Product = typeof products[number];
export type CartLine = { id: number; quantity: number };
export const featured = [877949, 921697, 877850, 877052, 877847, 921684, 877915, 877082];

// Storefront navigation only. Original category IDs and import worksheets stay intact.
// Legacy 324831 contains fruit; legacy 324617 contains vegetables. Unassigned 877089 is parsley.
export function groupFor(p: Product) {
  if ([330401, 324831].includes(p.sourceCategoryId ?? 0)) return 'fruit';
  if ([324599, 330402, 324617].includes(p.sourceCategoryId ?? 0) || p.id === 877089) return 'vegetables';
  return 'equipment';
}
export function productCategory(p: Product) {
  return { fruit: 'Жимс', vegetables: 'Ногоо', equipment: 'Тоног төхөөрөмж' }[groupFor(p)];
}
export function inCategory(p: Product, category: string) {
  if (category === 'all') return true;
  if (['vegetables', 'fruit', 'equipment'].includes(category)) return groupFor(p) === category;
  if (category === 'other') return p.categoryId === null;
  const id = Number(category);
  const children = catalog.categories.filter(c => c.parentId === id).map(c => c.id);
  return p.categoryId === id || (p.categoryId !== null && children.includes(p.categoryId));
}
export function validCategory(value: string) {
  return ['all', 'vegetables', 'fruit', 'equipment', 'other', ...catalog.categories.map(c => String(c.id))].includes(value) ? value : 'all';
}
