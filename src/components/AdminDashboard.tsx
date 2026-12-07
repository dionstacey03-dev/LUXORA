import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { formatPrice } from '../data/i18n.ts';
import { DISH_PHOTO_REGISTRY } from '../data/dishImageRegistry.ts';
import { getNextOrderStatus, getStatusDisplayLabel } from '../data/orderWorkflow.ts';
import { PopularityHeatmapChart } from './PopularityHeatmapChart.tsx';
import type {
  CuisineType,
  DietaryTag,
  MenuCategory,
  MenuItem,
  OrderStatus,
  ReservationStatus,
  SpiceLevel,
  StaffMember,
} from '../types/luxora.ts';

type AdminTab = 'overview' | 'orders' | 'reservations' | 'menu' | 'promotions' | 'staff' | 'feedback';

const IMAGE_PRESETS = [
  { label: 'Editorial Tasting Plate (Bespoke Auto Motif)', url: 'editorial://custom' },
  { label: 'Sri Lankan Lamprais (Banana Leaf)', url: DISH_PHOTO_REGISTRY['sri-lamprais'].src },
  { label: 'Sri Lankan Chicken Kottu', url: DISH_PHOTO_REGISTRY['sri-chicken-kottu'].src },
  { label: 'Devilled Jumbo Prawns', url: DISH_PHOTO_REGISTRY['sri-devilled-prawns'].src },
  { label: 'Jaffna Lagoon Crab Curry', url: DISH_PHOTO_REGISTRY['sri-seafood-curry'].src },
  { label: 'A5 Wagyu Tenderloin Steak', url: DISH_PHOTO_REGISTRY['con-wagyu-steak'].src },
  { label: 'Japanese Omakase Sushi', url: DISH_PHOTO_REGISTRY['jpn-sushi'].src },
  { label: 'Black Garlic Ramen', url: DISH_PHOTO_REGISTRY['jpn-ramen'].src },
  { label: 'Italian Black Truffle Risotto', url: DISH_PHOTO_REGISTRY['ita-risotto'].src },
  { label: 'Black Truffle Tagliatelle Pasta', url: DISH_PHOTO_REGISTRY['ita-alfredo'].src },
  { label: 'Hyderabadi Dum Biryani', url: DISH_PHOTO_REGISTRY['ind-biryani'].src },
  { label: 'Tamarind King Prawn Pad Thai', url: DISH_PHOTO_REGISTRY['tha-pad-thai'].src },
  { label: 'Isigny Butter Croissant', url: DISH_PHOTO_REGISTRY['bak-croissant'].src },
  { label: 'Molten Chocolate Fondant', url: DISH_PHOTO_REGISTRY['des-fondant'].src },
  { label: 'Smoked Saffron Signature Elixir', url: DISH_PHOTO_REGISTRY['sig-saffron-elixir'].src },
];

export const AdminDashboard: React.FC = () => {
  const {
    user,
    isAdmin,
    signInWithGoogle,
    orders,
    reservations,
    menuItems,
    promotions,
    staffList,
    feedbackList,
    currency,
    language,
    updateOrderStatus,
    updateReservationStatus,
    upsertMenuItem,
    deleteMenuItem,
    upsertPromotion,
    upsertStaffMember,
    deleteStaffMember,
    showToast,
  } = useLuxora();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [menuSearch, setMenuSearch] = useState('');
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | 'today'>('all');

  // New Promotion form state
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoPercent, setPromoPercent] = useState(10);
  const [promoMinLkr, setPromoMinLkr] = useState(5000);

  // New Staff form state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffMember['role']>('sommelier');
  const [staffShift, setStaffShift] = useState<StaffMember['shift']>('evening');

  const filteredOrders = useMemo(() => {
    if (dateFilter === 'all') return orders;
    const now = Date.now();
    const cutoff = dateFilter === 'today' ? now - 86_400_000 : now - 7 * 86_400_000;
    return orders.filter((o) => {
      const ts = o.createdAt as { toMillis?: () => number } | undefined;
      if (ts && typeof ts.toMillis === 'function') {
        return ts.toMillis() >= cutoff;
      }
      return true;
    });
  }, [orders, dateFilter]);

  const analytics = useMemo(() => {
    const activeOrders = filteredOrders.filter((o) => o.status !== 'cancelled');
    const totalRevenueLkr = activeOrders.reduce((s, o) => s + (o.totalLkr || 0), 0);

    const cuisineTotals = new Map<string, number>();
    const dishQuantities = new Map<string, { name: string; qty: number; revenue: number; category: string }>();

    for (const order of activeOrders) {
      for (const item of order.items) {
        const matched = menuItems.find((m) => m.id === item.dishId);
        const cuisine = matched?.cuisine || 'Other';
        cuisineTotals.set(cuisine, (cuisineTotals.get(cuisine) || 0) + item.lineTotalLkr);

        const prev = dishQuantities.get(item.dishId) || {
          name: item.name,
          qty: 0,
          revenue: 0,
          category: matched?.category || 'food',
        };
        prev.qty += item.quantity;
        prev.revenue += item.lineTotalLkr;
        dishQuantities.set(item.dishId, prev);
      }
    }

    const cuisineBreakdown = Array.from(cuisineTotals.entries())
      .map(([cuisine, revenue]) => ({ cuisine, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const topDishes = Array.from(dishQuantities.values()).sort((a, b) => b.qty - a.qty).slice(0, 6);
    const beverageRevenue = Array.from(dishQuantities.values())
      .filter((d) => ['hot_drinks', 'cold_drinks', 'fresh_juices', 'mocktails', 'signature_beverages'].includes(d.category))
      .reduce((s, d) => s + d.revenue, 0);

    const avgRating =
      feedbackList.length > 0
        ? (feedbackList.reduce((s, f) => s + f.rating, 0) / feedbackList.length).toFixed(1)
        : '—';

    return {
      orderCount: activeOrders.length,
      totalRevenueLkr,
      cuisineBreakdown,
      topDishes,
      beverageRevenue,
      avgRating,
    };
  }, [filteredOrders, menuItems, feedbackList]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.cuisine.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  }, [menuItems, menuSearch]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Lock className="w-8 h-8 text-[#9A7B3E] dark:text-[#D6B779] mx-auto mb-3" />
        <h1 className="font-display text-3xl font-semibold mb-2">LUXORA Management Console</h1>
        <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-6">
          Sign in with an authorized administrator account to manage orders, reservations, menu inventory, and hospitality analytics.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-6 py-3 text-sm font-medium rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <ShieldCheck className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <h1 className="font-display text-3xl font-semibold mb-2">Administrator Access Required</h1>
        <p className="text-sm text-[#6B655C] dark:text-[#969086]">
          Signed in as <span className="font-medium">{user.email}</span>. Management controls are restricted to verified LUXORA administrators.
        </p>
      </div>
    );
  }

  const handleCreateNewDish = () => {
    setEditingDish({
      id: `custom-${Date.now().toString(36)}`,
      name: '',
      cuisine: 'Sri Lankan',
      category: 'food',
      description: '',
      priceLkr: 3500,
      imageUrl: 'editorial://custom-dish',
      ingredients: ['Chef seasonal selection'],
      dietary: ['Halal'],
      allergens: [],
      spiceLevel: 'mild',
      prepTimeMinutes: 18,
      available: true,
      isChefSpecial: false,
      isBestSeller: false,
      isSeasonal: false,
      isTodaysSpecial: false,
      popularityScore: 80,
    });
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    await upsertMenuItem(editingDish);
    setEditingDish(null);
  };

  const handleExportCsv = () => {
    const header = 'OrderID,GuestName,DiningMode,Status,SubtotalLKR,TotalLKR\n';
    const rows = filteredOrders
      .map((o) => `${o.id},"${o.guestName}",${o.diningMode},${o.status},${o.subtotalLkr},${o.totalLkr}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luxora-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported order report CSV.');
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim() || !promoTitle.trim()) return;
    await upsertPromotion({
      id: `promo-${promoCode.trim().toLowerCase()}`,
      code: promoCode.trim().toUpperCase(),
      title: promoTitle.trim(),
      discountPercent: promoPercent,
      minOrderLkr: promoMinLkr,
      active: true,
    });
    setPromoCode('');
    setPromoTitle('');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffEmail.trim()) return;
    await upsertStaffMember({
      id: `staff_${Date.now().toString(36)}`,
      name: staffName.trim(),
      email: staffEmail.trim(),
      role: staffRole,
      shift: staffShift,
      active: true,
    });
    setStaffName('');
    setStaffEmail('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-black/10 dark:border-white/10 mb-6">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-1">
            LUXORA Hospitality Suite
          </p>
          <h1 className="font-display text-4xl font-semibold">Executive Management Console</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
            aria-label="Analytics timeframe"
            className="px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#171717] border border-black/12 dark:border-white/12"
          >
            <option value="all">All Stored Records</option>
            <option value="7d">Last 7 Days</option>
            <option value="today">Today</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#171717] hover:border-[#D6B779] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Report CSV
          </button>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-black/8 dark:border-white/8">
        {(
          [
            { id: 'overview', label: 'Analytics Overview' },
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'reservations', label: `Reservations (${reservations.length})` },
            { id: 'menu', label: `Menu & Inventory (${menuItems.length})` },
            { id: 'promotions', label: `Promotions (${promotions.length})` },
            { id: 'staff', label: `Staff (${staffList.length})` },
            { id: 'feedback', label: `Guest Feedback (${feedbackList.length})` },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]'
                : 'bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 text-[#4F4A43] dark:text-[#CFC8BC]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Stored Revenue',
                value: formatPrice(analytics.totalRevenueLkr, currency, language),
                note: 'Live Firestore order ledger',
              },
              {
                label: 'Active Orders',
                value: String(analytics.orderCount),
                note: `Beverage share: ${formatPrice(analytics.beverageRevenue, currency, language)}`,
              },
              {
                label: 'Table Reservations',
                value: String(reservations.length),
                note: `${reservations.filter((r) => r.status === 'pending').length} pending confirmation`,
              },
              {
                label: 'Guest Satisfaction',
                value: `${analytics.avgRating} / 5.0`,
                note: `${feedbackList.length} recorded impressions`,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10"
              >
                <p className="text-xs text-[#6B655C] dark:text-[#969086]">{kpi.label}</p>
                <p className="font-mono-num text-2xl font-semibold mt-1 text-[#9A7B3E] dark:text-[#D6B779]">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[#6B655C] dark:text-[#969086] mt-1">{kpi.note}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold">Revenue by Cuisine</h2>
                <BarChart3 className="w-4 h-4 text-[#9A7B3E] dark:text-[#D6B779]" />
              </div>
              {analytics.cuisineBreakdown.length === 0 ? (
                <p className="text-sm text-[#6B655C] dark:text-[#969086] py-8 text-center">
                  No stored order transactions in this period yet. Place a guest order to see live cuisine revenue breakdown.
                </p>
              ) : (
                <div className="space-y-3">
                  {analytics.cuisineBreakdown.map((row) => {
                    const max = analytics.cuisineBreakdown[0].revenue || 1;
                    const pct = Math.max(6, Math.round((row.revenue / max) * 100));
                    return (
                      <div key={row.cuisine} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{row.cuisine}</span>
                          <span className="font-mono-num">{formatPrice(row.revenue, currency, language)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-black/8 dark:bg-white/8 overflow-hidden">
                          <div
                            className="h-full bg-[#9A7B3E] dark:bg-[#D6B779] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10">
              <h2 className="font-display text-2xl font-semibold mb-4">Top-Selling Dishes (Actual Orders)</h2>
              {analytics.topDishes.length === 0 ? (
                <p className="text-sm text-[#6B655C] dark:text-[#969086] py-8 text-center">
                  No dish sales recorded yet. Only verified stored orders are charted here.
                </p>
              ) : (
                <div className="divide-y divide-black/8 dark:divide-white/8 text-sm">
                  {analytics.topDishes.map((d) => (
                    <div key={d.name} className="py-2.5 flex items-center justify-between gap-4">
                      <span className="truncate">{d.name}</span>
                      <span className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086] shrink-0">
                        {d.qty} sold · {formatPrice(d.revenue, currency, language)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <PopularityHeatmapChart orders={filteredOrders} menuItems={menuItems} />
        </div>
      )}

      {/* TAB 2: ORDER MANAGEMENT */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 text-sm text-[#6B655C] dark:text-[#969086]">
              No customer orders have been received yet.
            </div>
          ) : (
            orders.map((order) => {
              const nextStage = getNextOrderStatus(order.status);
              return (
                <div
                  key={order.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-mono-num text-xs text-[#9A7B3E] dark:text-[#D6B779]">
                      {order.id} · {order.diningMode.replace(/_/g, ' ').toUpperCase()}
                      {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
                      {order.roomNumber ? ` · ${order.roomNumber}` : ''}
                    </p>
                    <p className="font-semibold">
                      {order.guestName} — <span className="font-mono-num">{formatPrice(order.totalLkr, currency, language)}</span>
                    </p>
                    <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, nextStage)}
                        className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Advance → {getStatusDisplayLabel(nextStage, order.diningMode)}
                      </button>
                    )}
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                      aria-label={`Order status for ${order.id}`}
                      className="px-3 py-2 text-xs font-medium rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12 cursor-pointer"
                    >
                      <option value="received">Received</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="plating">Plating</option>
                      <option value="delivering">Delivering</option>
                      {order.status === 'ready' && <option value="ready">Ready (Legacy)</option>}
                      <option value="served">Served / Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: RESERVATION MANAGEMENT */}
      {tab === 'reservations' && (
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 text-sm text-[#6B655C] dark:text-[#969086]">
              No table reservation requests yet.
            </div>
          ) : (
            reservations.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-mono-num text-xs text-[#9A7B3E] dark:text-[#D6B779]">
                    {res.date} · {res.timeSlot} · {res.guestsCount} Guests · {res.seatingPreference.replace(/_/g, ' ')}
                  </p>
                  <p className="font-semibold">
                    {res.guestName} ({res.guestPhone})
                  </p>
                  <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                    {res.guestEmail} {res.occasion ? `· ${res.occasion}` : ''} {res.specialRequests ? `· "${res.specialRequests}"` : ''}
                  </p>
                </div>

                <select
                  value={res.status}
                  onChange={(e) => updateReservationStatus(res.id, e.target.value as ReservationStatus)}
                  aria-label={`Reservation status for ${res.guestName}`}
                  className="px-3 py-2 text-xs font-medium rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12 shrink-0"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="seated">Seated</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: MENU & INVENTORY MANAGEMENT */}
      {tab === 'menu' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search dishes, cuisines, or categories..."
              className="flex-1 max-w-md px-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#171717] border border-black/12 dark:border-white/12"
            />
            <button
              type="button"
              onClick={handleCreateNewDish}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create New Dish
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#171717]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/10 dark:border-white/10 text-[#6B655C] dark:text-[#969086]">
                <tr>
                  <th className="py-3 px-4">Dish Name</th>
                  <th className="py-3 px-4">Cuisine / Category</th>
                  <th className="py-3 px-4 text-right">Price (LKR)</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4">Specials</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8 dark:divide-white/8">
                {filteredMenu.map((item) => (
                  <tr key={item.id} className="hover:bg-black/2 dark:hover:bg-white/2">
                    <td className="py-3 px-4 font-medium">{item.name}</td>
                    <td className="py-3 px-4 text-[#6B655C] dark:text-[#969086]">
                      {item.cuisine} · {item.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {item.priceLkr.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => upsertMenuItem({ ...item, available: !item.available })}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                          item.available
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/15 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {item.available ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => upsertMenuItem({ ...item, isChefSpecial: !item.isChefSpecial })}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                          item.isChefSpecial
                            ? 'bg-[#D6B779]/25 text-[#9A7B3E] dark:text-[#D6B779]'
                            : 'bg-black/5 dark:bg-white/5 text-[#6B655C]'
                        }`}
                      >
                        {item.isChefSpecial ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingDish(item)}
                        className="text-[#9A7B3E] dark:text-[#D6B779] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMenuItem(item.id)}
                        className="text-red-500 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: PROMOTIONS */}
      {tab === 'promotions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAddPromo}
            className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-4 h-fit"
          >
            <h2 className="font-display text-2xl font-semibold">Create Privilege Code</h2>
            <div>
              <label className="block text-xs text-[#6B655C] mb-1">Code (Uppercase)</label>
              <input
                type="text"
                required
                pattern="[A-Z0-9_-]{3,32}"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="GALLE20"
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B655C] mb-1">Title</label>
              <input
                type="text"
                required
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="Seasonal Tasting Offer"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Discount %</label>
                <input
                  type="number"
                  min={1}
                  max={70}
                  value={promoPercent}
                  onChange={(e) => setPromoPercent(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Min Order (LKR)</label>
                <input
                  type="number"
                  min={0}
                  value={promoMinLkr}
                  onChange={(e) => setPromoMinLkr(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
            >
              Save Promotion
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {promotions.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono-num text-sm font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
                    {p.code} · {p.discountPercent}% OFF
                  </p>
                  <p className="text-sm font-medium mt-0.5">{p.title}</p>
                  <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                    Minimum spend: LKR {p.minOrderLkr.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => upsertPromotion({ ...p, active: !p.active })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                    p.active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-black/10 dark:bg-white/10 text-[#6B655C]'
                  }`}
                >
                  {p.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: STAFF MANAGEMENT */}
      {tab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAddStaff}
            className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-4 h-fit"
          >
            <h2 className="font-display text-2xl font-semibold">Add Brigade Member</h2>
            <div>
              <label className="block text-xs text-[#6B655C] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Chef Rohan Perera"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B655C] mb-1">Email</label>
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="rohan@luxora.lk"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Role</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffMember['role'])}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                >
                  <option value="executive_chef">Executive Chef</option>
                  <option value="sous_chef">Sous Chef</option>
                  <option value="sommelier">Sommelier</option>
                  <option value="maitre_d">Maître D&apos;</option>
                  <option value="concierge">Concierge</option>
                  <option value="manager">Floor Manager</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Shift</label>
                <select
                  value={staffShift}
                  onChange={(e) => setStaffShift(e.target.value as StaffMember['shift'])}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8F5EF] dark:bg-[#101010] border border-black/12 dark:border-white/12"
                >
                  <option value="morning">Morning</option>
                  <option value="evening">Evening</option>
                  <option value="late_night">Late Night</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
            >
              Add Staff Record
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {staffList.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 text-sm text-[#6B655C]">
                <Users className="w-6 h-6 mx-auto mb-2 opacity-60" />
                No staff profiles registered in Firestore yet.
              </div>
            ) : (
              staffList.map((member) => (
                <div
                  key={member.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-sm">{member.name}</p>
                    <p className="text-xs text-[#6B655C] dark:text-[#969086]">
                      {member.role.replace('_', ' ')} · {member.shift} shift · {member.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteStaffMember(member.id)}
                    aria-label={`Remove ${member.name}`}
                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: FEEDBACK */}
      {tab === 'feedback' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feedbackList.map((fb) => (
            <div
              key={fb.id}
              className="p-5 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10"
            >
              <p className="text-xs text-[#9A7B3E] dark:text-[#D6B779] mb-1">
                {fb.rating} / 5 Stars · {fb.authorName}
              </p>
              <p className="text-sm">{fb.comment}</p>
            </div>
          ))}
        </div>
      )}

      {/* Dish Create / Edit Modal */}
      {editingDish && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingDish(null)}
        >
          <form
            onSubmit={handleSaveDish}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl bg-[#F8F5EF] dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-4"
          >
            <h2 className="font-display text-3xl font-semibold">Edit Menu Selection</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editingDish.name}
                  onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Price (LKR) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  max={500000}
                  value={editingDish.priceLkr}
                  onChange={(e) => setEditingDish({ ...editingDish, priceLkr: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Cuisine</label>
                <input
                  type="text"
                  required
                  value={editingDish.cuisine}
                  onChange={(e) => setEditingDish({ ...editingDish, cuisine: e.target.value as CuisineType })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Category</label>
                <select
                  value={editingDish.category}
                  onChange={(e) => setEditingDish({ ...editingDish, category: e.target.value as MenuCategory })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                >
                  <option value="food">International Dining</option>
                  <option value="short_eats">Short Eats</option>
                  <option value="bakery">Bakery</option>
                  <option value="hot_drinks">Hot Drinks</option>
                  <option value="cold_drinks">Cold Drinks</option>
                  <option value="fresh_juices">Fresh Juices</option>
                  <option value="mocktails">Mocktails</option>
                  <option value="signature_beverages">Signature Beverages</option>
                  <option value="desserts">Desserts</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Spice Level</label>
                <select
                  value={editingDish.spiceLevel}
                  onChange={(e) => setEditingDish({ ...editingDish, spiceLevel: e.target.value as SpiceLevel })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                >
                  <option value="none">None</option>
                  <option value="mild">Mild</option>
                  <option value="medium">Medium</option>
                  <option value="hot">Hot</option>
                  <option value="fiery">Fiery</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Prep Time (mins)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={editingDish.prepTimeMinutes}
                  onChange={(e) => setEditingDish({ ...editingDish, prepTimeMinutes: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#6B655C] mb-1">Description *</label>
              <textarea
                rows={2}
                required
                minLength={5}
                maxLength={500}
                value={editingDish.description}
                onChange={(e) => setEditingDish({ ...editingDish, description: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Ingredients (comma separated)</label>
                <input
                  type="text"
                  value={editingDish.ingredients.join(', ')}
                  onChange={(e) =>
                    setEditingDish({
                      ...editingDish,
                      ingredients: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Allergens (comma separated)</label>
                <input
                  type="text"
                  value={editingDish.allergens.join(', ')}
                  onChange={(e) =>
                    setEditingDish({
                      ...editingDish,
                      allergens: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Visual / Photo Presentation</label>
                <select
                  value={editingDish.imageUrl}
                  onChange={(e) => setEditingDish({ ...editingDish, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                >
                  {!IMAGE_PRESETS.some((p) => p.url === editingDish.imageUrl) && (
                    <option value={editingDish.imageUrl}>
                      Unique Item Visual ({editingDish.id})
                    </option>
                  )}
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#6B655C] mb-1">Dietary Tags (comma separated)</label>
                <input
                  type="text"
                  value={editingDish.dietary.join(', ')}
                  onChange={(e) =>
                    setEditingDish({
                      ...editingDish,
                      dietary: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) as DietaryTag[],
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#101010] border border-black/12 dark:border-white/12"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-black/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => setEditingDish(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-black/15 dark:border-white/15 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
