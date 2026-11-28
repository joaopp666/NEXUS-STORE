import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { orderService } from '../../services/orderService';
import OrderDetails from '../../components/orders/OrderDetails';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import { ORDER_STATUS, STATUS_TRANSITIONS } from '../../utils/orderStatus';
import { maskCpf, maskPhone } from '../../utils/masks';

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refresh } = useProducts();
  const toast = useToast();
  const [state, setState] = useState({ order: null, error: '', loading: true });
  const [pending, setPending] = useState(null); // status aguardando confirmação (cancelamento)
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    orderService.getById(id, user)
      .then((order) => setState({ order, error: '', loading: false }))
      .catch((err) => setState({ order: null, error: err.message, loading: false }));
  }, [id, user]);

  if (state.loading) return <Spinner />;
  if (state.error) return <div className="empty"><AlertCircle size={36} /><h2>{state.error}</h2><Link to="/admin/pedidos" className="btn btn-primary">Voltar aos pedidos</Link></div>;

  const { order } = state;
  const next = STATUS_TRANSITIONS[order.status];

  const apply = async (status) => {
    setSaving(true);
    try {
      const updated = await orderService.updateStatus(user, order.id, status);
      setState({ order: updated, error: '', loading: false });
      await refresh(); // o cancelamento devolve estoque
      toast.success(`Status atualizado para "${ORDER_STATUS[status]}".`);
      setPending(null);
    } catch (err) { toast.error(err.message); setPending(null); } finally { setSaving(false); }
  };

  return (
    <>
      <Link to="/admin/pedidos" className="breadcrumb"><ChevronLeft size={14} />Pedidos</Link>
      <h1 className="admin-title">Pedido {order.id}</h1>

      <section className="panel" style={{ marginBottom: '1.2rem' }}>
        <h2 className="panel-title">Atualizar status</h2>
        {next.length === 0 ? (
          <p className="muted">Este pedido está em um status final ({ORDER_STATUS[order.status]}) e não pode mais ser alterado.</p>
        ) : (
          <div className="actions-row" style={{ marginTop: 0 }}>
            {next.map((st) => (
              <button key={st} type="button" disabled={saving} className={`btn ${st === 'cancelled' ? 'btn-danger-outline' : 'btn-blue'}`}
                onClick={() => (st === 'cancelled' ? setPending(st) : apply(st))}>
                {st === 'cancelled' ? 'Cancelar pedido' : `Marcar como ${ORDER_STATUS[st].toLowerCase()}`}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="panel" style={{ marginBottom: '1.2rem' }}>
        <h2 className="panel-title">Cliente</h2>
        <dl className="info-list">
          <div><dt>Nome</dt><dd>{order.customer.name}</dd></div>
          <div><dt>E-mail</dt><dd>{order.customer.email}</dd></div>
          <div><dt>Telefone</dt><dd>{maskPhone(order.customer.phone) || '—'}</dd></div>
          <div><dt>CPF</dt><dd>{maskCpf(order.customer.cpf) || '—'}</dd></div>
        </dl>
        <Link to={`/admin/clientes/${order.userId}`} className="btn btn-outline btn-sm" style={{ marginTop: '1rem' }}>Ver histórico do cliente</Link>
      </section>

      <OrderDetails order={order} />

      {pending && (
        <ConfirmDialog danger title="Cancelar este pedido?" confirmLabel="Cancelar pedido" loading={saving} onConfirm={() => apply('cancelled')} onCancel={() => setPending(null)}
          message={order.stockDeducted ? 'O cancelamento não pode ser desfeito e as unidades serão devolvidas ao estoque.' : 'O cancelamento não pode ser desfeito.'} />
      )}
    </>
  );
}
