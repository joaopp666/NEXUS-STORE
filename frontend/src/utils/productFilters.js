import { normalizeText } from './format';

export const SORT_OPTIONS = [
  { id: 'popularidade', label: 'Mais populares' },
  { id: 'menor-preco', label: 'Menor preço' },
  { id: 'maior-preco', label: 'Maior preço' },
];

// Função pura: todos os filtros funcionam em conjunto (busca + categoria + faixa de preço) e depois ordena.
export function filterProducts(products, { q = '', category = '', min = '', max = '', sort = 'popularidade' } = {}) {
  const term = normalizeText(q);
  const minV = min === '' ? null : Number(min);
  const maxV = max === '' ? null : Number(max);

  const result = products.filter((p) => {
    if (p.active === false) return false;
    if (category && p.category !== category) return false;
    if (minV !== null && !Number.isNaN(minV) && p.price < minV) return false;
    if (maxV !== null && !Number.isNaN(maxV) && p.price > maxV) return false;
    if (term && !normalizeText(`${p.name} ${p.shortDescription} ${p.description}`).includes(term)) return false;
    return true;
  });

  const sorters = {
    'menor-preco': (a, b) => a.price - b.price,
    'maior-preco': (a, b) => b.price - a.price,
    popularidade: (a, b) => b.popularity - a.popularity,
  };
  return [...result].sort(sorters[sort] || sorters.popularidade);
}
