import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';

// Carrega um pedido respeitando a permissão (cliente só vê os próprios).
export function useOrder(id) {
  const { user } = useAuth();
  const [state, setState] = useState({ order: null, error: '', loading: true });
  useEffect(() => {
    let alive = true;
    setState({ order: null, error: '', loading: true });
    orderService.getById(id, user)
      .then((order) => alive && setState({ order, error: '', loading: false }))
      .catch((err) => alive && setState({ order: null, error: err.message, loading: false }));
    return () => { alive = false; };
  }, [id, user]);
  return state;
}
