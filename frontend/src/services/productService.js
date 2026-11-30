
import { apiRequest } from './api';
import { ServiceError } from './authService';

const isUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

export function validateProduct(p) {
  const errors = {};

  if (!p.name?.trim()) errors.name = 'Informe o nome.';
  if (!p.shortDescription?.trim()) errors.shortDescription = 'Informe a descrição resumida.';
  if (!p.description?.trim()) errors.description = 'Informe a descrição completa.';
  if (!p.category) errors.category = 'Selecione a categoria.';

  const price = Number(p.price);

  if (p.price === '' || p.price == null || Number.isNaN(price) || price <= 0) {
    errors.price = 'Informe um preço maior que zero.';
  }

  if (p.oldPrice !== '' && p.oldPrice != null &&
      (Number.isNaN(Number(p.oldPrice)) || Number(p.oldPrice) <= price)) {
    errors.oldPrice = 'O preço anterior deve ser maior que o preço atual.';
  }

  if (p.stock === '' || p.stock == null ||
      !Number.isInteger(Number(p.stock)) || Number(p.stock) < 0) {
    errors.stock = 'Estoque deve ser um inteiro maior ou igual a zero.';
  }

  if (p.image && !isUrl(p.image.trim())) {
    errors.image = 'Informe uma URL válida (http ou https).';
  }

  return errors;
}

function mapProduct(product) {
  const description = product.description || '';

  return {
    id: String(product.id),
    name: product.name,
    shortDescription: description.length > 110
      ? `${description.slice(0, 107)}...`
      : description,
    description,
    category: product.category,
    price: Number(product.price),
    oldPrice: null,
    stock: product.stock,
    image: product.image_url,
    popularity: 50,
    featured: false,
    active: product.is_active,
    createdAt: product.created_at,
  };
}

function toApiPayload(data) {
  return {
    name: data.name.trim(),
    description: data.description.trim(),
    price: Number(data.price),
    stock: Number(data.stock),
    category: data.category,
    image_url: data.image?.trim() || null,
  };
}

function handleError(error) {
  if (error instanceof ServiceError) throw error;

  const detail = error.message;

  if (Array.isArray(detail)) {
    throw new ServiceError(
      detail.map((item) => item.msg).filter(Boolean).join(' ')
    );
  }

  throw new ServiceError(
    typeof detail === 'string' ? detail : 'Não foi possível concluir a operação.'
  );
}

export const productService = {
  async list(isAdmin = false) {
  try {
    const endpoint = isAdmin ? '/products/admin' : '/products/';
    const products = await apiRequest(endpoint);

    return products.map(mapProduct);
  } catch (error) {
    handleError(error);
  }
},

  async getById(id) {
    try {
      const product = await apiRequest(`/products/${Number(id)}`);
      return mapProduct(product);
    } catch (error) {
      if (error.message?.includes('404')) return null;
      handleError(error);
    }
  },

  async create(data) {
    const errors = validateProduct(data);

    if (Object.keys(errors).length) {
      throw new ServiceError('Corrija os campos destacados.', errors);
    }

    try {
      const product = await apiRequest('/products/', {
        method: 'POST',
        body: JSON.stringify(toApiPayload(data)),
      });

      return mapProduct(product);
    } catch (error) {
      handleError(error);
    }
  },

  async update(id, changes) {
    const current = await this.getById(id);

    if (!current) throw new ServiceError('Produto não encontrado.');

    const merged = { ...current, ...changes };
    const errors = validateProduct(merged);

    if (Object.keys(errors).length) {
      throw new ServiceError('Corrija os campos destacados.', errors);
    }

    try {
      const product = await apiRequest(`/products/${Number(id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...toApiPayload(merged),
          is_active: merged.active,
        }),
      });

      return mapProduct(product);
    } catch (error) {
      handleError(error);
    }
  },

  async remove(id) {
    try {
      return await apiRequest(`/products/${Number(id)}`, {
        method: 'DELETE',
      });
    } catch (error) {
      handleError(error);
    }
  },
};
