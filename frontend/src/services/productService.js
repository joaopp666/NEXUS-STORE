// Futuro mapeamento: GET /products, GET /products/{id}, POST /products, PUT/PATCH /products/{id}, DELETE /products/{id}
// Escrita é restrita ao administrador (simulação: no backend isso deve ser exigido por token/perfil).
import { storage, delay } from './storage';
import { authService, ServiceError } from './authService';

const KEY = 'products';
const read = () => storage.read(KEY, []);

function assertAdmin() {
  const u = authService.getSessionUser();
  if (!u || u.role !== 'admin') throw new ServiceError('Apenas administradores podem alterar produtos.');
}

const isUrl = (v) => { try { const u = new URL(v); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; } };

export function validateProduct(p) {
  const errors = {};
  if (!p.name?.trim()) errors.name = 'Informe o nome.';
  if (!p.shortDescription?.trim()) errors.shortDescription = 'Informe a descrição resumida.';
  if (!p.description?.trim()) errors.description = 'Informe a descrição completa.';
  if (!p.category) errors.category = 'Selecione a categoria.';
  const price = Number(p.price);
  if (p.price === '' || p.price == null || Number.isNaN(price) || price <= 0) errors.price = 'Informe um preço maior que zero.';
  if (p.oldPrice !== '' && p.oldPrice != null && (Number.isNaN(Number(p.oldPrice)) || Number(p.oldPrice) <= price)) {
    errors.oldPrice = 'O preço anterior deve ser maior que o preço atual.';
  }
  if (p.stock === '' || p.stock == null || !Number.isInteger(Number(p.stock)) || Number(p.stock) < 0) {
    errors.stock = 'Estoque deve ser um inteiro maior ou igual a zero.';
  }
  if (p.image && !isUrl(p.image.trim())) errors.image = 'Informe uma URL válida (http ou https).';
  return errors;
}

const normalize = (p) => ({
  ...p,
  name: p.name.trim(),
  shortDescription: p.shortDescription.trim(),
  description: p.description.trim(),
  price: Number(p.price),
  oldPrice: p.oldPrice === '' || p.oldPrice == null ? null : Number(p.oldPrice),
  stock: Number(p.stock),
  image: p.image?.trim() || null,
  popularity: Number.isFinite(Number(p.popularity)) ? Number(p.popularity) : 50,
});

export const productService = {
  async list() {
    await delay(200);
    return read();
  },
  async getById(id) {
    return read().find((p) => p.id === id) || null;
  },
  async create(data) {
    assertAdmin();
    await delay(300);
    const errors = validateProduct(data);
    if (Object.keys(errors).length) throw new ServiceError('Corrija os campos destacados.', errors);
    const product = {
      popularity: 50, featured: false, active: true,
      ...normalize(data),
      id: `p-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    storage.write(KEY, [...read(), product]);
    return product;
  },
  async update(id, changes) {
    assertAdmin();
    await delay(300);
    const current = read().find((p) => p.id === id);
    if (!current) throw new ServiceError('Produto não encontrado.');
    const merged = { ...current, ...changes };
    const errors = validateProduct(merged);
    if (Object.keys(errors).length) throw new ServiceError('Corrija os campos destacados.', errors);
    const updated = normalize(merged);
    storage.write(KEY, read().map((p) => (p.id === id ? updated : p)));
    return updated;
  },
  async remove(id) {
    assertAdmin();
    // Pedidos antigos guardam um snapshot do produto (RN11), então a exclusão é segura.
    storage.write(KEY, read().filter((p) => p.id !== id));
  },
};
