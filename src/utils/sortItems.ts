/**
 * Extracts effective unit price from an OrderItem / POS item across legacy and relational shapes.
 */
export function getItemUnitPrice(item: any): number {
  const candidates = [item?.price, item?.unitPrice, item?.product?.price];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
}

/**
 * Sorts line items descending from highest unit price to lowest unit price,
 * breaking equal unit-price ties by higher line total first.
 */
export function sortItemsByPriceDesc<T = any>(items: T[] = []): T[] {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? [...items] : [];
  }
  return [...items].sort((a: any, b: any) => {
    const priceA = getItemUnitPrice(a);
    const priceB = getItemUnitPrice(b);
    if (priceB !== priceA) return priceB - priceA;
    const qtyA = Number(a?.quantity ?? a?.qty ?? 1) || 1;
    const qtyB = Number(b?.quantity ?? b?.qty ?? 1) || 1;
    return priceB * qtyB - priceA * qtyA;
  });
}
