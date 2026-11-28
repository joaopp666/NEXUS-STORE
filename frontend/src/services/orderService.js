// Futuro mapeamento: POST /orders, GET /orders (do usuário), GET /orders/{id}, PATCH /orders/{id}/status (admin)
// No backend, TODAS as validações abaixo (estoque, preço, permissão) devem ser refeitas e a operação deve ser transacional.
import { storage, delay } from './storage';
import { ServiceError } from './authService';
import { isAvailable } from '../utils/product';
import { resolveCoupon, calculateTotals } from '../utils/pricing';
import { validateAddress } from '../utils/validators';
import { PAYMENT_METHODS, initialStatusFor, canTransition, ORDER_STATUS } from '../utils/orderStatus';

const readOrders = () => storage.read('orders', []);

function assertAdmin(user) {
  if (!user || user.role !== 'admin') throw new ServiceError('Acesso restrito a administradores.');
}

export const orderService = {
  // user: usuário autenticado (vem do AuthContext). Cartão NUNCA chega até aqui: a UI valida e descarta os dados.
  async create(user, { address, paymentMethod }) {
    await delay(900);
    if (!user || user.role !== 'customer') throw new ServiceError('Apenas clientes autenticados podem finalizar compras.');

    const cart = storage.read('carts', {})[user.id] || [];
    if (cart.length === 0) throw new ServiceError('Seu carrinho está vazio.');

    const addrErrors = validateAddress(address);
    if (Object.keys(addrErrors).length) throw new ServiceError('Endereço de entrega inválido.', addrErrors);
    if (!PAYMENT_METHODS.includes(paymentMethod)) throw new ServiceError('Selecione uma forma de pagamento.');

    // 1) Revalida tudo ANTES de gravar qualquer coisa (RN03, RN10, RN14).
    const products = storage.read('products', []);
    const problems = [];
    const items = [];
    cart.forEach((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!Number.isInteger(line.quantity) || line.quantity < 1) { problems.push('Há um item com quantidade inválida.'); return; }
      if (!product || !isAvailable(product)) { problems.push(`"${product?.name || 'Produto'}" não está mais disponível.`); return; }
      if (line.quantity > product.stock) { problems.push(`"${product.name}": estoque insuficiente (disponível: ${product.stock}).`); return; }
      // Snapshot do produto no momento da compra (RN11): excluir o produto depois não altera o pedido.
      items.push({
        productId: product.id, name: product.name, category: product.category, image: product.image,
        unitPrice: product.price, quantity: line.quantity,
      });
    });
    if (problems.length) throw new ServiceError(problems.join(' '));

    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const couponCode = storage.read('cart-coupons', {})[user.id] || null;
    const { coupon, error } = resolveCoupon(couponCode, subtotal, storage.read('coupons', []));
    if (error) throw new ServiceError(`${error} Remova o cupom no carrinho para continuar.`);
    const totals = calculateTotals(subtotal, coupon);

    // 2) Monta o pedido.
    const seq = storage.read('meta:orderSeq', 10000) + 1;
    const now = new Date().toISOString();
    const status = initialStatusFor(paymentMethod);
    const order = {
      id: `NX-${seq}`,
      userId: user.id,
      customer: { name: user.name, email: user.email, cpf: user.cpf, phone: user.phone },
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode: coupon?.code || null,
      total: totals.total,
      address: { ...address },
      paymentMethod,
      status,
      history: [{ status, at: now }],
      stockDeducted: true, // vira false quando o pedido é cancelado e o estoque é devolvido (RN12)
      createdAt: now,
    };

    // 3) Grava com rollback: o estoque baixa na confirmação e nunca fica negativo (RN04).
    const nextProducts = products.map((p) => {
      const line = cart.find((c) => c.productId === p.id);
      return line ? { ...p, stock: Math.max(0, p.stock - line.quantity) } : p;
    });
    try {
      storage.write('products', nextProducts);
      storage.write('orders', [...readOrders(), order]);
      storage.write('meta:orderSeq', seq);
      storage.write('carts', { ...storage.read('carts', {}), [user.id]: [] });
      storage.write('cart-coupons', { ...storage.read('cart-coupons', {}), [user.id]: null });
    } catch (err) {
      storage.write('products', products);
      throw new ServiceError('Não foi possível registrar o pedido. Nenhuma cobrança foi feita; tente novamente.');
    }
    return order;
  },

  async listByUser(userId) {
    await delay(200);
    return readOrders().filter((o) => o.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  // Cliente só enxerga os próprios pedidos (a verificação real deve existir no backend).
  async getById(id, user) {
    const order = readOrders().find((o) => o.id === id);
    if (!order) throw new ServiceError('Pedido não encontrado.');
    if (user.role !== 'admin' && order.userId !== user.id) {
      throw new ServiceError('Você não tem permissão para ver este pedido.');
    }
    return order;
  },

  // ---- Administração (no backend: exigir perfil admin por token) ----
  async listAll(user) {
    assertAdmin(user);
    await delay(200);
    return readOrders().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  // Atualiza o status respeitando o fluxo (RN12). Cancelar devolve o estoque uma única vez.
  async updateStatus(user, id, nextStatus) {
    assertAdmin(user);
    await delay(400);
    const orders = readOrders();
    const order = orders.find((o) => o.id === id);
    if (!order) throw new ServiceError('Pedido não encontrado.');
    if (!canTransition(order.status, nextStatus)) {
      throw new ServiceError(`Transição não permitida: de "${ORDER_STATUS[order.status]}" para "${ORDER_STATUS[nextStatus]}".`);
    }

    const products = storage.read('products', []);
    let nextProducts = products;
    let stockDeducted = order.stockDeducted;
    if (nextStatus === 'cancelled' && order.stockDeducted) {
      // Produtos já excluídos do catálogo são ignorados (o snapshot do pedido permanece intacto).
      nextProducts = products.map((p) => {
        const item = order.items.find((i) => i.productId === p.id);
        return item ? { ...p, stock: p.stock + item.quantity } : p;
      });
      stockDeducted = false;
    }

    const updated = { ...order, status: nextStatus, stockDeducted, history: [...order.history, { status: nextStatus, at: new Date().toISOString() }] };
    try {
      storage.write('products', nextProducts);
      storage.write('orders', orders.map((o) => (o.id === id ? updated : o)));
    } catch (err) {
      storage.write('products', products);
      throw new ServiceError('Não foi possível atualizar o pedido. Tente novamente.');
    }
    return updated;
  },
};
