import { useEffect, useMemo, useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { products, featured, inCategory, validCategory, productCategory, type Product } from '../lib/catalog';
import { priceFor, limitFor } from '../lib/shop.mjs';
import { ProductCard } from './ProductCard';

const groups = [{ id: 'all', name: 'Бүгд' }, { id: 'vegetables', name: 'Ногоо' }, { id: 'fruit', name: 'Жимс' }, { id: 'equipment', name: 'Тоног төхөөрөмж' }];
export function ProductsPage({ onAdd }: { onAdd: (product: Product) => void }) {
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get('q') || '');
  const [category, setCategory] = useState(() => validCategory(new URLSearchParams(location.search).get('category') || 'all'));
  const [onlySale, setOnlySale] = useState(() => new URLSearchParams(location.search).get('discount') === '1');
  const [available, setAvailable] = useState(false);
  const [sort, setSort] = useState('featured');
  const [visible, setVisible] = useState(12);
  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category !== 'all') params.set('category', category);
    if (onlySale) params.set('discount', '1');
    history.replaceState(null, '', '/products' + (params.size ? '?' + params : ''));
  }, [query, category, onlySale]);
  const filtered = useMemo(() => products.filter(p => inCategory(p, category) && (!onlySale || priceFor(p) < p.price) && (!available || limitFor(p) > 0) && `${p.name} ${productCategory(p)}`.toLocaleLowerCase('mn').includes(query.trim().toLocaleLowerCase('mn'))).sort((a, b) => {
    if (sort === 'price-low') return priceFor(a) - priceFor(b) || a.id - b.id;
    if (sort === 'price-high') return priceFor(b) - priceFor(a) || a.id - b.id;
    if (sort === 'name') return a.name.localeCompare(b.name, 'mn');
    const ai = featured.indexOf(a.id), bi = featured.indexOf(b.id);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  }), [category, onlySale, available, query, sort]);
  function reset() { setQuery(''); setCategory('all'); setOnlySale(false); setAvailable(false); setVisible(12); }
  return <section className="catalog-page section-wrap"><div className="breadcrumbs"><a href="/">Нүүр</a><span>/</span><span>Бүтээгдэхүүн</span></div><div className="section-heading"><div><span className="eyebrow">МАНАЙ КАТАЛОГ</span><h1>{onlySale ? 'Хямдралтай бүтээгдэхүүн' : 'Бүтээгдэхүүн'}</h1></div><span className="catalog-total">{products.length} бүтээгдэхүүн</span></div><div className="catalog-toolbar"><div className="search-box"><Search size={18} /><input type="search" id="search" aria-label="Бүтээгдэхүүн хайх" placeholder="Бүтээгдэхүүний нэрээр хайх" value={query} onChange={event => { setQuery(event.target.value); setVisible(12); }} /></div><label className="sort-box"><span className="sr-only">Эрэмбэлэх</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Онцлох эхэнд</option><option value="price-low">Үнэ: багаас их</option><option value="price-high">Үнэ: ихээс бага</option><option value="name">Нэр: А–Я</option></select><ChevronDown size={15} /></label></div><div className="catalog-controls"><div className="category-tabs" role="group" aria-label="Бүтээгдэхүүний ангилал">{groups.map(g => <button key={g.id} className={g.id === category ? 'selected' : ''} onClick={() => { setCategory(g.id); setVisible(12); }}>{g.name} <span>{products.filter(p => inCategory(p, g.id)).length}</span></button>)}</div><div className="filter-options"><label><input type="checkbox" checked={onlySale} onChange={event => { setOnlySale(event.target.checked); setVisible(12); }} />Хямдралтай</label><label><input type="checkbox" checked={available} onChange={event => { setAvailable(event.target.checked); setVisible(12); }} />Бэлэн байгаа</label></div></div><div className="result-line"><span>{query ? `“${query}” хайлтын илэрц` : 'Нийт'} <b>{filtered.length}</b> бүтээгдэхүүн</span>{(query || category !== 'all' || onlySale || available) && <button className="text-button" onClick={reset}>Цэвэрлэх</button>}</div><div className="product-grid">{filtered.slice(0, visible).map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}</div>{filtered.length === 0 && <div className="empty-state"><h2>Тохирох бүтээгдэхүүн олдсонгүй</h2><button className="button primary" onClick={reset}>Бүгдийг үзэх</button></div>}{filtered.length > visible && <div className="load-more"><button className="button outline" onClick={() => setVisible(v => v + 12)}>Илүү олон бүтээгдэхүүн</button><small>{visible} / {filtered.length}</small></div>}</section>;
}
