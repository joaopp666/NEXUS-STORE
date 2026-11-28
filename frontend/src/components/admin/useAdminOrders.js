import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/orderService';

export function useAdminOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const reload = useCallback(() => orderService.listAll(user).then(setOrders), [user]);
  useEffect(() => { reload(); }, [reload]);
  return { orders, reload };
}
