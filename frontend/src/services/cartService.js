// Futuro mapeamento: GET /cart, POST /cart/items, PATCH /cart/items/{productId}, DELETE /cart/items/{productId},
// PUT /cart/coupon, DELETE /cart/coupon, GET /coupons/{code}
// O carrinho pertence a uma conta autenticada (ERS / RN02): fica salvo por userId.
import { storage } from './storage';
import { productService } from './productService';
import { ServiceError } from './authService';
import { isAvailable } from '../utils/product';

const KEY = 'carts';
const COUPON_KEY = 'cart-coupons';
const readAll = () => storage.read(KEY, {});
const save = (userId, items) => storage.write(KEY, { ...readAll(), [userId]: items });

const assertQuantity = (q) => {
  if (!Number.isInteger(q) || q < 1) throw new ServiceError('Quantidade inválida.');
};

async function assertStock(productId, quantity) {
  const product = await productService.getById(productId);
  if (!product) throw new ServiceError('Produto não encontrado.');
  if (!isAvailable(product)) throw new ServiceError('Produto indisponível no momento.');
  if (quantity > product.stock) {
    throw new ServiceError(`Estoque insuficiente. Disponível: ${product.stock} un.`);
  }
  return product;
}

export const cartService = {
  async getCart(userId) {
    return readAll()[userId] || [];
  },
  async addItem(userId, productId, quantity = 1) {
    assertQuantity(quantity);
    const items = readAll()[userId] || [];
    const existing = items.find((i) => i.productId === productId);
    const total = (existing?.quantity || 0) + quantity;
    await assertStock(productId, total);
    const next = existing
      ? items.map((i) => (i.productId === productId ? { ...i, quantity: total } : i))
      : [...items, { productId, quantity }];
    save(userId, next);
    return next;
  },
  async setQuantity(userId, productId, quantity) {
    assertQuantity(quantity);
    await assertStock(productId, quantity);
    const next = (readAll()[userId] || []).map((i) => (i.productId === productId ? { ...i, quantity } : i));
    save(userId, next);
    return next;
  },
  async removeItem(userId, productId) {
    const next = (readAll()[userId] || []).filter((i) => i.productId !== productId);
    save(userId, next);
    return next;
  },
  async clear(userId) {
    save(userId, []);
    storage.write(COUPON_KEY, { ...storage.read(COUPON_KEY, {}), [userId]: null });
    return [];
  },

  // Cupons
  async listCoupons() {
    return storage.read('coupons', []);
  },
  async getCoupon(userId) {
    return storage.read(COUPON_KEY, {})[userId] || null;
  },
  async setCoupon(userId, code) {
    storage.write(COUPON_KEY, { ...storage.read(COUPON_KEY, {}), [userId]: code });
  },
};
