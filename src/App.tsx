import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { Product, CartItem, Order, POSTransaction, StoreSettings, CategoryItem, BRAND_LOGO_URL, Staff, UserProfile, Review, getEATCurrentParts, Purchase, PurchaseReturn, SaleReturn, ORBI_PAY_ENABLED } from './types';
import { Navbar } from './components/Navbar';
import { FullScreenSaveLoader } from './components/FullScreenSaveLoader';
import { useSupabaseCollection, useSupabaseAuth, clearSupabaseLocalTokens } from './lib/useSupabase';
import { applyDynamicSEOMetadata } from './lib/seoManager';
import { useLoanAlerts } from './hooks/useLoanAlerts';
import { ShieldCheck, BotMessageSquare } from 'lucide-react';
import { customAlert, customConfirm } from './utils/dialog';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  interval = 500
): React.LazyExoticComponent<T> {
  return lazy(() =>
    new Promise<{ default: T }>((resolve, reject) => {
      const attempt = (remaining: number) => {
        factory()
          .then(resolve)
          .catch((error) => {
            if (remaining <= 0) {
              reject(error);
              return;
            }
            setTimeout(() => {
              attempt(remaining - 1);
            }, interval);
          });
      };
      attempt(retries);
    })
  );
}

import { ClientShop as ClientApp } from './components/ClientShop';
const InternetConnectionBanner = lazyWithRetry(() => import('./components/InternetConnectionBanner').then(m => ({ default: m.InternetConnectionBanner })));
const WhatsAppFloatingButton = lazyWithRetry(() => import('./components/WhatsAppFloatingButton').then(m => ({ default: m.WhatsAppFloatingButton })));
const CookieConsentBanner = lazyWithRetry(() => import('./components/CookieConsentBanner').then(m => ({ default: m.CookieConsentBanner })));
const AIChatWidget = lazyWithRetry(() => import('./components/AIChatWidget').then(m => ({ default: m.AIChatWidget })));
const InstallPwaBanner = lazyWithRetry(() => import('./components/InstallPwaBanner').then(m => ({ default: m.InstallPwaBanner })));
const Footer = lazyWithRetry(() => import('./components/Footer').then(m => ({ default: m.Footer })));
const ClientProfileModal = lazyWithRetry(() => import('./components/ClientProfileModal').then(m => ({ default: m.ClientProfileModal })));

const AdminApp = lazyWithRetry(() => import('./components/AdminPortal').then(m => ({ default: m.AdminPortal })));
import { AuthScreen } from './components/AuthScreen';

export function isStaffOrAdminUser(u?: any, prof?: any, staffList?: Staff[]): boolean {
  if (!u && !prof) return false;
  const email = (u?.email || prof?.email || '').toLowerCase().trim();
  if (email === 'admin@genuine-electronics.com') return true;
  
  const role = String(prof?.role || u?.role || u?.user_metadata?.role || '').toLowerCase().trim();
  const permissions: string[] = prof?.permissions || u?.permissions || [];
  
  if (role === 'admin' || role === 'super admin' || role === 'administrator') return true;
  
  const staffRoleKeywords = [
    'staff',
    'manager',
    'cashier',
    'pos',
    'storekeeper',
    'dispatch',
    'inventory',
    'support',
    'technician',
    'associate'
  ];
  if (staffRoleKeywords.some(keyword => role.includes(keyword))) return true;
  
  if (permissions.length > 0 && permissions.some(p => p !== 'CUSTOMER')) return true;
  
  if (staffList && staffList.length > 0 && email) {
    const foundStaff = staffList.find(s => s.email?.toLowerCase().trim() === email && s.status !== 'Inactive');
    if (foundStaff) return true;
  }
  
  return false;
}

export default function App() {
  const [currentView, setCurrentView] = useState<'client' | 'admin'>(() => {
    try {
      const saved = localStorage.getItem('ge_user_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isStaffOrAdminUser(parsed, parsed)) {
          return 'admin';
        }
      }
    } catch (_) {}
    return 'client';
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'orders' | 'tracking' | 'payment'>('orders');
  const { user, profile, loading: authLoading } = useSupabaseAuth();
  const isVerifyingAdmin = currentView === 'admin' && authLoading;
  const [clientActiveCloudOps, setClientActiveCloudOps] = useState(0);
  const [clientCloudOpDetails, setClientCloudOpDetails] = useState<{ tableName?: string; action?: string } | null>(null);

  // Real-time Supabase sync for main entities
  const isStaffOrAdminInitial = isStaffOrAdminUser(user, profile);
  const isAdmin = currentView === 'admin' || isStaffOrAdminInitial;
  const { data: products, loading: productsLoading, addItem: addSupabaseProduct, updateItem: updateSupabaseProduct, deleteItem: deleteSupabaseProduct, clearCollection: clearProducts } = useSupabaseCollection<Product>('products', [], isAdmin);
  const { data: orders, addItem: addSupabaseOrder, updateItem: updateSupabaseOrder, deleteItem: deleteOrder, clearCollection: clearOrders } = useSupabaseCollection<Order>('orders', [], isAdmin);
  const { data: posTransactions, addItem: addSupabasePOSTransaction, updateItem: updateSupabasePOSTransaction, deleteItem: deletePOSTransaction, clearCollection: clearPOSTransactions } = useSupabaseCollection<POSTransaction>('posTransactions', [], isAdmin);
  const { data: staff, updateItem: updateSupabaseStaff, deleteItem: deleteSupabaseStaff, clearCollection: clearStaff } = useSupabaseCollection<Staff>('staff', [], isAdmin);
  const { data: profiles, updateItem: updateSupabaseProfile, deleteItem: deleteSupabaseProfile, clearCollection: clearProfiles } = useSupabaseCollection<UserProfile>('profiles', [], isAdmin);
  const { data: categories, addItem: addFirestoreCategory, updateItem: updateFirestoreCategory, deleteItem: deleteFirestoreCategory, clearCollection: clearCategories } = useSupabaseCollection<CategoryItem>('categories', [], isAdmin);
  const { data: purchases, addItem: addSupabasePurchase, updateItem: updateSupabasePurchase, deleteItem: deleteSupabasePurchase, clearCollection: clearPurchases } = useSupabaseCollection<Purchase>('purchases', [], isAdmin);
  const { data: purchaseReturns, addItem: addSupabasePurchaseReturn, updateItem: updateSupabasePurchaseReturn, deleteItem: deleteSupabasePurchaseReturn, clearCollection: clearPurchaseReturns } = useSupabaseCollection<PurchaseReturn>('purchaseReturns', [], isAdmin);
  const { data: salesReturns, addItem: addSupabaseSaleReturn, updateItem: updateSupabaseSaleReturn, deleteItem: deleteSupabaseSaleReturn, clearCollection: clearSalesReturns } = useSupabaseCollection<SaleReturn>('salesReturns', [], isAdmin);
  const { data: reviews } = useSupabaseCollection<Review>('reviews', []);

  const isStaffOrAdmin = useMemo(() => isStaffOrAdminUser(user, profile, staff), [user, profile, staff]);

  useEffect(() => {
    const handleStart = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail) setClientCloudOpDetails(detail);
      setClientActiveCloudOps(prev => prev + 1);
    };
    const handleEnd = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.force) {
        setClientActiveCloudOps(0);
        setClientCloudOpDetails(null);
        return;
      }
      setClientActiveCloudOps(prev => {
        const next = Math.max(0, prev - 1);
        if (next === 0) setClientCloudOpDetails(null);
        return next;
      });
    };

    window.addEventListener('supabase-write-start', handleStart);
    window.addEventListener('supabase-write-end', handleEnd);

    return () => {
      window.removeEventListener('supabase-write-start', handleStart);
      window.removeEventListener('supabase-write-end', handleEnd);
    };
  }, []);

  // Listen for nav-actions
  useEffect(() => {
    const handleNav = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail === 'orders' || customEvent.detail === 'tracking') {
        if (!user) {
          setIsAuthModalOpen(true);
        } else {
          setProfileModalTab('orders');
          setIsProfileModalOpen(true);
        }
      } else if (customEvent.detail === 'profile') {
        if (!user) {
          setIsAuthModalOpen(true);
        } else {
          setProfileModalTab('profile');
          setIsProfileModalOpen(true);
        }
      }
    };
    window.addEventListener('nav-action', handleNav);
    return () => window.removeEventListener('nav-action', handleNav);
  }, [user]);

  const [adminThemeMode, setAdminThemeMode] = useState<'system' | 'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ge_admin_theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    }
    return 'system';
  });
  const [clientThemeMode, setClientThemeMode] = useState<'system' | 'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ge_client_theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    }
    return 'light';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    let cached: any = null;
    try {
      const stored = localStorage.getItem('genuine_store_settings');
      if (stored) cached = JSON.parse(stored);
    } catch (_) {}

    return {
      storeName: cached?.storeName || 'Genuine Electronics',
      tagline: cached?.tagline || 'Authorized Consumer & Enterprise Technology Retailer',
      tin: cached?.tin || '',
      vrn: cached?.vrn || '',
      address: cached?.address || 'Kariakoo / Ndanda na Masasi Street, Dar es Salaam Tanzania',
      phone: cached?.phone || '+255 624 057 166',
      email: cached?.email || 'sales@genuine-electronics.com',
      bankName: cached?.bankName || 'CRDB Bank Tanzania PLC',
      bankAccount: cached?.bankAccount || '0150 8829 4100',
      bankSwift: cached?.bankSwift || 'CORUTZTZ',
      mobileMoneyNumber: cached?.mobileMoneyNumber || '0624 057 166',
      mobileMoneyName: cached?.mobileMoneyName || 'Genuine Electronics Ltd',
      whatsappNumber: cached?.whatsappNumber || '+255 624 057 166',
      announcementText: cached?.announcementText || '🎉 Special Offer: Free Express Delivery across Dar es Salaam on orders over TZS 500,000!',
      showAnnouncement: cached?.showAnnouncement ?? true,
      heroBadge: cached?.heroBadge || 'Authorized Dealer • 100% Genuine Guarantee',
      heroTitle: cached?.heroTitle || 'Next-Gen Technology & Home Appliances in Tanzania',
      heroSubtitle: cached?.heroSubtitle || 'Shop top global brands with official local warranty, official receipts, and same-day delivery.',
      heroImage: cached?.heroImage || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800',
      logoUrl: cached?.logoUrl || BRAND_LOGO_URL,
      paymentMethods: cached?.paymentMethods || [
        { id: '1', type: 'Bank Transfer', provider: 'Bank / CRDB / NMB', accountName: 'Genuine Electronics Ltd', accountNumber: '0150 8829 4100', instructions: 'Use Order ID as reference.', isActive: true },
        { id: '2', type: 'Mobile Money', provider: 'M-Pesa', accountName: 'Genuine Electronics', accountNumber: '0768 929 203', instructions: 'Send money to this till number.', isActive: true },
        { id: '3', type: 'Mobile Money', provider: 'Mixx By Yas', accountName: 'Genuine Electronics', accountNumber: '0658 929 203', instructions: 'Send money to this till number.', isActive: true },
        { id: '4', type: 'Mobile Money', provider: 'Airtel Money', accountName: 'Genuine Electronics', accountNumber: '0688 929 203', instructions: 'Send money to this till number.', isActive: true },
        { id: '5', type: 'Mobile Money', provider: 'Halotel HaloPesa', accountName: 'Genuine Electronics', accountNumber: '0628 929 203', instructions: 'Send money to this till number.', isActive: true },
        { id: '6', type: 'Cash', provider: 'Cash on Delivery', accountName: 'Cash', accountNumber: 'N/A', instructions: 'Pay cash to delivery personnel.', isActive: true },
        { id: '7', type: 'Orbi Pay', provider: 'Orbi Pay', accountName: 'Orbi Merchant', accountNumber: 'ORBI-9901', instructions: 'Instant Escrow Gateway from Orbi Fintech', isActive: ORBI_PAY_ENABLED }
      ],
      ...(cached || {})
    };
  });



  // Fetch store settings from cloud backend with real-time SSE updates
  useEffect(() => {
    const fetchSettings = async () => {
      if (!navigator.onLine) return;
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) return;
        const data = await res.json();
        if (data && data.settings) {
          const { id, updated_at, ...rest } = data.settings;
          setStoreSettings(prev => {
            const next = { ...prev, ...rest };
            try {
              localStorage.setItem('genuine_store_settings', JSON.stringify(next));
            } catch (_) {}
            return next;
          });
        }
      } catch (err) {
        // Ignored
      }
    };

    fetchSettings();

    const handleLiveEvent = (e: Event) => {
      const customEvent = e as CustomEvent<any>;
      const payload = customEvent.detail;
      if (!payload) return;

      if (payload.type === 'SETTINGS_CHANGED' && payload.settings) {
        const { id, updated_at, ...rest } = payload.settings;
        setStoreSettings(prev => {
          const next = { ...prev, ...rest };
          try {
            localStorage.setItem('genuine_store_settings', JSON.stringify(next));
          } catch (_) {}
          return next;
        });
      }
    };

    const handleOnline = () => {
      fetchSettings();
    };

    const handleSyncCompleted = () => {
      fetchSettings();
    };

    const handleFocus = () => {
      if (navigator.onLine) {
        fetchSettings();
      }
    };

    window.addEventListener('cloud-live-event', handleLiveEvent);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline-sync-completed', handleSyncCompleted);
    window.addEventListener('force-store-refresh', handleSyncCompleted);
    window.addEventListener('focus', handleFocus);

    const interval = setInterval(() => {
      if (navigator.onLine && typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchSettings();
      }
    }, 30000 + Math.floor(Math.random() * 5000));

    return () => {
      window.removeEventListener('cloud-live-event', handleLiveEvent);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline-sync-completed', handleSyncCompleted);
      window.removeEventListener('force-store-refresh', handleSyncCompleted);
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, []);

  const handleUpdateStoreSettings = async (newSettings: StoreSettings) => {
    try {
      localStorage.setItem('genuine_store_settings', JSON.stringify(newSettings));
    } catch (_) {}
    setStoreSettings(newSettings);
    const settingsToSave = { ...newSettings, adminThemeMode };

    if (!navigator.onLine) return;

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsToSave)
      });
      if (!response.ok) throw new Error('Server returned non-ok for settings sync');
    } catch (err) {
      console.warn('Failed to sync store settings to cloud:', err);
    }
  };
  
  const updateAdminTheme = async (mode: 'system' | 'dark' | 'light') => {
    setAdminThemeMode(mode);
    const settingsToSave = { ...storeSettings, adminThemeMode: mode };
    
    if (navigator.onLine) {
      try {
        await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settingsToSave)
        });
      } catch (err) {
        console.warn('Failed to sync theme mode to cloud:', err);
      }
    }
  };

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  // System dark mode preference listener for Admin App
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
    } else if ((mediaQuery as any).addListener) {
      (mediaQuery as any).addListener(handleChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleChange);
      } else if ((mediaQuery as any).removeListener) {
        (mediaQuery as any).removeListener(handleChange);
      }
    };
  }, []);

  const effectiveAdminTheme: 'dark' | 'light' =
    adminThemeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : adminThemeMode;

  const effectiveClientTheme: 'dark' | 'light' =
    clientThemeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : clientThemeMode;

  const prevUserRef = React.useRef<any>(null);
  useEffect(() => {
    const wasLoggedOut = !prevUserRef.current;
    prevUserRef.current = user;
    if (wasLoggedOut && user && isStaffOrAdminUser(user, profile, staff)) {
      setCurrentView('admin');
    }
  }, [user, profile, staff]);

  // Listen for session expiry during offline reconnect
  useEffect(() => {
    const handleSessionExpired = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const message = detail?.message || 'Your session has expired while you were offline. Please sign in again to continue.';
      setSessionExpiredNotice(message);
      setIsAuthModalOpen(true);
    };

    window.addEventListener('session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('session-expired', handleSessionExpired);
    };
  }, []);

  const handleAdminLogout = async () => {
    try {
      localStorage.removeItem('ge_user_session');
    } catch {
      // Ignore storage errors in restricted mobile WebViews
    }
    clearSupabaseLocalTokens();
    setSessionExpiredNotice(null);
    setIsProfileModalOpen(false);
    setIsAuthModalOpen(false);
    window.dispatchEvent(new Event('auth-logout'));
    window.dispatchEvent(new Event('auth-state-changed'));

    // Run Supabase local sign-out in background with timeout so UI never blocks or stalls
    import('./lib/supabaseClient')
      .then(({ supabaseClient }) =>
        Promise.race([
          supabaseClient.auth.signOut({ scope: 'local' }),
          new Promise((resolve) => setTimeout(resolve, 2500))
        ])
      )
      .catch((err) => {
        console.warn('Backend logout failed, proceeding with cleared local session', err);
      });
  };

  const handleAuthSuccess = () => {
    setSessionExpiredNotice(null);
    setIsAuthModalOpen(false);
    try {
      const session = localStorage.getItem('ge_user_session');
      if (session) {
        const parsed = JSON.parse(session);
        if (isStaffOrAdminUser(parsed, parsed, staff)) {
          setCurrentView('admin');
          return;
        }
      }
      if (user && isStaffOrAdminUser(user, profile, staff)) {
        setCurrentView('admin');
      }
    } catch (_) {}
  };

  const cycleAdminTheme = () => {
    setAdminThemeMode((prev) => {
      const next = prev === 'system' ? 'dark' : prev === 'dark' ? 'light' : 'system';
      try { localStorage.setItem('ge_admin_theme', next); } catch (_) {}
      return next;
    });
  };

  const cycleClientTheme = () => {
    setClientThemeMode((prev) => {
      const next = prev === 'system' ? 'dark' : prev === 'dark' ? 'light' : 'system';
      try { localStorage.setItem('ge_client_theme', next); } catch (_) {}
      return next;
    });
  };

  useEffect(() => {
    if (currentView === 'admin') {
      if (effectiveAdminTheme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    } else {
      if (effectiveClientTheme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    }
  }, [currentView, effectiveAdminTheme, adminThemeMode, effectiveClientTheme, clientThemeMode]);

  // Aggregate reviews
  const productReviewsMap = useMemo(() => {
    const map: Record<string, { totalRating: number; count: number }> = {};
    reviews.forEach(review => {
      if (!map[review.productId]) {
        map[review.productId] = { totalRating: 0, count: 0 };
      }
      map[review.productId].totalRating += review.rating;
      map[review.productId].count += 1;
    });
    return map;
  }, [reviews]);

  const productsWithReviews = useMemo(() => {
    return products.map(product => {
      const stats = productReviewsMap[product.id];
      if (!stats || stats.count === 0) return product;
      return {
        ...product,
        rating: stats.totalRating / stats.count,
        reviewsCount: stats.count
      };
    });
  }, [products, productReviewsMap]);

  const onlineProducts = useMemo(() => {
    return (productsWithReviews || []).filter((p: any) => {
      const localFlag = p?.isLocalOnly ?? p?.is_local_only ?? p?.islocalonly;
      if (typeof localFlag === 'string') return localFlag.trim().toLowerCase() !== 'true';
      return !localFlag;
    });
  }, [productsWithReviews]);

  const addCategory = (categoryData: Omit<CategoryItem, 'id'>) => {
    const newCategory: CategoryItem = {
      ...categoryData,
      id: `cat-${Date.now()}`,
    };
    addFirestoreCategory(newCategory);
  };

  const updateCategory = (updatedCategory: CategoryItem) => {
    updateFirestoreCategory(updatedCategory);
  };

  const deleteCategory = (categoryId: string) => {
    deleteFirestoreCategory(categoryId);
  };

  // Client-specific state (kept in local storage since it's device specific)
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('ge_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('ge_wishlist');
    return saved ? JSON.parse(saved) : ['prod-1', 'prod-3'];
  });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const handleSelectProductFromAI = useCallback((product: Product) => {
    setIsAiAssistantOpen(false);
    if (currentView !== 'client') {
      setCurrentView('client');
    }
    window.history.pushState(null, '', `/product/${product.id}`);
    window.dispatchEvent(new CustomEvent('nav-action', { detail: `product_${product.id}` }));
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView]);

  // Dynamic Real-time Automatic SEO Synchronization
  useEffect(() => {
    applyDynamicSEOMetadata(storeSettings, currentView, {
      products: currentView === 'admin' ? products : onlineProducts,
      categoriesList: categories,
      searchQuery: searchTerm,
    });
  }, [storeSettings, currentView, products, onlineProducts, categories, searchTerm]);

  // Sync client state to local storage
  useEffect(() => {
    localStorage.setItem('ge_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('ge_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const { AlertsComponent } = useLoanAlerts(orders, user, () => {
    setCurrentView('client');
    setProfileModalTab('orders');
    setIsProfileModalOpen(true);
  });

  // Cart Actions
  const addToCart = (product: Product, quantity = 1) => {
    const availableStock = Math.max(0, Number(product.stock || 0));
    if (availableStock <= 0) {
      customAlert(`Cannot add "${product.name}" to cart: Item is out of stock (0 available).`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const targetQty = Math.min(availableStock, currentQty + quantity);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: targetQty } : item
        );
      }
      return [...prev, { product, quantity: targetQty }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const product = products.find(p => p.id === productId);
    const availableStock = Math.max(0, Number(product?.stock ?? 9999));
    const targetQty = Math.min(availableStock, quantity);
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity: targetQty } : item))
    );
  };

  // Wishlist Actions
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  // Order Actions
  const createOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => {
    const eat = getEATCurrentParts();
    
    // Determine if the order is designated as a loan or contains customer credit information
    const pmApp = String(orderData.paymentMethod || orderData.payment_method || '').toLowerCase();
    const isCreditCardApp = pmApp.includes('credit card') || pmApp.includes('card') || pmApp.includes('visa') || pmApp.includes('mastercard');

    const isLoan = Boolean(
      orderData.isLoan === true ||
      orderData.is_loan === true ||
      (orderData.isLoan !== false && orderData.is_loan !== false && !isCreditCardApp && (
        pmApp.includes('loan') ||
        pmApp.includes('installment') ||
        pmApp.includes('mkopo') ||
        pmApp.includes('debt') ||
        pmApp.includes('deni') ||
        pmApp.includes('store credit') ||
        (pmApp.includes('credit') && !pmApp.includes('card'))
      )) ||
      (orderData.isLoan !== false && orderData.is_loan !== false && (orderData.loanBalance !== undefined && Number(orderData.loanBalance) > 0)) ||
      (orderData.isLoan !== false && orderData.is_loan !== false && Boolean(orderData.loanDueDate || orderData.loan_due_date))
    );

    const total = Number(orderData.totalAmount || orderData.total_amount || 0);
    const paid = Number(orderData.paidAmount ?? orderData.paid_amount ?? orderData.downPayment ?? orderData.down_payment ?? 0);
    const downPayment = isLoan ? Number(orderData.downPayment ?? orderData.down_payment ?? paid) : 0;
    const balance = isLoan
      ? (orderData.loanBalance !== undefined
          ? Number(orderData.loanBalance)
          : (orderData.loan_balance !== undefined
              ? Number(orderData.loan_balance)
              : Math.max(0, total - paid)))
      : 0;

    // Resolve customer ID (customer_id, customerId, userId, user_id) without falling back to admin user for POS orders
    const isPosOrigin = orderData.orderSource === 'pos' || orderData.order_source === 'pos' || orderData.orderType === 'pos_pre_sale' || orderData.order_type === 'pos_pre_sale';
    const explicitCustomerId = orderData.customerId || orderData.customer_id || orderData.userId || orderData.user_id;
    const customerId = explicitCustomerId || (!isPosOrigin ? (user?.id || (user as any)?.uid || undefined) : undefined);

    // Resolve loan due date / deadline
    const loanDueDateVal = isLoan
      ? (orderData.loanDueDate || orderData.loan_due_date || orderData.loanDueDateTime || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0])
      : undefined;

    // Resolve shipping deadline separately if provided in orderData
    const shippingDeadline = orderData.deadline;

    // Resolve loan status (loan_status, loanStatus)
    let loanStatus: 'unpaid' | 'partial' | 'paid' | 'overdue' | undefined = isLoan ? (orderData.loanStatus || (orderData.loan_status as any)) : undefined;
    if (isLoan && !loanStatus) {
      if (balance <= 0) {
        loanStatus = 'paid';
      } else if (paid > 0) {
        loanStatus = 'partial';
      } else {
        loanStatus = 'unpaid';
      }
    }

    const newOrder: Order = {
      ...orderData,
      id: `ORD-${eat.yy}${eat.mm}${eat.dd}-${eat.hh}${eat.mn}${eat.ss}`,
      createdAt: new Date().toISOString(),
      trackingNumber: `GE-TRK-${Math.floor(Math.random() * 9000000 + 1000000)}`,
      userId: customerId,
      user_id: customerId,
      customerId: customerId,
      customer_id: customerId,
      isLoan: isLoan,
      is_loan: isLoan,
      downPayment: isLoan ? downPayment : undefined,
      down_payment: isLoan ? downPayment : undefined,
      paidAmount: paid,
      paid_amount: paid,
      loanBalance: isLoan ? balance : 0,
      loan_balance: isLoan ? balance : 0,
      outstandingBalance: isLoan ? balance : 0,
      outstanding_balance: isLoan ? balance : 0,
      deadline: shippingDeadline || (isLoan ? loanDueDateVal : undefined),
      loanDueDate: loanDueDateVal,
      loan_due_date: loanDueDateVal,
      loanDueTime: isLoan ? (orderData.loanDueTime || orderData.loan_due_time) : undefined,
      loan_due_time: isLoan ? (orderData.loanDueTime || orderData.loan_due_time) : undefined,
      loanDueDateTime: isLoan ? (orderData.loanDueDateTime || orderData.loan_due_date_time || loanDueDateVal) : undefined,
      loan_due_date_time: isLoan ? (orderData.loanDueDateTime || orderData.loan_due_date_time || loanDueDateVal) : undefined,
      loanStatus: loanStatus,
      loan_status: loanStatus,
      loanNationalId: isLoan ? (orderData.loanNationalId || orderData.loan_national_id) : undefined,
      loan_national_id: isLoan ? (orderData.loanNationalId || orderData.loan_national_id) : undefined,
      loanGuarantorName: isLoan ? (orderData.loanGuarantorName || orderData.loan_guarantor_name) : undefined,
      loan_guarantor_name: isLoan ? (orderData.loanGuarantorName || orderData.loan_guarantor_name) : undefined,
      loanGuarantorPhone: isLoan ? (orderData.loanGuarantorPhone || orderData.loan_guarantor_phone) : undefined,
      loan_guarantor_phone: isLoan ? (orderData.loanGuarantorPhone || orderData.loan_guarantor_phone) : undefined,
      loanRepayments: isLoan ? (orderData.loanRepayments || orderData.loan_repayments || orderData.partialPayments || []) : undefined,
      loan_repayments: isLoan ? (orderData.loanRepayments || orderData.loan_repayments || orderData.partialPayments || []) : undefined,
    };
    addSupabaseOrder(newOrder);
    setCart([]);
    return newOrder;
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    const orderToUpdate = orders.find(o => o.id === orderId);
    if (orderToUpdate) {
      const updated = { ...orderToUpdate, status, updatedAt: new Date().toISOString() };
      return await updateSupabaseOrder(updated);
    }
  };

  const updateOrder = async (updatedOrder: Order) => {
    const updated = { ...updatedOrder, updatedAt: new Date().toISOString() };
    return await updateSupabaseOrder(updated);
  };

  // POS Actions
  const addPOSTransaction = async (txData: POSTransaction) => {
    const res = await addSupabasePOSTransaction(txData);
    if (!res || !res.success) {
      throw new Error(res?.error || 'Failed to save POS transaction to Supabase');
    }
  };

  const updatePOSTransaction = async (txData: POSTransaction) => {
    const res = await updateSupabasePOSTransaction(txData);
    if (!res || !res.success) {
      throw new Error(res?.error || 'Failed to update POS transaction in Supabase');
    }
  };

  // Inventory Product Actions
  const addProduct = async (productData: Omit<Product, 'id'> | Product): Promise<Product> => {
    const newProduct: Product = {
      ...productData,
      id: (productData as any).id || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    const res = await addSupabaseProduct(newProduct);
    if (!res || !res.success) {
      throw new Error(res?.error || 'Failed to add product to database');
    }
    return newProduct;
  };

  const updateProduct = async (updatedProduct: Product) => {
    const res = await updateSupabaseProduct(updatedProduct);
    if (!res || !res.success) {
      throw new Error(res?.error || 'Failed to update product in Supabase');
    }
  };

  const deleteProduct = useCallback(async (productId: string) => {
    const res = await deleteSupabaseProduct(productId);
    if (!res || !res.success) {
      throw new Error(res?.error || 'Failed to delete product from Supabase');
    }
  }, [deleteSupabaseProduct]);

  // Staff Actions
  const addStaff = async (staffData: Omit<Staff, 'id' | 'createdAt'> & { password?: string }) => {
    try {
      const response = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: staffData.email,
          password: staffData.password || 'password123',
          fullName: staffData.name,
          role: staffData.role,
          status: staffData.status || 'Active',
          phone: staffData.phone,
          avatar: staffData.avatar,
          permissions: staffData.permissions
        })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create staff');
      }
      const data = await response.json();
      return data.staff;
    } catch (err) {
      console.error('Error adding staff:', err);
      customAlert(`Failed to add staff: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
      throw err;
    }
  };

  const updateStaff = async (staffData: Staff) => {
    try {
      const response = await fetch(`/api/admin/staff/${staffData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(staffData)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update staff');
      }
      updateSupabaseStaff(staffData);
      const data = await response.json();
      return data.staff;
    } catch (err) {
      console.error('Error updating staff:', err);
      customAlert(`Failed to update staff: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
      throw err;
    }
  };

  const resetStaffPassword = async (staffId: string, newPassword?: string) => {
    try {
      const response = await fetch(`/api/admin/staff/${staffId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to reset password');
      }
      return await response.json();
    } catch (err) {
      console.error('Error resetting password:', err);
      customAlert(`Failed to reset password: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
      throw err;
    }
  };

  const resetCustomerPassword = async (customerId: string, newPassword?: string, email?: string) => {
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(customerId)}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword, email })
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to reset password');
      }
      return await response.json();
    } catch (err) {
      console.error('Error resetting customer password:', err);
      customAlert(`Failed to reset password: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
      throw err;
    }
  };

  const deleteStaff = async (staffId: string) => {
    try {
      // 1. Immediately remove from local state & cloud collection
      deleteSupabaseStaff(staffId);
      deleteSupabaseProfile(staffId);

      // 2. Authoritative deletion on backend (Auth + DB + in-memory store)
      const response = await fetch(`/api/admin/staff/${encodeURIComponent(staffId)}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to delete staff');
      }
    } catch (err) {
      console.error('Error deleting staff:', err);
      customAlert(`Failed to delete staff: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
    }
  };

  const deleteCustomer = async (customerId: string, email?: string) => {
    try {
      // 1. Immediately remove from local state & cloud collection
      deleteSupabaseProfile(customerId);
      deleteSupabaseStaff(customerId);

      // 2. Authoritative deletion on backend (Auth + DB + in-memory store)
      const response = await fetch(`/api/admin/users/${encodeURIComponent(customerId)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      customAlert(`Failed to delete user: ${err instanceof Error ? err.message : 'Unknown error'}`, 'Error', 'error');
    }
  };

  const updateCustomerProfile = async (profileData: UserProfile) => {
    try {
      updateSupabaseProfile(profileData);
      await fetch(`/api/data/profiles/${profileData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData)
      });
    } catch (err) {
      console.error('Error updating customer profile:', err);
    }
  };

  const cartCount = cart.reduce((a, c) => a + c.quantity, 0);

  const activeTheme = currentView === 'client' ? effectiveClientTheme : effectiveAdminTheme;
  const isAdminActive = currentView === 'admin' && Boolean(user && isStaffOrAdmin);

  return (
    <div className={`${isAdminActive ? 'h-screen overflow-hidden' : 'min-h-screen'} flex flex-col font-sans transition-colors duration-200 ${
      activeTheme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {isVerifyingAdmin ? (
        <div className={`min-h-screen flex items-center justify-center w-full ${activeTheme === 'dark' ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'}`}>
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
            <p className={`text-sm font-medium ${activeTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Verifying Administrator Access...</p>
          </div>
        </div>
      ) : (
        <>
          <Suspense fallback={null}><InternetConnectionBanner /></Suspense>
          <Suspense fallback={null}><InstallPwaBanner theme={activeTheme} /></Suspense>
          {AlertsComponent}

          {currentView === 'client' ? (
            <div className="w-full flex-1 flex flex-col min-h-screen">
              <div className="w-full flex-1 flex flex-col">
                <Navbar categoriesList={categories}
                  currentView={currentView}
                  setCurrentView={setCurrentView}
                  cartCount={cartCount}
                  wishlistCount={wishlist.length}
                  onOpenCart={() => setIsCartOpen(true)}
                  onOpenWishlist={() => {
                    window.dispatchEvent(new CustomEvent('nav-action', { detail: 'wishlist' }));
                  }}
                  onOpenOrders={() => {
                    setProfileModalTab('orders');
                    setIsProfileModalOpen(true);
                  }}
                  onOpenProfile={() => {
                    setProfileModalTab('profile');
                    setIsProfileModalOpen(true);
                  }}
                  onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  products={onlineProducts}
                  theme={effectiveClientTheme}
                  onToggleTheme={cycleClientTheme}
                  clientThemeMode={clientThemeMode}
                  storeSettings={storeSettings}
                  user={user}
                  profile={profile}
                  onLogout={handleAdminLogout}
                  onLoginClick={() => setIsAuthModalOpen(true)}
                />
                <ClientApp
                  products={onlineProducts}
                  productsLoading={productsLoading}
                  categoriesList={categories}
                  cart={cart}
                  addToCart={addToCart}
                  removeFromCart={removeFromCart}
                  updateCartQuantity={updateCartQuantity}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                  orders={orders}
                  createOrder={createOrder}
                  onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  isCartOpen={isCartOpen}
                  setIsCartOpen={setIsCartOpen}
                  theme={effectiveClientTheme}
                  storeSettings={storeSettings}
                  user={user}
                  profile={profile}
                  onLogout={handleAdminLogout}
                  onLoginClick={() => setIsAuthModalOpen(true)}
                />
              </div>
              <Suspense fallback={null}>
                <Footer categoriesList={categories} storeSettings={storeSettings} />
              </Suspense>

              {/* Client Profile & Orders Tracking Modal */}
              {isProfileModalOpen && (
                <Suspense fallback={null}>
                  <ClientProfileModal
                    storeSettings={storeSettings} 
                    isOpen={isProfileModalOpen}
                    onClose={() => setIsProfileModalOpen(false)}
                    user={user}
                    profile={profile}
                    orders={orders}
                    onUpdateProfile={(updated) => {
                      if (user || profile) {
                        updateCustomerProfile({
                          ...(profile || {}),
                          ...updated,
                          id: user?.id || profile?.id || 'client-profile'
                        });
                      }
                    }}
                    initialTab={profileModalTab}
                    onLogout={() => {
                      handleAdminLogout();
                      setIsProfileModalOpen(false);
                    }}
                    isDark={effectiveClientTheme === 'dark'}
                  />
                </Suspense>
              )}

              {/* Storefront Auth Screen Modal */}
              {isAuthModalOpen && (
                <AuthScreen 
                  theme={effectiveClientTheme}
                  sessionExpiredMessage={sessionExpiredNotice}
                  onSuccess={handleAuthSuccess}
                  onCancel={() => {
                    setIsAuthModalOpen(false);
                    setSessionExpiredNotice(null);
                  }}
                />
              )}
            </div>
          ) : (
            user ? (
              isStaffOrAdmin ? (
                <div className="w-full flex-1 flex flex-col">
                  <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>}><AdminApp
                    user={user}
                    profile={profile}
                    products={products}
                    categories={categories}
                    addCategory={addCategory}
                    updateCategory={updateCategory}
                    deleteCategory={deleteCategory}
                    clearCategories={clearCategories}
                    addProduct={addProduct}
                    updateProduct={updateProduct}
                    deleteProduct={deleteProduct}
                    clearProducts={clearProducts}
                    orders={orders}
                    createOrder={createOrder}
                    updateOrderStatus={updateOrderStatus}
                    updateOrder={updateOrder}
                    deleteOrder={deleteOrder}
                    clearOrders={clearOrders}
                    posTransactions={posTransactions}
                    addPOSTransaction={addPOSTransaction}
                    updatePOSTransaction={updatePOSTransaction}
                    deletePOSTransaction={deletePOSTransaction}
                    clearPOSTransactions={clearPOSTransactions}
                    purchases={purchases}
                    onAddPurchase={addSupabasePurchase}
                    onUpdatePurchase={updateSupabasePurchase}
                    onDeletePurchase={deleteSupabasePurchase}
                    clearPurchases={clearPurchases}
                    purchaseReturns={purchaseReturns}
                    onAddPurchaseReturn={addSupabasePurchaseReturn}
                    onUpdatePurchaseReturn={updateSupabasePurchaseReturn}
                    onDeletePurchaseReturn={deleteSupabasePurchaseReturn}
                    clearPurchaseReturns={clearPurchaseReturns}
                    salesReturns={salesReturns}
                    onAddSaleReturn={addSupabaseSaleReturn}
                    onUpdateSaleReturn={updateSupabaseSaleReturn}
                    onDeleteSaleReturn={deleteSupabaseSaleReturn}
                    clearSalesReturns={clearSalesReturns}
                    staff={staff}
                    addStaff={addStaff}
                    updateStaff={updateStaff}
                    deleteStaff={deleteStaff}
                    clearStaff={clearStaff}
                    resetStaffPassword={resetStaffPassword}
                    resetCustomerPassword={resetCustomerPassword}
                    profiles={profiles}
                    updateCustomerProfile={updateCustomerProfile}
                    deleteCustomer={deleteCustomer}
                    deleteUser={deleteCustomer}
                    clearProfiles={clearProfiles}
                    onSwitchToClient={() => setCurrentView('client')}
                    onSwitchToClientWithSearch={(query: string) => {
                      setSearchTerm(query);
                      setCurrentView('client');
                    }}
                    onLogout={handleAdminLogout}
                    theme={effectiveAdminTheme}
                    adminThemeMode={adminThemeMode}
                    onToggleTheme={cycleAdminTheme}
                    onSetAdminThemeMode={setAdminThemeMode}
                    storeSettings={storeSettings}
                    onUpdateStoreSettings={handleUpdateStoreSettings}
                  /></Suspense>
                </div>
              ) : (
                <div className={`min-h-screen flex items-center justify-center p-4 ${effectiveAdminTheme === 'dark' ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
                  <div className={`max-w-md w-full p-8 rounded-2xl border text-center ${effectiveAdminTheme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'}`}>
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${!profile ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'}`}>
                      <ShieldCheck className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">{!profile ? 'Profile Not Found' : 'Access Denied'}</h2>
                    <p className={`mb-6 ${effectiveAdminTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      {!profile 
                        ? "We couldn't retrieve your user profile. Please try logging in again or contact support."
                        : "Your account does not have administrative privileges. Please contact the store owner if you believe this is an error."}
                    </p>
                    <div className="flex flex-col gap-3">
                      <button
                        onClick={() => setCurrentView('client')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all"
                      >
                        Return to Storefront
                      </button>
                      <button
                        onClick={handleAdminLogout}
                        className={`w-full font-semibold py-3 px-6 rounded-xl border ${effectiveAdminTheme === 'dark' ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-50'}`}
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <AuthScreen 
                theme={effectiveAdminTheme} 
                sessionExpiredMessage={sessionExpiredNotice}
                onSuccess={handleAuthSuccess} 
                onCancel={() => {
                  setCurrentView('client');
                  setSessionExpiredNotice(null);
                }} 
              />
            )
          )}

          {/* Orbi AI Assistant Floating Widget */}
          {isAiAssistantOpen && (
            <Suspense fallback={null}>
            <AIChatWidget
              isOpen={isAiAssistantOpen}
              onClose={() => setIsAiAssistantOpen(false)}
              products={onlineProducts}
              theme={effectiveClientTheme}
              storeSettings={storeSettings}
              onSelectProduct={handleSelectProductFromAI}
            />
          </Suspense>
          )}

          {/* Unified Floating Raised Chat Icon Hub with Pulsing Heartbeat Waves (Solid Modern Look) */}
          {currentView === 'client' && !isAiAssistantOpen && (
            <aside
              aria-label="Ask Orbi AI & Support"
              className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-3 pointer-events-none select-none no-print group"
            >
              {/* Tooltip Label on Hover */}
              <div className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold shadow-2xl border backdrop-blur-md opacity-0 group-hover:opacity-100 group-hover:translate-x-0 translate-x-3 transition-all duration-300 pointer-events-none ${
                effectiveClientTheme === 'dark' 
                  ? 'bg-slate-900/95 text-white border-slate-700/80' 
                  : 'bg-white/95 text-slate-900 border-slate-200'
              }`}>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>Orbi AI & WhatsApp Support</span>
              </div>

              {/* Floating Modern Circular Assistant Launcher with Periodic Bump/Shake Animation */}
              <div className="relative flex items-center justify-center pointer-events-none animate-assistant-bump">
                <button
                  type="button"
                  onClick={() => setIsAiAssistantOpen(true)}
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-2xl border-2 backdrop-blur-md active:scale-95 hover:scale-110 transition-transform duration-200 cursor-pointer pointer-events-auto ${
                    effectiveClientTheme === 'dark'
                      ? 'bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-500 hover:from-blue-600 hover:via-indigo-500 hover:to-sky-400 text-white shadow-indigo-950/80 border-sky-400/40'
                      : 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-500 hover:from-blue-500 hover:via-indigo-500 hover:to-sky-400 text-white shadow-indigo-600/40 border-white/40'
                  }`}
                  title="Ask Orbi AI Assistant & WhatsApp Support"
                >
                  <div className="relative flex items-center justify-center pointer-events-none">
                    <BotMessageSquare className="w-6 h-6 sm:w-7 sm:h-7 text-white stroke-[2.2] drop-shadow-md" />
                    {/* Online green indicator */}
                    <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border-2 border-indigo-600"></span>
                    </span>
                  </div>
                </button>
              </div>
            </aside>
          )}

          {/* Privacy & Cookie Consent Banner */}
          {currentView === 'client' && (
            <Suspense fallback={null}>
              <CookieConsentBanner />
            </Suspense>
          )}

          {/* Full Screen Save Loader for Client Operations */}
          {currentView === 'client' && (
            <FullScreenSaveLoader
              isVisible={clientActiveCloudOps > 0}
              tableName={clientCloudOpDetails?.tableName}
              action={clientCloudOpDetails?.action}
              onForceDismiss={() => {
                setClientActiveCloudOps(0);
                setClientCloudOpDetails(null);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

