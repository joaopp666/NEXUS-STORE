import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartService } from '../services/cartService';
import { ServiceError } from '../services/authService';
import { useAuth } from './AuthContext';
import { useProducts } from './ProductsContext';
import { resolveCoupon, calculateTotals } from '../utils/pricing';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const { products } = useProducts();
  const [items, setItems] = useState([]);
  const [couponCode, setCouponCode] = useState(null);
  const [coupons, setCoupons] = useState([]);

  const reload = useCallback(async () => {
    if (!user) { setItems([]); setCouponCode(null); return; }
    const [cart, code] = await Promise.all([cartService.getCart(user.id), cartService.getCoupon(user.id)]);
    setItems(cart);
    setCouponCode(code);
  }, [user]);

  // Carrinho pertence à conta: recarrega ao trocar de usuário e zera no logout.
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { cartService.listCoupons().then(setCoupons); }, []);

  // Linhas "ricas" (item + produto atual). Itens cujo produto foi excluído são ignorados.
  const lines = useMemo(() => items
    .map((i) => ({ ...i, product: products.find((p) => p.id === i.productId) }))
    .filter((l) => l.product), [items, products]);

  const rawSubtotal = useMemo(() => lines.reduce((s, l) => s + l.product.price * l.quantity, 0), [lines]);
  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines]);

  // O cupom é revalidado a cada mudança de subtotal (ex.: cupom com valor mínimo).
  const { coupon, error: couponError } = useMemo(() => resolveCoupon(couponCode, rawSubtotal, coupons), [couponCode, rawSubtotal, coupons]);
  const { subtotal, discount, total } = useMemo(() => calculateTotals(rawSubtotal, coupon), [rawSubtotal, coupon]);

  const run = useCallback(async (fn) => { const next = await fn(); setItems(next); return next; }, []);

  const applyCoupon = useCallback(async (code) => {
    if (!code.trim()) throw new ServiceError('Informe o código do cupom.');
    const { coupon: found, error } = resolveCoupon(code, rawSubtotal, coupons);
    if (error) throw new ServiceError(error);
    await cartService.setCoupon(user.id, found.code);
    setCouponCode(found.code);
    return found;
  }, [rawSubtotal, coupons, user]);

  const removeCoupon = useCallback(async () => {
    await cartService.setCoupon(user.id, null);
    setCouponCode(null);
  }, [user]);

  const value = useMemo(() => ({
    items, lines, count, subtotal, discount, total, coupon, couponCode, couponError,
    reload, applyCoupon, removeCoupon,
    addItem: (productId, qty = 1) => run(() => cartService.addItem(user.id, productId, qty)),
    setQuantity: (productId, qty) => run(() => cartService.setQuantity(user.id, productId, qty)),
    removeItem: (productId) => run(() => cartService.removeItem(user.id, productId)),
  }), [items, lines, count, subtotal, discount, total, coupon, couponCode, couponError, reload, applyCoupon, removeCoupon, run, user]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
