import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import OrderDetails from '../../components/orders/OrderDetails';
import Spinner from '../../components/common/Spinner';
import { useOrder } from '../orders/useOrder';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const { order, error, loading } = useOrder(id);

  if (loading) return <Spinner />;
  if (error) {
    return (
      <div className="center-box container">
        <AlertCircle size={40} color="var(--danger)" />
        <h2>{error}</h2>
        <Link to="/pedidos" className="btn btn-primary">Meus pedidos</Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="success-banner">
        <CheckCircle2 size={40} />
        <div>
          <h1 style={{ fontSize: '1.8rem' }}>Compra realizada com sucesso!</h1>
          <p>Seu pedido <strong>{order.id}</strong> foi registrado. Pagamento e entrega são simulados.</p>
        </div>
      </div>
      <OrderDetails order={order} />
      <div className="actions-row">
        <Link to="/pedidos" className="btn btn-primary">Ver meus pedidos</Link>
        <Link to="/" className="btn btn-outline">Voltar à loja</Link>
      </div>
    </div>
  );
}
