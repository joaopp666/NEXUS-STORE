import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft } from 'lucide-react';
import OrderDetails from '../../components/orders/OrderDetails';
import Spinner from '../../components/common/Spinner';
import { useOrder } from './useOrder';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { order, error, loading } = useOrder(id);

  if (loading) return <Spinner />;
  if (error) {
    return (
      <div className="center-box container">
        <AlertCircle size={40} color="var(--danger)" />
        <h2>{error}</h2>
        <Link to="/pedidos" className="btn btn-primary">Voltar aos meus pedidos</Link>
      </div>
    );
  }
  return (
    <div className="container page">
      <Link to="/pedidos" className="breadcrumb"><ChevronLeft size={14} />Meus pedidos</Link>
      <OrderDetails order={order} />
    </div>
  );
}
