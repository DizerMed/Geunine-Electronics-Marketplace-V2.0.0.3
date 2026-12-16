import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Product, Order, CustomerProfile, UserProfile, StoreSettings } from "../../../types";
import { exportSalesToCSV } from "../../../utils/exportData";
import { customAlert, customConfirm } from '../../../utils/dialog';
import {
  Users,
  Search,
  Download,
  Star,
  Award,
  Mail,
  Phone,
  MapPin,
  Eye,
  ShoppingCart,
  MessageCircle,
  Truck,
  Package,
  X,
  CheckCircle,
  Trash2,
  Key,
  Calendar,
  ArrowUpRight,
  Filter,
  Activity,
  UserCheck,
  UserPlus,
  RefreshCw,
  DollarSign
} from "lucide-react";
import { formatTzPhone } from "../../../utils/phoneFormat";

export interface AdminCustomersTabProps {
  profiles?: UserProfile[];
  orders?: Order[];
  isDark: boolean;
  cardBg: string;
  textTitle: string;
  textSub: string;
  inputBg: string;
  modalBg?: string;
  tableHeaderBg?: string;
  tableRowHover?: string;
  formatTZS: (val: number) => string;
  updateOrderStatus?: (orderId: string, status: Order["status"]) => Promise<void> | void;
  onOpenDispatch?: (order: Order) => void;
  deleteCustomerProfile?: (customerId: string) => Promise<void> | void;
  onRegisterCustomer?: (profile: UserProfile) => Promise<any> | void;
  showAlert?: (title: string, msg: string, type?: any) => void;
  resetCustomerPassword?: (customerId: string, newPassword?: string, email?: string) => Promise<any> | void;
  deleteCustomer?: (customerId: string, email?: string) => Promise<any> | void;
  deleteUser?: (customerId: string, email?: string) => Promise<any> | void;
  setSelectedCustomerForCrm: (cust: (CustomerProfile & { ordersList: Order[] }) | null) => void;
  setResetPasswordCustomer: (cust: any) => void;
  setNewCustomerPasswordInput: (val: string) => void;
  setCustomerResetSuccessMessage: (val: string | null) => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  profiles = [],
  orders = [],
  isDark,
  cardBg,
  textTitle,
  textSub,
  inputBg,
  modalBg = isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900",
  tableHeaderBg = isDark ? "bg-slate-900 border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-500",
  tableRowHover = isDark ? "hover:bg-slate-800" : "hover:bg-slate-50",
  formatTZS,
  updateOrderStatus,
  onOpenDispatch,
  deleteCustomerProfile,
  onRegisterCustomer,
  showAlert,
  resetCustomerPassword,
  deleteCustomer,
  deleteUser,
  setSelectedCustomerForCrm,
  setResetPasswordCustomer,
  setNewCustomerPasswordInput,
  setCustomerResetSuccessMessage
}) => {
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [customerTierFilter, setCustomerTierFilter] = useState("All");
  const [customerSortBy, setCustomerSortBy] = useState<"lifetimeValue" | "totalOrders" | "lastOrder" | "name">("lifetimeValue");
  const [customerCrmNotes, setCustomerCrmNotes] = useState("");
  const [isSavingCustomerNotes, setIsSavingCustomerNotes] = useState(false);

  // Manual Customer Registration Modal State
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [regFullName, setRegFullName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCity, setRegCity] = useState("");
  const [regAddress, setRegAddress] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  // Compute Aggregated Customers from Profiles and Orders

          const map = new Map<string, CustomerProfile & { ordersList: Order[] }>();



          // Ingest profiles

          (profiles || []).forEach((p) => {
            if (!p) return;

            const rawEmail = String(p.email || '').trim();
            const cleanEmail = rawEmail.toLowerCase();
            const mapKey = cleanEmail || `profile:${p.id}`;
            const displayName = p.fullName || p.full_name || p.displayName || (rawEmail ? rawEmail.split('@')[0] : '') || p.phone || 'Customer';

            map.set(mapKey, {

              id: p.id,

              name: displayName,

              email: rawEmail,

              phone: p.phone || (p as any).phone_number || '',

              address: p.address || '',

              city: (p as any).city || '',

              totalOrders: 0,

              totalItemsPurchased: 0,

              lifetimeValue: 0,

              lastOrder: undefined,

              notes: '',

              tier: 'Standard',

              registeredAt: (p as any).created_at || (p as any).createdAt,

              ordersList: [],

            });

          });



          // Ingest Orders
          (orders || []).forEach((ord) => {
            if (!ord) return;

            const email = (ord.customerEmail || ord.customer_email || '').toLowerCase().trim();
            const phone = (ord.customerPhone || ord.customer_phone || ord.phone || '').trim();
            const customerId = String(ord.customerId || ord.customer_id || ord.userId || ord.user_id || '').trim();

            let cust: (CustomerProfile & { ordersList: Order[] }) | undefined;

            if (customerId) {
              cust = Array.from(map.values()).find((c) => String(c.id) === customerId);
            }
            if (!cust && email) {
              cust = map.get(email);
            }
            if (!cust && phone) {
              cust = Array.from(map.values()).find((c) => String(c.phone || '').trim() === phone);
            }

            if (!cust) {
              const fallbackKey = email || phone || customerId || `order-${ord.id}`;
              cust = {
                id: customerId || `cust-${fallbackKey.replace(/[^a-zA-Z0-9]/g, '_')}`,
                name: ord.customerName || ord.customer_name || email.split('@')[0] || phone || 'Customer',
                email: ord.customerEmail || ord.customer_email || '',
                phone: phone,
                address: ord.shippingAddress || ord.shipping_address || '',
                city: ord.city || '',
                totalOrders: 0,
                totalItemsPurchased: 0,
                lifetimeValue: 0,
                lastOrder: undefined,
                notes: '',
                tier: 'Standard',
                ordersList: [],
              };
              map.set(fallbackKey, cust);
            }



            const itemsInOrd = (ord.items || []).reduce((sum, item) => sum + (item?.quantity || 1), 0);

            cust.totalOrders += 1;

            cust.totalItemsPurchased = (cust.totalItemsPurchased || 0) + itemsInOrd;

            cust.lifetimeValue += (ord.totalAmount || 0);

            cust.ordersList.push(ord);

            if (!cust.phone && (ord.customerPhone || ord.phone)) {

              cust.phone = ord.customerPhone || ord.phone || '';

            }

            if (!cust.address && ord.shippingAddress) {

              cust.address = ord.shippingAddress;

            }

            if (!cust.city && ord.city) {

              cust.city = ord.city;

            }

            if (!cust.lastOrder || new Date(ord.createdAt) > new Date(cust.lastOrder)) {

              cust.lastOrder = ord.createdAt;

            }

          });



          // Compute tiers & sort orders by date

          const customerList = Array.from(map.values()).map((c) => {

            let tier: CustomerProfile['tier'] = 'Standard';

            if (c.lifetimeValue >= 2000000) {

              tier = 'Platinum VIP';

            } else if (c.lifetimeValue >= 1000000) {

              tier = 'Gold VIP';

            } else if (c.lifetimeValue >= 500000 || c.totalOrders >= 3) {

              tier = 'Silver';

            }

            c.tier = tier;

            c.ordersList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

            return c;

          });



          const totalCustomerCount = customerList.length;

          const vipCustomerCount = customerList.filter((c) => c.tier?.includes('VIP') || c.tier === 'Platinum VIP' || c.tier === 'Gold VIP').length;

          const repeatCustomerCount = customerList.filter((c) => c.totalOrders >= 2).length;

          const totalCrmLifetimeValue = customerList.reduce((acc, c) => acc + c.lifetimeValue, 0);



          const filteredList = customerList.filter((c) => {

            const q = (customerSearchQuery || '').toLowerCase().trim();
            const matchesSearch = !q || 
              String(c.name || '').toLowerCase().includes(q) || 
              String(c.email || '').toLowerCase().includes(q) || 
              String(c.phone || '').includes(q) || 
              String(c.city || '').toLowerCase().includes(q) || 
              String(c.address || '').toLowerCase().includes(q);

            const matchesTier = customerTierFilter === 'All' || c.tier === customerTierFilter;

            return matchesSearch && matchesTier;

          }).sort((a, b) => {

            if (customerSortBy === 'lifetimeValue') return b.lifetimeValue - a.lifetimeValue;

            if (customerSortBy === 'totalOrders') return b.totalOrders - a.totalOrders;

            if (customerSortBy === 'lastOrder') {

              const timeA = a.lastOrder ? new Date(a.lastOrder).getTime() : 0;

              const timeB = b.lastOrder ? new Date(b.lastOrder).getTime() : 0;

              return timeB - timeA;

            }

            return String(a?.name || '').localeCompare(String(b?.name || ''));

          });



          const handleExportCsv = () => {

            const headers = ['Name', 'Email', 'Phone', 'Address', 'City', 'Tier', 'Total Orders', 'Lifetime Value (TZS)', 'Last Order Date'];

            const rows = filteredList.map((c) => [

              `"${String(c?.name || 'Customer').replace(/"/g, '""')}"`,

              `"${c.email}"`,

              `"${c.phone || ''}"`,

              `"${(c.address || '').replace(/"/g, '""')}"`,

              `"${c.city || ''}"`,

              `"${c.tier || 'Standard'}"`,

              c.totalOrders,

              c.lifetimeValue,

              c.lastOrder ? `"${new Date(c.lastOrder).toLocaleDateString()}"` : '""'

            ]);



            const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

            const encodedUri = encodeURI(csvContent);

            const link = document.createElement('a');

            link.setAttribute('href', encodedUri);

            link.setAttribute('download', `genuine_electronics_customers_${new Date().toISOString().slice(0, 10)}.csv`);

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

          };



          const resetRegisterModal = () => {
            setRegFullName("");
            setRegPhone("");
            setRegEmail("");
            setRegCity("");
            setRegAddress("");
            setRegisterError(null);
          };

          const handleRegisterCustomer = async (e: React.FormEvent) => {
            e.preventDefault();
            if (isRegistering) return;
            setRegisterError(null);

            const trimmedName = regFullName.trim();
            const trimmedPhone = regPhone.trim();
            const trimmedEmail = regEmail.trim().toLowerCase();
            const trimmedCity = regCity.trim();
            const trimmedAddress = regAddress.trim();

            if (trimmedName.length < 2) {
              setRegisterError("Please enter the customer's full name (at least 2 characters).");
              return;
            }
            if (/^walk[\s-]*in(\s+customer)?$/i.test(trimmedName)) {
              setRegisterError("Walk-in placeholder names cannot be registered as permanent customer profiles.");
              return;
            }

            const rawDigits = trimmedPhone.replace(/[^0-9]/g, '');
            if (rawDigits.length < 6) {
              setRegisterError("Please enter a valid phone number (at least 6 digits).");
              return;
            }

            if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
              setRegisterError("Please enter a valid email address or leave email blank.");
              return;
            }

            const cleanPhone = formatTzPhone(trimmedPhone);
            const cleanDigits = cleanPhone.replace(/[^0-9]/g, '');

            const existingProfile = (profiles || []).find((p) => {
              if (!p) return false;
              const pEmail = String(p.email || '').trim().toLowerCase();
              if (trimmedEmail && pEmail && pEmail === trimmedEmail) return true;

              const pDigits = String(p.phone || (p as any).phone_number || '').replace(/[^0-9]/g, '');
              if (pDigits.length >= 6 && cleanDigits.length >= 6) {
                if (pDigits === cleanDigits) return true;
                if (pDigits.length >= 8 && cleanDigits.length >= 8 && pDigits.slice(-8) === cleanDigits.slice(-8)) {
                  return true;
                }
              }
              return false;
            });

            if (existingProfile) {
              const existingName = existingProfile.fullName || existingProfile.full_name || existingProfile.email || existingProfile.phone || 'Existing Customer';
              setRegisterError(`A customer with this phone or email is already registered ("${existingName}").`);
              return;
            }

            const newId = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            const nowIso = new Date().toISOString();
            const newProfile: UserProfile = {
              id: newId,
              fullName: trimmedName,
              full_name: trimmedName,
              phone: cleanPhone,
              email: trimmedEmail || '',
              city: trimmedCity || undefined,
              address: trimmedAddress || undefined,
              role: 'customer',
              createdAt: nowIso,
            };

            setIsRegistering(true);
            try {
              if (onRegisterCustomer) {
                const res = await onRegisterCustomer(newProfile);
                if (res && res.success === false) {
                  throw new Error(res.error || 'Could not save customer profile.');
                }
              } else {
                const response = await fetch(`/api/data/profiles/${encodeURIComponent(newId)}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(newProfile),
                });
                const resJson = await response.json().catch(() => ({}));
                if (!response.ok) {
                  throw new Error(resJson.error || resJson.supabaseError || 'Could not save customer profile.');
                }
              }

              setIsRegisterModalOpen(false);
              resetRegisterModal();
              if (showAlert) {
                showAlert('Customer Registered', `Customer "${trimmedName}" has been added to Customers CRM.`, 'alert');
              } else {
                await customAlert(`Customer "${trimmedName}" has been added to Customers CRM.`, 'Customer Registered', 'success');
              }
            } catch (err: any) {
              console.error('Manual CRM customer registration failed:', err);
              setRegisterError(err?.message || 'Failed to register customer. Please try again.');
            } finally {
              setIsRegistering(false);
            }
          };



          return (

            <div className="space-y-6 animate-in fade-in duration-300">

              {/* CRM Header */}

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">

                <div className="flex items-center gap-2.5">

                  <div className="p-2.5 bg-emerald-600/10 text-emerald-500 rounded-2xl border border-emerald-500/20">

                    <UserCheck className="w-6 h-6" />

                  </div>

                  <div>

                    <h1 className={`text-2xl font-black tracking-tight ${textTitle}`}>Customer Relationship Management (CRM)</h1>

                    <p className={`text-xs mt-0.5 ${textSub}`}>Unified customer profiles, purchasing history, VIP tier segments, and direct communication.</p>

                  </div>

                </div>



                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">

                  <button

                    type="button"

                    onClick={() => {
                      resetRegisterModal();
                      setIsRegisterModalOpen(true);
                    }}

                    className="px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 transition-all"

                  >

                    <UserPlus className="w-4 h-4" />

                    <span>Register Customer</span>

                  </button>

                  <button

                    type="button"

                    onClick={handleExportCsv}

                    className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${

                      isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 shadow-sm'

                    }`}

                  >

                    <Download className="w-4 h-4 text-emerald-500" />

                    <span>Export Customers (CSV)</span>

                  </button>

                </div>

              </div>



              {/* CRM Metrics Overview */}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                <div className={`p-4 rounded-2xl border ${cardBg}`}>

                  <div className="flex items-center justify-between">

                    <span className={`text-xs font-bold uppercase tracking-wider ${textSub}`}>Customer Base</span>

                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">

                      <Users className="w-4 h-4" />

                    </div>

                  </div>

                  <div className={`text-2xl font-black mt-2 ${textTitle}`}>{totalCustomerCount}</div>

                  <div className="text-[11px] mt-1 text-slate-500">Active accounts & buyers</div>

                </div>



                <div className={`p-4 rounded-2xl border ${cardBg}`}>

                  <div className="flex items-center justify-between">

                    <span className={`text-xs font-bold uppercase tracking-wider ${textSub}`}>VIP Clients</span>

                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">

                      <Award className="w-4 h-4" />

                    </div>

                  </div>

                  <div className={`text-2xl font-black mt-2 text-indigo-400`}>{vipCustomerCount}</div>

                  <div className="text-[11px] mt-1 text-slate-500">&gt; 1M TZS lifetime spend</div>

                </div>



                <div className={`p-4 rounded-2xl border ${cardBg}`}>

                  <div className="flex items-center justify-between">

                    <span className={`text-xs font-bold uppercase tracking-wider ${textSub}`}>Repeat Buyers</span>

                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">

                      <RefreshCw className="w-4 h-4" />

                    </div>

                  </div>

                  <div className={`text-2xl font-black mt-2 text-emerald-400`}>{repeatCustomerCount}</div>

                  <div className="text-[11px] mt-1 text-slate-500">2+ completed orders</div>

                </div>



                <div className={`p-4 rounded-2xl border ${cardBg}`}>

                  <div className="flex items-center justify-between">

                    <span className={`text-xs font-bold uppercase tracking-wider ${textSub}`}>Total Spend</span>

                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">

                      <DollarSign className="w-4 h-4" />

                    </div>

                  </div>

                  <div className={`text-lg font-black mt-2 text-amber-400 truncate`}>{formatTZS(totalCrmLifetimeValue)}</div>

                  <div className="text-[11px] mt-1 text-slate-500">Gross customer lifetime value</div>

                </div>

              </div>



              {/* Filters, Search & Sort */}

              <div className={`p-4 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-4 ${cardBg}`}>

                <div className="flex flex-1 items-center gap-3 w-full">

                  <div className="relative flex-1">

                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />

                    <input

                      type="text"

                      value={customerSearchQuery}

                      onChange={(e) => setCustomerSearchQuery(e.target.value)}

                      placeholder="Search customers by name, email, phone, city, or address..."

                      className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs font-medium border ${inputBg}`}

                    />

                    {customerSearchQuery && (

                      <button

                        onClick={() => setCustomerSearchQuery('')}

                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"

                      >

                        <X className="w-3.5 h-3.5" />

                      </button>

                    )}

                  </div>



                  <select

                    value={customerTierFilter}

                    onChange={(e) => setCustomerTierFilter(e.target.value)}

                    className={`px-3 py-2 rounded-xl text-xs font-semibold border ${inputBg}`}

                  >

                    <option value="All">All Tiers</option>

                    <option value="Platinum VIP">Platinum VIP (&gt;2M TZS)</option>

                    <option value="Gold VIP">Gold VIP (&gt;1M TZS)</option>

                    <option value="Silver">Silver (&gt;500k TZS)</option>

                    <option value="Standard">Standard</option>

                  </select>



                  <select

                    value={customerSortBy}

                    onChange={(e) => setCustomerSortBy(e.target.value as any)}

                    className={`px-3 py-2 rounded-xl text-xs font-semibold border ${inputBg}`}

                  >

                    <option value="lifetimeValue">Sort: Highest Value (TZS)</option>

                    <option value="totalOrders">Sort: Most Orders</option>

                    <option value="lastOrder">Sort: Most Recent Order</option>

                    <option value="name">Sort: Name (A-Z)</option>

                  </select>

                </div>

              </div>



              {/* Customers CRM Table */}

              <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>

                <div className="overflow-x-auto">

                  <table className="w-full text-left text-xs">

                    <thead>

                      <tr className={`border-b text-[11px] font-bold uppercase tracking-wider ${tableHeaderBg}`}>

                        <th className="px-2.5 py-3">Customer Profile</th>

                        <th className="px-2.5 py-3">Contact</th>

                        <th className="px-2.5 py-3">Location</th>

                        <th className="px-2.5 py-3">Tier</th>

                        <th className="px-2.5 py-3">Orders</th>

                        <th className="px-2.5 py-3">Lifetime Value</th>

                        <th className="px-2.5 py-3">Last Activity</th>

                        <th className="px-2.5 py-3 text-right">Actions</th>

                      </tr>

                    </thead>

                    <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>

                      {filteredList.length === 0 ? (

                        <tr>

                          <td colSpan={8} className="p-8 text-center text-slate-400">

                            No matching customer profiles found in database.

                          </td>

                        </tr>

                      ) : (

                        filteredList.map((cust) => (

                          <tr key={cust.id} className={`transition-colors ${tableRowHover}`}>

                            <td className="px-2.5 py-3 max-w-[180px]">

                              <div className="flex items-center gap-2.5 min-w-0">

                                <div className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 ${

                                  cust.tier === 'Platinum VIP'

                                    ? 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20'

                                    : cust.tier === 'Gold VIP'

                                    ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20'

                                    : cust.tier === 'Silver'

                                    ? 'bg-gradient-to-tr from-slate-600 to-slate-500 text-white'

                                    : 'bg-blue-600/20 text-blue-400 border border-blue-500/30'

                                }`}>

                                  {(cust?.name || 'CU').substring(0, 2).toUpperCase()}

                                </div>

                                <div className="min-w-0">

                                  <div className={`font-bold truncate ${textTitle}`} title={cust?.name || 'Customer'}>{cust?.name || 'Customer'}</div>

                                  {cust.email ? (
                                    <div className="text-[10px] text-slate-500 font-mono truncate" title={cust.email}>{cust.email}</div>
                                  ) : (
                                    <div className="text-[10px] text-slate-500 italic truncate">No email on file</div>
                                  )}

                                </div>

                              </div>

                            </td>



                            <td className="px-2.5 py-3 whitespace-nowrap">

                              <div className="space-y-0.5">

                                {cust.phone ? (

                                  <a

                                    href={`tel:${cust.phone}`}

                                    className="text-slate-300 hover:text-blue-400 flex items-center gap-1 font-mono"

                                  >

                                    <Phone className="w-3 h-3 text-emerald-500" />

                                    <span>{cust.phone}</span>

                                  </a>

                                ) : (

                                  <span className="text-slate-500 italic text-[10px]">No phone on file</span>

                                )}

                              </div>

                            </td>



                            <td className="px-2.5 py-3">

                              <div className="text-slate-400 truncate max-w-[115px]">

                                {cust.city || (cust.address ? cust.address.slice(0, 20) + '...' : 'Dar es Salaam')}

                              </div>

                            </td>



                            <td className="px-2.5 py-3 whitespace-nowrap">

                              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${

                                cust.tier === 'Platinum VIP'

                                  ? 'bg-purple-950/50 text-purple-300 border-purple-700/60'

                                  : cust.tier === 'Gold VIP'

                                  ? 'bg-amber-950/50 text-amber-300 border-amber-700/60'

                                  : cust.tier === 'Silver'

                                  ? 'bg-slate-800 text-slate-300 border-slate-700'

                                  : 'bg-blue-950/40 text-blue-300 border-blue-800/50'

                              }`}>

                                {cust.tier}

                              </span>

                            </td>



                            <td className="px-2.5 py-3 whitespace-nowrap">

                              <div className="font-extrabold text-slate-200">{cust.totalOrders} {cust.totalOrders === 1 ? 'order' : 'orders'}</div>

                              <div className="text-[10px] text-purple-400 font-bold flex items-center gap-1 mt-0.5">

                                <Package className="w-3 h-3 text-purple-400 shrink-0" />

                                <span>{cust.totalItemsPurchased || 0} items</span>

                              </div>

                            </td>



                            <td className="px-2.5 py-3 font-mono font-black text-emerald-400 whitespace-nowrap">

                              {formatTZS(cust.lifetimeValue)}

                            </td>



                            <td className="px-2.5 py-3 text-slate-400 whitespace-nowrap">

                              {cust.lastOrder ? new Date(cust.lastOrder).toLocaleDateString() : 'N/A'}

                            </td>



                            <td className="px-2.5 py-3 text-right whitespace-nowrap">

                              <div className="flex items-center justify-end gap-1.5">

                                {cust.phone && (

                                  <a

                                    href={`https://wa.me/${cust.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${cust.name}, this is Genuine Electronics Tanzania regarding your orders.`)}`}

                                    target="_blank"

                                    rel="noreferrer"

                                    className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-400 hover:bg-emerald-600/20"

                                    title="Chat on WhatsApp"

                                  >

                                    <MessageCircle className="w-4 h-4" />

                                  </a>

                                )}

                                <button

                                  type="button"

                                  onClick={() => setSelectedCustomerForCrm(cust)}

                                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-blue-600/20 transition-all"

                                >

                                  <Eye className="w-3.5 h-3.5" />

                                  <span>View CRM Profile</span>

                                </button>

                                {resetCustomerPassword && (

                                  <button

                                    type="button"

                                    onClick={() => {

                                      setResetPasswordCustomer(cust);

                                      setNewCustomerPasswordInput(`GE@${Math.floor(100000 + Math.random() * 900000)}`);

                                      setCustomerResetSuccessMessage(null);

                                    }}

                                    className="p-1.5 rounded-lg text-slate-400 hover:text-purple-400 hover:bg-purple-500/10 transition-colors"

                                    title="Direct Password Reset (No Email Needed)"

                                  >

                                    <Key className="w-4 h-4" />

                                  </button>

                                )}

                                {(deleteCustomer || deleteUser) && (

                                  <button

                                    type="button"

                                    onClick={async () => {
                                      const contactLabel = cust.email || cust.phone || cust.id;
                                      const confirmed = await customConfirm(
                                        `Are you sure you want to delete customer account "${cust.name}" (${contactLabel})? This action cannot be undone.`,
                                        'Delete Customer Account',
                                        'warning',
                                        'Delete Account'
                                      );
                                      if (confirmed) {
                                        const handler = deleteCustomer || deleteUser;
                                        if (handler) handler(cust.id, cust.email);
                                      }
                                    }}

                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"

                                    title="Delete Customer Account"

                                  >

                                    <Trash2 className="w-4 h-4" />

                                  </button>

                                )}

                              </div>

                            </td>

                          </tr>

                        ))

                      )}

                    </tbody>

                  </table>

                </div>

              </div>

              {/* Manual Customer Registration Modal */}
              <AnimatePresence>
                {isRegisterModalOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 12 }}
                      className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${modalBg}`}
                    >
                      <div className={`flex items-center justify-between px-6 py-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-blue-600/15 text-blue-500">
                            <UserPlus className="w-5 h-5" />
                          </div>
                          <div>
                            <h2 className={`text-base font-black ${textTitle}`}>Register New Customer</h2>
                            <p className={`text-[11px] ${textSub}`}>Create a verified customer profile for CRM tracking and credit sales.</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isRegistering) {
                              setIsRegisterModalOpen(false);
                              resetRegisterModal();
                            }
                          }}
                          className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={handleRegisterCustomer} className="p-6 space-y-4">
                        {registerError && (
                          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
                            {registerError}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            <label className={`block text-xs font-bold mb-1.5 ${textTitle}`}>
                              Full Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={regFullName}
                              onChange={(e) => setRegFullName(e.target.value)}
                              placeholder="e.g., Juma Mwinyi"
                              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border ${inputBg}`}
                            />
                          </div>

                          <div>
                            <label className={`block text-xs font-bold mb-1.5 ${textTitle}`}>
                              Phone Number <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="tel"
                              required
                              value={regPhone}
                              onChange={(e) => setRegPhone(e.target.value)}
                              placeholder="e.g., 0712 345 678"
                              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border ${inputBg}`}
                            />
                          </div>

                          <div>
                            <label className={`block text-xs font-bold mb-1.5 ${textTitle}`}>
                              Email Address <span className={`font-normal ${textSub}`}>(Optional)</span>
                            </label>
                            <input
                              type="email"
                              value={regEmail}
                              onChange={(e) => setRegEmail(e.target.value)}
                              placeholder="customer@example.com"
                              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border ${inputBg}`}
                            />
                          </div>

                          <div>
                            <label className={`block text-xs font-bold mb-1.5 ${textTitle}`}>
                              City / Region <span className={`font-normal ${textSub}`}>(Optional)</span>
                            </label>
                            <input
                              type="text"
                              value={regCity}
                              onChange={(e) => setRegCity(e.target.value)}
                              placeholder="e.g., Dar es Salaam"
                              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border ${inputBg}`}
                            />
                          </div>

                          <div>
                            <label className={`block text-xs font-bold mb-1.5 ${textTitle}`}>
                              Street / Delivery Address <span className={`font-normal ${textSub}`}>(Optional)</span>
                            </label>
                            <input
                              type="text"
                              value={regAddress}
                              onChange={(e) => setRegAddress(e.target.value)}
                              placeholder="e.g., Kariakoo, Msimbazi St"
                              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border ${inputBg}`}
                            />
                          </div>
                        </div>

                        <div className={`flex items-center justify-end gap-3 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                          <button
                            type="button"
                            disabled={isRegistering}
                            onClick={() => {
                              setIsRegisterModalOpen(false);
                              resetRegisterModal();
                            }}
                            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isRegistering}
                            className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all"
                          >
                            <UserPlus className="w-4 h-4" />
                            <span>{isRegistering ? 'Registering...' : 'Register Customer'}</span>
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

          );

        
};
