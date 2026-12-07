import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  Clock,
  Download,
  Flame,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  XCircle,
} from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { formatPrice } from '../data/i18n.ts';
import { downloadOrderReceiptPdf } from '../lib/invoicePdf.ts';
import {
  estimateOrderTiming,
  formatOrderClock,
  formatSyncClock,
  getOrderStageIndex,
  getStageDetailsForMode,
  getStatusDisplayLabel,
  ORDER_WORKFLOW_STAGES,
  toDateSafe,
  type OrderWorkflowStage,
} from '../data/orderWorkflow.ts';
import { LUXORA_EASE } from '../lib/luxoraMotion.ts';
import type { DiningMode, DiningOrder } from '../types/luxora.ts';

function getStageIcon(key: OrderWorkflowStage['key']) {
  switch (key) {
    case 'received':
      return ClipboardCheck;
    case 'confirmed':
      return ChefHat;
    case 'preparing':
      return Flame;
    case 'plating':
      return Sparkles;
    case 'delivering':
      return BellRing;
    case 'served':
      return CheckCircle2;
  }
}

function getDiningModeLabel(mode: DiningMode): string {
  switch (mode) {
    case 'room_service':
      return 'In-Room Dining';
    case 'table_ordering':
      return 'Table QR Service';
    case 'takeaway':
      return 'Express Takeaway';
    case 'dine_in':
    default:
      return 'Main Dining Room';
  }
}

interface OrderProgressTrackerProps {
  order: DiningOrder;
  nowMs: number;
}

const OrderProgressTracker: React.FC<OrderProgressTrackerProps> = ({ order, nowMs }) => {
  const { menuItems } = useLuxora();
  const activeStageIdx = getOrderStageIndex(order.status);
  const stages = useMemo(
    () => ORDER_WORKFLOW_STAGES.map((stage) => getStageDetailsForMode(stage, order.diningMode)),
    [order.diningMode]
  );

  const currentStage = activeStageIdx >= 0 ? stages[activeStageIdx] : stages[0];
  const progressRatio = activeStageIdx >= 0 ? activeStageIdx / (stages.length - 1) : 0;
  const timing = useMemo(
    () => estimateOrderTiming(order, menuItems, nowMs),
    [order, menuItems, nowMs]
  );
  const updatedDate = toDateSafe(order.updatedAt) ?? toDateSafe(order.createdAt);

  if (order.status === 'cancelled') {
    return (
      <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 flex items-center gap-3 text-sm text-red-700 dark:text-red-300">
        <XCircle className="w-4 h-4 shrink-0" />
        <div>
          <p className="font-medium">Order Request Cancelled</p>
          <p className="text-xs opacity-80">
            Updated {formatOrderClock(updatedDate)} — No charges were finalized for kitchen preparation.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Live Current Stage Callout + Timing */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#F8F5EF] dark:bg-[#101010] border border-[#9A7B3E]/25 dark:border-[#D6B779]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="relative shrink-0 w-10 h-10 rounded-full bg-[#9A7B3E]/12 dark:bg-[#D6B779]/12 border border-[#9A7B3E]/40 dark:border-[#D6B779]/40 flex items-center justify-center text-[#9A7B3E] dark:text-[#D6B779]">
            {React.createElement(getStageIcon(currentStage.key), { className: 'w-4 h-4' })}
            {order.status !== 'served' && (
              <motion.span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#F8F5EF] dark:ring-[#101010]"
                animate={{ scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="text-[11px] uppercase tracking-[0.16em] font-medium text-[#9A7B3E] dark:text-[#D6B779]">
                Stage {activeStageIdx + 1} of {stages.length} · {currentStage.shortLabel}
              </span>
              {updatedDate && (
                <span className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086]">
                  Updated {formatOrderClock(updatedDate)}
                </span>
              )}
            </div>
            <p className="font-display text-xl font-semibold mt-0.5 text-[#171717] dark:text-[#F8F5EF]">
              {currentStage.headline}
            </p>
            <p className="text-xs text-[#6B655C] dark:text-[#CFC8BC] mt-0.5 leading-relaxed">
              {currentStage.detail}
            </p>
          </div>
        </div>

        {order.status !== 'served' && (
          <div className="sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-black/10 dark:border-white/10 pt-3 sm:pt-0 sm:pl-5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B655C] dark:text-[#969086]">
              Estimated Arrival
            </p>
            <p className="font-mono-num text-lg font-semibold text-[#9A7B3E] dark:text-[#D6B779] mt-0.5">
              {timing.remainingMinutes !== null
                ? `~${timing.remainingMinutes} min`
                : `~${timing.estimatedTotalMinutes} min`}
            </p>
            {timing.etaClockLabel && (
              <p className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086]">
                Target {timing.etaClockLabel}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Desktop Architectural Horizontal Timeline */}
      <div className="hidden md:block pt-2">
        <div className="relative px-4">
          {/* Background Track */}
          <div className="absolute left-9 right-9 top-[18px] h-[2px] bg-black/10 dark:bg-white/10 rounded-full" />
          {/* Live Animated Fill Track */}
          <div className="absolute left-9 right-9 top-[18px] h-[2px] overflow-hidden rounded-full">
            <motion.div
              className="w-full h-full bg-gradient-to-r from-[#9A7B3E] via-[#D6B779] to-[#D6B779] origin-left"
              initial={false}
              animate={{ scaleX: progressRatio }}
              transition={{ duration: 0.65, ease: LUXORA_EASE }}
            />
          </div>

          <div className="relative grid grid-cols-6 gap-2">
            {stages.map((stage, idx) => {
              const Icon = getStageIcon(stage.key);
              const isCompleted = idx < activeStageIdx || order.status === 'served';
              const isCurrent = idx === activeStageIdx && order.status !== 'served';

              return (
                <div key={stage.key} className="flex flex-col items-center text-center">
                  <div className="relative">
                    {isCurrent && (
                      <motion.span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-[#9A7B3E] dark:border-[#D6B779]"
                        animate={{ scale: [1, 1.42], opacity: [0.65, 0] }}
                        transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
                      />
                    )}
                    <div
                      className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center border transition-colors duration-300 ${
                        isCurrent
                          ? 'bg-[#101010] text-[#D6B779] border-[#9A7B3E] dark:bg-[#D6B779] dark:text-[#101010] dark:border-[#D6B779] shadow-sm'
                          : isCompleted
                            ? 'bg-[#9A7B3E] text-[#F8F5EF] border-[#9A7B3E] dark:bg-[#D6B779]/20 dark:text-[#D6B779] dark:border-[#D6B779]/60'
                            : 'bg-[#F8F5EF] dark:bg-[#171717] text-[#6B655C] dark:text-[#969086] border-black/15 dark:border-white/15'
                      }`}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                  <p
                    className={`mt-2.5 text-xs tracking-wide ${
                      isCurrent
                        ? 'font-semibold text-[#9A7B3E] dark:text-[#D6B779]'
                        : isCompleted
                          ? 'font-medium text-[#171717] dark:text-[#F8F5EF]'
                          : 'text-[#6B655C] dark:text-[#969086]'
                    }`}
                  >
                    {stage.shortLabel}
                  </p>
                  <p className="text-[10px] text-[#6B655C] dark:text-[#969086] mt-0.5 line-clamp-1">
                    {isCurrent ? 'In progress' : isCompleted ? 'Done' : 'Queued'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Vertical Timeline */}
      <div className="md:hidden relative pl-3">
        <div className="space-y-3.5">
          {stages.map((stage, idx) => {
            const Icon = getStageIcon(stage.key);
            const isCompleted = idx < activeStageIdx || order.status === 'served';
            const isCurrent = idx === activeStageIdx && order.status !== 'served';
            const isLast = idx === stages.length - 1;

            return (
              <div key={stage.key} className="relative flex items-start gap-3">
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 bottom-[-14px] w-[2px] ${
                      idx < activeStageIdx
                        ? 'bg-[#9A7B3E] dark:bg-[#D6B779]'
                        : 'bg-black/10 dark:bg-white/10'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
                    isCurrent
                      ? 'bg-[#101010] text-[#D6B779] border-[#9A7B3E] dark:bg-[#D6B779] dark:text-[#101010] dark:border-[#D6B779]'
                      : isCompleted
                        ? 'bg-[#9A7B3E] text-[#F8F5EF] border-[#9A7B3E] dark:bg-[#D6B779]/20 dark:text-[#D6B779] dark:border-[#D6B779]/60'
                        : 'bg-[#F8F5EF] dark:bg-[#171717] text-[#6B655C] dark:text-[#969086] border-black/15 dark:border-white/15'
                  }`}
                >
                  {isCompleted && !isCurrent ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pt-0.5 flex items-center justify-between gap-2">
                  <span
                    className={`text-xs ${
                      isCurrent
                        ? 'font-semibold text-[#9A7B3E] dark:text-[#D6B779]'
                        : isCompleted
                          ? 'font-medium text-[#171717] dark:text-[#F8F5EF]'
                          : 'text-[#6B655C] dark:text-[#969086]'
                    }`}
                  >
                    {stage.label}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086]">
                    {isCurrent ? 'Live' : isCompleted ? 'Done' : 'Queued'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const OrdersPage: React.FC = () => {
  const {
    user,
    signInWithGoogle,
    orders,
    ordersLoading,
    ordersLastSyncedAt,
    currency,
    language,
    updateOrderStatus,
    navigateTo,
    dietaryPrefs,
    setSettingsOpen,
    showToast,
  } = useLuxora();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  const handleDownloadReceipt = (order: DiningOrder) => {
    setDownloadingOrderId(order.id);
    try {
      const filename = downloadOrderReceiptPdf(order, currency);
      showToast(`Downloaded invoice (${filename})`);
    } catch (err) {
      console.error('Receipt generation failed:', err);
      showToast('Unable to generate PDF receipt right now.');
    } finally {
      setDownloadingOrderId(null);
    }
  };

  // Refresh clock every 15s so live countdown & elapsed timings reflect Firestore timestamps cleanly
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      const ta = toDateSafe(a.createdAt)?.getTime() ?? 0;
      const tb = toDateSafe(b.createdAt)?.getTime() ?? 0;
      return tb - ta;
    });
  }, [orders]);

  const activeOrders = useMemo(
    () => sortedOrders.filter((o) => o.status !== 'served' && o.status !== 'cancelled'),
    [sortedOrders]
  );

  const pastOrders = useMemo(
    () => sortedOrders.filter((o) => o.status === 'served' || o.status === 'cancelled'),
    [sortedOrders]
  );

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-semibold mb-3">Order Tracking &amp; History</h1>
        <p className="text-sm text-[#6B655C] dark:text-[#969086] mb-6">
          Sign in with your Google guest account to view live kitchen preparation stages and past orders.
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-28 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/10 dark:border-white/10 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9A7B3E] dark:text-[#D6B779]">
              Live Culinary Progression
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num text-[#6B655C] dark:text-[#CFC8BC]">
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  ordersLastSyncedAt ? 'bg-emerald-500 animate-pulse' : 'bg-[#9A7B3E]'
                }`}
              />
              <span>
                {ordersLastSyncedAt
                  ? `Live DB · ${formatSyncClock(ordersLastSyncedAt)}`
                  : 'Connecting to live order stream...'}
              </span>
            </span>
          </div>
          <h1 className="font-display text-4xl font-semibold">Your Dining Orders</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-black/15 dark:border-white/15 hover:border-[#9A7B3E] dark:hover:border-[#D6B779] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {dietaryPrefs.length > 0
                ? `Dietary Settings (${dietaryPrefs.length})`
                : 'Dietary Settings'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('menu')}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-black/15 dark:border-white/15 hover:border-[#D6B779] cursor-pointer"
          >
            Order Additional Items
          </button>
        </div>
      </div>

      {ordersLoading && orders.length === 0 ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading orders">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 animate-pulse space-y-4"
            >
              <div className="h-4 w-48 bg-black/10 dark:bg-white/10 rounded" />
              <div className="h-7 w-64 bg-black/10 dark:bg-white/10 rounded" />
              <div className="h-20 w-full bg-black/6 dark:bg-white/6 rounded-xl" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8">
          <Utensils className="w-8 h-8 text-[#9A7B3E] dark:text-[#D6B779] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-semibold">No Orders Placed Yet</h2>
          <p className="text-sm text-[#6B655C] dark:text-[#969086] mt-1 mb-5">
            Orders placed for Dine-In, Table QR, Room Service, or Takeaway will track live here.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('menu')}
            className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
          >
            Explore Menu
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Active In-Flight Orders */}
          <section aria-labelledby="active-orders-heading" className="space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                id="active-orders-heading"
                className="font-display text-2xl font-semibold flex items-center gap-2.5"
              >
                <span>Active Kitchen Progression</span>
                <span className="font-mono-num text-xs text-[#9A7B3E] dark:text-[#D6B779] font-normal">
                  ({activeOrders.length})
                </span>
              </h2>
              {activeOrders.length > 0 && (
                <p className="text-xs text-[#6B655C] dark:text-[#969086] hidden sm:block">
                  Stages advance live as our culinary brigade updates your ticket
                </p>
              )}
            </div>

            {activeOrders.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-[#171717] border border-black/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-display text-xl font-semibold">No Active Orders in the Kitchen</p>
                  <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-1">
                    Place a new order from the menu to watch real-time preparation, plating, and service stages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('menu')}
                  className="shrink-0 min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] cursor-pointer"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {activeOrders.map((order) => {
                  const createdDate = toDateSafe(order.createdAt);
                  return (
                    <motion.article
                      key={order.id}
                      layout="position"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: LUXORA_EASE }}
                      className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-[#9A7B3E]/25 dark:border-[#D6B779]/25 shadow-sm space-y-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-black/8 dark:border-white/8">
                        <div className="space-y-1">
                          <p className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086]">
                            {order.id} · {getDiningModeLabel(order.diningMode)}
                            {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
                            {order.roomNumber ? ` · Suite ${order.roomNumber}` : ''}
                            {createdDate ? ` · Placed ${formatOrderClock(createdDate)}` : ''}
                          </p>
                          <h3 className="font-display text-2xl sm:text-3xl font-semibold">
                            {getStatusDisplayLabel(order.status, order.diningMode)}
                          </h3>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="font-mono-num text-lg font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
                            {formatPrice(order.totalLkr, currency, language)}
                          </p>
                          <p className="text-xs text-[#6B655C] dark:text-[#969086] capitalize">
                            {order.paymentMethod.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>

                      {/* Real-time Multi-stage Progress Bar */}
                      <OrderProgressTracker order={order} nowMs={nowMs} />

                      {/* Itemized Course Breakdown */}
                      <div className="pt-2 border-t border-black/8 dark:border-white/8 space-y-2.5 text-sm">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#6B655C] dark:text-[#969086]">
                          Order Courses ({order.items.reduce((s, it) => s + it.quantity, 0)} items)
                        </p>
                        <div className="space-y-2">
                          {order.items.map((it, idx) => (
                            <div
                              key={`${it.dishId}-${idx}`}
                              className="flex items-start justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p>
                                  <span className="font-mono-num text-xs text-[#9A7B3E] dark:text-[#D6B779] mr-2">
                                    {it.quantity}×
                                  </span>
                                  <span className="font-medium">{it.name}</span>
                                </p>
                                {(it.customization || it.notes) && (
                                  <p className="text-xs text-[#6B655C] dark:text-[#969086] pl-6 mt-0.5">
                                    {it.customization ? it.customization : ''}
                                    {it.customization && it.notes ? ' · ' : ''}
                                    {it.notes ? `"${it.notes}"` : ''}
                                  </p>
                                )}
                              </div>
                              <span className="font-mono-num text-[#6B655C] dark:text-[#CFC8BC] shrink-0">
                                {formatPrice(it.lineTotalLkr, currency, language)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {(order.deliveryInstructions || order.specialInstructions) && (
                          <div className="pt-2 text-xs text-[#6B655C] dark:text-[#CFC8BC] space-y-0.5">
                            {order.deliveryInstructions && (
                              <p>Delivery note: {order.deliveryInstructions}</p>
                            )}
                            {order.specialInstructions && (
                              <p>Kitchen note: {order.specialInstructions}</p>
                            )}
                          </div>
                        )}
                      </div>

                      {order.status === 'received' && (
                        <div className="pt-3 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-4">
                          <span className="text-xs text-[#6B655C] dark:text-[#969086] flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>You may cancel while awaiting kitchen confirmation.</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, 'cancelled')}
                            className="min-h-[40px] px-3 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0"
                          >
                            Cancel Request
                          </button>
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Past / Completed Orders */}
          {pastOrders.length > 0 && (
            <section aria-labelledby="past-orders-heading" className="space-y-4">
              <h2
                id="past-orders-heading"
                className="font-display text-2xl font-semibold flex items-center gap-2.5"
              >
                <span>Completed &amp; Past Orders</span>
                <span className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086] font-normal">
                  ({pastOrders.length})
                </span>
              </h2>
              <div className="space-y-4">
                {pastOrders.map((order) => {
                  const createdDate = toDateSafe(order.createdAt);
                  const updatedDate = toDateSafe(order.updatedAt);
                  return (
                    <div
                      key={order.id}
                      className="p-5 rounded-xl bg-white/80 dark:bg-[#171717]/80 border border-black/8 dark:border-white/8 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/8 dark:border-white/8">
                        <div>
                          <p className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086]">
                            {order.id} · {getDiningModeLabel(order.diningMode)}
                            {createdDate ? ` · ${createdDate.toLocaleDateString()}` : ''}
                            {updatedDate ? ` · Finished ${formatOrderClock(updatedDate)}` : ''}
                          </p>
                          <p className="font-display text-xl font-semibold mt-0.5 flex items-center gap-2">
                            {order.status === 'served' ? (
                              <CheckCircle2 className="w-4 h-4 text-[#9A7B3E] dark:text-[#D6B779]" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                            <span>{getStatusDisplayLabel(order.status, order.diningMode)}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono-num text-base font-semibold text-[#9A7B3E] dark:text-[#D6B779]">
                            {formatPrice(order.totalLkr, currency, language)}
                          </p>
                          <p className="text-xs text-[#6B655C] dark:text-[#969086] capitalize">
                            {order.paymentMethod.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-sm">
                        {order.items.map((it, idx) => (
                          <div key={`${it.dishId}-${idx}`} className="flex justify-between">
                            <span>
                              <span className="font-mono-num text-xs text-[#9A7B3E] dark:text-[#D6B779] mr-2">
                                {it.quantity}×
                              </span>
                              {it.name}
                            </span>
                            <span className="font-mono-num text-[#6B655C] dark:text-[#CFC8BC]">
                              {formatPrice(it.lineTotalLkr, currency, language)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.status === 'served' && (
                        <div className="pt-3 border-t border-black/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="font-mono-num text-xs text-[#6B655C] dark:text-[#969086]">
                            Subtotal {formatPrice(order.subtotalLkr, currency, language)} · Service{' '}
                            {formatPrice(order.serviceChargeLkr, currency, language)} · Tax{' '}
                            {formatPrice(order.taxLkr, currency, language)}
                            {order.discountLkr > 0
                              ? ` · Discount -${formatPrice(order.discountLkr, currency, language)}`
                              : ''}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(order)}
                            disabled={downloadingOrderId === order.id}
                            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-[#9A7B3E]/40 dark:border-[#D6B779]/40 bg-[#F8F5EF] dark:bg-[#101010] hover:border-[#9A7B3E] dark:hover:border-[#D6B779] text-[#171717] dark:text-[#F8F5EF] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#D6B779]" />
                            <span>
                              {downloadingOrderId === order.id
                                ? 'Preparing PDF...'
                                : 'Download Receipt'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
