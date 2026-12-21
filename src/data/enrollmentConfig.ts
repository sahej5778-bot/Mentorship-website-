import { EnrollmentStatus, ServiceId } from '../types/seatSprint';

export const TELEGRAM_INVITE_URL = 'https://t.me/+72tK7L6XCfIzOTBl';

export const ENROLLMENT_SUCCESS_MESSAGE =
  'Your registration is successful! 🎉 Joining our private Telegram channel is mandatory to continue with your mentorship onboarding. Please join the channel so I can personally contact you and guide you regarding the next steps. Click the button below to join.';

export const ENROLLMENT_STAGES = [
  'Class 11 Aspirant (NEET 2027/2028)',
  'Class 12 Aspirant (1st Attempt)',
  'Dropper (1st Drop)',
  'Repeater (2nd+ Drop)',
  'Other',
] as const;

export const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'New',
  'Contacted',
  'Onboarding',
  'Active',
  'Completed',
];

export const ENROLLMENT_STATUS_BADGE_CLASSES: Record<EnrollmentStatus, string> = {
  New: 'bg-light-secondary/15 text-light-secondary border-light-secondary/30',
  Contacted: 'bg-amber-50 text-amber-800 border-amber-200',
  Onboarding: 'bg-sky-50 text-sky-800 border-sky-200',
  Active: 'bg-success-container text-on-success-container border-success/30',
  Completed: 'bg-light-primary text-light-on-primary border-light-primary',
};

export const SERVICE_LABELS_MAP: Record<ServiceId, string> = {
  'chat-7d': 'Seven-Day Chat Mentorship',
  'one-to-one': 'One-to-One Mentorship Session',
  'test-analysis': 'Live NEET Test Analysis',
  'long-term': 'Long-Term NEET Mentorship Plans',
};

export function buildWhatsAppContactUrl(
  rawWhatsapp: string,
  studentName: string,
  serviceTitle: string
): string | null {
  let digits = rawWhatsapp.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  const message = `Hi ${studentName}, this is Sahej from Seat Sprint NEET Mentorship. I received your enrollment for ${serviceTitle}! Let's discuss your preparation and next steps.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Neutralizes spreadsheet formula injection (CSV cells starting with =, +, -, @, tab, or CR).
 */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
