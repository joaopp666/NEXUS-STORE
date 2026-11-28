import { describe, it, expect, beforeEach } from 'vitest';
import { cartService } from '../services/cartService';
import { calculateTotals, resolveCoupon } from '../utils/pricing';
import { resetData, loginCustomer, newCustomer, catchError } from './helpers';

let user;
beforeEach(async () => { resetData(); user = await loginCustomer(); });

describe('Carrinho — adicionar, alterar e remover (RN05)', () => {
  it('adiciona um produto', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    expect(await cartService.getCart(user.id)).toEqual([{ productId: 'p-002', quantity: 1 }]);
  });
  it('soma a quantidade ao adicionar o mesmo produto de novo', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    await cartService.addItem(user.id, 'p-002', 2);
    expect((await cartService.getCart(user.id))[0].quantity).toBe(3);
  });
  it('altera a quantidade', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    await cartService.setQuantity(user.id, 'p-002', 5);
    expect((await cartService.getCart(user.id))[0].quantity).toBe(5);
  });
  it('remove um produto e mantém os demais', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    await cartService.addItem(user.id, 'p-011', 2);
    await cartService.removeItem(user.id, 'p-002');
    expect(await cartService.getCart(user.id)).toEqual([{ productId: 'p-011', quantity: 2 }]);
  });
  it('rejeita quantidades inválidas', async () => {
    for (const q of [0, -1, 1.5, NaN]) {
      expect((await catchError(() => cartService.addItem(user.id, 'p-002', q))).message).toBe('Quantidade inválida.');
    }
    await cartService.addItem(user.id, 'p-002', 1);
    expect((await catchError(() => cartService.setQuantity(user.id, 'p-002', 0))).message).toBe('Quantidade inválida.');
  });
  it('mantém um carrinho separado por usuário', async () => {
    await cartService.addItem(user.id, 'p-002', 1);
    const other = await newCustomer();
    expect(await cartService.getCart(other.id)).toEqual([]);
    expect(await cartService.getCart(user.id)).toHaveLength(1);
  });
  it('persiste o carrinho entre leituras (como após atualizar a página)', async () => {
    await cartService.addItem(user.id, 'p-002', 2);
    expect(JSON.parse(localStorage.getItem('nexus:carts'))[user.id]).toEqual([{ productId: 'p-002', quantity: 2 }]);
  });
});

describe('Carrinho — validação de estoque (RN03, RN10)', () => {
  it('não permite adicionar produto sem estoque', async () => {
    expect((await catchError(() => cartService.addItem(user.id, 'p-009', 1))).message).toBe('Produto indisponível no momento.');
  });
  it('não permite quantidade acima do estoque', async () => {
    expect((await catchError(() => cartService.addItem(user.id, 'p-016', 4))).message).toBe('Estoque insuficiente. Disponível: 3 un.');
  });
  it('considera o que já está no carrinho ao validar o estoque', async () => {
    await cartService.addItem(user.id, 'p-016', 2);
    expect((await catchError(() => cartService.addItem(user.id, 'p-016', 2))).message).toContain('Estoque insuficiente');
    expect((await cartService.getCart(user.id))[0].quantity).toBe(2);
  });
  it('permite exatamente o estoque disponível', async () => {
    await cartService.addItem(user.id, 'p-016', 3);
    expect((await cartService.getCart(user.id))[0].quantity).toBe(3);
  });
  it('rejeita produto inexistente', async () => {
    expect((await catchError(() => cartService.addItem(user.id, 'p-999', 1))).message).toBe('Produto não encontrado.');
  });
  it('alterar quantidade também respeita o estoque', async () => {
    await cartService.addItem(user.id, 'p-016', 1);
    expect((await catchError(() => cartService.setQuantity(user.id, 'p-016', 9))).message).toContain('Estoque insuficiente');
  });
});

describe('Cálculo de subtotal, desconto e total (RN06)', () => {
  it('sem cupom, total = subtotal', () => {
    expect(calculateTotals(1299, null)).toEqual({ subtotal: 1299, discount: 0, total: 1299 });
  });
  it('cupom percentual', () => {
    expect(calculateTotals(1000, { type: 'percent', value: 10 })).toEqual({ subtotal: 1000, discount: 100, total: 900 });
  });
  it('cupom de valor fixo', () => {
    expect(calculateTotals(400, { type: 'fixed', value: 50 })).toEqual({ subtotal: 400, discount: 50, total: 350 });
  });
  it('o desconto nunca passa do subtotal', () => {
    expect(calculateTotals(30, { type: 'fixed', value: 50 }).total).toBe(0);
  });
  it('arredonda para centavos', () => {
    const t = calculateTotals(59.9 * 3, { type: 'percent', value: 10 });
    expect(t.discount).toBe(17.97);
    expect(t.total).toBe(161.73);
  });
  it('subtotal de várias linhas (preço × quantidade)', () => {
    const subtotal = 2 * 1299 + 3 * 59.9;
    expect(calculateTotals(subtotal, null).subtotal).toBe(2777.7);
  });
});

describe('Cupons', () => {
  let coupons;
  beforeEach(async () => { coupons = await cartService.listCoupons(); });

  it('aceita cupom válido sem diferenciar maiúsculas', () => {
    expect(resolveCoupon('nexus10', 100, coupons).coupon.code).toBe('NEXUS10');
  });
  it('rejeita cupom inexistente', () => {
    expect(resolveCoupon('FALSO', 100, coupons).error).toBe('Cupom inexistente ou inválido.');
  });
  it('respeita o valor mínimo da compra', () => {
    expect(resolveCoupon('TECH15', 999, coupons).error).toContain('a partir de');
    expect(resolveCoupon('TECH15', 1000, coupons).coupon.code).toBe('TECH15');
    expect(resolveCoupon('BEMVINDO50', 299, coupons).coupon).toBeNull();
  });
  it('sem código, não há erro nem cupom', () => {
    expect(resolveCoupon('', 100, coupons)).toEqual({ coupon: null, error: null });
  });
  it('guarda o cupom aplicado por usuário', async () => {
    await cartService.setCoupon(user.id, 'NEXUS10');
    expect(await cartService.getCoupon(user.id)).toBe('NEXUS10');
    const other = await newCustomer();
    expect(await cartService.getCoupon(other.id)).toBeNull();
  });
});
