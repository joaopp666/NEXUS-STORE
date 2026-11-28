import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Users, ClipboardList, Wallet } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useProducts } from '../../context/ProductsContext';
import { customerService } from '../../services/customerService';
import { useAdminOrders } from '../../components/admin/useAdminOrders';
import StatusBadge from '../../components/orders/StatusBadge';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDate } from '../../utils/format';
import { totalRevenue, salesByDay, topProducts, recentOrders } from '../../utils/stats';

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="kpi"><span className="kpi-icon"><Icon size={20} /></span><div><span className="muted">{label}</span><strong>{value}</strong></div></div>
  );
}

export default function DashboardPage() {
  const { products } = useProducts();
  const { orders } = useAdminOrders();
  const [customers, setCustomers] = useState(null);
  useEffect(() => { customerService.list().then(setCustomers); }, []);

  const data = useMemo(() => orders && ({
    revenue: totalRevenue(orders), series: salesByDay(orders, 30), top: topProducts(orders, 5), recent: recentOrders(orders, 6),
  }), [orders]);

  if (!orders || !customers) return <Spinner />;
  const maxQty = Math.max(...data.top.map((t) => t.quantity), 1);

  return (
    <>
      <h1 className="admin-title">Dashboard</h1>
      <div className="kpi-grid">
        <Kpi icon={Package} label="Produtos cadastrados" value={products.length} />
        <Kpi icon={Users} label="Clientes" value={customers.length} />
        <Kpi icon={ClipboardList} label="Total de pedidos" value={orders.length} />
        <Kpi icon={Wallet} label="Faturamento" value={formatCurrency(data.revenue)} />
      </div>
      <p className="field-hint" style={{ margin: '.5rem 0 1.2rem' }}>Faturamento considera pedidos com pagamento aprovado em diante (exclui aguardando pagamento e cancelados).</p>

      <div className="admin-grid">
        <section className="panel">
          <h2 className="panel-title">Vendas nos últimos 30 dias</h2>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={data.series} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2457f5" stopOpacity={0.3} /><stop offset="100%" stopColor="#2457f5" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e5ea" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={56} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip formatter={(v) => [formatCurrency(v), 'Vendas']} labelFormatter={(l) => `Dia ${l}`} />
                <Area type="monotone" dataKey="total" stroke="#2457f5" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Produtos mais vendidos</h2>
          {data.top.length === 0 ? <p className="muted">Ainda não há vendas.</p> : (
            <ul className="top-list">
              {data.top.map((t) => (
                <li key={t.productId}>
                  <div className="top-head"><span>{t.name}</span><strong>{t.quantity} un.</strong></div>
                  <div className="bar"><span style={{ width: `${(t.quantity / maxQty) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1.2rem' }}>
        <div className="panel-head"><h2 className="panel-title">Pedidos recentes</h2><Link to="/admin/pedidos" className="btn btn-outline btn-sm">Ver todos</Link></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {data.recent.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/admin/pedidos/${o.id}`} className="link">{o.id}</Link></td>
                  <td>{o.customer.name}</td><td>{formatDate(o.createdAt)}</td><td>{formatCurrency(o.total)}</td><td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
