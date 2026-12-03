import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { catalog, products, productCategory, groupFor, type Product } from '../lib/catalog';
import { limitFor } from '../lib/shop.mjs';
import { Photo, Price, ProductCard } from './ProductCard';

export function ProductPage({ id, onAdd }: { id: number; onAdd: (product: Product) => void }) {
  const product = products.find(p => p.id === id);
  if (!product) return <div className="empty-state section-wrap"><h1>Бүтээгдэхүүн олдсонгүй</h1><a className="button primary" href="/products">Бүтээгдэхүүн рүү буцах</a></div>;
  const related = products.filter(p => p.id !== id && groupFor(p) === groupFor(product)).slice(0, 4);
  return <div className="product-page section-wrap"><div className="breadcrumbs"><a href="/">Нүүр</a><span>/</span><a href="/products">Бүтээгдэхүүн</a><span>/</span><span>{product.name}</span></div><div className="product-detail"><div className="detail-photo"><Photo key={product.id} product={product} eager /></div><div className="detail-copy"><a className="eyebrow" href={`/products?category=${groupFor(product)}`}>{productCategory(product)}</a><h1>{product.name}</h1><Price product={product} /><p className="pack-note">Савлагааны хэмжээ, хэмжих нэгж болон үлдэгдлийг захиалахаас өмнө баталгаажуулна уу.</p><button className="button primary" disabled={!limitFor(product)} onClick={() => onAdd(product)}>Сагсанд нэмэх</button><a className="text-link source-link" href={product.sourceUrl} target="_blank" rel="noreferrer">Эх дэлгүүрээс үзэх <ArrowUpRight size={14} /></a><dl><div><dt>Үнийн мэдээлэл</dt><dd>{new Date(catalog.capturedAt).toLocaleDateString('mn-MN')}</dd></div><div><dt>Хүргэлт</dt><dd>Дэлгүүртэй тохиролцоно</dd></div></dl><a className="text-link" href="/products"><ArrowLeft size={15} /> Бүх бүтээгдэхүүн</a></div></div>{related.length > 0 && <section className="related-products"><div className="section-heading"><h2>Төстэй бүтээгдэхүүн</h2></div><div className="product-grid">{related.map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}</div></section>}</div>;
}
