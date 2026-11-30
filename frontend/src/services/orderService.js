
import { storage } from './storage';
import { apiRequest } from './api';
import { ServiceError } from './authService';
import { validateAddress } from '../utils/validators';
import {
  PAYMENT_METHODS,
  canTransition,
  ORDER_STATUS,
} from '../utils/orderStatus';

const readCart = (userId) =>
  storage.read('carts', {})[userId] || [];

function assertAdmin(user) {
  if (!user || user.role !== 'admin') {
    throw new ServiceError('Acesso restrito a administradores.');
  }
}

// Converte o formato da API para o formato utilizado pelas telas.
function mapOrder(order) {
  const localProducts = storage.read('products', []);

  return {
    id: order.id,
    userId: order.user_id,
    customer: {
      name: order.customer?.name || '',
      email: order.customer?.email || '',
      cpf: null,
      phone: null,
    },
    items: (order.items || []).map((item) => {
      const localProduct = localProducts.find(
        (product) => String(product.id) === String(item.product_id)
      );

      return {
        productId: item.product_id == null
          ? null
          : String(item.product_id),
        name: item.product_name,
        category: localProduct?.category || '',
        image: localProduct?.image || '',
        unitPrice: Number(item.unit_price),
        quantity: item.quantity,
        subtotal: Number(item.subtotal),
      };
    }),
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    couponCode: order.coupon_code,
    total: Number(order.total),
    address: order.address,
    paymentMethod: order.payment_method,
    status: order.status,
    history: order.history || [],
    stockDeducted: order.stock_deducted,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
  };
}

function getOrderId(id) {
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new ServiceError('Identificador de pedido inválido.');
  }

  return numericId;
}

export const orderService = {
  async create(user, { address, paymentMethod }) {
    if (!user || user.role !== 'customer') {
      throw new ServiceError(
        'Apenas clientes autenticados podem finalizar compras.'
      );
    }

    const cart = readCart(user.id);

    if (cart.length === 0) {
      throw new ServiceError('Seu carrinho está vazio.');
    }

    const addrErrors = validateAddress(address);

    if (Object.keys(addrErrors).length) {
      throw new ServiceError('Endereço de entrega inválido.', addrErrors);
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw new ServiceError('Selecione uma forma de pagamento.');
    }

    const couponCode =
      storage.read('cart-coupons', {})[user.id] || null;

    const payload = {
      items: cart.map((line) => ({
        product_id: Number(line.productId),
        quantity: line.quantity,
      })),
      address: { ...address },
      payment_method: paymentMethod,
      coupon_code: couponCode,
    };

    try {
      // O backend valida produtos, preços, estoque e cupom.
      const response = await apiRequest('/orders/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const order = mapOrder(response);

      // Só limpa o carrinho depois da confirmação da API.
      storage.write('carts', {
        ...storage.read('carts', {}),
        [user.id]: [],
      });

      storage.write('cart-coupons', {
        ...storage.read('cart-coupons', {}),
        [user.id]: null,
      });

      return order;
    } catch (error) {
      throw new ServiceError(
        error.message ||
        'Não foi possível registrar o pedido. Tente novamente.'
      );
    }
  },

  async listByUser(userId) {
    try {
      const response = await apiRequest('/orders/my');

      return response.map(mapOrder);
    } catch (error) {
      throw new ServiceError(
        error.message || 'Não foi possível carregar seus pedidos.'
      );
    }
  },

  async getById(id, user) {
    if (!user) {
      throw new ServiceError('Usuário não autenticado.');
    }

    try {
      const response = await apiRequest(
        `/orders/${getOrderId(id)}`
      );

      return mapOrder(response);
    } catch (error) {
      throw new ServiceError(
        error.message || 'Não foi possível consultar o pedido.'
      );
    }
  },

  async listAll(user) {
    assertAdmin(user);

    try {
      const response = await apiRequest('/orders/');

      return response.map(mapOrder);
    } catch (error) {
      throw new ServiceError(
        error.message || 'Não foi possível carregar os pedidos.'
      );
    }
  },

  async updateStatus(user, id, nextStatus) {
    assertAdmin(user);

    try {
      const orderId = getOrderId(id);

      if (!Object.hasOwn(ORDER_STATUS, nextStatus)) {
        throw new ServiceError('Status de pedido inválido.');
      }

      // Verificação rápida na interface.
      // O backend também valida a transição.
      const currentOrder = await apiRequest(`/orders/${orderId}`);

      if (!canTransition(currentOrder.status, nextStatus)) {
        throw new ServiceError(
          `Transição não permitida: de "${ORDER_STATUS[currentOrder.status]}" para "${ORDER_STATUS[nextStatus]}".`
        );
      }

      const response = await apiRequest(
        `/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      return mapOrder(response);
    } catch (error) {
      throw new ServiceError(
        error.message || 'Não foi possível atualizar o pedido.'
      );
    }
  },
};
