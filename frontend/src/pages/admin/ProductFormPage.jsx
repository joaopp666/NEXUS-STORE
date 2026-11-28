import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { productService, validateProduct } from '../../services/productService';
import Field from '../../components/common/Field';
import ProductImage from '../../components/products/ProductImage';
import Spinner from '../../components/common/Spinner';
import { CATEGORIES } from '../../data/seed';

const EMPTY = { name: '', shortDescription: '', description: '', category: '', price: '', oldPrice: '', stock: '', image: '', popularity: 50, featured: false, active: true };

export default function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { products, loading, refresh } = useProducts();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!editing || loading) return;
    const found = products.find((p) => p.id === id);
    if (!found) { setNotFound(true); return; }
    setValues({ ...EMPTY, ...found, oldPrice: found.oldPrice ?? '', image: found.image ?? '' });
  }, [editing, id, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Spinner />;
  if (notFound) return <div className="empty"><h2>Produto não encontrado</h2><Link to="/admin/produtos" className="btn btn-primary">Voltar aos produtos</Link></div>;

  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validateProduct(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (editing) await productService.update(id, values); else await productService.create(values);
      await refresh();
      toast.success(editing ? 'Produto atualizado.' : 'Produto cadastrado.');
      navigate('/admin/produtos');
    } catch (err) {
      setErrors(err.fields || {});
      toast.error(err.message);
      setSaving(false);
    }
  };

  return (
    <>
      <Link to="/admin/produtos" className="breadcrumb"><ChevronLeft size={14} />Produtos</Link>
      <h1 className="admin-title">{editing ? 'Editar produto' : 'Novo produto'}</h1>
      <form className="admin-grid form-grid" onSubmit={submit} noValidate>
        <section className="panel">
          <Field label="Nome" name="name" value={values.name} onChange={change} error={errors.name} />
          <Field label="Descrição resumida" name="shortDescription" value={values.shortDescription} onChange={change} error={errors.shortDescription} />
          <div className="field">
            <label htmlFor="description">Descrição completa</label>
            <textarea id="description" name="description" rows={6} className="input" value={values.description} onChange={change} aria-invalid={errors.description ? 'true' : 'false'} />
            {errors.description && <span className="field-error" role="alert">{errors.description}</span>}
          </div>
          <div className="field">
            <label htmlFor="category">Categoria</label>
            <select id="category" name="category" className="input" value={values.category} onChange={change} aria-invalid={errors.category ? 'true' : 'false'}>
              <option value="">Selecione</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            {errors.category && <span className="field-error" role="alert">{errors.category}</span>}
          </div>
        </section>

        <section className="panel">
          <div className="form-row">
            <Field label="Preço (R$)" name="price" type="number" step="0.01" min="0" value={values.price} onChange={change} error={errors.price} />
            <Field label="Preço anterior (opcional)" name="oldPrice" type="number" step="0.01" min="0" value={values.oldPrice} onChange={change} error={errors.oldPrice} hint="Preencha para exibir como oferta." />
          </div>
          <Field label="Quantidade em estoque" name="stock" type="number" step="1" min="0" value={values.stock} onChange={change} error={errors.stock} />
          <Field label="URL da imagem (opcional)" name="image" type="url" placeholder="https://..." value={values.image} onChange={change} error={errors.image} hint="Sem imagem, a loja exibe o ícone da categoria." />
          <div style={{ maxWidth: 160, marginBottom: '1rem' }}><ProductImage product={{ ...values, name: values.name || 'Pré-visualização' }} size={40} /></div>
          <label className="check"><input type="checkbox" name="featured" checked={values.featured} onChange={change} /> Exibir em destaque na página inicial</label>
          <label className="check" style={{ marginTop: '.5rem' }}><input type="checkbox" name="active" checked={values.active} onChange={change} /> Produto ativo (visível na loja)</label>
          <div className="actions-row">
            <button type="submit" className="btn btn-blue" disabled={saving}>{saving ? <><Loader2 size={16} className="spin" />Salvando...</> : editing ? 'Salvar alterações' : 'Cadastrar produto'}</button>
            <Link to="/admin/produtos" className="btn btn-outline">Cancelar</Link>
          </div>
        </section>
      </form>
    </>
  );
}
