import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Heart, Leaf, MapPin, Menu, Minus, Phone, Plus, Search, ShoppingBag, SlidersHorizontal, Sprout, Trash2, Truck, X } from 'lucide-react';
import catalog from './data/catalog.json';
import { cartKey, favoritesKey, limitFor, money, normalizeCart, parseCart, parseFavorites, subtotal } from './lib/shop.mjs';
import { Modal } from './components/Modal';
import { CheckoutReview } from './components/CheckoutReview';
import { DeliveryInfo } from './components/DeliveryInfo';

type Product = typeof catalog.products[number];
type CartLine = { id: number; quantity: number };
const products = catalog.products;
const featured = [877949, 921697, 877850, 877052, 877847, 921684, 877915, 877082];
function readStorage(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function initialProduct() { return products.find(p => p.id === Number(new URLSearchParams(location.search).get('product'))) || null; }
function initialCategory() { const value = new URLSearchParams(location.search).get('category') || 'all'; return ['all', 'other', ...catalog.categories.map(c => String(c.id))].includes(value) ? value : 'all'; }
function productCategory(p: Product) { return catalog.categories.find(c => c.id === p.categoryId)?.name || 'Бусад бүтээгдэхүүн'; }
function inCategory(p: Product, category: string) {
  if (category === 'all') return true;
  if (category === 'other') return p.categoryId === null;
  const id = Number(category);
  const children = catalog.categories.filter(c => c.parentId === id).map(c => c.id);
  return p.categoryId === id || (p.categoryId !== null && children.includes(p.categoryId));
}
function Photo({ product, className = '' }: { product: Product; className?: string }) {
  const [attempt, setAttempt] = useState(0);
  const src = attempt === 0 ? `/images/${product.id}.webp` : product.images[0];
  return attempt > 1 || !src ? <div className={`photo-placeholder ${className}`}><Leaf size={40} /><span>{product.name}</span></div> : <img className={className} src={src} alt={product.name} loading="lazy" onError={() => setAttempt(value => value + 1)} />;
}

export function App() {
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get('q') || '');
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('featured');
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [filters, setFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [selected, setSelected] = useState<Product | null>(initialProduct);
  const [cart, setCart] = useState<CartLine[]>(() => parseCart(readStorage(cartKey), products));
  const [saved, setSaved] = useState<number[]>(() => parseFavorites(readStorage(favoritesKey), products));
  const [cartOpen, setCartOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch { /* The cart remains usable in this tab. */ } }, [cart]);
  useEffect(() => { try { localStorage.setItem(favoritesKey, JSON.stringify(saved)); } catch { /* Saved items remain usable in this tab. */ } }, [saved]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 2800); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category !== 'all') params.set('category', category);
    if (selected) params.set('product', String(selected.id));
    const search = params.toString();
    history.replaceState(null, '', `${location.pathname}${search ? '?' + search : ''}${location.hash}`);
    document.title = selected ? `${selected.name} · Эрдэнэсийн Оргил` : 'Эрдэнэсийн Оргил · Баяннуурын шинэ ногоо, жимс';
  }, [query, category, selected]);
  useEffect(() => {
    const onPop = () => { setSelected(initialProduct()); setCategory(initialCategory()); setQuery(new URLSearchParams(location.search).get('q') || ''); };
    addEventListener('popstate', onPop); return () => removeEventListener('popstate', onPop);
  }, []);
  const filtered = useMemo(() => {
    const value = query.trim().toLocaleLowerCase('mn');
    return products.filter(p => inCategory(p, category) && (!onlySaved || saved.includes(p.id)) && (!onlyAvailable || limitFor(p) > 0) && (!value || `${p.name} ${productCategory(p)}`.toLocaleLowerCase('mn').includes(value))).sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price || a.id - b.id;
      if (sort === 'price-high') return b.price - a.price || a.id - b.id;
      if (sort === 'name') return a.name.localeCompare(b.name, 'mn');
      const ai = featured.indexOf(a.id), bi = featured.indexOf(b.id);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  }, [query, category, onlySaved, onlyAvailable, saved, sort]);
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = subtotal(cart, products);
  function chooseCategory(value: string) { setCategory(value); setVisibleCount(12); setMobileMenu(false); }
  function addToCart(p: Product) {
    const existing = cart.find(line => line.id === p.id)?.quantity || 0;
    if (existing >= limitFor(p)) { setNotice('Сагсанд нэмэх боломжит тоонд хүрлээ.'); return; }
    setCart(current => normalizeCart([...current, { id: p.id, quantity: 1 }], products));
    setNotice(`${p.name} сагсанд нэмэгдлээ`);
  }
  function updateQuantity(id: number, quantity: number) { setCart(current => normalizeCart(current.map(line => line.id === id ? { id, quantity } : line), products)); }
  function toggleSaved(id: number) { setSaved(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]); }
  function reset() { setQuery(''); setCategory('all'); setOnlySaved(false); setOnlyAvailable(false); setVisibleCount(12); }
  return <>
    <a className="skip-link" href="#catalog">Бүтээгдэхүүн рүү очих</a>
    <div className="announcement"><span><Sprout size={14} /> Баяннуурын шинэ ногоо, жимс</span><a href="#contact">Өмнөговь · Ханбогд <ArrowUpRight size={13} /></a></div>
    <header className="header">
      <a className="brand" href="/" aria-label="Эрдэнэсийн Оргил нүүр хуудас"><span className="brand-symbol"><Leaf size={30} strokeWidth={1.6} /></span><span>Эрдэнэсийн Оргил<small>БАЯННУУРААС ТАНЫ ШИРЭЭНД</small></span></a>
      <nav className="desktop-nav" aria-label="Үндсэн цэс"><a className="active" href="#catalog">Дэлгүүр</a><a href="#story">Бидний тухай</a><a href="#contact">Холбоо барих</a></nav>
      <div className="header-actions"><button className="icon-button" aria-label="Бүтээгдэхүүн хайх" onClick={() => { document.getElementById('catalog')?.scrollIntoView(); document.getElementById('search')?.focus(); }}><Search size={21} /></button><button className={`icon-button favorites-button ${onlySaved ? 'is-saved' : ''}`} aria-label="Хадгалсан бүтээгдэхүүн" aria-pressed={onlySaved} onClick={() => { setOnlySaved(!onlySaved); setVisibleCount(12); document.getElementById('catalog')?.scrollIntoView(); }}><Heart size={21} />{saved.length > 0 && <span className="tiny-count">{saved.length}</span>}</button><button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Сагс, ${itemCount} бүтээгдэхүүн`}><ShoppingBag size={19} /><span>Миний сагс</span><b data-testid="cart-count">{itemCount}</b></button><button className="icon-button mobile-menu-button" aria-label="Цэс" aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X /> : <Menu />}</button></div>
    </header>
    {mobileMenu && <nav className="mobile-menu" aria-label="Гар утасны цэс"><a href="#catalog" onClick={() => setMobileMenu(false)}>Дэлгүүр</a><a href="#story" onClick={() => setMobileMenu(false)}>Бидний тухай</a><a href="#contact" onClick={() => setMobileMenu(false)}>Холбоо барих</a></nav>}
    <main>
      <section className="hero section-wrap">
        <div className="hero-copy"><span className="eyebrow"><i /> ШИНЭХЭН СОНГОЛТ. ӨДӨР БҮР.</span><h1>Таны ширээнд,<br /><em>байгалийн</em><br />сайхан бүхэн.</h1><p>Баяннуурын ногоо, жимсний өнгө, амтыг<br className="desktop-break" /> өдөр тутмынхаа амьдралд нэмээрэй.</p><a className="button primary" href="#catalog">Бүтээгдэхүүн үзэх <ArrowUpRight size={19} /></a><div className="hero-footnote"><span className="small-leaf"><Sprout size={19} /></span><span>Энгийн сонголт.<br /><strong>Өнгөлөг өдөр тутам.</strong></span></div></div>
        <div className="hero-visual"><div className="hero-photo"><img src="/images/hero-carrots.webp" alt="Баглаа шинэ лууван" fetchPriority="high" /><div className="photo-shade" /><span className="photo-caption">БАЙГАЛИАС ИРСЭН<br /><b>Өнгө бүрт амт бий.</b></span></div><div className="floating-photo"><img src="/images/877847.webp" alt="Шинэ гүзээлзгэнэ" /><span>Амттай мөчүүдэд <Heart size={14} /></span></div><div className="round-stamp"><Leaf size={22} /><span>БАЯННУУРЫН<br /><strong>ШИНЭ СОНГОЛТ</strong></span></div><div className="hero-index"><span>01</span><div /><span>БАЙГАЛИЙН ӨНГӨ, АМТ</span></div></div>
      </section>
      <div className="promise-strip section-wrap"><span><Sprout /><span><b>Ногоо, жимсний сонголт</b><small>Өдөр тутмын хэрэгцээнд</small></span></span><span><Truck /><span><b>Өмнөговь руу нийлүүлнэ</b><small>Бүс, нөхцөлийг утсаар лавлаарай</small></span></span><span><Phone /><span><b>Шууд холбогдоорой</b><small><a href={`tel:+976${catalog.contact.phone}`}>{catalog.contact.phone}</a></small></span></span></div>
      <section id="catalog" className="catalog section-wrap">
        <div className="section-heading"><div><span className="eyebrow">ӨНГӨЛӨГ СОНГОЛТ</span><h2>Өнөөдрийн сагсаа бэлдье.</h2></div><span className="catalog-total">{products.length} бүтээгдэхүүн <ArrowDown size={16} /></span></div>
        <div className="category-tiles"><a href="#catalog" className={category === '330402' ? 'category-tile selected' : 'category-tile'} onClick={() => chooseCategory('330402')}><div><span>01 / НОГОО</span><h3>Нарийн ногоо</h3><span>Сонголтоо үзэх <ArrowUpRight size={15} /></span></div><img src="/images/877949.webp" alt="Брокли" /></a><a href="#catalog" className={category === '330401' ? 'category-tile peach selected' : 'category-tile peach'} onClick={() => chooseCategory('330401')}><div><span>02 / ЖИМС</span><h3>Амтат жимс</h3><span>Сонголтоо үзэх <ArrowUpRight size={15} /></span></div><img src="/images/877850.webp" alt="Жүрж" /></a><a href="#catalog" className={category === 'other' ? 'category-tile cream selected' : 'category-tile cream'} onClick={() => chooseCategory('other')}><div><span>03 / БУСАД</span><h3>Илүү олон сонголт</h3><span>Сонголтоо үзэх <ArrowUpRight size={15} /></span></div><img src="/images/877915.webp" alt="Манго" /></a></div>
        <div className="catalog-toolbar"><div className="search-box"><Search size={19} /><input id="search" type="search" placeholder="Та юу хайж байна вэ?" value={query} onChange={event => { setQuery(event.target.value); setVisibleCount(12); }} aria-label="Бүтээгдэхүүн хайх" /></div><button className={`filter-button ${filters ? 'selected' : ''}`} aria-expanded={filters} onClick={() => setFilters(!filters)}><SlidersHorizontal size={17} />Шүүлтүүр</button><label className="sort-box"><span className="sr-only">Эрэмбэлэх</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Онцлох эхэнд</option><option value="price-low">Үнэ: багаас их</option><option value="price-high">Үнэ: ихээс бага</option><option value="name">Нэр: А–Я</option></select><ChevronDown size={15} /></label></div>
        <div className="category-tabs" role="group" aria-label="Бүтээгдэхүүний ангилал"><button className={category === 'all' ? 'selected' : ''} onClick={() => chooseCategory('all')}>Бүгд <span>{products.length}</span></button>{catalog.categories.map(c => <button key={c.id} className={category === String(c.id) ? 'selected' : ''} onClick={() => chooseCategory(String(c.id))}>{c.name} <span>{products.filter(p => inCategory(p, String(c.id))).length}</span></button>)}<button className={category === 'other' ? 'selected' : ''} onClick={() => chooseCategory('other')}>Бусад <span>{products.filter(p => p.categoryId === null).length}</span></button></div>
        {filters && <div className="filter-panel"><label><input type="checkbox" checked={onlyAvailable} onChange={event => { setOnlyAvailable(event.target.checked); setVisibleCount(12); }} /> Сагсанд нэмэх боломжтой</label><label><input type="checkbox" checked={onlySaved} onChange={event => { setOnlySaved(event.target.checked); setVisibleCount(12); }} /> Хадгалсан бүтээгдэхүүн</label><button className="text-button" onClick={reset}>Шүүлтүүр цэвэрлэх</button></div>}
        <div className="result-line"><span>{onlySaved ? 'Таны хадгалсан сонголт' : query ? `“${query}” хайлтын илэрц` : category === 'all' ? 'Бүх бүтээгдэхүүн' : category === 'other' ? 'Бусад бүтээгдэхүүн' : catalog.categories.find(c => String(c.id) === category)?.name} <b>{filtered.length}</b></span><small>Үнэ, савлагааны хэмжээг захиалахаас өмнө лавлаарай.</small></div>
        <div className="product-grid">{filtered.slice(0, visibleCount).map(p => <article className="product-card" key={p.id} data-testid="product-card"><div className="product-image"><button className="product-image-button" onClick={() => setSelected(p)} aria-label={`${p.name} дэлгэрэнгүй`}><Photo product={p} /></button><button className={`save-product ${saved.includes(p.id) ? 'is-saved' : ''}`} aria-label={`${p.name} хадгалах`} aria-pressed={saved.includes(p.id)} onClick={() => toggleSaved(p.id)}><Heart size={17} fill={saved.includes(p.id) ? 'currentColor' : 'none'} /></button>{limitFor(p) === 0 && <span className="stock-label">Лавлах</span>}</div><div className="product-info"><span className="product-category">{productCategory(p)}</span><button className="product-name" onClick={() => setSelected(p)}>{p.name}</button><div className="price-row"><div><strong>{money(p.price)}</strong><small>Нэгжийг лавлах</small></div><button className="add-button" disabled={limitFor(p) === 0} onClick={() => addToCart(p)} aria-label={`${p.name} сагсанд нэмэх`}><Plus size={21} /></button></div></div></article>)}</div>
        {filtered.length === 0 && <div className="empty-state"><Search size={35} /><h3>Тохирох бүтээгдэхүүн олдсонгүй</h3><p>Өөр нэрээр хайх эсвэл шүүлтүүрээ цэвэрлээрэй.</p><button className="button primary" onClick={reset}>Бүгдийг үзэх <ArrowRight size={16} /></button></div>}
        {filtered.length > visibleCount && <div className="load-more"><button className="button outline" onClick={() => setVisibleCount(count => count + 12)}>Илүү олон бүтээгдэхүүн <Plus size={17} /></button><small>{Math.min(visibleCount, filtered.length)} / {filtered.length} бүтээгдэхүүн</small></div>}
      </section>
      <section className="story section-wrap" id="story"><div className="story-photo"><img src="/images/877082.webp" alt="Ногоон амтат чинжүүний сонголт" loading="lazy" /><span>БАЯННУУР → ӨМНӨГОВЬ</span></div><div className="story-copy"><span className="eyebrow">БИДНИЙ ТУХАЙ</span><h2>Ширээ дүүрэн өнгө.<br /><em>Өдөр дүүрэн амт.</em></h2><p>Бид Баяннуурын шинэ ногоо, жимсийг Өмнөговь аймагт тогтмол нийлүүлдэг. Өдөр тутмын хоолноос эхлээд гэр бүлийн амтат мөч бүрт тохирох сонголтоо манайхаас олоорой.</p><a href={`tel:+976${catalog.contact.phone}`} className="text-link">Бидэнтэй холбогдох <ArrowUpRight size={18} /></a><div className="story-location"><MapPin size={19} />{catalog.contact.address}</div></div></section>
      <DeliveryInfo />
      <section className="contact-band section-wrap" id="contact"><div><span className="eyebrow">БИД ТАНД ТУСАЛЪЯ</span><h2>Сонголт хийхэд тусламж хэрэгтэй юу?</h2><p>Үнэ, савлагаа, бэлэн байгаа эсэх болон хүргэлтээ лавлаарай.</p></div><a className="button primary" href={`tel:+976${catalog.contact.phone}`}><Phone size={18} /> {catalog.contact.phone} <ArrowUpRight size={18} /></a></section>
    </main>
    <footer><div className="footer-main section-wrap"><div><a className="brand" href="/"><span className="brand-symbol"><Leaf size={27} /></span><span>Эрдэнэсийн Оргил<small>БАЯННУУРААС ТАНЫ ШИРЭЭНД</small></span></a><p>Байгалийн өнгө, амтыг<br />таны өдөр тутамд.</p></div><div><h3>Дэлгүүр</h3><a href="#catalog" onClick={reset}>Бүх бүтээгдэхүүн</a><a href="#story">Бидний тухай</a><a href="https://erdenesiinorgil.com" target="_blank" rel="noreferrer">Одоогийн дэлгүүр <ArrowUpRight size={12} /></a></div><div><h3>Холбоо барих</h3><a href={`tel:+976${catalog.contact.phone}`}>{catalog.contact.phone}</a><a href={`mailto:${catalog.contact.email}`}>{catalog.contact.email}</a><a href={catalog.contact.facebook} target="_blank" rel="noreferrer">Facebook <ArrowUpRight size={12} /></a></div><div><h3>Бидний хаяг</h3><p>{catalog.contact.address}</p><small>Хүргэлтийн нөхцөлийг утсаар лавлаарай.</small></div></div><div className="footer-bottom section-wrap"><span>© {new Date().getFullYear()} Эрдэнэсийн Оргил</span><span>FRESH FRUITS & VEGETABLES DIRECTLY FROM BAYANNUUR</span><a href="#catalog">Дээш очих ↑</a></div></footer>
    {notice && <div className="toast" role="status"><Check size={18} />{notice}</div>}
    {reviewOpen && <Modal title="Сонголтоо нягтлах" onClose={() => setReviewOpen(false)}><CheckoutReview cart={cart} onBack={() => { setReviewOpen(false); setCartOpen(true); }} /></Modal>}
    {selected && <Modal title="Бүтээгдэхүүний дэлгэрэнгүй" onClose={() => setSelected(null)}><div className="product-detail"><Photo key={selected.id} product={selected} /><div><span className="eyebrow">{productCategory(selected)}</span><h2>{selected.name}</h2><strong className="detail-price">{money(selected.price)}</strong><p>Савлагааны хэмжээ, хэмжих нэгж болон тухайн үеийн бэлэн байгаа эсэхийг утсаар баталгаажуулна уу.</p><p className="detail-note">Үнийн мэдээлэл: {new Date(catalog.capturedAt).toLocaleDateString('mn-MN')}. Энэ нь нийтлэгдсэн үнийн мэдээлэл болно.</p><button className="button primary" disabled={!limitFor(selected)} onClick={() => addToCart(selected)}><ShoppingBag size={17} /> Сагсанд нэмэх</button><button className="text-link detail-save" onClick={() => toggleSaved(selected.id)}><Heart size={16} />{saved.includes(selected.id) ? 'Хадгалснаас хасах' : 'Дараа үзэхээр хадгалах'}</button><a className="text-link" href={selected.sourceUrl} target="_blank" rel="noreferrer">Эх дэлгүүрээс үзэх <ArrowUpRight size={15} /></a></div></div></Modal>}
    {cartOpen && <Modal title={`Таны сагс (${itemCount})`} onClose={() => setCartOpen(false)} drawer><div className="cart-content">{cart.length ? <>{cart.map(line => { const p = products.find(p => p.id === line.id)!; return <div className="cart-line" key={line.id}><Photo product={p} /><div><h3>{p.name}</h3><strong>{money(p.price)}</strong><div className="quantity"><button aria-label={`${p.name} тоог хасах`} onClick={() => updateQuantity(p.id, line.quantity - 1)}><Minus size={14} /></button><span>{line.quantity}</span><button aria-label={`${p.name} тоог нэмэх`} disabled={line.quantity >= limitFor(p)} onClick={() => updateQuantity(p.id, line.quantity + 1)}><Plus size={14} /></button></div></div><button className="icon-button remove-line" aria-label={`${p.name} сагснаас хасах`} onClick={() => updateQuantity(p.id, 0)}><Trash2 size={17} /></button></div>; })}<div className="cart-summary"><div><span>Барааны урьдчилсан дүн</span><strong data-testid="cart-subtotal">{money(total)}</strong></div><p>Нэгж, савлагаа, бодит үлдэгдэл болон хүргэлтийн төлбөрийг дэлгүүртэй баталгаажуулна.</p><button className="button primary" onClick={() => { setCartOpen(false); setReviewOpen(true); }}>Сонголтоо нягтлах <ArrowRight size={17} /></button><button className="text-button" onClick={() => setCartOpen(false)}>Үргэлжлүүлэн үзэх</button></div></> : <div className="empty-state"><ShoppingBag size={42} /><h3>Сагс тань хоосон байна</h3><p>Таалагдсан сонголтоо сагсандаа нэмээрэй.</p><button className="button primary" onClick={() => setCartOpen(false)}>Бүтээгдэхүүн үзэх <ArrowRight size={17} /></button></div>}</div></Modal>}
  </>;
}
