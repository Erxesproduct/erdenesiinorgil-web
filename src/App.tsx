import { useEffect, useState } from 'react';
import { Check, Menu, Minus, Plus, X } from 'lucide-react';
import { catalog, products, type CartLine, type Product } from './lib/catalog';
import { cartKey, limitFor, money, normalizeCart, parseCart, priceFor, subtotal } from './lib/shop.mjs';
import { Modal } from './components/Modal';
import { CheckoutReview } from './components/CheckoutReview';
import { HomePage } from './components/HomePage';
import { ProductsPage } from './components/ProductsPage';
import { ProductPage } from './components/ProductPage';
import { Photo } from './components/ProductCard';

// Preserve links shared by the previous single-page storefront.
const legacy = new URLSearchParams(location.search);
if (legacy.has('product') && products.some(p => p.id === Number(legacy.get('product')))) {
  history.replaceState(null, '', `/products/${legacy.get('product')}`);
} else if (location.pathname === '/' && (legacy.has('category') || legacy.has('q'))) {
  history.replaceState(null, '', '/products?' + legacy.toString());
}
const path = location.pathname.replace(/\/$/, '') || '/';
const isHome = path === '/';
const isCatalog = path === '/products';
const detailId = /^\/products\/(\d+)$/.exec(path)?.[1];

function readStorage(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
export function App() {
  const [cart, setCart] = useState<CartLine[]>(() => parseCart(readStorage(cartKey), products));
  const [cartOpen, setCartOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch { /* Continue with a cart in this tab if storage is unavailable. */ } }, [cart]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 2800); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    const product = products.find(p => p.id === Number(detailId));
    document.title = `${product?.name || (isHome ? 'Нүүр' : isCatalog ? 'Бүтээгдэхүүн' : 'Хуудас олдсонгүй')} · FRESH FRUITS & VEGETABLES`;
  }, []);
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  function addToCart(p: Product) {
    if ((cart.find(line => line.id === p.id)?.quantity || 0) >= limitFor(p)) { setNotice('Сагсанд нэмэх боломжит тоонд хүрлээ.'); return; }
    setCart(current => normalizeCart([...current, { id: p.id, quantity: 1 }], products));
    setNotice(`${p.name} сагсанд нэмэгдлээ`);
  }
  function updateQuantity(id: number, quantity: number) { setCart(current => normalizeCart(current.map(line => line.id === id ? { id, quantity } : line), products)); }
  const navigation = <><a href="/" aria-current={isHome ? 'page' : undefined}>Нүүр</a><a href="/products" aria-current={isCatalog ? 'page' : undefined}>Бүтээгдэхүүн</a><a href="/products?category=vegetables">Ногоо</a><a href="/products?category=fruit">Жимс</a></>;
  return <>
    <a className="skip-link" href="#content">Үндсэн хэсэг рүү очих</a>
    <header className="header"><div className="header-inner section-wrap"><a className="brand" href="/" aria-label="Нүүр хуудас"><img src="/images/merchant-lockup.webp" alt="ERDENESIIN ORGIL — эх дэлгүүрийн лого" /></a><nav className="desktop-nav" aria-label="Үндсэн цэс">{navigation}</nav><div className="header-actions"><button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Сагс, ${itemCount} бүтээгдэхүүн`}>Сагс <b data-testid="cart-count">{itemCount}</b></button><button className="icon-button mobile-menu-button" aria-label="Цэс" aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button></div></div></header>
    {mobileMenu && <nav className="mobile-menu" aria-label="Гар утасны цэс">{navigation}</nav>}
    <main id="content">{isHome ? <HomePage onAdd={addToCart} /> : isCatalog ? <ProductsPage onAdd={addToCart} /> : detailId ? <ProductPage id={Number(detailId)} onAdd={addToCart} /> : <div className="empty-state section-wrap"><h1>Хуудас олдсонгүй</h1><a className="button primary" href="/">Нүүр хуудас</a></div>}</main>
    <footer id="contact"><div className="footer-main section-wrap"><div className="footer-brand"><a href="/"><img src="/images/merchant-logo.png" alt="ERDENESIIN ORGIL — эх дэлгүүрийн лого" /></a><p>Баяннуурын шинэ ногоо, жимс</p></div><div><h2>Дэлгүүр</h2><a href="/">Нүүр</a><a href="/products">Бүтээгдэхүүн</a><a href="/products?discount=1">Хямдрал</a></div><div><h2>Холбоо барих</h2><a href={`tel:+976${catalog.contact.phone}`}>{catalog.contact.phone}</a><a href={`mailto:${catalog.contact.email}`}>{catalog.contact.email}</a><a href={catalog.contact.facebook} target="_blank" rel="noreferrer">Facebook</a></div><div><h2>Хаяг</h2><p>{catalog.contact.address}</p><a href="https://erdenesiinorgil.com" target="_blank" rel="noreferrer">Эх дэлгүүр</a></div></div><div className="footer-bottom section-wrap">© {new Date().getFullYear()} FRESH FRUITS & VEGETABLES DIRECTLY FROM BAYANNUUR</div></footer>
    {notice && <div className="toast" role="status"><Check size={18} />{notice}</div>}
    {reviewOpen && <Modal title="Сонголтоо нягтлах" onClose={() => setReviewOpen(false)}><CheckoutReview cart={cart} onBack={() => { setReviewOpen(false); setCartOpen(true); }} /></Modal>}
    {cartOpen && <Modal title={`Таны сагс (${itemCount})`} onClose={() => setCartOpen(false)} drawer><div className="cart-content">{cart.length ? <>{cart.map(line => { const p = products.find(p => p.id === line.id)!; return <div className="cart-line" key={line.id}><Photo product={p} /><div><h3>{p.name}</h3><strong>{money(priceFor(p))}</strong><div className="quantity"><button aria-label={`${p.name} тоог хасах`} onClick={() => updateQuantity(p.id, line.quantity - 1)}><Minus size={14} /></button><span>{line.quantity}</span><button aria-label={`${p.name} тоог нэмэх`} disabled={line.quantity >= limitFor(p)} onClick={() => updateQuantity(p.id, line.quantity + 1)}><Plus size={14} /></button></div></div><button className="remove-line" aria-label={`${p.name} сагснаас хасах`} onClick={() => updateQuantity(p.id, 0)}>Хасах</button></div>; })}<div className="cart-summary"><div><span>Барааны урьдчилсан дүн</span><strong data-testid="cart-subtotal">{money(subtotal(cart, products))}</strong></div><p>Савлагаа, үлдэгдэл, хүргэлтийн төлбөрийг дэлгүүртэй баталгаажуулна.</p><button className="button primary" onClick={() => { setCartOpen(false); setReviewOpen(true); }}>Сонголтоо нягтлах</button><button className="text-button" onClick={() => setCartOpen(false)}>Үргэлжлүүлэн үзэх</button></div></> : <div className="empty-state"><h3>Сагс тань хоосон байна</h3><a className="button primary" href="/products">Бүтээгдэхүүн үзэх</a></div>}</div></Modal>}
  </>;
}
