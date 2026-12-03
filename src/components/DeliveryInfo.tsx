import { MapPin, Phone, Truck } from 'lucide-react';
import catalog from '../data/catalog.json';

export function DeliveryInfo({ compact = false }: { compact?: boolean }) {
  if (compact) return <div className="service-card"><Truck size={22} /><div><h4>Хүргэлтийг тохиролцоно</h4><p>Өмнөговь, Ханбогд, Цагаан хадны хүргэлтийн бүс, төлбөр, хугацааг дэлгүүрээс лавлаарай. Хүргэлтийн төлбөр урьдчилсан дүнд ороогүй.</p></div><span className="service-status">Лавлах</span></div>;
  return <section className="delivery-section section-wrap" id="delivery"><div><span className="eyebrow">ТАНД ОЙРХОН</span><h2>Сонголтоо бэлд.<br /><em>Хүргэлтээ тохиролц.</em></h2><p>Өмнөговь аймаг, Ханбогд сум, Цагаан хад руу нийлүүлнэ. Таны байршил, бүтээгдэхүүний тоо хэмжээ болон тухайн үеийн нөхцөлөөс хамаарах мэдээллийг дэлгүүртэй баталгаажуулаарай.</p><a className="text-link" href={`tel:+976${catalog.contact.phone}`}><Phone size={15} /> Хүргэлт лавлах: {catalog.contact.phone}</a></div><div className="delivery-details"><div><MapPin size={21} /><span><b>Хүргэлтийн бүс</b><small>Өмнөговь · Ханбогд · Цагаан хад</small></span></div><div><Truck size={21} /><span><b>Төлбөр, хугацаа</b><small>Захиалахын өмнө утсаар тохиролцоно</small></span></div><p>Энэ сайтад хүргэлт захиалах, захиалгын төлөв хянах үйлчилгээ одоогоор холбогдоогүй байна.</p></div></section>;
}
