import { calculateTotals } from '../utils/pricing';

// Dados fictícios iniciais. São gravados no localStorage UMA única vez (ver services/bootstrap.js).
// Senhas aqui são apenas para DEMONSTRAÇÃO; o hash é gerado na inicialização.

export const CATEGORIES = [
  { id: 'smartphones', label: 'Smartphones' },
  { id: 'computadores', label: 'Computadores' },
  { id: 'perifericos', label: 'Periféricos' },
  { id: 'acessorios', label: 'Acessórios' },
  { id: 'monitores', label: 'Monitores' },
  { id: 'audio', label: 'Áudio' },
];

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@nexusstore.com', password: 'Admin@123' },
  customer: { email: 'cliente@teste.com', password: 'Cliente@123' },
};

export const seedUsers = [
  {
    id: 'u-admin',
    name: 'Administrador NEXUS',
    email: DEMO_ACCOUNTS.admin.email,
    cpf: '',
    phone: '',
    role: 'admin',
    plainPassword: DEMO_ACCOUNTS.admin.password,
    addresses: [],
    createdAt: '2025-01-10T09:00:00.000Z',
  },
  {
    id: 'u-0001',
    name: 'Marina Albuquerque',
    email: DEMO_ACCOUNTS.customer.email,
    cpf: '52998224725',
    phone: '34999887766',
    role: 'customer',
    plainPassword: DEMO_ACCOUNTS.customer.password,
    addresses: [
      {
        id: 'a-0001', zip: '38400100', street: 'Av. João Naves de Ávila', number: '2121',
        complement: 'Apto 302', district: 'Santa Mônica', city: 'Uberlândia', state: 'MG',
      },
    ],
    createdAt: '2025-02-02T14:30:00.000Z',
  },
];

const p = (id, name, category, price, stock, popularity, short, description, extra = {}) => ({
  id, name, category, price, stock, popularity,
  shortDescription: short, description,
  image: null, // sem imagem: a interface exibe um ícone da categoria. O admin pode informar uma URL.
  active: true, oldPrice: null, featured: false,
  createdAt: '2025-03-01T10:00:00.000Z',
  ...extra,
});

export const seedExtraUsers = [
  {
    id: 'u-0002', name: 'Carlos Eduardo Ramos', email: 'carlos.ramos@exemplo.com', cpf: '11144477735', phone: '11988776655',
    role: 'customer', plainPassword: 'Carlos@123', createdAt: '2025-03-12T11:00:00.000Z',
    addresses: [{ id: 'a-0002', zip: '01310100', street: 'Av. Paulista', number: '1000', complement: '', district: 'Bela Vista', city: 'São Paulo', state: 'SP' }],
  },
  {
    id: 'u-0003', name: 'Beatriz Nogueira', email: 'bia.nogueira@exemplo.com', cpf: '16899535009', phone: '31977665544',
    role: 'customer', plainPassword: 'Beatriz@123', createdAt: '2025-04-05T16:20:00.000Z',
    addresses: [{ id: 'a-0003', zip: '30140071', street: 'Rua da Bahia', number: '500', complement: 'Sala 4', district: 'Centro', city: 'Belo Horizonte', state: 'MG' }],
  },
];

export const seedProducts = [
  p('p-001', 'Nexus Phone X1 128 GB', 'smartphones', 2899.9, 24, 96,
    'Tela AMOLED de 6,5" e câmera tripla de 50 MP.',
    'O Nexus Phone X1 combina tela AMOLED de 6,5 polegadas a 120 Hz, câmera principal de 50 MP com estabilização óptica, 8 GB de RAM e bateria de 5.000 mAh com carregamento rápido.',
    { featured: true }),
  p('p-002', 'Nexus Phone Lite 64 GB', 'smartphones', 1299.0, 40, 78,
    'Smartphone essencial com bateria para o dia todo.',
    'Entrada ideal para o dia a dia: tela de 6,1", 4 GB de RAM, câmera dupla e bateria de 4.500 mAh. Dual chip com suporte a 5G.',
    { oldPrice: 1499.0 }),
  p('p-003', 'Nexus Phone Pro Max 256 GB', 'smartphones', 5499.0, 8, 88,
    'Topo de linha com câmera de 108 MP e tela LTPO.',
    'O modelo mais completo da linha: tela LTPO de 6,8", processador de última geração, 12 GB de RAM, 256 GB de armazenamento e sistema de câmeras de 108 MP com zoom óptico de 5x.',
    { featured: true }),
  p('p-004', 'Notebook Nexus Book 14" i5', 'computadores', 4199.0, 15, 84,
    'Notebook leve com 16 GB de RAM e SSD de 512 GB.',
    'Processador de 12ª geração, 16 GB de RAM, SSD NVMe de 512 GB, tela Full HD de 14" antirreflexo e 1,4 kg. Bateria para até 10 horas de uso.',
    { featured: true }),
  p('p-005', 'Notebook Gamer Nexus Titan 15,6"', 'computadores', 7899.0, 5, 91,
    'RTX dedicada, 32 GB de RAM e tela de 144 Hz.',
    'Feito para jogos e criação: placa de vídeo dedicada, 32 GB de RAM, SSD de 1 TB, tela de 15,6" com 144 Hz e teclado RGB. Sistema de refrigeração com duplo ventilador.'),
  p('p-006', 'Mini PC Nexus Cube Ryzen 5', 'computadores', 2999.0, 12, 61,
    'Compacto e silencioso para casa ou escritório.',
    'Mini PC com Ryzen 5, 16 GB de RAM, SSD de 512 GB e saídas HDMI e DisplayPort para até três monitores. Ocupa menos espaço que um livro.'),
  p('p-007', 'Teclado Mecânico Nexus K87', 'perifericos', 349.9, 60, 72,
    'Switches vermelhos, layout ABNT2 e iluminação RGB.',
    'Teclado mecânico compacto sem teclado numérico, com switches lineares, construção em alumínio, cabo destacável USB-C e iluminação RGB por tecla.',
    { oldPrice: 429.9 }),
  p('p-008', 'Mouse Sem Fio Nexus Glide', 'perifericos', 189.9, 85, 80,
    'Sensor de 12.000 DPI e bateria de 70 horas.',
    'Mouse ergonômico sem fio com conexão Bluetooth e receptor USB, sensor óptico de 12.000 DPI, seis botões programáveis e bateria de longa duração.'),
  p('p-009', 'Webcam Nexus Vision Full HD', 'perifericos', 259.0, 0, 55,
    'Webcam 1080p com microfone duplo e foco automático.',
    'Webcam Full HD a 30 fps com correção de luz, microfones duplos com cancelamento de ruído e tampa de privacidade integrada.'),
  p('p-010', 'Carregador GaN 65 W USB-C', 'acessorios', 179.0, 120, 74,
    'Carrega notebook e celular ao mesmo tempo.',
    'Carregador compacto com tecnologia GaN, duas portas USB-C e uma USB-A, potência total de 65 W e proteção contra sobretensão.'),
  p('p-011', 'Cabo USB-C Trançado 2 m', 'acessorios', 59.9, 200, 66,
    'Cabo reforçado com suporte a 100 W e dados a 480 Mbps.',
    'Cabo USB-C para USB-C trançado em nylon, 2 metros, suporte a carregamento de até 100 W e transferência de dados USB 2.0.'),
  p('p-012', 'Hub USB-C 7 em 1', 'acessorios', 299.0, 35, 59,
    'HDMI 4K, leitor de cartões e três portas USB.',
    'Hub em alumínio com HDMI 4K a 30 Hz, duas portas USB-A 3.0, leitor SD e microSD, porta USB-C com Power Delivery de 100 W.',
    { oldPrice: 349.0 }),
  p('p-013', 'Monitor Nexus 27" QHD 165 Hz', 'monitores', 1899.0, 18, 87,
    'Painel IPS, 1 ms e FreeSync para jogos e trabalho.',
    'Monitor de 27 polegadas com resolução 2560x1440, painel IPS com cobertura de 99% sRGB, taxa de atualização de 165 Hz, tempo de resposta de 1 ms e ajuste de altura.',
    { featured: true }),
  p('p-014', 'Monitor Nexus 24" Full HD', 'monitores', 799.0, 50, 70,
    'Bordas finas, painel IPS e HDMI.',
    'Monitor Full HD de 24 polegadas com painel IPS, bordas ultrafinas, entradas HDMI e VGA e modo de baixa emissão de luz azul.',
    { oldPrice: 949.0 }),
  p('p-015', 'Fone Bluetooth Nexus Pulse ANC', 'audio', 649.0, 30, 93,
    'Cancelamento ativo de ruído e 40 horas de bateria.',
    'Fone over-ear com cancelamento ativo de ruído, drivers de 40 mm, Bluetooth 5.3, conexão com dois dispositivos e até 40 horas de reprodução.',
    { featured: true }),
  p('p-016', 'Caixa de Som Portátil Nexus Boom', 'audio', 399.0, 3, 77,
    'À prova d\'água IP67 com 20 horas de bateria.',
    'Caixa de som Bluetooth com graves reforçados, resistência IP67 a água e poeira, 20 horas de bateria e função para parear duas caixas.'),
  p('p-017', 'Fone de Ouvido In-Ear TWS Nexus Air', 'audio', 279.0, 70, 82,
    'Estojo de carga com 24 horas de uso total.',
    'Fones sem fio com Bluetooth 5.3, controle por toque, modo ambiente e estojo de carregamento que soma 24 horas de bateria.',
    { oldPrice: 349.0 }),
];

// Pedidos de exemplo para o dashboard. As datas são relativas ao momento da primeira execução.
// Eles NÃO baixam estoque (são histórico), por isso stockDeducted = false.
const PATH = ['awaiting_payment', 'payment_approved', 'preparing', 'shipped', 'delivered'];
const DAY = 86400000;

const historyFor = (status, method, createdAt) => {
  const first = method === 'credit_card' ? 'payment_approved' : 'awaiting_payment';
  const seq = status === 'cancelled' ? [first, 'cancelled'] : PATH.slice(PATH.indexOf(first), PATH.indexOf(status) + 1);
  return seq.map((st, i) => ({ status: st, at: new Date(Date.parse(createdAt) + (i * DAY) / 2).toISOString() }));
};

const ORDER_DEFS = [
  ['NX-9001', 'u-0001', 58, [['p-004', 1], ['p-008', 1]], 'delivered', 'credit_card', null],
  ['NX-9002', 'u-0002', 52, [['p-001', 1]], 'delivered', 'credit_card', null],
  ['NX-9003', 'u-0003', 47, [['p-015', 1], ['p-011', 2]], 'delivered', 'pix', 'NEXUS10'],
  ['NX-9004', 'u-0001', 41, [['p-013', 1]], 'delivered', 'credit_card', null],
  ['NX-9005', 'u-0002', 35, [['p-007', 1], ['p-008', 1]], 'delivered', 'boleto', null],
  ['NX-9006', 'u-0003', 28, [['p-017', 2]], 'delivered', 'credit_card', null],
  ['NX-9007', 'u-0001', 21, [['p-005', 1]], 'shipped', 'credit_card', null],
  ['NX-9008', 'u-0002', 14, [['p-003', 1], ['p-010', 1]], 'delivered', 'credit_card', 'TECH15'],
  ['NX-9009', 'u-0003', 9, [['p-014', 2]], 'preparing', 'pix', null],
  ['NX-9010', 'u-0001', 6, [['p-016', 1]], 'cancelled', 'boleto', null],
  ['NX-9011', 'u-0002', 3, [['p-012', 1], ['p-011', 1]], 'payment_approved', 'credit_card', null],
  ['NX-9012', 'u-0003', 1, [['p-002', 1]], 'awaiting_payment', 'boleto', null],
];

export function buildSeedOrders(now = Date.now()) {
  const users = [...seedUsers, ...seedExtraUsers];
  return ORDER_DEFS.map(([id, userId, daysAgo, lines, status, paymentMethod, couponCode]) => {
    const user = users.find((u) => u.id === userId);
    const items = lines.map(([pid, quantity]) => {
      const pr = seedProducts.find((x) => x.id === pid);
      return { productId: pr.id, name: pr.name, category: pr.category, image: pr.image, unitPrice: pr.price, quantity };
    });
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const coupon = seedCoupons.find((c) => c.code === couponCode) || null;
    const totals = calculateTotals(subtotal, coupon);
    const createdAt = new Date(now - daysAgo * DAY).toISOString();
    return {
      id, userId, customer: { name: user.name, email: user.email, cpf: user.cpf, phone: user.phone },
      items, subtotal: totals.subtotal, discount: totals.discount, couponCode, total: totals.total,
      address: { ...user.addresses[0] }, paymentMethod, status,
      history: historyFor(status, paymentMethod, createdAt), stockDeducted: false, createdAt,
    };
  });
}

export const seedCoupons = [
  { code: 'NEXUS10', type: 'percent', value: 10, minSubtotal: 0, description: '10% de desconto em toda a compra' },
  { code: 'BEMVINDO50', type: 'fixed', value: 50, minSubtotal: 300, description: 'R$ 50 de desconto em compras a partir de R$ 300' },
  { code: 'TECH15', type: 'percent', value: 15, minSubtotal: 1000, description: '15% de desconto em compras a partir de R$ 1.000' },
];
