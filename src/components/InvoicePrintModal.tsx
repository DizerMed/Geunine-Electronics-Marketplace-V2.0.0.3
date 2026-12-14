import React from 'react';
import { Order, POSTransaction, StoreSettings, UserProfile } from '../types';
import { InvoiceGenerator } from './InvoiceGenerator';

export interface InvoicePrintModalProps {
  order: Order;
  onClose: () => void;
  storeSettings?: StoreSettings;
  autoPrint?: boolean;
  defaultIncludeVat?: boolean;
  defaultDocType?: 'tax' | 'proforma' | 'delivery';
  defaultInvoiceFormat?: 'complete' | 'simple';
  isClientView?: boolean;
  hideTypeSwitcher?: boolean;
  onUpdateOrder?: (order: Order) => void;
  profiles?: UserProfile[];
  orders?: Order[];
  posTransactions?: POSTransaction[];
  isRegisteredCustomer?: boolean;
  customerOutstandingDebit?: number;
  customerOutstandingLoansCount?: number;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({ 
  order, 
  onClose, 
  storeSettings,
  autoPrint = false,
  defaultIncludeVat,
  defaultDocType,
  defaultInvoiceFormat,
  isClientView = false,
  hideTypeSwitcher = false,
  onUpdateOrder,
  profiles,
  orders,
  posTransactions,
  isRegisteredCustomer,
  customerOutstandingDebit,
  customerOutstandingLoansCount,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 md:p-6 overflow-y-auto">
      <div className="bg-slate-900 rounded-3xl shadow-2xl border border-slate-700/80 w-full max-w-5xl max-h-[95vh] h-[95vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto">
        <InvoiceGenerator
          order={order}
          onClose={onClose}
          storeSettings={storeSettings}
          autoPrint={autoPrint}
          defaultIncludeVat={defaultIncludeVat}
          defaultDocType={defaultDocType}
          defaultInvoiceFormat={defaultInvoiceFormat}
          isClientView={isClientView}
          hideTypeSwitcher={hideTypeSwitcher}
          onUpdateOrder={onUpdateOrder}
          profiles={profiles}
          orders={orders}
          posTransactions={posTransactions}
          isRegisteredCustomer={isRegisteredCustomer}
          customerOutstandingDebit={customerOutstandingDebit}
          customerOutstandingLoansCount={customerOutstandingLoansCount}
          showControls={true}
          className="h-full flex flex-col min-h-0"
        />
      </div>
    </div>
  );
};

export { InvoiceGenerator };
export default InvoicePrintModal;
