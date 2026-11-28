const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatCurrency = (value) => brl.format(Number(value) || 0);
export const formatDate = (iso) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

// Remove acentos e caixa para buscas tolerantes.
export const normalizeText = (text = '') =>
  String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
