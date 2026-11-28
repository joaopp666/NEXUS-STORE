import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAdminOrders } from '../../components/admin/useAdminOrders';
import StatusBadge from '../../components/orders/StatusBadge';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDate, normalizeText } from '../../utils/format';
import { ORDER_STATUS, PAYMENT_LABELS } from '../../utils/orderStatus';

export default function AdminOrdersPage() {
  const { orders } = useAdminOrders();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const list = useMemo(() => (orders || []).filter((o) =>
    (!status || o.status === status) && (!q || normalizeText(`${o.id} ${o.customer.name} ${o.customer.email}`).includes(normalizeText(q)))), [orders, q, status]);

  if (!orders) return <Spinner />;

  return (
    <>
      <h1 className="admin-title">Pedidos</h1>
      <div className="admin-filters">
        <div className="search-box"><Search size={16} /><input className="input" placeholder="Buscar por pedido ou cliente" aria-label="Buscar pedidos" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" style={{ width: 'auto' }} aria-label="Filtrar por status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos os status</option>
          {Object.entries(ORDER_STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <span className="muted">{list.length} {list.length === 1 ? 'pedido' : 'pedidos'}</span>
      </div>
      <div className="panel table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Pagamento</th><th>Total</th><th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: '2rem' }}>Nenhum pedido encontrado.</td></tr>}
            {list.map((o) => (
              <tr key={o.id}>
                <td><strong>{o.id}</strong></td><td>{o.customer.name}</td><td>{formatDate(o.createdAt)}</td>
                <td>{PAYMENT_LABELS[o.paymentMethod]}</td><td>{formatCurrency(o.total)}</td><td><StatusBadge status={o.status} /></td>
                <td className="row-actions"><Link to={`/admin/pedidos/${o.id}`} className="btn btn-outline btn-sm">Detalhes</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
