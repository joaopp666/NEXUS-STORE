import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

// Regra ERS/RN02: visitante precisa estar autenticado para usar o carrinho → redireciona ao login.
export function useAddToCart() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  return async (product, quantity = 1) => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: location.pathname + location.search, message: 'Entre na sua conta para adicionar produtos ao carrinho.' },
      });
      return false;
    }
    if (isAdmin) {
      toast.error('Contas administrativas não realizam compras. Use uma conta de cliente.');
      return false;
    }
    try {
      await addItem(product.id, quantity);
      toast.success(`${product.name} adicionado ao carrinho.`);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };
}
