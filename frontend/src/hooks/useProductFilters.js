import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { filterProducts } from '../utils/productFilters';

const PARAM = { q: 'q', category: 'categoria', min: 'min', max: 'max', sort: 'ordem' };

// Os filtros vivem na URL: links compartilháveis, botão "voltar" funciona e a busca do cabeçalho reaproveita o mesmo estado.
export function useProductFilters(products) {
  const [params, setParams] = useSearchParams();

  const filters = {
    q: params.get(PARAM.q) || '',
    category: params.get(PARAM.category) || '',
    min: params.get(PARAM.min) || '',
    max: params.get(PARAM.max) || '',
    sort: params.get(PARAM.sort) || 'popularidade',
  };

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === '' || value == null) next.delete(PARAM[key]);
    else next.set(PARAM[key], value);
    setParams(next, { replace: true });
  };

  const reset = () => setParams({}, { replace: true });
  const hasFilters = Boolean(filters.q || filters.category || filters.min || filters.max);
  const results = useMemo(() => filterProducts(products, filters), [products, filters.q, filters.category, filters.min, filters.max, filters.sort]); // eslint-disable-line react-hooks/exhaustive-deps

  return { filters, setFilter, reset, hasFilters, results };
}
