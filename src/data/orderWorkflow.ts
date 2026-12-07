import type { DiningMode, DiningOrder, MenuItem, OrderStatus } from '../types/luxora.ts';

export interface OrderWorkflowStage {
  key: Exclude<OrderStatus, 'ready' | 'cancelled'>;
  shortLabel: string;
  label: string;
  headline: string;
  detail: string;
}

export const ORDER_WORKFLOW_STAGES: OrderWorkflowStage[] = [
  {
    key: 'received',
    shortLabel: 'Received',
    label: 'Order Received',
    headline: 'Logged at the Culinary Pass',
    detail: 'Your order ticket has arrived at our kitchen pass and awaits station confirmation.',
  },
  {
    key: 'confirmed',
    shortLabel: 'Confirmed',
    label: 'Kitchen Confirmed',
    headline: 'Stations Fired by Chef Team',
    detail: 'Our brigade has reviewed dietary notes and scheduled each course for synchronized timing.',
  },
  {
    key: 'preparing',
    shortLabel: 'Preparing',
    label: 'Preparing',
    headline: 'Crafting Fresh to Order',
    detail: 'Chefs are actively searing, reducing, and preparing your dishes from fresh ingredients.',
  },
  {
    key: 'plating',
    shortLabel: 'Plating',
    label: 'Plating & Finishing',
    headline: 'Artisan Plating at the Pass',
    detail: 'Final micro-herbs, warm reductions, temperature checks, and table-ready inspection.',
  },
  {
    key: 'delivering',
    shortLabel: 'Delivering',
    label: 'Out for Service',
    headline: 'En Route to You',
    detail: 'Covered under cloche and leaving the pass for immediate presentation.',
  },
  {
    key: 'served',
    shortLabel: 'Served',
    label: 'Served & Enjoy',
    headline: 'Presented & Completed',
    detail: 'Your culinary selection has been delivered. Enjoy every course at LUXORA.',
  },
];

export function getStageDetailsForMode(
  stage: OrderWorkflowStage,
  mode: DiningMode
): OrderWorkflowStage {
  if (stage.key === 'delivering') {
    if (mode === 'room_service') {
      return {
        ...stage,
        shortLabel: 'Delivering',
        label: 'Delivering to Suite',
        headline: 'Butler En Route to Your Suite',
        detail: 'Your private in-room trolley has departed the kitchen pass for your suite.',
      };
    }
    if (mode === 'takeaway') {
      return {
        ...stage,
        shortLabel: 'Ready',
        label: 'Ready for Collection',
        headline: 'Awaiting at Hospitality Desk',
        detail: 'Insulated and boxed cleanly at the LUXORA Lobby Concierge Counter.',
      };
    }
    return {
      ...stage,
      shortLabel: 'Delivering',
      label: 'Serving to Table',
      headline: 'Captain En Route to Table',
      detail: 'Your courses are leaving the culinary pass to your dining table now.',
    };
  }

  if (stage.key === 'served') {
    if (mode === 'room_service') {
      return {
        ...stage,
        shortLabel: 'Delivered',
        label: 'Delivered to Suite',
        headline: 'Served in Your Suite',
      };
    }
    if (mode === 'takeaway') {
      return {
        ...stage,
        shortLabel: 'Collected',
        label: 'Collected',
        headline: 'Order Handed Over',
      };
    }
  }

  return stage;
}

export function getOrderStageIndex(status: OrderStatus): number {
  switch (status) {
    case 'received':
      return 0;
    case 'confirmed':
      return 1;
    case 'preparing':
      return 2;
    case 'plating':
      return 3;
    case 'delivering':
    case 'ready':
      return 4;
    case 'served':
      return 5;
    case 'cancelled':
    default:
      return -1;
  }
}

export function getStatusDisplayLabel(status: OrderStatus, mode?: DiningMode): string {
  if (status === 'cancelled') return 'Cancelled';
  const idx = getOrderStageIndex(status);
  if (idx < 0) return status;
  const stage = ORDER_WORKFLOW_STAGES[idx];
  return mode ? getStageDetailsForMode(stage, mode).label : stage.label;
}

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'received':
      return 'confirmed';
    case 'confirmed':
      return 'preparing';
    case 'preparing':
      return 'plating';
    case 'plating':
      return 'delivering';
    case 'delivering':
    case 'ready':
      return 'served';
    default:
      return null;
  }
}

export function toDateSafe(ts: unknown): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return Number.isNaN(ts.getTime()) ? null : ts;
  if (typeof ts === 'number') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts === 'object') {
    const maybe = ts as { toDate?: () => Date; seconds?: number; nanoseconds?: number };
    if (typeof maybe.toDate === 'function') {
      const d = maybe.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof maybe.seconds === 'number') {
      const d = new Date(maybe.seconds * 1000 + Math.floor((maybe.nanoseconds || 0) / 1e6));
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

export function formatOrderClock(date: Date | null): string {
  if (!date) return 'Syncing...';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatSyncClock(date: Date | null): string {
  if (!date) return 'Connecting...';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export interface OrderTimingEstimate {
  estimatedTotalMinutes: number;
  remainingMinutes: number | null;
  etaClockLabel: string | null;
  elapsedMinutes: number | null;
}

export function estimateOrderTiming(
  order: DiningOrder,
  menuItems: MenuItem[],
  nowMs: number
): OrderTimingEstimate {
  const catalogById = new Map(menuItems.map((m) => [m.id, m]));
  let maxDishPrep = 0;

  for (const item of order.items) {
    const found = catalogById.get(item.dishId);
    if (found && found.prepTimeMinutes > maxDishPrep) {
      maxDishPrep = found.prepTimeMinutes;
    }
  }

  const basePrep = maxDishPrep > 0 ? maxDishPrep : 18;
  const modeBuffer =
    order.diningMode === 'room_service'
      ? 8
      : order.diningMode === 'takeaway'
        ? 3
        : 4;
  const estimatedTotalMinutes = basePrep + modeBuffer;

  const createdDate = toDateSafe(order.createdAt);
  if (!createdDate) {
    return {
      estimatedTotalMinutes,
      remainingMinutes: null,
      etaClockLabel: null,
      elapsedMinutes: null,
    };
  }

  const createdMs = createdDate.getTime();
  const elapsedMinutes = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  const targetMs = createdMs + estimatedTotalMinutes * 60000;
  const rawRemaining = Math.ceil((targetMs - nowMs) / 60000);

  // Stage-aware floor so delivering/plating feels realistic if past base prep
  let remainingMinutes = Math.max(1, rawRemaining);
  if (order.status === 'delivering' || order.status === 'ready') {
    remainingMinutes = Math.min(remainingMinutes, order.diningMode === 'room_service' ? 5 : 3);
  } else if (order.status === 'plating') {
    remainingMinutes = Math.min(remainingMinutes, 6);
  } else if (order.status === 'served' || order.status === 'cancelled') {
    remainingMinutes = 0;
  }

  const etaClockLabel = formatOrderClock(new Date(Math.max(targetMs, nowMs + remainingMinutes * 60000)));

  return {
    estimatedTotalMinutes,
    remainingMinutes,
    etaClockLabel,
    elapsedMinutes,
  };
}
