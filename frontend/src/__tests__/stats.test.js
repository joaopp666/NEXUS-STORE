import { describe, it, expect } from 'vitest';
import { totalRevenue, salesByDay, topProducts, recentOrders, customerSummary, isRevenueOrder } from '../utils/stats';

const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h).toISOString();
const order = (id, userId, createdAt, status, total, items) => ({ id, userId, createdAt, status, total, items });
const item = (productId, quantity, unitPrice) => ({ productId, name: productId.toUpperCase(), quantity, unitPrice });

const orders = [
  order('A', 'u1', at(2026, 6, 14), 'delivered', 300, [item('p1', 2, 100), item('p2', 1, 100)]),
  order('B', 'u1', at(2026, 6, 14, 15), 'payment_approved', 100, [item('p1', 1, 100)]),
  order('C', 'u2', at(2026, 6, 10), 'cancelled', 999, [item('p3', 9, 111)]),
  order('D', 'u2', at(2026, 6, 15), 'awaiting_payment', 500, [item('p3', 5, 100)]),
  order('E', 'u2', at(2026, 5, 1), 'shipped', 80, [item('p2', 1, 80)]),
];
const NOW = new Date(2026, 5, 15, 12);

describe('Indicadores do dashboard', () => {
  it('faturamento ignora cancelados e aguardando pagamento', () => {
    expect(isRevenueOrder(orders[2])).toBe(false);
    expect(isRevenueOrder(orders[3])).toBe(false);
    expect(totalRevenue(orders)).toBe(480);
  });
  it('vendas por dia: janela fixa, dias vazios com zero e agrupamento correto', () => {
    const s = salesByDay(orders, 7, NOW);
    expect(s).toHaveLength(7);
    expect(s[6].label).toBe('15/06');
    expect(s[5]).toMatchObject({ label: '14/06', total: 400, orders: 2 });
    expect(s[0].total).toBe(0);
    expect(s.reduce((sum, d) => sum + d.total, 0)).toBe(400); // E (01/05) fica fora da janela
  });
  it('mais vendidos: soma quantidades, ignora cancelados/aguardando e respeita o limite', () => {
    const top = topProducts(orders, 2);
    expect(top).toHaveLength(2);
    expect(top[0]).toMatchObject({ productId: 'p1', quantity: 3, revenue: 300 });
    expect(top[1]).toMatchObject({ productId: 'p2', quantity: 2 });
    expect(topProducts(orders, 10).some((t) => t.productId === 'p3')).toBe(false);
  });
  it('pedidos recentes em ordem decrescente de data', () => {
    expect(recentOrders(orders, 3).map((o) => o.id)).toEqual(['D', 'B', 'A']);
  });
  it('resumo por cliente', () => {
    const s = customerSummary(orders, 'u2');
    expect(s.count).toBe(3);
    expect(s.spent).toBe(80);
    expect(s.orders[0].id).toBe('D');
  });
  it('lista vazia não quebra', () => {
    expect(totalRevenue([])).toBe(0);
    expect(topProducts([], 5)).toEqual([]);
    expect(salesByDay([], 3, NOW).every((d) => d.total === 0)).toBe(true);
  });
});
