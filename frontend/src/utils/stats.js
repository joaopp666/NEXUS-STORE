// Indicadores do dashboard, calculados a partir dos pedidos existentes (funções puras e testáveis).
// Faturamento = pedidos com pagamento aprovado em diante. Não conta "Aguardando pagamento" nem "Cancelado".
export const isRevenueOrder = (o) => o.status !== 'cancelled' && o.status !== 'awaiting_payment';

export const totalRevenue = (orders) => orders.filter(isRevenueOrder).reduce((s, o) => s + o.total, 0);

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Vendas por dia dos últimos `days` dias (dias sem venda aparecem com 0).
export function salesByDay(orders, days = 30, now = new Date()) {
  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    buckets.push({ key: dayKey(d), label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, total: 0, orders: 0 });
  }
  orders.filter(isRevenueOrder).forEach((o) => {
    const b = buckets.find((x) => x.key === dayKey(new Date(o.createdAt)));
    if (b) { b.total += o.total; b.orders += 1; }
  });
  return buckets.map((b) => ({ ...b, total: Math.round(b.total * 100) / 100 }));
}

// Produtos mais vendidos (usa o snapshot do pedido, então inclui produtos já excluídos).
export function topProducts(orders, limit = 5) {
  const map = new Map();
  orders.filter(isRevenueOrder).forEach((o) => o.items.forEach((i) => {
    const cur = map.get(i.productId) || { productId: i.productId, name: i.name, quantity: 0, revenue: 0 };
    cur.quantity += i.quantity;
    cur.revenue += i.unitPrice * i.quantity;
    map.set(i.productId, cur);
  }));
  return [...map.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, limit);
}

export const recentOrders = (orders, limit = 6) => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);

export function customerSummary(orders, userId) {
  const mine = orders.filter((o) => o.userId === userId);
  return { count: mine.length, spent: totalRevenue(mine), orders: mine.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
}
