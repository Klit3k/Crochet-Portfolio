const pln = new Intl.NumberFormat('pl-PL', {
  style: 'currency', currency: 'PLN', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatPrice(price: unknown): string | null {
  return typeof price === 'number' && Number.isFinite(price) && price >= 0 ? pln.format(price) : null;
}
