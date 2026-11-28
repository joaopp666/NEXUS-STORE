import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';
import StatusBadge from '../../components/orders/StatusBadge';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDate } from '../../utils/format';
import { PAYMENT_LABELS } from '../../utils/orderStatus';

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);

  useEffect(() => { orderService.listByUser(user.id).then(setOrders); }, [user.id]);

  if (!orders) return <Spinner />;

  return (
    <div className="container page">
      <h1 className="page-title" style={{ fontSize: '2rem' }}>Meus pedidos</h1>
      {orders.length === 0 ? (
        <div className="empty">
          <ClipboardList size={40} />
          <h2>Você ainda não fez pedidos</h2>
          <Link to="/produtos" className="btn btn-primary">Ver produtos</Link>
        </div>
      ) : (
        <ul className="orders-list">
          {orders.map((o) => (
            <li key={o.id} className="order-row">
              <div><span className="muted">Pedido</span><strong>{o.id}</strong></div>
              <div><span className="muted">Data</span><span>{formatDate(o.createdAt)}</span></div>
              <div><span className="muted">Pagamento</span><span>{PAYMENT_LABELS[o.paymentMethod]}</span></div>
              <div><span className="muted">Total</span><strong>{formatCurrency(o.total)}</strong></div>
              <StatusBadge status={o.status} />
              <Link to={`/pedidos/${o.id}`} className="btn btn-outline btn-sm">Ver detalhes</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
