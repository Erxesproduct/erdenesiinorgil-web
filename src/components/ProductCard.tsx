import { useState } from 'react';
import { type Product, productCategory } from '../lib/catalog';
import { limitFor, money, priceFor } from '../lib/shop.mjs';

export function Photo({ product, eager = false }: { product: Product; eager?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const src = attempt === 0 ? `/images/${product.id}.webp` : product.images[0];
  return attempt > 1 || !src ? <div className="photo-placeholder">{product.name}</div> : <img src={src} alt={product.name} loading={eager ? 'eager' : 'lazy'} onError={() => setAttempt(value => value + 1)} />;
}
export function Price({ product }: { product: Product }) {
  const price = priceFor(product);
  return <span className="price"><strong>{money(price)}</strong>{price < product.price && <del>{money(product.price)}</del>}</span>;
}
export function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  const discount = Math.round((1 - priceFor(product) / product.price) * 100);
  return <article className="product-card" data-testid="product-card">
    <a className="product-image" href={`/products/${product.id}`} aria-label={`${product.name} дэлгэрэнгүй`}><Photo product={product} />{discount > 0 && <span className="discount-badge">−{discount}%</span>}{limitFor(product) === 0 && <span className="stock-label">Лавлах</span>}</a>
    <div className="product-info"><span className="product-category">{productCategory(product)}</span><a className="product-name" href={`/products/${product.id}`}>{product.name}</a><div className="price-row"><Price product={product} /><button className="add-button" disabled={limitFor(product) === 0} onClick={() => onAdd(product)} aria-label={`${product.name} сагсанд нэмэх`}>Нэмэх</button></div></div>
  </article>;
}
