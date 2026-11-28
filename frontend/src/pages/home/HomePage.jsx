import { Link } from 'react-router-dom';
import { ChevronRight, Truck, ShieldCheck, CreditCard } from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import ProductGrid from '../../components/products/ProductGrid';
import ProductImage, { categoryIcon } from '../../components/products/ProductImage';
import Spinner from '../../components/common/Spinner';
import { CATEGORIES } from '../../data/seed';
import { formatCurrency } from '../../utils/format';
import { filterProducts } from '../../utils/productFilters';

function SectionHead({ title, to }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to && <Link to={to}>Ver todos<ChevronRight size={16} /></Link>}
    </div>
  );
}

export default function HomePage() {
  const { products, loading } = useProducts();
  if (loading) return <Spinner />;

  const active = filterProducts(products, {});
  const featured = active.filter((p) => p.featured).slice(0, 4);
  const offers = active.filter((p) => p.oldPrice).slice(0, 4);
  const bestSellers = active.slice(0, 4); // já ordenado por popularidade
  const heroItems = featured.slice(0, 3);

  return (
    <div className="container">
      <section className="hero" aria-label="Destaque">
        <div>
          <h1>Equipamentos para trabalhar, jogar e criar.</h1>
          <p className="lead">Notebooks, smartphones, monitores e áudio com preço claro e estoque em tempo real.</p>
          <div className="actions">
            <Link to="/produtos" className="btn btn-blue">Ver produtos</Link>
            <Link to="/produtos?ordem=menor-preco" className="btn btn-outline">Menores preços</Link>
          </div>
        </div>
        <div className="hero-stack">
          {heroItems.map((p) => (
            <Link key={p.id} to={`/produtos/${p.id}`} className="hero-item">
              <div className="thumb"><ProductImage product={p} size={32} /></div>
              <div><strong>{p.name}</strong><small>{p.shortDescription}</small></div>
              <span className="price">{formatCurrency(p.price)}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="perks">
        <div className="perk"><Truck size={26} /><div><strong>Entrega simulada</strong><small>Prazo exibido em cada produto</small></div></div>
        <div className="perk"><ShieldCheck size={26} /><div><strong>Compra protegida</strong><small>Estoque validado antes de pagar</small></div></div>
        <div className="perk"><CreditCard size={26} /><div><strong>Cartão, PIX ou boleto</strong><small>Pagamento simulado no checkout</small></div></div>
      </div>

      <section className="section" aria-labelledby="cats">
        <div className="section-head"><h2 id="cats">Categorias</h2></div>
        <div className="category-grid">
          {CATEGORIES.map((c) => {
            const Icon = categoryIcon(c.id);
            return <Link key={c.id} to={`/produtos?categoria=${c.id}`} className="category-tile"><Icon size={30} strokeWidth={1.6} />{c.label}</Link>;
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="feat">
        <div className="section-head"><h2 id="feat">Produtos em destaque</h2><Link to="/produtos">Ver catálogo<ChevronRight size={16} /></Link></div>
        <ProductGrid products={featured} />
      </section>

      {offers.length > 0 && (
        <section className="section offers-band" aria-labelledby="offers">
          <div className="section-head"><h2 id="offers">Ofertas especiais</h2></div>
          <ProductGrid products={offers} />
        </section>
      )}

      <section className="section" aria-labelledby="best">
        <div className="section-head"><h2 id="best">Mais vendidos</h2><Link to="/produtos?ordem=popularidade">Ver todos<ChevronRight size={16} /></Link></div>
        <ProductGrid products={bestSellers} />
      </section>
    </div>
  );
}
