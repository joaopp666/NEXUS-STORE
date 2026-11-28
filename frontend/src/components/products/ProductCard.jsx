import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import ProductImage from './ProductImage';
import { formatCurrency } from '../../utils/format';
import { isAvailable } from '../../utils/product';
import { CATEGORIES } from '../../data/seed';
import { useAddToCart } from '../../hooks/useAddToCart';

export default function ProductCard({ product }) {
  const addToCart = useAddToCart();
  const available = isAvailable(product);
  const category = CATEGORIES.find((c) => c.id === product.category)?.label;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return (
    <article className="product-card">
      <Link to={`/produtos/${product.id}`} className="media" aria-label={`Ver ${product.name}`}>
        <ProductImage product={product} />
        {!available && <span className="tag tag-out">Sem estoque</span>}
        {available && discount > 0 && <span className="tag tag-sale">-{discount}%</span>}
      </Link>
      <div className="body">
        <span className="cat">{category}</span>
        <h3><Link to={`/produtos/${product.id}`}>{product.name}</Link></h3>
        <p className="short">{product.shortDescription}</p>
        <div className="price-row">
          <span className="price">{formatCurrency(product.price)}</span>
          {product.oldPrice && <span className="price-old">{formatCurrency(product.oldPrice)}</span>}
        </div>
        <button type="button" className="btn btn-blue btn-block" disabled={!available} onClick={() => addToCart(product)}>
          <ShoppingCart size={16} />{available ? 'Adicionar ao carrinho' : 'Indisponível'}
        </button>
      </div>
    </article>
  );
}
