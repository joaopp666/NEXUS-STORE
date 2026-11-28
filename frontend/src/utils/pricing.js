import { formatCurrency } from './format';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Valida o cupom contra o subtotal atual. Retorna { coupon, error }.
export function resolveCoupon(code, subtotal, coupons) {
  if (!code) return { coupon: null, error: null };
  const coupon = coupons.find((c) => c.code === String(code).trim().toUpperCase());
  if (!coupon) return { coupon: null, error: 'Cupom inexistente ou inválido.' };
  if (subtotal < coupon.minSubtotal) {
    return { coupon: null, error: `Este cupom exige compras a partir de ${formatCurrency(coupon.minSubtotal)}.` };
  }
  return { coupon, error: null };
}

// RN06: total = preços × quantidades − descontos. O desconto nunca passa do subtotal.
export function calculateTotals(subtotal, coupon) {
  let discount = 0;
  if (coupon) discount = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  discount = Math.min(round2(discount), round2(subtotal));
  return { subtotal: round2(subtotal), discount, total: round2(subtotal - discount) };
}
