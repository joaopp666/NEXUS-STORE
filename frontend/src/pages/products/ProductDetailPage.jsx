import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingCart, Truck, ShieldCheck, ChevronRight, PackageX } from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useAddToCart } from '../../hooks/useAddToCart';
import ProductImage from '../../components/products/ProductImage';
import ProductGrid from '../../components/products/ProductGrid';
import QuantitySelector from '../../components/common/QuantitySelector';
import Spinner from '../../components/common/Spinner';
import { CATEGORIES } from '../../data/seed';
import { formatCurrency } from '../../utils/format';
import { availabilityLabel, isAvailable } from '../../utils/product';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { products, loading } = useProducts();
  const addToCart = useAddToCart();
  const [qty, setQty] = useState(1);

  useEffect(() => { setQty(1); }, [id]);

  if (loading) return <Spinner />;
  const product = products.find((p) => p.id === id && p.active !== false);

  if (!product) {
    return (
      <div className="center-box container">
        <PackageX size={40} className="muted" />
        <h2>Produto não encontrado</h2>
        <p className="muted">Ele pode ter sido removido do catálogo.</p>
        <Link to="/produtos" className="btn btn-primary">Ver produtos</Link>
      </div>
    );
  }

  const available = isAvailable(product);
  const stock = availabilityLabel(product);
  const category = CATEGORIES.find((c) => c.id === product.category);
  const related = products.filter((p) => p.category === product.category && p.id !== product.id && p.active !== false).slice(0, 4);

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Você está em">
        <Link to="/">Início</Link><ChevronRight size={14} />
        <Link to="/produtos">Produtos</Link><ChevronRight size={14} />
        <Link to={`/produtos?categoria=${product.category}`}>{category?.label}</Link>
      </nav>

      <div className="detail">
        <ProductImage product={product} size={120} />
        <div className="detail-info">
          <h1 style={{ fontSize: '1.9rem' }}>{product.name}</h1>
          <p className="muted">{product.shortDescription}</p>
          <div>
            <span className="price">{formatCurrency(product.price)}</span>
            {product.oldPrice && <span className="price-old" style={{ marginLeft: '.6rem' }}>{formatCurrency(product.oldPrice)}</span>}
          </div>
          <div><span className={stock.cls}>{stock.text}</span>{available && <span className="muted"> · {product.stock} disponíveis</span>}</div>

          {available ? (
            <>
              <div style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <QuantitySelector value={qty} max={product.stock} onChange={setQty} />
                <button type="button" className="btn btn-blue" onClick={() => addToCart(product, qty)}>
                  <ShoppingCart size={18} />Adicionar ao carrinho
                </button>
              </div>
              {qty >= product.stock && <span className="field-hint">Você selecionou todo o estoque disponível.</span>}
            </>
          ) : (
            <button type="button" className="btn btn-primary" disabled>Produto indisponível</button>
          )}

          <div className="delivery">
            <div><Truck size={18} />Entrega estimada em 3 a 7 dias úteis (simulada)</div>
            <div><ShieldCheck size={18} />Estoque conferido novamente antes de confirmar o pedido</div>
          </div>
        </div>
      </div>

      <section className="full-desc">
        <h2>Sobre o produto</h2>
        <p>{product.description}</p>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Produtos relacionados</h2></div>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
