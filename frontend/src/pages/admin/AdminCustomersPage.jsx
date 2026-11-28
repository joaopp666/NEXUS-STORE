import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { useAdminOrders } from '../../components/admin/useAdminOrders';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDate, normalizeText } from '../../utils/format';
import { maskCpf, maskPhone, onlyDigits } from '../../utils/masks';
import { customerSummary } from '../../utils/stats';

export default function AdminCustomersPage() {
  const { orders } = useAdminOrders();
  const [customers, setCustomers] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { customerService.list().then(setCustomers); }, []);

  const rows = useMemo(() => {
    if (!customers || !orders) return null;
    const term = normalizeText(q);
    const digits = onlyDigits(q);
    return customers
      .filter((c) => !term || normalizeText(`${c.name} ${c.email}`).includes(term) || (digits && c.cpf.includes(digits)))
      .map((c) => ({ ...c, ...customerSummary(orders, c.id) }));
  }, [customers, orders, q]);

  if (!rows) return <Spinner />;

  return (
    <>
      <h1 className="admin-title">Clientes</h1>
      <div className="admin-filters">
        <div className="search-box"><Search size={16} /><input className="input" placeholder="Buscar por nome, e-mail ou CPF" aria-label="Buscar clientes" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <span className="muted">{rows.length} {rows.length === 1 ? 'cliente' : 'clientes'}</span>
      </div>
      <div className="panel table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead><tr><th>Cliente</th><th>CPF</th><th>Telefone</th><th>Cadastro</th><th>Pedidos</th><th>Total comprado</th><th><span className="sr-only">Ações</span></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: '2rem' }}>Nenhum cliente encontrado.</td></tr>}
            {rows.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><br /><span className="muted">{c.email}</span></td>
                <td>{maskCpf(c.cpf)}</td><td>{maskPhone(c.phone)}</td><td>{formatDate(c.createdAt)}</td>
                <td>{c.count}</td><td>{formatCurrency(c.spent)}</td>
                <td className="row-actions"><Link to={`/admin/clientes/${c.id}`} className="btn btn-outline btn-sm">Ver histórico</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
