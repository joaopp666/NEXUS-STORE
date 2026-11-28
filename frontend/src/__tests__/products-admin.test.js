import { describe, it, expect, beforeEach } from 'vitest';
import { productService, validateProduct } from '../services/productService';
import { cartService } from '../services/cartService';
import { orderService } from '../services/orderService';
import { resetData, loginAdmin, loginCustomer, catchError, ADDRESS } from './helpers';

const base = { name: 'Headset Teste', shortDescription: 'Curto', description: 'Descrição longa', category: 'audio', price: '199.9', stock: '7', image: '' };

beforeEach(async () => { resetData(); await loginAdmin(); });

describe('CRUD de produtos (administrador)', () => {
  it('cadastra um produto convertendo preço e estoque para número', async () => {
    const p = await productService.create(base);
    expect(p.price).toBe(199.9);
    expect(p.stock).toBe(7);
    expect(p.image).toBeNull();
    expect(p.active).toBe(true);
    expect((await productService.getById(p.id)).name).toBe('Headset Teste');
    expect((await productService.list()).length).toBe(18);
  });

  it('edita preço, estoque, categoria, descrição e imagem', async () => {
    const p = await productService.create(base);
    const u = await productService.update(p.id, { price: '150', stock: '0', category: 'acessorios', description: 'Nova', image: 'https://exemplo.com/a.jpg' });
    expect(u).toMatchObject({ price: 150, stock: 0, category: 'acessorios', description: 'Nova', image: 'https://exemplo.com/a.jpg' });
    expect((await productService.getById(p.id)).stock).toBe(0);
  });

  it('exclui um produto', async () => {
    const p = await productService.create(base);
    await productService.remove(p.id);
    expect(await productService.getById(p.id)).toBeNull();
  });

  it('valida os campos obrigatórios e regras de negócio', () => {
    const errors = validateProduct({ name: '', shortDescription: '', description: '', category: '', price: 0, stock: -1 });
    expect(Object.keys(errors).sort()).toEqual(['category', 'description', 'name', 'price', 'shortDescription', 'stock']);
    expect(validateProduct({ ...base, stock: '1.5' }).stock).toBeTruthy();
    expect(validateProduct({ ...base, price: '100', oldPrice: '90' }).oldPrice).toBeTruthy();
    expect(validateProduct({ ...base, image: 'javascript:alert(1)' }).image).toBeTruthy();
    expect(validateProduct({ ...base, image: 'https://ok.com/x.png' }).image).toBeUndefined();
    expect(Object.keys(validateProduct(base))).toHaveLength(0);
  });

  it('não grava produto inválido', async () => {
    const err = await catchError(() => productService.create({ ...base, name: '' }));
    expect(err.fields.name).toBeTruthy();
    expect((await productService.list()).length).toBe(17);
    expect((await catchError(() => productService.update('p-001', { stock: '-3' }))).fields.stock).toBeTruthy();
    expect((await productService.getById('p-001')).stock).toBe(24);
  });

  it('atualizar produto inexistente falha', async () => {
    expect((await catchError(() => productService.update('p-xxx', { price: 10 }))).message).toBe('Produto não encontrado.');
  });
});

describe('Permissões', () => {
  it('cliente não pode cadastrar, editar nem excluir produtos', async () => {
    await loginCustomer();
    expect((await catchError(() => productService.create(base))).message).toContain('administradores');
    expect((await catchError(() => productService.update('p-001', { price: 1 }))).message).toContain('administradores');
    expect((await catchError(() => productService.remove('p-001'))).message).toContain('administradores');
    expect((await productService.list()).length).toBe(17);
  });

  it('visitante (sem sessão) também é bloqueado', async () => {
    localStorage.removeItem('nexus:session');
    expect((await catchError(() => productService.remove('p-001'))).message).toContain('administradores');
  });
});

describe('Integridade histórica (RN11)', () => {
  it('excluir um produto não altera pedidos já registrados', async () => {
    const customer = await loginCustomer();
    await cartService.addItem(customer.id, 'p-011', 2);
    const order = await orderService.create(customer, { address: ADDRESS, paymentMethod: 'pix' });
    await loginAdmin();
    await productService.remove('p-011');
    await loginCustomer();
    const saved = await orderService.getById(order.id, customer);
    expect(saved.items[0].name).toBe('Cabo USB-C Trançado 2 m');
    expect(saved.items[0].unitPrice).toBe(59.9);
    expect(saved.total).toBe(119.8);
  });

  it('mudar o preço depois da compra não altera o pedido antigo', async () => {
    const customer = await loginCustomer();
    await cartService.addItem(customer.id, 'p-011', 1);
    const order = await orderService.create(customer, { address: ADDRESS, paymentMethod: 'pix' });
    await loginAdmin();
    await productService.update('p-011', { price: '999' });
    expect((await orderService.getById(order.id, customer)).items[0].unitPrice).toBe(59.9);
  });

  it('produto excluído não pode mais ser adicionado ao carrinho', async () => {
    await productService.remove('p-011');
    const customer = await loginCustomer();
    expect((await catchError(() => cartService.addItem(customer.id, 'p-011', 1))).message).toBe('Produto não encontrado.');
  });
});
