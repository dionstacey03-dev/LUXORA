import { toDateSafe } from './orderWorkflow.ts';
import type { DiningOrder, Reservation } from '../types/luxora.ts';

export type RewardTierId = 'member' | 'gold' | 'platinum';

export interface RewardTierDefinition {
  id: RewardTierId;
  name: string;
  minPoints: number;
  benefits: string[];
}

export const REWARD_TIERS: RewardTierDefinition[] = [
  {
    id: 'member',
    name: 'Signature Member',
    minPoints: 0,
    benefits: [
      '10 pts earned per LKR 1,000 dining spend',
      'Complimentary welcome Ceylon tea infusion on reservation arrival',
    ],
  },
  {
    id: 'gold',
    name: 'Gold Tier',
    minPoints: 2500,
    benefits: [
      'Priority Skyline Terrace seating & 10% dining privilege',
      'Complimentary sommelier pairing consultation tableside',
    ],
  },
  {
    id: 'platinum',
    name: 'Platinum Tier',
    minPoints: 7500,
    benefits: [
      'Private Chef’s Table access & 15% privilege across all lounges',
      'Dedicated concierge priority & artisanal dessert welcome',
    ],
  },
];

export interface LuxoraRewardsSummary {
  points: number;
  currentTier: RewardTierDefinition;
  nextTier: RewardTierDefinition | null;
  progressPercent: number;
  pointsToNextTier: number;
  lifetimeVisits: number;
  monthlyVisits: number;
  completedOrdersCount: number;
  activeOrdersCount: number;
  reservationsCount: number;
  totalSpendLkr: number;
  frequencyLabel: string;
}

export function computeLuxoraRewards(
  orders: DiningOrder[],
  reservations: Reservation[],
  userUid: string | null | undefined,
  nowMs: number = Date.now()
): LuxoraRewardsSummary {
  if (!userUid) {
    return {
      points: 0,
      currentTier: REWARD_TIERS[0],
      nextTier: REWARD_TIERS[1],
      progressPercent: 0,
      pointsToNextTier: REWARD_TIERS[1].minPoints,
      lifetimeVisits: 0,
      monthlyVisits: 0,
      completedOrdersCount: 0,
      activeOrdersCount: 0,
      reservationsCount: 0,
      totalSpendLkr: 0,
      frequencyLabel: 'Sign in to track dining cadence',
    };
  }

  const thirtyDaysAgoMs = nowMs - 30 * 86_400_000;

  const myValidOrders = orders.filter(
    (o) => o.userId === userUid && o.status !== 'cancelled'
  );
  const myValidReservations = reservations.filter(
    (r) =>
      r.userId === userUid &&
      (r.status === 'confirmed' || r.status === 'seated' || r.status === 'completed')
  );

  let totalSpendLkr = 0;
  let completedOrdersCount = 0;
  let activeOrdersCount = 0;
  let monthlyVisits = 0;

  for (const order of myValidOrders) {
    totalSpendLkr += order.totalLkr || 0;
    if (order.status === 'served') {
      completedOrdersCount += 1;
    } else {
      activeOrdersCount += 1;
    }
    const dt = toDateSafe(order.createdAt) ?? toDateSafe(order.updatedAt);
    if (dt && dt.getTime() >= thirtyDaysAgoMs) {
      monthlyVisits += 1;
    }
  }

  let reservationBonusPts = 0;
  for (const res of myValidReservations) {
    reservationBonusPts += res.status === 'completed' || res.status === 'seated' ? 120 : 60;
    const dt = toDateSafe(res.createdAt);
    if (dt && dt.getTime() >= thirtyDaysAgoMs) {
      monthlyVisits += 1;
    }
  }

  // 10 pts per LKR 1,000 spend + 150 bonus per served order + reservation bonuses
  const spendPoints = Math.floor(totalSpendLkr / 100);
  const servicePoints = completedOrdersCount * 150;
  const points = spendPoints + servicePoints + reservationBonusPts;

  let currentTier = REWARD_TIERS[0];
  let nextTier: RewardTierDefinition | null = REWARD_TIERS[1];

  if (points >= REWARD_TIERS[2].minPoints) {
    currentTier = REWARD_TIERS[2];
    nextTier = null;
  } else if (points >= REWARD_TIERS[1].minPoints) {
    currentTier = REWARD_TIERS[1];
    nextTier = REWARD_TIERS[2];
  }

  const progressPercent = nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((points - currentTier.minPoints) /
              (nextTier.minPoints - currentTier.minPoints)) *
              100
          )
        )
      )
    : 100;

  const pointsToNextTier = nextTier ? Math.max(0, nextTier.minPoints - points) : 0;
  const lifetimeVisits = myValidOrders.length + myValidReservations.length;

  let frequencyLabel = 'First visit awaits';
  if (monthlyVisits >= 4) {
    frequencyLabel = 'Frequent Connoisseur';
  } else if (monthlyVisits >= 2) {
    frequencyLabel = 'Regular Patron';
  } else if (lifetimeVisits >= 1) {
    frequencyLabel = 'Returning Guest';
  }

  return {
    points,
    currentTier,
    nextTier,
    progressPercent,
    pointsToNextTier,
    lifetimeVisits,
    monthlyVisits,
    completedOrdersCount,
    activeOrdersCount,
    reservationsCount: myValidReservations.length,
    totalSpendLkr,
    frequencyLabel,
  };
}
