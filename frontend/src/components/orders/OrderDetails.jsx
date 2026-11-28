import { MapPin, CreditCard } from 'lucide-react';
import StatusBadge from './StatusBadge';
import ProductImage from '../products/ProductImage';
import { formatCurrency, formatDate } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/orderStatus';
import { maskCep } from '../../utils/masks';

// Exibe os dados GRAVADOS no pedido (snapshot), nunca o produto atual do catálogo (RN11).
export default function OrderDetails({ order }) {
  const a = order.address;
  return (
    <div className="order-details">
      <div className="order-meta">
        <div><span className="muted">Pedido</span><strong>{order.id}</strong></div>
        <div><span className="muted">Data</span><strong>{formatDate(order.createdAt)}</strong></div>
        <div><span className="muted">Status</span><StatusBadge status={order.status} /></div>
        <div><span className="muted">Total</span><strong>{formatCurrency(order.total)}</strong></div>
      </div>

      <section className="panel">
        <h3>Produtos</h3>
        <ul className="order-items">
          {order.items.map((i) => (
            <li key={i.productId}>
              <div className="thumb-sm"><ProductImage product={i} size={26} /></div>
              <div className="grow"><strong>{i.name}</strong><span className="muted">{i.quantity} × {formatCurrency(i.unitPrice)}</span></div>
              <strong>{formatCurrency(i.unitPrice * i.quantity)}</strong>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>Subtotal</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
          {order.discount > 0 && <div><dt>Desconto{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>- {formatCurrency(order.discount)}</dd></div>}
          <div className="grand"><dt>Total</dt><dd>{formatCurrency(order.total)}</dd></div>
        </dl>
      </section>

      <div className="two-col">
        <section className="panel">
          <h3><MapPin size={16} /> Entrega</h3>
          <p>{a.street}, {a.number}{a.complement ? ` — ${a.complement}` : ''}</p>
          <p>{a.district} · {a.city}/{a.state}</p>
          <p className="muted">CEP {maskCep(a.zip)}</p>
        </section>
        <section className="panel">
          <h3><CreditCard size={16} /> Pagamento</h3>
          <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
          <p className="muted">Pagamento simulado</p>
        </section>
      </div>

      <section className="panel">
        <h3>Histórico do pedido</h3>
        <ol className="timeline">
          {order.history.map((h, idx) => (
            <li key={`${h.status}-${idx}`}><StatusBadge status={h.status} /><span className="muted">{formatDate(h.at)}</span></li>
          ))}
        </ol>
      </section>
    </div>
  );
}
