import { storage } from './storage';
import { demoHash } from '../utils/hash';
import { seedUsers, seedExtraUsers, seedProducts, seedCoupons, buildSeedOrders } from '../data/seed';

const DATA_VERSION = 2;
const withHash = ({ plainPassword, ...u }) => ({ ...u, passwordHash: demoHash(plainPassword) });

// Popula o localStorage apenas quando necessário. Nunca sobrescreve alterações do usuário.
//  - primeira execução: grava tudo;
//  - versão anterior (v1): apenas ACRESCENTA clientes e pedidos de exemplo que ainda não existem.
// Para resetar tudo: apague as chaves "nexus:*" no navegador.
export function initData() {
  const version = storage.read('meta:version');
  if (version === DATA_VERSION) return false;

  if (!version) {
    storage.write('users', [...seedUsers, ...seedExtraUsers].map(withHash));
    storage.write('products', seedProducts);
    storage.write('coupons', seedCoupons);
    storage.write('orders', buildSeedOrders());
    storage.write('carts', {});
  } else {
    const users = storage.read('users', []);
    const orders = storage.read('orders', []);
    const newUsers = seedExtraUsers.filter((u) => !users.some((x) => x.id === u.id)).map(withHash);
    const newOrders = buildSeedOrders().filter((o) => !orders.some((x) => x.id === o.id));
    storage.write('users', [...users, ...newUsers]);
    storage.write('orders', [...orders, ...newOrders]);
  }
  storage.write('meta:version', DATA_VERSION);
  return true;
}
