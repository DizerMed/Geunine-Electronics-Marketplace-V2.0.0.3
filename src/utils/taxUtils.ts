import { CartItem, OrderItem, Product } from '../types';

export interface TaxItemLike {
  product: Product;
  quantity: number;
  price?: number;
  serialNumbers?: string[];
  priceTier?: 'retail' | 'wholesale';
}

export interface TaxClassificationResult<T extends TaxItemLike = TaxItemLike> {
  taxableItems: T[];
  exemptItems: T[];
  taxableGross: number;
  exemptGross: number;
  totalGross: number;
  isMixed: boolean;
  hasTaxable: boolean;
  hasExempt: boolean;
  // Financial breakdown considering discounts and VAT rate
  vatRate: number;
  isVatEnabled: boolean;
  taxableDiscount: number;
  exemptDiscount: number;
  taxableDiscountedGross: number;
  exemptDiscountedGross: number;
  taxAmount: number;
  taxableNetSubtotal: number;
  exemptSubtotal: number;
  netSubtotal: number;
  totalBeforeExtra: number;
  extraCostsTotal: number;
  grandTotal: number;
}

/**
 * Helper to safely extract unit price of an item
 */
export function getItemUnitPrice(item: TaxItemLike | null | undefined): number {
  if (!item) return 0;
  if (item.price !== undefined && Number(item.price) >= 0) {
    return Number(item.price);
  }
  if (item.priceTier === 'wholesale' && item.product?.wholesalePrice && item.product.wholesalePrice > 0) {
    return Number(item.product.wholesalePrice);
  }
  return Number(item.product?.price || 0);
}

export function isLocalOnlyItem(item: TaxItemLike | null | undefined): boolean {
  if (!item) return false;
  return Boolean(
    item.product?.isLocalOnly ||
    (item.product as any)?.is_local_only ||
    (item.product as any)?.islocalonly ||
    (item as any)?.isLocalOnly ||
    (item as any)?.is_local_only
  );
}

/**
 * Determines whether an item is subject to VAT.
 * - Offline / Local-only items (isLocalOnly) do not carry a product-level VAT checkbox;
 *   seller controls VAT during POS sales, so when treatLocalAsTaxable is true they are taxable.
 * - Online items follow their explicit product setting (`isVatInclusive === true`).
 */
export function isItemSubjectToVat(
  item: TaxItemLike | null | undefined,
  options: { treatLocalAsTaxable?: boolean; treatUndefinedAsTaxable?: boolean } = {}
): boolean {
  if (!item) return false;
  const { treatLocalAsTaxable = true, treatUndefinedAsTaxable = false } = options;
  if (isLocalOnlyItem(item)) {
    return Boolean(treatLocalAsTaxable);
  }
  if (item.product?.isVatInclusive === true) return true;
  if (item.product?.isVatInclusive === false) return false;
  return Boolean(treatUndefinedAsTaxable);
}

/**
 * Iterates through cart/order items, groups them by tax status (VAT-taxable vs Non-VAT/Exempt),
 * and computes accurate subtotals and VAT totals.
 * By default (`pricingMode: 'exclusive'`), product prices are VAT-exclusive and VAT (e.g. 18%) is added on top.
 */
export function groupCartItemsByTaxStatus<T extends TaxItemLike>(
  items: T[] = [],
  options: {
    vatPercentage?: number;
    includeVat?: boolean;
    discount?: number;
    extraCosts?: { amount: number }[];
    treatLocalAsTaxable?: boolean;
    treatUndefinedAsTaxable?: boolean;
    pricingMode?: 'exclusive' | 'inclusive';
  } = {}
): TaxClassificationResult<T> {
  const {
    vatPercentage = 18,
    includeVat = true,
    discount = 0,
    extraCosts = [],
    treatLocalAsTaxable = true,
    treatUndefinedAsTaxable = false,
    pricingMode = 'exclusive',
  } = options;

  const taxableItems: T[] = [];
  const exemptItems: T[] = [];

  let taxableGross = 0;
  let exemptGross = 0;

  for (const item of items || []) {
    if (!item) continue;
    const unitPrice = getItemUnitPrice(item);
    const lineGross = unitPrice * (Number(item.quantity) || 1);

    if (isItemSubjectToVat(item, { treatLocalAsTaxable, treatUndefinedAsTaxable })) {
      taxableItems.push(item);
      taxableGross += lineGross;
    } else {
      exemptItems.push(item);
      exemptGross += lineGross;
    }
  }

  const totalGross = taxableGross + exemptGross;
  const hasTaxable = taxableItems.length > 0;
  const hasExempt = exemptItems.length > 0;
  const isMixed = hasTaxable && hasExempt;

  // Clamped discount
  const clampedDiscount = Math.min(Math.max(0, Number(discount) || 0), totalGross);

  // Proportional discount distribution
  const taxableDiscount = totalGross > 0 ? (taxableGross / totalGross) * clampedDiscount : 0;
  const exemptDiscount = totalGross > 0 ? (exemptGross / totalGross) * clampedDiscount : 0;

  const taxableDiscountedGross = Math.max(0, taxableGross - taxableDiscount);
  const exemptDiscountedGross = Math.max(0, exemptGross - exemptDiscount);

  const effectiveVatRate = Math.max(0, Number(vatPercentage) || 0);
  const isVatEnabled = includeVat && effectiveVatRate > 0 && hasTaxable;

  let taxAmount = 0;
  let taxableNetSubtotal = taxableDiscountedGross;
  const exemptSubtotal = exemptDiscountedGross;
  let totalBeforeExtra = taxableDiscountedGross + exemptDiscountedGross;

  if (pricingMode === 'inclusive') {
    taxAmount = isVatEnabled
      ? Math.round(taxableDiscountedGross * (effectiveVatRate / (100 + effectiveVatRate)))
      : 0;
    taxableNetSubtotal = isVatEnabled && taxAmount > 0
      ? taxableDiscountedGross - taxAmount
      : taxableDiscountedGross;
    totalBeforeExtra = taxableDiscountedGross + exemptDiscountedGross;
  } else {
    // Exclusive pricing: product prices do NOT include VAT, so VAT (rate%) is added on top of taxable base.
    taxAmount = isVatEnabled
      ? Math.round(taxableDiscountedGross * (effectiveVatRate / 100))
      : 0;
    taxableNetSubtotal = taxableDiscountedGross;
    totalBeforeExtra = taxableDiscountedGross + exemptDiscountedGross + taxAmount;
  }

  const netSubtotal = taxableNetSubtotal + exemptSubtotal;
  const extraCostsTotal = extraCosts.reduce((sum, cost) => sum + (Number(cost?.amount) || 0), 0);
  const grandTotal = Math.max(0, totalBeforeExtra + extraCostsTotal);

  return {
    taxableItems,
    exemptItems,
    taxableGross,
    exemptGross,
    totalGross,
    isMixed,
    hasTaxable,
    hasExempt,
    vatRate: effectiveVatRate,
    isVatEnabled,
    taxableDiscount,
    exemptDiscount,
    taxableDiscountedGross,
    exemptDiscountedGross,
    taxAmount,
    taxableNetSubtotal,
    exemptSubtotal,
    netSubtotal,
    totalBeforeExtra,
    extraCostsTotal,
    grandTotal
  };
}

/**
 * Generates sensible, realistic quick-cash tender presets based on the payable total
 * (e.g. Exact, next 10k, next 50k, next 100k, round notes for Tanzanian Shillings).
 */
export function generateQuickCashPresets(total: number): number[] {
  if (total <= 0) return [];
  const presets = new Set<number>();
  presets.add(total); // Exact

  if (total < 10000) {
    [2000, 5000, 10000].forEach(n => { if (n > total) presets.add(n); });
  } else if (total < 50000) {
    const next10k = Math.ceil((total + 1) / 10000) * 10000;
    presets.add(next10k);
    [20000, 50000].forEach(n => { if (n > total) presets.add(n); });
  } else if (total < 200000) {
    const next10k = Math.ceil((total + 1) / 10000) * 10000;
    const next50k = Math.ceil((total + 1) / 50000) * 50000;
    presets.add(next10k);
    presets.add(next50k);
    [100000, 200000].forEach(n => { if (n > total) presets.add(n); });
  } else {
    const next50k = Math.ceil((total + 1) / 50000) * 50000;
    const next100k = Math.ceil((total + 1) / 100000) * 100000;
    const next500k = Math.ceil((total + 1) / 500000) * 500000;
    const next1M = Math.ceil((total + 1) / 1000000) * 1000000;
    presets.add(next50k);
    presets.add(next100k);
    presets.add(next500k);
    presets.add(next1M);
  }

  return Array.from(presets).sort((a, b) => a - b).slice(0, 4);
}
