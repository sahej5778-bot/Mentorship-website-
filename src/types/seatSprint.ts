export type ServiceId = 'chat-7d' | 'one-to-one' | 'test-analysis' | 'long-term';

export type DurationOption = '30' | '60';

export type LongTermPlanId = 'monthly' | 'yearly' | 'neet2027';

export type LegalDocKey = 'privacy' | 'terms' | 'refund' | 'contact';

export type SocialChannel = 'youtube' | 'instagram' | 'linkedin';

export type SlotPeriod = 'Morning' | 'Afternoon' | 'Evening';

export type SlotStatus = 'available' | 'booked' | 'unavailable';

export interface TimeSlotDefinition {
  id: string;
  period: SlotPeriod;
  timeRange: string;
  /** Default status when no per-date override exists */
  defaultStatus: SlotStatus;
}

/** Key format: `${dateIso}__${slotId}` -> SlotStatus */
export type SlotOverridesMap = Record<string, SlotStatus>;

export interface BookingTarget {
  serviceId: ServiceId;
  duration?: DurationOption;
  ltPlanId?: LongTermPlanId;
}

export interface LaunchOfferBannerConfig {
  heading: string;
  description: string;
  cardBadgeLabel: string;
  subtleOfferLabel: string;
  /** Optional real limits — left null so no fabricated limit is shown */
  configuredEndDate: string | null;
  configuredStudentLimit: number | null;
}

export interface DiscountedServicePrice {
  regularAmountInr: number;
  priceAmountInr: number;
  unitLabel: string;
  billingLabel: string;
  ctaLabel: string;
  hasLaunchOffer: true;
}

export interface StandardPlanPrice {
  priceAmountInr: number;
  unitLabel: string;
  billingLabel: string;
  validityLabel: string;
  summaryPayment: string;
  ctaLabel: string;
  hasLaunchOffer: false;
}

export interface LongTermPlanConfig {
  id: LongTermPlanId;
  buttonLabel: string;
  title: string;
  validity: string;
  billing: string;
  priceAmountInr: number;
  priceAmount: string;
  priceUnit: string;
  summaryPrice: string;
  summaryPayment: string;
  optionPrice: string;
  ctaLabel: string;
  hasLaunchOffer: false;
  features: string[];
}

export interface ServiceSummaryData {
  id: ServiceId;
  title: string;
  payment: string;
  price: string;
  amountInr: number;
  regularPrice?: string;
  regularAmountInr?: number;
  hasLaunchOffer: boolean;
  highlights: string[];
}

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled'
  | 'Rescheduled';

export const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Rescheduled',
];

export interface BookingHistoryEntry {
  status: BookingStatus;
  note: string;
  changedAt: string;
  changedBy: string;
  previousDate?: string;
  previousSlot?: string;
  newDate?: string;
  newSlot?: string;
}

export interface BookingRecord {
  id: string;
  serviceId: ServiceId;
  serviceTitle: string;
  planDetail: string;
  priceLabel: string;
  amountInr?: number;
  regularAmountInr?: number;
  currency?: 'INR';
  hasLaunchOffer?: boolean;
  studentName: string;
  email?: string;
  whatsapp?: string;
  /** Kept for compatibility with any previously saved local records */
  contact?: string;
  stage: string;
  appointmentDate?: string;
  appointmentDateLabel?: string;
  slotId?: string;
  preferredSlot: string;
  sessionStartTime?: string;
  sessionEndTime?: string;
  sessionDurationMinutes?: number;
  testDetails?: string;
  helpTopics?: string[];
  goal: string;
  adminNotes?: string;
  statusHistory?: BookingHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
  status: BookingStatus;
}

export type EnrollmentStatus = 'New' | 'Contacted' | 'Onboarding' | 'Active' | 'Completed';

export interface EnrollmentTarget {
  serviceId: ServiceId;
  serviceTitle: string;
  planVariant: string;
}

export interface EnrollmentRecord {
  id: string;
  fullName: string;
  email: string;
  whatsapp: string;
  preparationStage: string;
  serviceId: ServiceId;
  serviceTitle: string;
  planVariant: string;
  mainGoal: string;
  status: EnrollmentStatus;
  adminNotes: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ComparisonRow {
  option: string;
  format: string;
  paymentType: string;
  primaryFocus: string;
  price: string;
  regularPrice?: string;
  hasLaunchOffer?: boolean;
  highlighted?: boolean;
}

export interface InfoDocContent {
  title: string;
  updatedLabel: string;
  sections: {
    heading: string;
    body: string;
  }[];
}
