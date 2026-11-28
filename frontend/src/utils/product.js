export const isAvailable = (product) => Boolean(product) && product.active !== false && product.stock > 0;

export function availabilityLabel(product) {
  if (!isAvailable(product)) return { text: 'Sem estoque', cls: 'stock-out' };
  if (product.stock <= 5) return { text: `Últimas ${product.stock} unidades`, cls: 'stock-low' };
  return { text: 'Em estoque', cls: 'stock-ok' };
}
