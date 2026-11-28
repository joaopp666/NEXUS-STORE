import { describe, it, expect, beforeEach } from 'vitest';
import { productService } from '../services/productService';
import { filterProducts } from '../utils/productFilters';
import { CATEGORIES } from '../data/seed';
import { resetData } from './helpers';

let products;
beforeEach(async () => { resetData(); products = await productService.list(); });
const names = (list) => list.map((p) => p.name);

describe('Catálogo', () => {
  it('possui ao menos 15 produtos distribuídos nas 6 categorias exigidas', () => {
    expect(products.length).toBeGreaterThanOrEqual(15);
    CATEGORIES.forEach((c) => expect(products.some((p) => p.category === c.id)).toBe(true));
  });

  it('todo produto tem a estrutura de dados completa', () => {
    products.forEach((p) => {
      ['id', 'name', 'shortDescription', 'description', 'category', 'price', 'stock', 'popularity'].forEach((k) => expect(p[k] !== undefined && p[k] !== '').toBe(true));
    });
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
  });
});

describe('Pesquisa', () => {
  it('busca por nome ignorando acentos e maiúsculas', () => {
    expect(names(filterProducts(products, { q: 'TRANCADO' }))).toContain('Cabo USB-C Trançado 2 m');
  });
  it('busca também na descrição', () => {
    expect(names(filterProducts(products, { q: 'IP67' }))).toContain('Caixa de Som Portátil Nexus Boom');
  });
  it('retorna lista vazia quando nada corresponde', () => {
    expect(filterProducts(products, { q: 'zzzzzz' })).toHaveLength(0);
  });
  it('não exibe produtos inativos', () => {
    const inactive = products.map((p) => (p.id === 'p-001' ? { ...p, active: false } : p));
    expect(names(filterProducts(inactive, {}))).not.toContain('Nexus Phone X1 128 GB');
  });
});

describe('Filtros e ordenação', () => {
  it('filtra por categoria', () => {
    const r = filterProducts(products, { category: 'monitores' });
    expect(r.length).toBeGreaterThan(0);
    r.forEach((p) => expect(p.category).toBe('monitores'));
  });
  it('filtra por faixa de preço (mínimo e máximo inclusivos)', () => {
    const r = filterProducts(products, { min: '100', max: '300' });
    expect(r.length).toBeGreaterThan(0);
    r.forEach((p) => { expect(p.price).toBeGreaterThanOrEqual(100); expect(p.price).toBeLessThanOrEqual(300); });
  });
  it('combina busca + categoria + preço ao mesmo tempo', () => {
    const r = filterProducts(products, { q: 'fone', category: 'audio', max: '300' });
    expect(names(r)).toEqual(['Fone de Ouvido In-Ear TWS Nexus Air']);
  });
  it('ordena por menor preço', () => {
    const r = filterProducts(products, { sort: 'menor-preco' });
    for (let i = 1; i < r.length; i += 1) expect(r[i].price).toBeGreaterThanOrEqual(r[i - 1].price);
    expect(r[0].name).toBe('Cabo USB-C Trançado 2 m');
  });
  it('ordena por maior preço', () => {
    const r = filterProducts(products, { sort: 'maior-preco' });
    for (let i = 1; i < r.length; i += 1) expect(r[i].price).toBeLessThanOrEqual(r[i - 1].price);
  });
  it('ordena por popularidade (padrão)', () => {
    const r = filterProducts(products, {});
    for (let i = 1; i < r.length; i += 1) expect(r[i].popularity).toBeLessThanOrEqual(r[i - 1].popularity);
  });
  it('ordem desconhecida cai na popularidade', () => {
    expect(names(filterProducts(products, { sort: 'xyz' }))).toEqual(names(filterProducts(products, {})));
  });
});
