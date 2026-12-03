import { useState } from 'react';
import { ArrowUpRight, Check, Copy, CreditCard, Phone, ReceiptText, ShoppingBag } from 'lucide-react';
import catalog from '../data/catalog.json';
import { money, priceFor, subtotal } from '../lib/shop.mjs';
import { DeliveryInfo } from './DeliveryInfo';

export function CheckoutReview({ cart, onBack }: { cart: { id: number; quantity: number }[]; onBack: () => void }) {
  const [copyState, setCopyState] = useState('');
  const lines = cart.flatMap(line => { const p = catalog.products.find(p => p.id === line.id); return p ? [{ ...line, product: p }] : []; });
  const total = subtotal(cart, catalog.products);
  async function copySelection() {
    const text = ['FRESH FRUITS & VEGETABLES — сонголтын жагсаалт', ...lines.map(line => `${line.product.name} × ${line.quantity} — ${money(priceFor(line.product) * line.quantity)} (нэгж, савлагааг лавлах)`), `Барааны урьдчилсан дүн: ${money(total)}`, 'Үнэ, нэгж, үлдэгдэл, хүргэлтээ дэлгүүртэй баталгаажуулна. Энэ нь баталгаажсан захиалга биш.'].join('\n');
    try { await navigator.clipboard.writeText(text); setCopyState('Сонголтын жагсаалт хуулагдлаа.'); }
    catch { setCopyState('Хуулж чадсангүй. Дэлгүүртэй утсаар холбогдоно уу.'); }
  }
  return <div className="checkout-review">
    <span className="eyebrow"><ShoppingBag size={15} /> СОНГОЛТОО НЯГТЛАХ</span>
    <h3>Таны сонгосон бүтээгдэхүүн</h3>
    <p className="review-intro">Бүтээгдэхүүнээ нягтлаад дэлгүүртэй холбогдож үнэ, савлагаа болон бэлэн байгаа эсэхийг баталгаажуулаарай.</p>
    <div className="review-lines">{lines.map(line => <div key={line.id}><span>{line.product.name}<small>Сонгосон тоо: {line.quantity} · Нэгжийг лавлах</small></span><strong>{money(priceFor(line.product) * line.quantity)}</strong></div>)}</div>
    <div className="review-total"><span>Барааны урьдчилсан дүн</span><strong>{money(total)}</strong></div>
    <DeliveryInfo compact />
    <div className="service-card"><CreditCard size={22} /><div><h4>QPay төлбөр</h4><p>Онлайн төлбөр одоогоор холбогдоогүй байна. Төлбөрийн нөхцөлийг дэлгүүртэй шууд тохирно уу.</p></div><span className="service-status">Идэвхгүй</span></div>
    <button className="button payment-disabled" disabled>QPay-ээр төлөх</button>
    <div className="service-card"><ReceiptText size={22} /><div><h4>eBarimt баримт</h4><p>Цахим баримтын үйлчилгээ холбогдоогүй байна. Баримтын нөхцөл болон байгууллагын баримтын хүсэлтээ дэлгүүрт мэдэгдэнэ үү.</p></div><span className="service-status">Идэвхгүй</span></div>
    <p className="review-disclaimer">Захиалга үүсээгүй. Төлбөр хийгдээгүй. eBarimt баримт олгогдоогүй.</p>
    <div className="review-actions"><a className="button primary" href={`tel:+976${catalog.contact.phone}`}><Phone size={17} />{catalog.contact.phone} <ArrowUpRight size={17} /></a><button className="button outline" onClick={copySelection}>{copyState.startsWith('Сонголтын') ? <Check size={17} /> : <Copy size={17} />}Сонголтоо хуулах</button></div>
    {copyState && <p className="copy-feedback" role="status">{copyState}</p>}
    <a className="text-link" href="https://erdenesiinorgil.com" target="_blank" rel="noreferrer">Одоогийн дэлгүүр рүү очих <ArrowUpRight size={14} /></a>
    <button className="text-button review-back" onClick={onBack}>Сагс руу буцах</button>
  </div>;
}
