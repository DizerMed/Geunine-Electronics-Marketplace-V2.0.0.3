export type Category = string;

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  userName?: string;
  rating: number;
  comment?: string;
  createdAt?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  swahiliName?: string;
  slug?: string;
  description?: string;
  icon?: string;
  image?: string;
  productCount?: number;
  sequence?: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Category;
  isLocalOnly?: boolean;
  price: number;
  wholesalePrice?: number;
  costPrice?: number;
  originalPrice?: number;
  discountPrice?: number;
  discountPercentage?: number;
  isOnOffer?: boolean;
  offerEndsAt?: string;
  offerTitle?: string;
  rating?: number;
  reviewsCount?: number;
  inStock?: boolean;
  stockCount?: number;
  stock?: number;
  minStockAlert?: number;
  image: string;
  images?: string[];
  description?: string;
  specs?: Record<string, string>;
  featured?: boolean;
  isGenuineVerified?: boolean;
  sku?: string;
  barcode?: string;
  warranty?: string;
  tonnage?: string;
  capacity?: string;
  energyRating?: string;
  isVatInclusive?: boolean;
}

export interface LimitedTimeOffer {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  discountPercentage?: number;
  startDate?: string;
  endDate: string;
  isActive: boolean;
  categoryIds?: string[];
  productIds?: string[];
  bannerImage?: string;
  createdAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  price?: number;
  serialNumbers?: string[];
  priceTier?: 'retail' | 'wholesale';
}

export interface OrderItem {
  product: Product;
  productId?: string;
  product_id?: string;
  name?: string;
  image?: string;
  costPrice?: number;
  cost_price?: number;
  quantity: number;
  price?: number;
  serialNumbers?: string[];
  priceTier?: 'retail' | 'wholesale';
}

export interface TrackingTimelineEvent {
  title: string;
  description?: string;
  time: string;
  location?: string;
  completed?: boolean;
}

export interface LoanRepayment {
  id: string;
  amount: number;
  date: string;
  paymentMethod: string;
  receiptNumber?: string;
  recordedBy: string;
  notes?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  userId?: string;
  user_id?: string;
  customerId?: string;
  customer_id?: string;
  customerName: string;
  customer_name?: string;
  customerEmail: string;
  customer_email?: string;
  customerPhone?: string;
  customer_phone?: string;
  phone?: string;
  shippingAddress: string;
  shipping_address?: string;
  city?: string;
  items: OrderItem[];
  totalAmount: number;
  total_amount?: number;
  status: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Completed' | 'Cancelled' | 'transferred-to-pos';
  paymentMethod: string;
  payment_method?: string;
  paymentStatus?: 'Pending' | 'Partial' | 'Paid' | 'Failed';
  payment_status?: string;
  trackingNumber?: string;
  tracking_number?: string;
  courierName?: string;
  courier?: string;
  estimatedDelivery?: string;
  trackingTimeline?: TrackingTimelineEvent[];
  notes?: string;
  deliveryNotes?: string;
  orderType?: 'standard' | 'pos_pre_sale' | 'quotation' | 'proforma' | 'online_to_pos';
  order_type?: string;
  orderSource?: 'web' | 'pos' | 'direct';
  order_source?: string;
  transferredToPos?: boolean;
  transferred_to_pos?: boolean;
  transferredToPosAt?: string;
  transferred_to_pos_at?: string;
  transferredBy?: string;
  transferred_by?: string;
  orbiPaymentRef?: string;
  orbi_payment_ref?: string;
  autoCompletedViaOrbiPay?: boolean;
  auto_completed_via_orbi_pay?: boolean;
  cashierName?: string;
  cashier_name?: string;
  cashierId?: string;
  cashier_id?: string;
  quotationNumber?: string;
  quotation_number?: string;
  validUntil?: string;
  quotationExpiryDate?: string;
  invoiceNumber?: string;
  invoice_number?: string;
  customerTin?: string;
  vatPercentage?: number;
  includeVat?: boolean;
  tax?: number;
  subtotal?: number;
  discount?: number;
  extraCosts?: ExtraCost[];
  isLoan?: boolean;
  is_loan?: boolean;
  downPayment?: number;
  down_payment?: number;
  paidAmount?: number;
  paid_amount?: number;
  outstandingBalance?: number;
  outstanding_balance?: number;
  partialPayments?: LoanRepayment[];
  loanBalance?: number;
  loan_balance?: number;
  deadline?: string;
  loanDueDate?: string;
  loan_due_date?: string;
  loanDueTime?: string;
  loan_due_time?: string;
  loanDueDateTime?: string;
  loan_due_date_time?: string;
  loanGuarantorName?: string;
  loan_guarantor_name?: string;
  loanGuarantorPhone?: string;
  loan_guarantor_phone?: string;
  loanNationalId?: string;
  loan_national_id?: string;
  loanStatus?: 'unpaid' | 'partial' | 'paid' | 'overdue';
  loan_status?: string;
  loanRepayments?: LoanRepayment[];
  loan_repayments?: LoanRepayment[];
  updatedAt?: string;
  updated_at?: string;
}

export interface ExtraCost {
  id?: string;
  name: string;
  amount: number;
}

export interface POSTransaction {
  id: string;
  createdAt: string;
  cashierName: string;
  items: OrderItem[];
  subtotal?: number;
  tax?: number;
  discount?: number;
  extraCosts?: ExtraCost[];
  total?: number;
  totalAmount?: number;
  tenderedAmount?: number;
  changeAmount?: number;
  paymentMethod: string;
  splitPayments?: { method: string; amount: number; reference?: string }[];
  priceTier?: 'retail' | 'wholesale';
  receiptNumber?: string;
  receipt_number?: string;
  customerName?: string;
  customer_name?: string;
  customerPhone?: string;
  customer_phone?: string;
  customerEmail?: string;
  customerTin?: string;
  shippingAddress?: string;
  customerAddress?: string;
  customer_address?: string;
  notes?: string;
  orderReference?: string;
  order_reference?: string;
  vatPercentage?: number;
  includeVat?: boolean;
  status?: 'Completed' | 'Refunded' | 'Parked';
  userId?: string;
  user_id?: string;
  customerId?: string;
  customer_id?: string;
  // Sell by Loan / Credit Extension
  isLoan?: boolean;
  is_loan?: boolean;
  downPayment?: number;
  down_payment?: number;
  paidAmount?: number;
  paid_amount?: number;
  outstandingBalance?: number;
  outstanding_balance?: number;
  partialPayments?: LoanRepayment[];
  loanBalance?: number;
  loan_balance?: number;
  deadline?: string;
  loanDueDate?: string;
  loan_due_date?: string;
  loanDueTime?: string;
  loan_due_time?: string;
  loanDueDateTime?: string;
  loan_due_date_time?: string;
  loanGuarantorName?: string;
  loan_guarantor_name?: string;
  loanGuarantorPhone?: string;
  loan_guarantor_phone?: string;
  loanNationalId?: string;
  loan_national_id?: string;
  loanStatus?: 'unpaid' | 'partial' | 'paid' | 'overdue';
  loan_status?: string;
  loanRepayments?: LoanRepayment[];
  loan_repayments?: LoanRepayment[];
  updatedAt?: string;
  updated_at?: string;
}

export type StaffRole = 'Super Admin' | 'Branch Manager' | 'Cashier / POS Associate' | 'Storekeeper / Dispatch' | 'Staff';

export type StaffPermission = 
  | 'ALL'
  | 'POS_ACCESS'
  | 'VIEW_CATALOG'
  | 'EDIT_PRODUCTS'
  | 'MANAGE_STOCK'
  | 'VIEW_FINANCIALS'
  | 'MANAGE_STAFF'
  | 'MANAGE_SETTINGS'
  | 'MANAGE_LOANS'
  | 'VIEW_AUDIT_LOGS'
  | 'DISPATCH_ORDERS'
  | 'MANAGE_PURCHASES'
  | 'PURCHASE_RETURNS'
  | 'SALE_RETURNS';

// Stock Purchase (Goods Inward from Suppliers)
export interface PurchaseItem {
  id?: string;
  productId: string;
  productName: string;
  sku?: string;
  barcode?: string;
  category?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  purchase_number?: string;
  supplierName: string;
  supplier_name?: string;
  supplierPhone?: string;
  supplier_phone?: string;
  supplierEmail?: string;
  supplier_email?: string;
  invoiceNumber?: string;
  invoice_number?: string;
  items: PurchaseItem[];
  totalAmount: number;
  total_amount?: number;
  paidAmount?: number;
  paid_amount?: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  payment_status?: string;
  paymentMethod: string;
  payment_method?: string;
  notes?: string;
  status: 'Received' | 'Ordered' | 'Cancelled';
  receivedBy?: string;
  received_by?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

// Purchase Return (Debit Note / Return to Supplier)
export interface PurchaseReturnItem {
  id?: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalRefund: number;
  reason?: string;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  return_number?: string;
  purchaseId?: string;
  purchase_id?: string;
  purchaseNumber?: string;
  purchase_number?: string;
  supplierName: string;
  supplier_name?: string;
  items: PurchaseReturnItem[];
  totalAmount: number;
  total_amount?: number;
  refundStatus: 'Refunded' | 'Pending' | 'Credit Note';
  refund_status?: string;
  reason: string;
  notes?: string;
  processedBy?: string;
  processed_by?: string;
  createdAt?: string;
  created_at?: string;
}

// Sale Return (Customer POS Return & Restock / Credit Note)
export interface SaleReturnItem {
  id?: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalRefund: number;
  condition: 'Restockable' | 'Damaged';
  reason?: string;
}

export interface SaleReturn {
  id: string;
  returnNumber: string;
  return_number?: string;
  referenceType: 'pos' | 'order' | 'manual';
  reference_type?: string;
  referenceId?: string;
  reference_id?: string;
  receiptNumber?: string;
  receipt_number?: string;
  customerName?: string;
  customer_name?: string;
  customerPhone?: string;
  customer_phone?: string;
  items: SaleReturnItem[];
  totalRefundAmount: number;
  total_refund_amount?: number;
  refundMethod: 'Cash' | 'Mobile Money' | 'Bank Transfer' | 'Store Credit' | 'Exchange';
  refund_method?: string;
  refundStatus: 'Completed' | 'Pending';
  refund_status?: string;
  reason: string;
  restockItems: boolean;
  restock_items?: boolean;
  notes?: string;
  processedBy?: string;
  processed_by?: string;
  createdAt?: string;
  created_at?: string;
}

export interface Staff {
  id: string;
  name: string;
  role: StaffRole | string;
  email: string;
  phone?: string;
  status: 'Active' | 'Inactive';
  avatar?: string;
  permissions?: (StaffPermission | string)[];
  lastLogin?: string;
  createdAt?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: 
    | 'PRODUCT_CREATED'
    | 'PRODUCT_UPDATED'
    | 'PRODUCT_DELETED'
    | 'PRICE_CHANGED'
    | 'STOCK_ADJUSTED'
    | 'POS_SALE_COMPLETED'
    | 'POS_SALE_VOIDED'
    | 'LOAN_CREATED'
    | 'LOAN_REPAYMENT'
    | 'ORDER_CREATED'
    | 'ORDER_STATUS_UPDATED'
    | 'DISCOUNT_APPLIED'
    | 'STAFF_ADDED'
    | 'STAFF_UPDATED'
    | 'STAFF_PERMISSIONS_CHANGED'
    | 'STAFF_DELETED'
    | 'SETTINGS_UPDATED'
    | 'NOTIFICATION_DISPATCHED'
    | 'BULK_STOCK_UPDATED'
    | 'PURCHASE_CREATED'
    | 'PURCHASE_RETURN_CREATED'
    | 'SALE_RETURN_CREATED'
    | 'EXPORT_DATA'
    | string;
  targetId?: string;
  targetType?: 'product' | 'order' | 'pos_transaction' | 'loan' | 'staff' | 'settings' | 'notification' | 'purchase' | 'purchase_return' | 'sales_return' | 'system';
  details: string;
  changesSummary?: { field: string; oldVal: any; newVal: any }[];
  ipAddress?: string;
}

export interface NotificationLog {
  id: string;
  timestamp: string;
  recipientPhone: string;
  recipientName?: string;
  channel: 'SMS' | 'WhatsApp';
  type: 'ORDER_CONFIRMATION' | 'DISPATCH_UPDATE' | 'LOAN_REMINDER' | 'RECEIPT_SHARE' | 'CUSTOM';
  status: 'SENT' | 'DELIVERED' | 'QUEUED' | 'FAILED';
  messageBody: string;
  orderId?: string;
  posTransactionId?: string;
  sentBy?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  totalOrders: number;
  totalItemsPurchased?: number;
  lifetimeValue: number;
  lastOrder?: string;
  notes?: string;
  tier?: 'Platinum VIP' | 'Gold VIP' | 'Silver' | 'Standard';
  registeredAt?: string;
}

export interface User {
  id: string;
  email: string;
  displayName?: string;
  fullName?: string;
  full_name?: string;
  role: 'admin' | 'customer' | StaffRole | string;
  permissions?: (StaffPermission | string)[];
  avatarUrl?: string;
  address?: string;
  phone?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName?: string;
  fullName?: string;
  full_name?: string;
  role: 'admin' | 'customer' | StaffRole | string;
  permissions?: (StaffPermission | string)[];
  avatarUrl?: string;
  address?: string;
  city?: string;
  phone?: string;
  createdAt?: string;
}

export interface PaymentMethodSetting {
  id: string;
  type: string;
  provider: string;
  accountName: string;
  accountNumber: string;
  instructions?: string;
  isActive: boolean;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  tin: string;
  vrn: string;
  address: string;
  phone: string;
  email: string;
  bankName: string;
  bankAccount: string;
  bankSwift: string;
  mobileMoneyNumber: string;
  mobileMoneyName: string;
  whatsappNumber: string;
  announcementText: string;
  showAnnouncement: boolean;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  heroLayout?: 'centered' | 'side-by-side' | 'full-banner' | 'modern-card' | 'split' | 'minimal' | 'bold';
  logoUrl?: string;
  paymentMethods: PaymentMethodSetting[];
  fontFamily?: string;
  primaryColor?: string;
  offerEnabled?: boolean;
  offerTitle?: string;
  offerSubtitle?: string;
  offerEndsAt?: string;
  offerBadgeText?: string;
  offerDiscountPercentage?: number;
  vatPercentage?: number;
  // SEO & Search Engine Optimization Metadata
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  seoKeywords?: string;
  ogImage?: string;
  ogType?: string;
  twitterHandle?: string;
  twitterCardType?: 'summary' | 'summary_large_image';
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  googleSiteVerification?: string;
  bingSiteVerification?: string;
  structuredDataEnabled?: boolean;
  searchBreadcrumbsEnabled?: boolean;
  autoSeoEnabled?: boolean;
  blockedIPs?: string[];
}


export function formatTZS(amount: number): string {
  return new Intl.NumberFormat('en-TZ', {
    style: 'currency',
    currency: 'TZS',
    maximumFractionDigits: 0,
  }).format(amount || 0).replace('TZS', 'TZS ');
}

export function formatToGMT3(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return 'N/A';
  try {
    let raw = String(dateInput).trim();
    // Clean any pre-existing EAT suffix
    raw = raw.replace(/\s*(EAT|GMT\+3|\+03:00)$/i, '').trim();

    let date: Date;
    if (dateInput instanceof Date) {
      date = dateInput;
    } else if (typeof dateInput === 'number') {
      date = new Date(dateInput);
    } else if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(:\d{2})?$/.test(raw)) {
      // String like "2026-08-28 12:04:11" stored without timezone designator -> parse as UTC
      date = new Date(raw.replace(' ', 'T') + 'Z');
    } else {
      date = new Date(raw);
    }

    if (isNaN(date.getTime())) return String(dateInput);
    
    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    };
    const formatter = new Intl.DateTimeFormat('en-GB', options);
    const parts = formatter.formatToParts(date);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const year = map.year || '2026';
    const month = map.month || '01';
    const day = map.day || '01';
    const hour = map.hour || '00';
    const minute = map.minute || '00';
    const second = map.second || '00';
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  } catch (err) {
    return String(dateInput);
  }
}

/**
 * Returns formatted date components in East Africa Time (EAT, UTC+3)
 */
export function getEATCurrentParts(now: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(now);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return {
    year: map.year || '2026',
    yy: (map.year || '2026').slice(-2),
    mm: map.month || '01',
    dd: map.day || '01',
    hh: map.hour || '00',
    mn: map.minute || '00',
    ss: map.second || '00',
    dateKey: `${map.year}-${map.month}-${map.day}`,
    formatted: `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`
  };
}

export const BRAND_LOGO_URL = 'https://ukwkseawcdwbpsjnwrut.supabase.co/storage/v1/object/public/genuine_electronics/Genuine%20Electronics%203D%2002.png';

/**
 * Global feature flag for Orbi Pay payment integration.
 * Keep `false` while Orbi Pay is coming soon; set to `true` when ready to enable everywhere.
 */
export const ORBI_PAY_ENABLED = false;

export function isOrbiPayMethod(
  method: { id?: string; type?: string; provider?: string; name?: string } | null | undefined
): boolean {
  if (!method) return false;
  const combined = `${method.id || ''} ${method.type || ''} ${method.provider || ''} ${method.name || ''}`.toLowerCase();
  return combined.includes('orbi');
}

// =========================================================================
// VISITOR & TRAFFIC ANALYTICS TYPES (2-MONTH RETENTION SPEC)
// =========================================================================

export type VisitorInteractionType = 
  | 'PAGE_VIEW'
  | 'PRODUCT_VIEW'
  | 'SEARCH'
  | 'CATEGORY_FILTER'
  | 'BRAND_FILTER'
  | 'ADD_TO_CART'
  | 'REMOVE_FROM_CART'
  | 'EXPRESS_BUY_OPEN'
  | 'CHECKOUT_INITIATED'
  | 'ORDER_PLACED'
  | 'WHATSAPP_CLICK'
  | 'COMPARE_PRODUCT';

export interface VisitorLog {
  id: string;
  visitorId: string;
  sessionId: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  interactionType: VisitorInteractionType;
  productId?: string;
  productName?: string;
  productPrice?: number;
  productCategory?: string;
  productBrand?: string;
  productImage?: string;
  searchQuery?: string;
  searchResultsCount?: number;
  categoryFilter?: string;
  brandFilter?: string;
  quantity?: number;
  orderId?: string;
  pageUrl?: string;
  referrer?: string;
  deviceType?: 'Mobile' | 'Desktop' | 'Tablet' | 'Unknown';
  browser?: string;
  os?: string;
  ipAddress?: string;
  country?: string;
  city?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface VisitorTopProduct {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  image?: string;
  views: number;
  cartAdds: number;
  conversions: number;
  conversionRate: number; // percentage
  topCorrelatedSearches?: { query: string; matchCount: number; percentage: number }[];
  searchAssistedViews?: number;
  isTrending?: boolean;
  trendScore?: number; // 0-100 composite score
}

export interface VisitorTopSearch {
  query: string;
  count: number;
  resultsCountAvg: number;
  lastSearched: string;
}

export interface VisitorDailyTraffic {
  date: string;
  visitors: number;
  uniqueVisitors: number;
  productViews: number;
  searches: number;
  cartAdds: number;
  orders: number;
}

export interface LiveActiveVisitor {
  visitorId: string;
  sessionId: string;
  lastSeen: string;
  secondsAgo: number;
  pageUrl: string;
  deviceType: 'Mobile' | 'Desktop' | 'Tablet';
  browser: string;
  os?: string;
  ipAddress?: string;
  userName?: string;
  userEmail?: string;
  isAdmin?: boolean;
}

export interface VisitorAnalyticsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  uniqueVisitorsToday: number;
  uniqueVisitorsWeek: number;
  uniqueVisitorsMonth: number;
  liveOnlineNow?: number;
  liveCustomersOnline?: number;
  liveVisitors15m: number;
  activeOnlineVisitors?: LiveActiveVisitor[];
  totalProductViews: number;
  totalSearches: number;
  totalCartAdds: number;
  totalOrdersPlaced: number;
  conversionRate: number;
  cartToOrderRate: number;
  topSearches: VisitorTopSearch[];
  topProducts: VisitorTopProduct[];
  topCategories: { category: string; count: number; percentage: number }[];
  deviceBreakdown: { device: string; count: number; percentage: number }[];
  browserBreakdown: { browser: string; count: number; percentage: number }[];
  dailyTraffic: VisitorDailyTraffic[];
  activityHeatmap?: VisitorActivityHeatmapData;
  retentionInfo: {
    maxRetentionDays: number;
    retentionPolicy: string;
    totalLogsStored: number;
    oldestLogDate?: string;
    newestLogDate?: string;
  };
}

export interface VisitorActivityHeatmapCell {
  dayIndex: number; // 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun
  dayName: string; // 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'
  dayFullName: string; // 'Monday', 'Tuesday', ...
  hour: number; // 0..23
  hourLabel: string; // '12 AM', '1 AM', ... '11 PM'
  count: number;
  uniqueVisitors: number;
  intensity: number; // 0.0 to 1.0
  productViews: number;
  searches: number;
  cartAdds: number;
  orders: number;
}

export interface VisitorActivityHeatmapData {
  cells: VisitorActivityHeatmapCell[];
  peakDay: string;
  peakDayCount: number;
  peakHour: string;
  peakHourCount: number;
  peakTimeWindow: string;
  recommendedPromoWindow: string;
  quietMaintenanceWindow: string;
  serverLoadRating: 'OPTIMAL' | 'MODERATE' | 'HEAVY' | 'PEAK_LOAD';
  totalHeatmapInteractions: number;
  busiestDayIndex: number;
  busiestHour: number;
  currentDayIndex?: number;
  currentDayName?: string;
  currentHour?: number;
  hourlyDistribution: { hour: number; hourLabel: string; count: number }[];
  dailyDistribution: { dayIndex: number; dayName: string; count: number }[];
}

export interface VisitorFilterOptions {
  productId?: string;
  interactionType?: VisitorInteractionType | 'ALL';
  searchQuery?: string;
  deviceType?: string;
  timeframe?: 'today' | 'yesterday' | '7days' | '30days' | '60days' | 'all';
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface OrbiPaymentIntent {
  paymentRef: string;
  gatewayTransactionId?: string;
  orderId?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
  mode: 'live' | 'sandbox';
  merchantId: string;
  qrPayload: string;
  checkoutUrl?: string;
  customerPhone?: string;
  customerName?: string;
  cashierName?: string;
  items?: OrderItem[];
  posTransactionId?: string;
  createdAt: string;
  completedAt?: string;
}
