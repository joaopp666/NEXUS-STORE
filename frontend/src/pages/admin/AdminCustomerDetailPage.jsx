import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { useAdminOrders } from '../../components/admin/useAdminOrders';
import StatusBadge from '../../components/orders/StatusBadge';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDate } from '../../utils/format';
import { maskCpf, maskPhone, maskCep } from '../../utils/masks';
import { customerSummary } from '../../utils/stats';

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { orders } = useAdminOrders();
  const [customer, setCustomer] = useState(undefined);
  useEffect(() => { customerService.getById(id).then(setCustomer); }, [id]);

  if (customer === undefined || !orders) return <Spinner />;
  if (!customer || customer.role !== 'customer') {
    return <div className="empty"><h2>Cliente não encontrado</h2><Link to="/admin/clientes" className="btn btn-primary">Voltar aos clientes</Link></div>;
  }
  const summary = customerSummary(orders, id);

  return (
    <>
      <Link to="/admin/clientes" className="breadcrumb"><ChevronLeft size={14} />Clientes</Link>
      <h1 className="admin-title">{customer.name}</h1>

      <div className="admin-grid">
        <section className="panel">
          <h2 className="panel-title">Informações</h2>
          <dl className="info-list">
            <div><dt>E-mail</dt><dd>{customer.email}</dd></div>
            <div><dt>Telefone</dt><dd>{maskPhone(customer.phone) || '—'}</dd></div>
            <div><dt>CPF</dt><dd>{maskCpf(customer.cpf) || '—'}</dd></div>
            <div><dt>Cliente desde</dt><dd>{formatDate(customer.createdAt)}</dd></div>
            <div><dt>Pedidos</dt><dd>{summary.count}</dd></div>
            <div><dt>Total comprado</dt><dd>{formatCurrency(summary.spent)}</dd></div>
          </dl>
          <p className="alert alert-info" style={{ marginTop: '1rem', marginBottom: 0 }}><ShieldCheck size={18} />Por segurança, administradores não podem alterar a senha de clientes.</p>
        </section>
        <section className="panel">
          <h2 className="panel-title">Endereços</h2>
          {customer.addresses.length === 0 ? <p className="muted">Nenhum endereço cadastrado.</p> : (
            <ul className="stack">
              {customer.addresses.map((a) => (
                <li key={a.id}><strong>{a.street}, {a.number}{a.complement ? ` — ${a.complement}` : ''}</strong><br /><span className="muted">{a.district} · {a.city}/{a.state} · CEP {maskCep(a.zip)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: '1.2rem' }}>
        <h2 className="panel-title">Histórico de compras</h2>
        {summary.orders.length === 0 ? <p className="muted">Este cliente ainda não fez pedidos.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Pedido</th><th>Data</th><th>Itens</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {summary.orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/admin/pedidos/${o.id}`} className="link">{o.id}</Link></td><td>{formatDate(o.createdAt)}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>{formatCurrency(o.total)}</td><td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
