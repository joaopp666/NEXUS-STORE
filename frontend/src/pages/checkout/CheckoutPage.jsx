import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, QrCode, FileText, CreditCard, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { orderService } from '../../services/orderService';
import { customerService } from '../../services/customerService';
import AddressForm, { EMPTY_ADDRESS } from '../../components/common/AddressForm';
import Field from '../../components/common/Field';
import { formatCurrency } from '../../utils/format';
import { isAvailable } from '../../utils/product';
import { maskCard, maskExpiry } from '../../utils/masks';
import { validateAddress, validateCard } from '../../utils/validators';
import { PAYMENT_LABELS } from '../../utils/orderStatus';

const PAY_ICONS = { credit_card: CreditCard, pix: QrCode, boleto: FileText };
const EMPTY_CARD = { number: '', name: '', expiry: '', cvv: '' };

export default function CheckoutPage() {
  const { user, refreshUser } = useAuth();
  const { lines, subtotal, discount, total, couponCode, couponError, reload } = useCart();
  const { refresh } = useProducts();
  const toast = useToast();
  const navigate = useNavigate();

  const addresses = user.addresses || [];
  const [address, setAddress] = useState(() => ({ ...EMPTY_ADDRESS, ...(addresses[0] || {}) }));
  const [saveAddress, setSaveAddress] = useState(addresses.length === 0);
  const [method, setMethod] = useState('');
  const [card, setCard] = useState(EMPTY_CARD);
  const [errors, setErrors] = useState({ address: {}, card: {}, method: '' });
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (lines.length === 0) {
    return (
      <div className="container page">
        <div className="empty">
          <ShoppingBag size={40} />
          <h2>Não há itens para finalizar</h2>
          <p className="muted">Seu carrinho está vazio.</p>
          <Link to="/produtos" className="btn btn-primary">Ver produtos</Link>
        </div>
      </div>
    );
  }

  const stockProblem = lines.some((l) => !isAvailable(l.product) || l.quantity > l.product.stock);

  const pickSaved = (e) => {
    const found = addresses.find((a) => a.id === e.target.value);
    setAddress(found ? { ...EMPTY_ADDRESS, ...found } : { ...EMPTY_ADDRESS });
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const next = {
      address: validateAddress(address),
      card: method === 'credit_card' ? validateCard(card) : {},
      method: method ? '' : 'Selecione uma forma de pagamento.',
    };
    setErrors(next);
    if (Object.keys(next.address).length || Object.keys(next.card).length || next.method) return;
    if (stockProblem) { setFormError('Há itens sem estoque suficiente. Volte ao carrinho e ajuste as quantidades.'); return; }

    setLoading(true);
    try {
      // Dados do cartão são validados aqui e DESCARTADOS: nunca são enviados ao serviço nem gravados.
      const order = await orderService.create(user, { address, paymentMethod: method });
      if (saveAddress && !address.id) {
        try { await customerService.saveAddress(user.id, address); refreshUser(); } catch { /* endereço salvo é opcional */ }
      }
      navigate(`/pedidos/${order.id}/confirmacao`, { replace: true });
      reload();
      refresh(); // estoque mudou
    } catch (err) {
      setLoading(false);
      if (err.fields) setErrors((s) => ({ ...s, address: err.fields }));
      setFormError(err.message);
      toast.error('Não foi possível concluir o pedido.');
      reload();
      refresh();
    }
  };

  return (
    <div className="container page">
      <h1 className="page-title" style={{ fontSize: '2rem' }}>Finalizar compra</h1>
      <form className="cart-layout" onSubmit={submit} noValidate>
        <div className="stack">
          {formError && <div className="alert alert-error" role="alert"><AlertCircle size={18} />{formError}</div>}

          <section className="panel">
            <h2 className="panel-title">Endereço de entrega</h2>
            {addresses.length > 0 && (
              <div className="field">
                <label htmlFor="saved">Endereço salvo</label>
                <select id="saved" className="input" onChange={pickSaved} defaultValue={addresses[0].id}>
                  {addresses.map((a) => <option key={a.id} value={a.id}>{a.street}, {a.number} — {a.city}/{a.state}</option>)}
                  <option value="">Usar outro endereço</option>
                </select>
              </div>
            )}
            <AddressForm values={address} errors={errors.address} onChange={setAddress} />
            {!address.id && (
              <label className="check"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Salvar este endereço no meu perfil</label>
            )}
          </section>

          <section className="panel">
            <h2 className="panel-title">Forma de pagamento</h2>
            <div className="pay-options" role="radiogroup" aria-label="Forma de pagamento">
              {Object.entries(PAYMENT_LABELS).map(([id, label]) => {
                const Icon = PAY_ICONS[id];
                return (
                  <label key={id} className={`pay-option${method === id ? ' on' : ''}`}>
                    <input type="radio" name="payment" value={id} checked={method === id} onChange={() => { setMethod(id); setErrors((s) => ({ ...s, method: '' })); }} />
                    <Icon size={20} />{label}
                  </label>
                );
              })}
            </div>
            {errors.method && <span className="field-error" role="alert"><AlertCircle size={14} />{errors.method}</span>}

            {method === 'credit_card' && (
              <div style={{ marginTop: '1rem' }}>
                <Field label="Número do cartão" inputMode="numeric" autoComplete="off" placeholder="4111 1111 1111 1111" value={card.number} onChange={(e) => setCard({ ...card, number: maskCard(e.target.value) })} error={errors.card.number} />
                <Field label="Nome impresso no cartão" autoComplete="off" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} error={errors.card.name} />
                <div className="form-row">
                  <Field label="Validade" placeholder="MM/AA" inputMode="numeric" autoComplete="off" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: maskExpiry(e.target.value) })} error={errors.card.expiry} />
                  <Field label="CVV" inputMode="numeric" autoComplete="off" maxLength={4} value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '') })} error={errors.card.cvv} />
                </div>
                <p className="field-hint">Simulação: use qualquer cartão de teste válido, como 4111 1111 1111 1111. Nada é enviado nem salvo.</p>
              </div>
            )}
            {method === 'pix' && <p className="alert alert-info" style={{ marginTop: '1rem' }}>O pedido ficará como “Aguardando pagamento”. Nenhum código PIX real é gerado.</p>}
            {method === 'boleto' && <p className="alert alert-info" style={{ marginTop: '1rem' }}>O pedido ficará como “Aguardando pagamento”. Nenhum boleto real é emitido.</p>}
          </section>
        </div>

        <aside className="summary" aria-label="Resumo da compra">
          <h3>Resumo da compra</h3>
          <ul className="mini-list">
            {lines.map((l) => (
              <li key={l.productId}><span>{l.quantity} × {l.product.name}</span><span>{formatCurrency(l.product.price * l.quantity)}</span></li>
            ))}
          </ul>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
            {discount > 0 && <div className="disc"><dt>Desconto{couponCode ? ` (${couponCode})` : ''}</dt><dd>- {formatCurrency(discount)}</dd></div>}
            <div className="grand"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
          </dl>
          {couponCode && couponError && <div className="alert alert-error" role="alert"><AlertCircle size={16} />{couponError} Remova o cupom no carrinho.</div>}
          <button type="submit" className="btn btn-blue btn-block" disabled={loading || stockProblem || Boolean(couponCode && couponError)}>
            {loading ? <><Loader2 size={18} className="spin" />Processando...</> : 'Confirmar pedido'}
          </button>
          <Link to="/carrinho" className="btn btn-ghost btn-block" style={{ marginTop: '.5rem' }}>Voltar ao carrinho</Link>
        </aside>
      </form>
    </div>
  );
}
