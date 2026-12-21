import {
  DiscountedServicePrice,
  DurationOption,
  LaunchOfferBannerConfig,
  LongTermPlanId,
  StandardPlanPrice,
} from '../types/seatSprint';

/**
 * Single centralized source of truth for Seat Sprint NEET Mentorship pricing.
 * Update amounts here and every card, selector, table row, booking option,
 * live summary, and saved payment payload updates automatically.
 */

export const LAUNCH_OFFER_CONFIG: LaunchOfferBannerConfig = {
  heading: 'SEAT SPRINT LAUNCH OFFER',
  description:
    "We're just getting started! Get personalized NEET mentorship at special introductory prices designed to make quality guidance accessible to every student.",
  cardBadgeLabel: 'FOUNDING STUDENT OFFER',
  subtleOfferLabel: 'Limited Launch Offer',
  configuredEndDate: null,
  configuredStudentLimit: null,
};

export const CURRENCY_CODE = 'INR' as const;

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const CHAT_7D_PRICING: DiscountedServicePrice = {
  regularAmountInr: 99,
  priceAmountInr: 49,
  unitLabel: '/ 7 days',
  billingLabel: 'One-time payment',
  ctaLabel: 'Start Chat Mentorship',
  hasLaunchOffer: true,
};

export const ONE_TO_ONE_PRICING: Record<DurationOption, DiscountedServicePrice> = {
  '30': {
    regularAmountInr: 149,
    priceAmountInr: 99,
    unitLabel: '/ 30 mins',
    billingLabel: 'One-time payment per session',
    ctaLabel: 'Book 30-Minute Session',
    hasLaunchOffer: true,
  },
  '60': {
    regularAmountInr: 199,
    priceAmountInr: 149,
    unitLabel: '/ 60 mins',
    billingLabel: 'One-time payment per session',
    ctaLabel: 'Book 60-Minute Session',
    hasLaunchOffer: true,
  },
};

export const TEST_ANALYSIS_PRICING: DiscountedServicePrice = {
  regularAmountInr: 199,
  priceAmountInr: 99,
  unitLabel: '/ session',
  billingLabel: 'One-time payment per live analysis session',
  ctaLabel: 'Book Test Analysis',
  hasLaunchOffer: true,
};

export const LONG_TERM_PRICING: Record<LongTermPlanId, StandardPlanPrice> = {
  monthly: {
    priceAmountInr: 400,
    unitLabel: '/month',
    billingLabel: 'Monthly billing',
    validityLabel: 'Monthly',
    summaryPayment: 'Monthly payment • Cancel anytime',
    ctaLabel: 'Choose Monthly Plan',
    hasLaunchOffer: false,
  },
  yearly: {
    priceAmountInr: 2999,
    unitLabel: '/year',
    billingLabel: 'One-time yearly payment',
    validityLabel: '12 Months',
    summaryPayment: 'One-time yearly payment • 12 months',
    ctaLabel: 'Choose Yearly Plan',
    hasLaunchOffer: false,
  },
  neet2027: {
    priceAmountInr: 1499,
    unitLabel: ' • until NEET 2027',
    billingLabel: 'One-time payment • Valid until the defined NEET 2027 mentorship end date',
    validityLabel: 'Valid until NEET 2027',
    summaryPayment: 'One-time payment • Valid until the defined NEET 2027 mentorship end date',
    ctaLabel: 'Start NEET 2027 Mentorship',
    hasLaunchOffer: false,
  },
};

/** Optional helper that only returns a limit line if explicitly configured */
export function getConfiguredLimitNote(): string | null {
  const parts: string[] = [];
  if (LAUNCH_OFFER_CONFIG.configuredStudentLimit !== null) {
    parts.push(`First ${LAUNCH_OFFER_CONFIG.configuredStudentLimit} founding students`);
  }
  if (LAUNCH_OFFER_CONFIG.configuredEndDate !== null) {
    parts.push(`Valid through ${LAUNCH_OFFER_CONFIG.configuredEndDate}`);
  }
  return parts.length > 0 ? parts.join(' • ') : null;
}
