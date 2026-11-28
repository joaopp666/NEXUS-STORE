import { useState } from 'react';
import { SlidersHorizontal, SearchX } from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useProductFilters } from '../../hooks/useProductFilters';
import ProductGrid from '../../components/products/ProductGrid';
import Spinner from '../../components/common/Spinner';
import { CATEGORIES } from '../../data/seed';
import { SORT_OPTIONS } from '../../utils/productFilters';

export default function CatalogPage() {
  const { products, loading } = useProducts();
  const { filters, setFilter, reset, hasFilters, results } = useProductFilters(products);
  const [open, setOpen] = useState(false);

  if (loading) return <Spinner />;

  return (
    <div className="container page">
      <h1 className="page-title" style={{ fontSize: '2rem' }}>Produtos</h1>
      <div className="catalog">
        <aside className={`filters${open ? ' open' : ''}`} aria-label="Filtros">
          <h3>Filtros</h3>
          <div className="filter-group">
            <label htmlFor="f-q">Buscar</label>
            <input id="f-q" className="input" type="search" placeholder="Nome ou descrição" value={filters.q} onChange={(e) => setFilter('q', e.target.value)} />
          </div>
          <div className="filter-group">
            <span className="lbl">Categoria</span>
            <div className="chip-list">
              <button type="button" className={`chip${!filters.category ? ' on' : ''}`} onClick={() => setFilter('category', '')}>Todas</button>
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" className={`chip${filters.category === c.id ? ' on' : ''}`} aria-pressed={filters.category === c.id} onClick={() => setFilter('category', c.id)}>{c.label}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <span className="lbl">Faixa de preço (R$)</span>
            <div className="price-inputs">
              <input className="input" type="number" min="0" placeholder="Mín." aria-label="Preço mínimo" value={filters.min} onChange={(e) => setFilter('min', e.target.value)} />
              <input className="input" type="number" min="0" placeholder="Máx." aria-label="Preço máximo" value={filters.max} onChange={(e) => setFilter('max', e.target.value)} />
            </div>
          </div>
          {hasFilters && <button type="button" className="btn btn-outline btn-block btn-sm" onClick={reset}>Limpar filtros</button>}
        </aside>

        <section aria-live="polite">
          <div className="toolbar">
            <button type="button" className="btn btn-outline btn-sm filters-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              <SlidersHorizontal size={16} />Filtros
            </button>
            <span className="muted">{results.length} {results.length === 1 ? 'produto encontrado' : 'produtos encontrados'}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
              <label htmlFor="f-sort" className="muted" style={{ fontSize: '.88rem' }}>Ordenar por</label>
              <select id="f-sort" className="input" style={{ width: 'auto' }} value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)}>
                {SORT_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="empty">
              <SearchX size={36} />
              <h3>Nenhum produto encontrado</h3>
              <p className="muted">Tente outro termo ou ajuste a categoria e a faixa de preço.</p>
              <button type="button" className="btn btn-primary" onClick={reset}>Limpar filtros</button>
            </div>
          ) : <ProductGrid products={results} />}
        </section>
      </div>
    </div>
  );
}
