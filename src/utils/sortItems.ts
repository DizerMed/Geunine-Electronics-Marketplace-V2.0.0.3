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
 * Sorts line items descending from highest line total (unitPrice * quantity) to lowest,
 * breaking equal line-total ties by higher unit price first.
 */
export function sortItemsByPriceDesc<T = any>(items: T[] = []): T[] {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? [...items] : [];
  }
  return [...items].sort((a: any, b: any) => {
    const priceA = getItemUnitPrice(a);
    const priceB = getItemUnitPrice(b);
    const qtyA = Number(a?.quantity ?? a?.qty ?? 1) || 1;
    const qtyB = Number(b?.quantity ?? b?.qty ?? 1) || 1;
    const totalA = priceA * qtyA;
    const totalB = priceB * qtyB;
    if (totalB !== totalA) return totalB - totalA;
    return priceB - priceA;
  });
}
