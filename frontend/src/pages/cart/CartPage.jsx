import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, Tag, X, AlertCircle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import ProductImage from '../../components/products/ProductImage';
import QuantitySelector from '../../components/common/QuantitySelector';
import { formatCurrency } from '../../utils/format';
import { isAvailable } from '../../utils/product';

export default function CartPage() {
  const { lines, subtotal, discount, total, coupon, couponError, couponCode, setQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [couponMsg, setCouponMsg] = useState('');

  if (lines.length === 0) {
    return (
      <div className="container page">
        <div className="empty">
          <ShoppingBag size={40} />
          <h2>Seu carrinho está vazio</h2>
          <p className="muted">Adicione produtos para continuar.</p>
          <Link to="/produtos" className="btn btn-primary">Ver produtos</Link>
        </div>
      </div>
    );
  }

  // Itens que deixaram de ser compráveis desde que foram adicionados (estoque mudou).
  const blocked = lines.filter((l) => !isAvailable(l.product) || l.quantity > l.product.stock);

  const changeQty = async (line, q) => {
    try { await setQuantity(line.productId, q); } catch (err) { toast.error(err.message); }
  };
  const remove = async (line) => {
    await removeItem(line.productId);
    toast.success(`${line.product.name} removido do carrinho.`);
  };
  const submitCoupon = async (e) => {
    e.preventDefault();
    setCouponMsg('');
    try {
      const c = await applyCoupon(code);
      toast.success(`Cupom ${c.code} aplicado.`);
      setCode('');
    } catch (err) { setCouponMsg(err.message); }
  };

  return (
    <div className="container page">
      <h1 className="page-title" style={{ fontSize: '2rem' }}>Carrinho</h1>
      <div className="cart-layout">
        <section aria-label="Itens do carrinho">
          {blocked.length > 0 && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} />
              <span>{blocked.map((l) => l.product.name).join(', ')}: estoque indisponível ou insuficiente. Ajuste a quantidade ou remova o item para continuar.</span>
            </div>
          )}
          <ul className="cart-list">
            {lines.map((line) => {
              const p = line.product;
              const bad = !isAvailable(p) || line.quantity > p.stock;
              return (
                <li key={line.productId} className={`cart-line${bad ? ' bad' : ''}`}>
                  <Link to={`/produtos/${p.id}`} className="cart-thumb"><ProductImage product={p} size={30} /></Link>
                  <div className="grow">
                    <Link to={`/produtos/${p.id}`}><strong>{p.name}</strong></Link>
                    <span className="muted">{formatCurrency(p.price)} cada</span>
                    {isAvailable(p) && <span className="field-hint">{p.stock} em estoque</span>}
                  </div>
                  <QuantitySelector value={line.quantity} max={Math.max(p.stock, 1)} onChange={(q) => changeQty(line, q)} label={`Quantidade de ${p.name}`} />
                  <strong className="line-total">{formatCurrency(p.price * line.quantity)}</strong>
                  <button type="button" className="icon-btn" aria-label={`Remover ${p.name}`} onClick={() => remove(line)}><Trash2 size={18} /></button>
                </li>
              );
            })}
          </ul>
          <Link to="/produtos" className="btn btn-outline" style={{ marginTop: '1rem' }}>Continuar comprando</Link>
        </section>

        <aside className="summary" aria-label="Resumo do pedido">
          <h3>Resumo</h3>
          <form className="coupon" onSubmit={submitCoupon}>
            <label htmlFor="coupon" className="sr-only">Cupom de desconto</label>
            <div className="coupon-row">
              <input id="coupon" className="input" placeholder="Cupom de desconto" value={code} onChange={(e) => { setCode(e.target.value); setCouponMsg(''); }} autoCapitalize="characters" />
              <button type="submit" className="btn btn-outline">Aplicar</button>
            </div>
            {couponMsg && <span className="field-error" role="alert"><AlertCircle size={14} />{couponMsg}</span>}
            <span className="field-hint">Cupons de teste: NEXUS10, BEMVINDO50 e TECH15.</span>
          </form>
          {coupon && (
            <div className="coupon-applied"><Tag size={14} />{coupon.code}: {coupon.description}
              <button type="button" aria-label="Remover cupom" onClick={removeCoupon}><X size={14} /></button>
            </div>
          )}
          {couponCode && couponError && (
            <div className="alert alert-error" role="alert"><AlertCircle size={16} /><span>{couponError} <button type="button" className="link-btn" onClick={removeCoupon}>Remover cupom</button></span></div>
          )}
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
            {discount > 0 && <div className="disc"><dt>Desconto</dt><dd>- {formatCurrency(discount)}</dd></div>}
            <div className="grand"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
          </dl>
          <button type="button" className="btn btn-blue btn-block" disabled={blocked.length > 0 || (couponCode && Boolean(couponError))} onClick={() => navigate('/checkout')}>
            Finalizar compra
          </button>
        </aside>
      </div>
    </div>
  );
}
