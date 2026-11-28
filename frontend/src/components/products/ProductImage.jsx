import { Smartphone, Laptop, Mouse, Plug, Monitor, Headphones, Package } from 'lucide-react';

const ICONS = { smartphones: Smartphone, computadores: Laptop, perifericos: Mouse, acessorios: Plug, monitores: Monitor, audio: Headphones };
export const categoryIcon = (id) => ICONS[id] || Package;

// Sem URL de imagem, exibe um ícone da categoria (os dados fictícios não dependem de arquivos externos).
export default function ProductImage({ product, size = 64 }) {
  if (product.image) {
    return <img className="product-image" src={product.image} alt={product.name} loading="lazy" />;
  }
  const Icon = categoryIcon(product.category);
  return (
    <div className="product-image placeholder" role="img" aria-label={product.name}>
      <Icon size={size} strokeWidth={1.4} />
    </div>
  );
}
