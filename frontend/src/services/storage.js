// ÚNICO ponto de acesso ao localStorage. Componentes nunca importam este arquivo diretamente.
// Ao integrar o backend, os serviços deixam de usar este módulo e passam a usar fetch/axios.
const PREFIX = 'nexus:';

export const storage = {
  read(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.error(`Falha ao ler "${key}"`, err);
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      console.error(`Falha ao gravar "${key}"`, err);
      throw new Error('Não foi possível salvar os dados no navegador.');
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch (err) {
      console.error(`Falha ao remover "${key}"`, err);
    }
  },
};

// Latência simulada de rede. Nos testes (Vitest ou executor Node) fica em 0 para acelerar.
const isTest = () => import.meta.env?.MODE === 'test' || globalThis.__NEXUS_FAST__ === true;
export const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, isTest() ? 0 : ms));
