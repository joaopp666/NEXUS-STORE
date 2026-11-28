import { describe, it, expect, beforeEach } from 'vitest';
import { cartService } from '../services/cartService';
import { orderService } from '../services/orderService';
import { initData } from '../services/bootstrap';
import { resetData, loginCustomer, loginAdmin, newCustomer, catchError, stockOf, readProducts, ADDRESS } from './helpers';

let user;
beforeEach(async () => { resetData(); user = await loginCustomer(); });

const buy = (method = 'credit_card', u = user) => orderService.create(u, { address: ADDRESS, paymentMethod: method });

describe('Finalização de compra e registro do pedido (RN04, RN08, RN14)', () => {
  it('registra o pedido com id único, status inicial e histórico', async () => {
    await cartService.addItem(user.id, 'p-002', 2);
    const order = await buy('credit_card');
    expect(order.id).toMatch(/^NX-\d+$/);
    expect(order.status).toBe('payment_approved');
    expect(order.history).toHaveLength(1);
    expect(order.userId).toBe(user.id);
    expect(order.items[0]).toEqual({ productId: 'p-002', name: 'Nexus Phone Lite 64 GB', category: 'smartphones', image: null, unitPrice: 1299, quantity: 2 });
    expect(order.subtotal).toBe(2598);
    expect(order.total).toBe(2598);
  });

  it('gera identificadores diferentes a cada pedido', async () => {
    await cartService.addItem(user.id, 'p-011', 1);
    const a = await buy();
    await cartService.addItem(user.id, 'p-011', 1);
    const b = await buy();
    expect(a.id).not.toBe(b.id);
  });

  it('PIX e boleto ficam aguardando pagamento; cartão é aprovado', async () => {
    for (const [method, status] of [['pix', 'awaiting_payment'], ['boleto', 'awaiting_payment'], ['credit_card', 'payment_approved']]) {
      await cartService.addItem(user.id, 'p-011', 1);
      expect((await buy(method)).status).toBe(status);
    }
  });

  it('baixa o estoque, esvazia o carrinho e limpa o cupom', async () => {
    await cartService.addItem(user.id, 'p-002', 3);
    await cartService.setCoupon(user.id, 'NEXUS10');
    const before = stockOf('p-002');
    const order = await buy();
    expect(stockOf('p-002')).toBe(before - 3);
    expect(await cartService.getCart(user.id)).toEqual([]);
    expect(await cartService.getCoupon(user.id)).toBeNull();
    expect(order.couponCode).toBe('NEXUS10');
    expect(order.discount).toBeCloseTo(order.subtotal * 0.1, 2);
    expect(order.total).toBeCloseTo(order.subtotal * 0.9, 2);
  });

  it('o estoque nunca fica negativo (compra exata zera)', async () => {
    await cartService.addItem(user.id, 'p-016', 3);
    await buy();
    expect(stockOf('p-016')).toBe(0);
    expect(readProducts().every((p) => p.stock >= 0)).toBe(true);
  });

  it('revalida o estoque na finalização e não altera nada se falhar', async () => {
    await cartService.addItem(user.id, 'p-016', 3);
    const ordersBefore = (await orderService.listByUser(user.id)).length;
    localStorage.setItem('nexus:products', JSON.stringify(readProducts().map((p) => (p.id === 'p-016' ? { ...p, stock: 1 } : p))));
    const err = await catchError(() => buy());
    expect(err.message).toContain('estoque insuficiente');
    expect(stockOf('p-016')).toBe(1);
    expect(await cartService.getCart(user.id)).toHaveLength(1);
    expect(await orderService.listByUser(user.id)).toHaveLength(ordersBefore); // nenhum pedido novo foi gravado
  });

  it('bloqueia produto que ficou indisponível depois de entrar no carrinho (RN10)', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    localStorage.setItem('nexus:products', JSON.stringify(readProducts().map((p) => (p.id === 'p-002' ? { ...p, active: false } : p))));
    expect((await catchError(() => buy())).message).toContain('não está mais disponível');
  });

  it('rejeita carrinho vazio, endereço inválido e pagamento ausente', async () => {
    expect((await catchError(() => buy())).message).toBe('Seu carrinho está vazio.');
    await cartService.addItem(user.id, 'p-011', 1);
    const bad = await catchError(() => orderService.create(user, { address: { ...ADDRESS, zip: '12', street: '' }, paymentMethod: 'pix' }));
    expect(bad.message).toBe('Endereço de entrega inválido.');
    expect(Object.keys(bad.fields).sort()).toEqual(['street', 'zip']);
    expect((await catchError(() => orderService.create(user, { address: ADDRESS, paymentMethod: '' }))).message).toBe('Selecione uma forma de pagamento.');
    expect((await catchError(() => orderService.create(user, { address: ADDRESS, paymentMethod: 'bitcoin' }))).message).toBe('Selecione uma forma de pagamento.');
  });

  it('revalida o cupom no momento da compra', async () => {
    await cartService.addItem(user.id, 'p-011', 1); // R$ 59,90
    await cartService.setCoupon(user.id, 'TECH15'); // exige R$ 1.000
    expect((await catchError(() => buy())).message).toContain('Remova o cupom');
  });

  it('administrador não pode comprar', async () => {
    const admin = await loginAdmin();
    expect((await catchError(() => buy('pix', admin))).message).toContain('Apenas clientes');
  });

  it('nunca guarda dados de cartão no pedido', async () => {
    await cartService.addItem(user.id, 'p-011', 1);
    const order = await buy();
    expect(JSON.stringify(order)).not.toMatch(/4111|cvv|cardNumber/i);
  });
});

describe('Histórico de pedidos (RN09) e acesso apenas aos próprios pedidos', () => {
  it('os pedidos permanecem após "recarregar" (initData não apaga nada)', async () => {
    await cartService.addItem(user.id, 'p-011', 1);
    const order = await buy();
    expect(initData()).toBe(false);
    expect((await orderService.getById(order.id, user)).id).toBe(order.id);
  });

  it('lista os pedidos do cliente, do mais novo para o mais antigo', async () => {
    await cartService.addItem(user.id, 'p-011', 1);
    const order = await buy();
    const list = await orderService.listByUser(user.id);
    expect(list[0].id).toBe(order.id);
    list.forEach((o) => expect(o.userId).toBe(user.id));
    for (let i = 1; i < list.length; i += 1) expect(list[i].createdAt <= list[i - 1].createdAt).toBe(true);
  });

  it('cliente só vê os próprios pedidos', async () => {
    const other = await newCustomer();
    expect(await orderService.listByUser(other.id)).toEqual([]);
    const err = await catchError(() => orderService.getById('NX-9001', other)); // pedido de outra cliente
    expect(err.message).toBe('Você não tem permissão para ver este pedido.');
  });

  it('administrador consegue consultar qualquer pedido', async () => {
    const admin = await loginAdmin();
    expect((await orderService.getById('NX-9001', admin)).id).toBe('NX-9001');
  });

  it('pedido inexistente', async () => {
    expect((await catchError(() => orderService.getById('NX-0', user))).message).toBe('Pedido não encontrado.');
  });
});

describe('Status do pedido e cancelamento (RN12)', () => {
  let admin;
  beforeEach(async () => { admin = await loginAdmin(); });

  it('só administrador lista todos e altera status', async () => {
    expect((await catchError(() => orderService.listAll(user))).message).toContain('restrito');
    expect((await catchError(() => orderService.updateStatus(user, 'NX-9012', 'payment_approved'))).message).toContain('restrito');
    expect((await orderService.listAll(admin)).length).toBeGreaterThanOrEqual(12);
  });

  it('percorre o fluxo válido e registra o histórico', async () => {
    let o = await orderService.updateStatus(admin, 'NX-9012', 'payment_approved');
    o = await orderService.updateStatus(admin, 'NX-9012', 'preparing');
    o = await orderService.updateStatus(admin, 'NX-9012', 'shipped');
    o = await orderService.updateStatus(admin, 'NX-9012', 'delivered');
    expect(o.status).toBe('delivered');
    expect(o.history.map((h) => h.status)).toEqual(['awaiting_payment', 'payment_approved', 'preparing', 'shipped', 'delivered']);
  });

  it('rejeita transições incompatíveis com o fluxo', async () => {
    expect((await catchError(() => orderService.updateStatus(admin, 'NX-9012', 'delivered'))).message).toContain('Transição não permitida');
    expect((await catchError(() => orderService.updateStatus(admin, 'NX-9012', 'shipped'))).message).toContain('Transição não permitida');
    expect((await catchError(() => orderService.updateStatus(admin, 'NX-9001', 'preparing'))).message).toContain('Transição não permitida'); // entregue é final
  });

  it('não cancela pedido já enviado ou entregue', async () => {
    expect((await catchError(() => orderService.updateStatus(admin, 'NX-9007', 'cancelled'))).message).toContain('Transição não permitida'); // enviado
    expect((await catchError(() => orderService.updateStatus(admin, 'NX-9001', 'cancelled'))).message).toContain('Transição não permitida'); // entregue
  });

  it('cancelar um pedido real devolve o estoque uma única vez', async () => {
    await cartService.addItem(user.id, 'p-002', 4);
    const before = stockOf('p-002');
    const order = await buy('pix');
    expect(stockOf('p-002')).toBe(before - 4);
    const cancelled = await orderService.updateStatus(admin, order.id, 'cancelled');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.stockDeducted).toBe(false);
    expect(stockOf('p-002')).toBe(before);
    expect((await catchError(() => orderService.updateStatus(admin, order.id, 'cancelled'))).message).toContain('Transição não permitida');
    expect(stockOf('p-002')).toBe(before);
  });

  it('cancelar um pedido de exemplo (que nunca baixou estoque) não aumenta o estoque', async () => {
    const before = stockOf('p-002');
    await orderService.updateStatus(admin, 'NX-9012', 'cancelled');
    expect(stockOf('p-002')).toBe(before);
  });
});
