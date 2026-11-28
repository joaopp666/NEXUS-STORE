import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { productService } from '../../services/productService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ProductImage from '../../components/products/ProductImage';
import Spinner from '../../components/common/Spinner';
import { CATEGORIES } from '../../data/seed';
import { formatCurrency, normalizeText } from '../../utils/format';

export default function AdminProductsPage() {
  const { products, loading, refresh } = useProducts();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const list = useMemo(() => products.filter((p) =>
    (!category || p.category === category) && (!q || normalizeText(`${p.name} ${p.id}`).includes(normalizeText(q)))), [products, q, category]);

  if (loading) return <Spinner />;

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await productService.remove(toDelete.id);
      await refresh();
      toast.success(`"${toDelete.name}" foi excluído. Pedidos antigos continuam intactos.`);
      setToDelete(null);
    } catch (err) { toast.error(err.message); } finally { setDeleting(false); }
  };

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Produtos</h1>
        <Link to="/admin/produtos/novo" className="btn btn-blue"><Plus size={16} />Novo produto</Link>
      </div>
      <div className="admin-filters">
        <div className="search-box"><Search size={16} /><input className="input" placeholder="Buscar por nome ou código" aria-label="Buscar produtos" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" style={{ width: 'auto' }} aria-label="Filtrar por categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas as categorias</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <span className="muted">{list.length} {list.length === 1 ? 'produto' : 'produtos'}</span>
      </div>

      <div className="panel table-wrap" style={{ padding: 0 }}>
        <table className="table">
          <thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: '2rem' }}>Nenhum produto encontrado.</td></tr>}
            {list.map((p) => (
              <tr key={p.id}>
                <td><div className="cell-product"><div className="thumb-sm"><ProductImage product={p} size={22} /></div><div><strong>{p.name}</strong><span className="muted">{p.id}</span></div></div></td>
                <td>{CATEGORIES.find((c) => c.id === p.category)?.label}</td>
                <td>{formatCurrency(p.price)}</td>
                <td><span className={p.stock === 0 ? 'stock-out' : p.stock <= 5 ? 'stock-low' : ''}>{p.stock}</span></td>
                <td>{p.active === false ? <span className="status-badge">Inativo</span> : p.stock === 0 ? <span className="status-badge st-cancelled">Sem estoque</span> : <span className="status-badge st-delivered">Ativo</span>}</td>
                <td className="row-actions">
                  <Link to={`/admin/produtos/${p.id}/editar`} className="icon-btn" aria-label={`Editar ${p.name}`}><Pencil size={16} /></Link>
                  <button type="button" className="icon-btn" aria-label={`Excluir ${p.name}`} onClick={() => setToDelete(p)}><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toDelete && (
        <ConfirmDialog danger title="Excluir produto?" confirmLabel="Excluir" loading={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)}
          message={`"${toDelete.name}" será removido do catálogo. Pedidos já realizados continuam guardando os dados do momento da compra.`} />
      )}
    </>
  );
}
