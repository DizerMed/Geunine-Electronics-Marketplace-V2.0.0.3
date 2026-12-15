import { POSTransaction } from '../types';

/**
 * Robustly resolves the customer / debtor name for any transaction or loan record.
 * Handles diverse database formats, object shapes, fallback fields, and guarantors.
 */
export function getLoanCustomerName(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): string {
  if (!tx) return 'Walk-in Customer';

  // 1. Direct customer name fields
  const directName = tx.customerName || tx.customer_name || tx.clientName || tx.client_name || tx.buyerName || tx.buyer_name;
  if (
    directName &&
    typeof directName === 'string' &&
    directName.trim() &&
    String(directName || '').trim().toLowerCase() !== 'walk-in customer' &&
    String(directName || '').trim().toLowerCase() !== 'walk-in' &&
    !directName.trim().startsWith('Debtor (') &&
    !directName.trim().startsWith('Customer (')
  ) {
    return directName.trim();
  }

  // 2. Customer object
  if (tx.customer) {
    if (typeof tx.customer === 'string' && tx.customer.trim() && tx.customer.trim().toLowerCase() !== 'walk-in customer' && tx.customer.trim().toLowerCase() !== 'walk-in') {
      return tx.customer.trim();
    }
    if (typeof tx.customer === 'object') {
      const cName = tx.customer.name || tx.customer.fullName || tx.customer.customerName || tx.customer.full_name;
      if (cName && typeof cName === 'string' && cName.trim() && cName.trim().toLowerCase() !== 'walk-in customer') {
        return cName.trim();
      }
    }
  }

  // 3. Shipping address object or string
  if (tx.shippingAddress) {
    if (typeof tx.shippingAddress === 'object') {
      const sName = (tx.shippingAddress as any).fullName || (tx.shippingAddress as any).name || (tx.shippingAddress as any).customerName;
      if (sName && typeof sName === 'string' && sName.trim()) {
        return sName.trim();
      }
    } else if (typeof tx.shippingAddress === 'string' && tx.shippingAddress.trim() && !tx.shippingAddress.startsWith('{')) {
      const parts = tx.shippingAddress.split(',');
      if (parts[0] && parts[0].trim().length > 2 && !String(parts[0] || '').toLowerCase().includes('street') && !String(parts[0] || '').toLowerCase().includes('house')) {
        return parts[0].trim();
      }
    }
  }

  // 4. Fallback to directName if provided
  if (directName && typeof directName === 'string' && directName.trim() && String(directName || '').trim().toLowerCase() !== 'walk-in') {
    return directName.trim();
  }

  // 5. Fallback to Guarantor Name if available
  if (tx.loanGuarantorName && typeof tx.loanGuarantorName === 'string' && tx.loanGuarantorName.trim()) {
    return `${tx.loanGuarantorName.trim()} (Guarantor)`;
  }

  return 'Walk-in Customer';
}

/**
 * Robustly resolves the customer phone number for any loan transaction record.
 */
export function getLoanCustomerPhone(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): string {
  if (!tx) return '';
  const phone =
    tx.customerPhone ||
    tx.customer_phone ||
    tx.customerphone ||
    (typeof tx.customer === 'object' ? (tx.customer as any)?.phone || (tx.customer as any)?.telephone : '') ||
    tx.loanGuarantorPhone ||
    tx.loan_guarantor_phone ||
    tx.phone ||
    '';
  return typeof phone === 'string' ? phone.trim() : String(phone || '').trim();
}

/**
 * Robustly resolves the payment deadline / due date for any transaction or loan record.
 * Handles ISO strings, dates, YYYY-MM-DD, and snake_case / camelCase column variations.
 */
export function getLoanDueDate(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): string {
  if (!tx) return '';
  if (tx.isLoan === false || tx.is_loan === false) return '';
  if (!isLoanTransaction(tx) && !tx.loanDueDate && !tx.loan_due_date && !tx.loanduedate) return '';

  const dateVal =
    tx.loanDueDate ||
    tx.loan_due_date ||
    tx.loanduedate ||
    tx.loanDueDateTime ||
    tx.loan_due_date_time ||
    tx.dueDate ||
    tx.due_date ||
    (tx.metadata && (tx.metadata.loanDueDate || tx.metadata.loan_due_date)) ||
    '';

  const rawStr = typeof dateVal === 'string' ? dateVal.trim() : String(dateVal || '').trim();
  if (!rawStr) return '';

  // Extract YYYY-MM-DD if ISO timestamp
  if (rawStr.includes('T')) {
    return rawStr.split('T')[0];
  }
  return rawStr;
}

/**
 * Robustly resolves National ID / NIN for a loan transaction.
 */
export function getLoanNationalId(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): string {
  if (!tx) return '';
  if (tx.isLoan === false || tx.is_loan === false) return '';
  const val =
    tx.loanNationalId ||
    tx.loan_national_id ||
    tx.loannationalid ||
    tx.nationalId ||
    tx.national_id ||
    '';
  return typeof val === 'string' ? val.trim() : String(val || '').trim();
}

/**
 * Robustly resolves Guarantor information for a loan transaction.
 */
export function getLoanGuarantor(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): { name: string; phone: string } {
  if (!tx) return { name: '', phone: '' };
  if (tx.isLoan === false || tx.is_loan === false) return { name: '', phone: '' };
  const name = String(
    tx.loanGuarantorName ||
    tx.loan_guarantor_name ||
    tx.loanguarantorname ||
    tx.guarantorName ||
    tx.guarantor_name ||
    ''
  ).trim();

  const phone = String(
    tx.loanGuarantorPhone ||
    tx.loan_guarantor_phone ||
    tx.loanguarantorphone ||
    tx.guarantorPhone ||
    tx.guarantor_phone ||
    ''
  ).trim();

  return { name, phone };
}

/**
 * Determines whether a transaction or order is a credit / loan / debt contract or has partial payment balance.
 */
export function isLoanTransaction(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): boolean {
  if (!tx) return false;

  const pm = String(tx.paymentMethod || tx.payment_method || '').toLowerCase();
  const isCreditCard = pm.includes('credit card') || pm.includes('card') || pm.includes('visa') || pm.includes('mastercard');
  const isStandardCashOrMobile = pm.includes('cash') || pm.includes('m-pesa') || pm.includes('mpesa') || pm.includes('tigo') || pm.includes('airtel') || pm.includes('halo') || pm.includes('bank') || pm.includes('transfer') || pm.includes('orbi');

  const hasExplicitLoanKeyword = 
    pm.includes('loan') ||
    pm.includes('installment') ||
    pm.includes('mkopo') ||
    pm.includes('debt') ||
    pm.includes('deni') ||
    pm.includes('store credit') ||
    (pm.includes('credit') && !isCreditCard);

  if ((isCreditCard || isStandardCashOrMobile) && !hasExplicitLoanKeyword) {
    return false;
  }

  if (hasExplicitLoanKeyword) {
    return true;
  }

  if (tx.isLoan === false || tx.is_loan === false) return false;
  if (tx.isLoan === true || tx.is_loan === true) return true;

  const ps = String(tx.paymentStatus || tx.payment_status || '').toLowerCase();
  if (ps === 'partial' || ps.includes('partial')) return true;

  const loanBal = Number(tx.loanBalance ?? tx.loan_balance ?? tx.outstandingBalance ?? tx.outstanding_balance ?? 0);
  if (loanBal > 0) return true;

  const reps = tx.loanRepayments || tx.loan_repayments || tx.partialPayments || tx.partial_payments;
  if (Array.isArray(reps) && reps.length > 0) return true;

  return false;
}

export interface LoanMeta {
  total: number;
  initialDeposit: number;
  repaymentsSum: number;
  totalPaid: number;
  remainingBalance: number;
  dueDate: string;
  nationalId: string;
  guarantorName: string;
  guarantorPhone: string;
  isOverdue: boolean;
  computedStatus: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

/**
 * Calculates current loan balance, repayments sum, status, and overdue markers.
 */
export function computeLoanMeta(tx: Partial<POSTransaction> & Record<string, any> | null | undefined): LoanMeta {
  if (!tx) {
    return {
      total: 0,
      initialDeposit: 0,
      repaymentsSum: 0,
      totalPaid: 0,
      remainingBalance: 0,
      dueDate: '',
      nationalId: '',
      guarantorName: '',
      guarantorPhone: '',
      isOverdue: false,
      computedStatus: 'unpaid'
    };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const total = Number(tx.total ?? tx.totalAmount ?? tx.total_amount ?? 0);

  const repaymentsList: any[] = tx.loanRepayments || tx.loan_repayments || tx.partialPayments || tx.partial_payments || [];
  const repaymentsSum = repaymentsList.reduce((sum: number, r: any) => sum + (Number(r?.amount) || 0), 0);

  // Consider downPayment or paidAmount if repaymentsList is empty
  let initialDeposit = Number(tx.downPayment ?? tx.down_payment ?? 0);
  if (initialDeposit === 0 && tx.paidAmount !== undefined) {
    initialDeposit = Math.max(0, Number(tx.paidAmount) - repaymentsSum);
  } else if (initialDeposit === 0 && tx.paid_amount !== undefined) {
    initialDeposit = Math.max(0, Number(tx.paid_amount) - repaymentsSum);
  }

  const totalPaid = Math.min(total, initialDeposit + repaymentsSum);
  const calculatedRemBal = Math.max(0, total - totalPaid);

  const isExplicitlyPaid =
    tx.loanStatus === 'paid' ||
    tx.loan_status === 'paid' ||
    tx.paymentStatus === 'Paid' ||
    tx.payment_status === 'Paid';

  let remainingBalance = calculatedRemBal;
  if (repaymentsSum === 0 && initialDeposit === 0) {
    const rawBal = tx.loanBalance ?? tx.loan_balance ?? tx.outstandingBalance ?? tx.outstanding_balance;
    if (rawBal !== undefined && rawBal !== null) {
      const numRawBal = Number(rawBal);
      if (numRawBal > 0 || isExplicitlyPaid || total <= 0) {
        remainingBalance = Math.max(0, numRawBal);
      }
    }
  }

  const dueDate = getLoanDueDate(tx);
  const nationalId = getLoanNationalId(tx);
  const guarantor = getLoanGuarantor(tx);

  const isOverdue = Boolean(dueDate && dueDate < todayStr && remainingBalance > 0);

  let computedStatus: 'paid' | 'partial' | 'unpaid' | 'overdue' = 'unpaid';
  if (remainingBalance <= 0 && (total > 0 || initialDeposit > 0 || repaymentsSum > 0 || tx.paymentStatus === 'Paid' || tx.loanStatus === 'paid')) {
    computedStatus = 'paid';
  } else if (isOverdue) {
    computedStatus = 'overdue';
  } else if (totalPaid > 0 && remainingBalance > 0) {
    computedStatus = 'partial';
  } else {
    computedStatus = 'unpaid';
  }

  return {
    total,
    initialDeposit,
    repaymentsSum,
    totalPaid,
    remainingBalance,
    dueDate,
    nationalId,
    guarantorName: guarantor.name,
    guarantorPhone: guarantor.phone,
    isOverdue,
    computedStatus,
  };
}

export interface CustomerDebitSummary {
  isRegistered: boolean;
  matchedProfile: any | null;
  totalOutstandingDebit: number;
  otherOutstandingDebit: number;
  unpaidCount: number;
  overdueCount: number;
  otherUnpaidCount: number;
  otherOverdueCount: number;
}

/**
 * Computes whether a customer is registered (in profiles) and sums their total outstanding debits
 * across both POS transactions and online orders without double-counting linked records.
 */
export function computeCustomerOutstandingDebit(params: {
  customerId?: string;
  name?: string;
  phone?: string;
  email?: string;
  profiles?: any[];
  orders?: any[];
  posTransactions?: any[];
  excludeRecordId?: string;
  forceRegistered?: boolean;
}): CustomerDebitSummary {
  const {
    customerId = '',
    name = '',
    phone = '',
    email = '',
    profiles = [],
    orders = [],
    posTransactions = [],
    excludeRecordId = '',
    forceRegistered = false,
  } = params || {};

  const getDigits = (val: unknown): string => String(val || '').replace(/[^0-9]/g, '');
  const isPhoneMatch = (p1: unknown, p2: unknown): boolean => {
    const d1 = getDigits(p1);
    const d2 = getDigits(p2);
    if (!d1 || !d2 || d1.length < 6 || d2.length < 6) return false;
    if (d1 === d2) return true;
    const s1 = d1.slice(-8);
    const s2 = d2.slice(-8);
    return s1.length === 8 && s1 === s2;
  };
  const ignoredEmails = new Set([
    'customer@example.com',
    'walkin@example.com',
    'none@example.com',
    'na@example.com',
    'n/a',
    '',
  ]);
  const rawEmailLower = String(email || '').trim().toLowerCase();
  const cleanEmail = ignoredEmails.has(rawEmailLower) ? '' : rawEmailLower;
  const cleanId = String(customerId || '').trim();
  const cleanName = String(name || '').trim().toLowerCase();
  const ignoredNames = new Set(['walk-in customer', 'walk-in', 'counter customer', 'valued customer', 'customer', '']);

  const isNameExactMatch = (n1: unknown): boolean => {
    if (!cleanName || cleanName.length < 3 || ignoredNames.has(cleanName)) return false;
    const s1 = String(n1 || '').trim().toLowerCase();
    if (!s1 || ignoredNames.has(s1)) return false;
    return s1 === cleanName;
  };

  const hasCustomerIdentity = Boolean(
    cleanId ||
    cleanEmail ||
    getDigits(phone).length >= 6 ||
    (cleanName.length >= 3 && !ignoredNames.has(cleanName))
  );

  if (!hasCustomerIdentity) {
    return {
      isRegistered: false,
      matchedProfile: null,
      totalOutstandingDebit: 0,
      otherOutstandingDebit: 0,
      unpaidCount: 0,
      overdueCount: 0,
      otherUnpaidCount: 0,
      otherOverdueCount: 0,
    };
  }

  const matchedProfile =
    (profiles || []).find((p) => {
      if (!p) return false;
      const pId = String(p.id || '').trim();
      const rawPEmail = String(p.email || '').trim().toLowerCase();
      const pEmail = ignoredEmails.has(rawPEmail) ? '' : rawPEmail;
      const pPhone = p.phone || p.phone_number || '';
      const pName = p.fullName || p.full_name || p.displayName || p.name || '';
      return Boolean(
        (cleanId && pId && pId === cleanId) ||
        (cleanEmail && pEmail && pEmail === cleanEmail) ||
        (phone && isPhoneMatch(pPhone, phone)) ||
        isNameExactMatch(pName)
      );
    }) || null;

  const isRegistered = Boolean(matchedProfile || forceRegistered);

  // Build expanded customer matchers using matchedProfile details too if available
  const matchIds = new Set<string>([cleanId, String(matchedProfile?.id || '').trim()].filter(Boolean));
  const rawMatchedEmail = String(matchedProfile?.email || '').trim().toLowerCase();
  const matchedProfileEmail = ignoredEmails.has(rawMatchedEmail) ? '' : rawMatchedEmail;
  const matchEmails = new Set<string>([cleanEmail, matchedProfileEmail].filter(Boolean));
  const matchPhones = [phone, matchedProfile?.phone, matchedProfile?.phone_number].filter((v) => getDigits(v).length >= 6);
  const matchNames = new Set<string>(
    [cleanName, String(matchedProfile?.fullName || matchedProfile?.full_name || matchedProfile?.displayName || matchedProfile?.name || '').trim().toLowerCase()]
      .filter((n) => n.length >= 3 && !ignoredNames.has(n))
  );

  const recordMatchesCustomer = (rec: any): boolean => {
    if (!rec) return false;
    const rId = String(rec.customerId || rec.customer_id || rec.userId || rec.user_id || '').trim();
    const rawREmail = String(rec.customerEmail || rec.customer_email || '').trim().toLowerCase();
    const rEmail = ignoredEmails.has(rawREmail) ? '' : rawREmail;
    const rPhone = rec.customerPhone || rec.customer_phone || rec.phone || '';
    const rName = getLoanCustomerName(rec).trim().toLowerCase();

    if (rId && matchIds.has(rId)) return true;
    if (rEmail && matchEmails.has(rEmail)) return true;
    if (rPhone && matchPhones.some((mp) => isPhoneMatch(rPhone, mp))) return true;
    if (rName && !ignoredNames.has(rName) && matchNames.has(rName)) return true;
    return false;
  };

  let totalOutstandingDebit = 0;
  let otherOutstandingDebit = 0;
  let unpaidCount = 0;
  let overdueCount = 0;
  let otherUnpaidCount = 0;
  let otherOverdueCount = 0;
  const linkedOrderIdsFromPos = new Set<string>();

  (posTransactions || []).forEach((tx) => {
    if (!tx) return;
    const status = String(tx.status || '').toLowerCase();
    if (status === 'cancelled' || status === 'refunded') return;
    if (!recordMatchesCustomer(tx)) return;
    if (!isLoanTransaction(tx)) return;

    const meta = computeLoanMeta(tx);
    if (meta.remainingBalance > 0) {
      totalOutstandingDebit += meta.remainingBalance;
      unpaidCount += 1;
      if (meta.isOverdue) overdueCount += 1;
      const isExcluded = Boolean(
        excludeRecordId &&
        (tx.id === excludeRecordId || tx.orderReference === excludeRecordId || tx.order_reference === excludeRecordId)
      );
      if (!isExcluded) {
        otherOutstandingDebit += meta.remainingBalance;
        otherUnpaidCount += 1;
        if (meta.isOverdue) otherOverdueCount += 1;
      }
      const ref = String(tx.orderReference || tx.order_reference || '').trim();
      if (ref) linkedOrderIdsFromPos.add(ref);
    }
  });

  (orders || []).forEach((ord) => {
    if (!ord) return;
    const status = String(ord.status || '').toLowerCase();
    if (status === 'cancelled' || status === 'refunded') return;
    if (linkedOrderIdsFromPos.has(String(ord.id || '').trim())) return;
    if (!recordMatchesCustomer(ord)) return;
    if (!isLoanTransaction(ord)) return;

    const meta = computeLoanMeta(ord);
    if (meta.remainingBalance > 0) {
      totalOutstandingDebit += meta.remainingBalance;
      unpaidCount += 1;
      if (meta.isOverdue) overdueCount += 1;
      const isExcluded = Boolean(excludeRecordId && ord.id === excludeRecordId);
      if (!isExcluded) {
        otherOutstandingDebit += meta.remainingBalance;
        otherUnpaidCount += 1;
        if (meta.isOverdue) otherOverdueCount += 1;
      }
    }
  });

  return {
    isRegistered,
    matchedProfile,
    totalOutstandingDebit,
    otherOutstandingDebit,
    unpaidCount,
    overdueCount,
    otherUnpaidCount,
    otherOverdueCount,
  };
}

