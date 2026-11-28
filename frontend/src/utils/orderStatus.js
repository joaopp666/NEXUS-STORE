// Fluxo de pedidos. "Cancelado" é um status adicional exigido por RN12 (cancelamento respeita o status).
export const ORDER_STATUS = {
  awaiting_payment: 'Aguardando pagamento',
  payment_approved: 'Pagamento aprovado',
  preparing: 'Em preparação',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

// Transições permitidas (usadas pelo painel administrativo na Fase 4).
export const STATUS_TRANSITIONS = {
  awaiting_payment: ['payment_approved', 'cancelled'],
  payment_approved: ['preparing', 'cancelled'],
  preparing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const canTransition = (from, to) => STATUS_TRANSITIONS[from]?.includes(to) ?? false;

export const PAYMENT_METHODS = ['credit_card', 'pix', 'boleto'];
export const PAYMENT_LABELS = { credit_card: 'Cartão de crédito', pix: 'PIX', boleto: 'Boleto' };

// Pagamento simulado: cartão é aprovado na hora; PIX e boleto aguardam confirmação.
export const initialStatusFor = (method) => (method === 'credit_card' ? 'payment_approved' : 'awaiting_payment');
