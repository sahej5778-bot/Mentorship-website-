import {
  ComparisonRow,
  FaqItem,
  InfoDocContent,
  LegalDocKey,
  LongTermPlanConfig,
  LongTermPlanId,
  ServiceId,
  ServiceSummaryData,
} from '../types/seatSprint';
import {
  CHAT_7D_PRICING,
  formatInr,
  LONG_TERM_PRICING,
  ONE_TO_ONE_PRICING,
  TEST_ANALYSIS_PRICING,
} from './pricingConfig';

export const LONG_TERM_PLANS: Record<LongTermPlanId, LongTermPlanConfig> = {
  monthly: {
    id: 'monthly',
    buttonLabel: 'Monthly',
    title: 'Monthly Mentorship',
    validity: LONG_TERM_PRICING.monthly.validityLabel,
    billing: LONG_TERM_PRICING.monthly.billingLabel,
    priceAmountInr: LONG_TERM_PRICING.monthly.priceAmountInr,
    priceAmount: formatInr(LONG_TERM_PRICING.monthly.priceAmountInr),
    priceUnit: LONG_TERM_PRICING.monthly.unitLabel,
    summaryPrice: `${formatInr(LONG_TERM_PRICING.monthly.priceAmountInr)}/month`,
    summaryPayment: LONG_TERM_PRICING.monthly.summaryPayment,
    optionPrice: `${formatInr(LONG_TERM_PRICING.monthly.priceAmountInr)}/month`,
    ctaLabel: LONG_TERM_PRICING.monthly.ctaLabel,
    hasLaunchOffer: false,
    features: [
      'Personalized NEET preparation guidance',
      'Study planning and regular progress tracking',
      'Accountability, performance review & ongoing mentor support',
    ],
  },
  yearly: {
    id: 'yearly',
    buttonLabel: 'Yearly',
    title: 'Yearly Mentorship',
    validity: LONG_TERM_PRICING.yearly.validityLabel,
    billing: LONG_TERM_PRICING.yearly.billingLabel,
    priceAmountInr: LONG_TERM_PRICING.yearly.priceAmountInr,
    priceAmount: formatInr(LONG_TERM_PRICING.yearly.priceAmountInr),
    priceUnit: LONG_TERM_PRICING.yearly.unitLabel,
    summaryPrice: `${formatInr(LONG_TERM_PRICING.yearly.priceAmountInr)}/year`,
    summaryPayment: LONG_TERM_PRICING.yearly.summaryPayment,
    optionPrice: `${formatInr(LONG_TERM_PRICING.yearly.priceAmountInr)}/year`,
    ctaLabel: LONG_TERM_PRICING.yearly.ctaLabel,
    hasLaunchOffer: false,
    features: [
      'Long-term structured preparation guidance',
      'Personalized planning and progress monitoring',
      'Regular accountability, test tracking & strategy improvement',
    ],
  },
  neet2027: {
    id: 'neet2027',
    buttonLabel: 'NEET 2027',
    title: 'Complete NEET 2027 Mentorship',
    validity: LONG_TERM_PRICING.neet2027.validityLabel,
    billing: LONG_TERM_PRICING.neet2027.billingLabel,
    priceAmountInr: LONG_TERM_PRICING.neet2027.priceAmountInr,
    priceAmount: formatInr(LONG_TERM_PRICING.neet2027.priceAmountInr),
    priceUnit: LONG_TERM_PRICING.neet2027.unitLabel,
    summaryPrice: formatInr(LONG_TERM_PRICING.neet2027.priceAmountInr),
    summaryPayment: LONG_TERM_PRICING.neet2027.summaryPayment,
    optionPrice: formatInr(LONG_TERM_PRICING.neet2027.priceAmountInr),
    ctaLabel: LONG_TERM_PRICING.neet2027.ctaLabel,
    hasLaunchOffer: false,
    features: [
      'Consistent guidance throughout your complete NEET 2027 journey',
      'Long-term planning, accountability & regular test analysis',
      'Continuous strategic guidance until the defined NEET 2027 mentorship end date',
    ],
  },
};

export const SERVICE_SUMMARY_DATA: Record<ServiceId, ServiceSummaryData> = {
  'chat-7d': {
    id: 'chat-7d',
    title: 'Seven-Day Chat Mentorship',
    payment: 'One-time payment • Valid for 7 days',
    price: formatInr(CHAT_7D_PRICING.priceAmountInr),
    amountInr: CHAT_7D_PRICING.priceAmountInr,
    regularPrice: formatInr(CHAT_7D_PRICING.regularAmountInr),
    regularAmountInr: CHAT_7D_PRICING.regularAmountInr,
    hasLaunchOffer: true,
    highlights: [
      'Direct mentor chat during daily defined hours',
      'Personalized guidance without monthly commitment',
    ],
  },
  'one-to-one': {
    id: 'one-to-one',
    title: 'One-to-One Mentorship Session',
    payment: 'One-time payment per session • Live 1:1 call',
    price: `${formatInr(ONE_TO_ONE_PRICING['30'].priceAmountInr)} (30 mins)`,
    amountInr: ONE_TO_ONE_PRICING['30'].priceAmountInr,
    regularPrice: formatInr(ONE_TO_ONE_PRICING['30'].regularAmountInr),
    regularAmountInr: ONE_TO_ONE_PRICING['30'].regularAmountInr,
    hasLaunchOffer: true,
    highlights: [
      'Live 1:1 interaction with your mentor',
      'Personalized NEET strategy & time management',
    ],
  },
  'test-analysis': {
    id: 'test-analysis',
    title: 'Live NEET Test Analysis',
    payment: 'One-time payment per live analysis session',
    price: formatInr(TEST_ANALYSIS_PRICING.priceAmountInr),
    amountInr: TEST_ANALYSIS_PRICING.priceAmountInr,
    regularPrice: formatInr(TEST_ANALYSIS_PRICING.regularAmountInr),
    regularAmountInr: TEST_ANALYSIS_PRICING.regularAmountInr,
    hasLaunchOffer: true,
    highlights: [
      'Detailed analysis of mistakes & lost marks',
      'Actionable improvement plan for your next mock test',
    ],
  },
  'long-term': {
    id: 'long-term',
    title: 'Long-Term NEET Mentorship Plans',
    payment: LONG_TERM_PLANS.monthly.summaryPayment,
    price: LONG_TERM_PLANS.monthly.summaryPrice,
    amountInr: LONG_TERM_PLANS.monthly.priceAmountInr,
    hasLaunchOffer: false,
    highlights: [
      'Personalized NEET preparation & progress tracking',
      'Regular accountability & test performance review',
    ],
  },
};

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    option: 'Seven-Day Chat Mentorship',
    format: 'Daily text chat (defined hours)',
    paymentType: 'One-time payment • 7 days',
    primaryFocus: 'Quick doubts & short-term clarity',
    regularPrice: formatInr(CHAT_7D_PRICING.regularAmountInr),
    price: formatInr(CHAT_7D_PRICING.priceAmountInr),
    hasLaunchOffer: true,
  },
  {
    option: 'One-to-One Mentorship — 30 Mins',
    format: 'Live 1:1 call (30 mins)',
    paymentType: 'One-time per session',
    primaryFocus: 'Focused strategy & quick roadblocks',
    regularPrice: formatInr(ONE_TO_ONE_PRICING['30'].regularAmountInr),
    price: formatInr(ONE_TO_ONE_PRICING['30'].priceAmountInr),
    hasLaunchOffer: true,
  },
  {
    option: 'One-to-One Mentorship — 60 Mins',
    format: 'Live 1:1 call (60 mins)',
    paymentType: 'One-time per session',
    primaryFocus: 'Deep planning & time management',
    regularPrice: formatInr(ONE_TO_ONE_PRICING['60'].regularAmountInr),
    price: formatInr(ONE_TO_ONE_PRICING['60'].priceAmountInr),
    hasLaunchOffer: true,
  },
  {
    option: 'Live NEET Test Analysis',
    format: 'Live 1:1 diagnostic call',
    paymentType: 'One-time per live session',
    primaryFocus: 'Mock test mistakes & score improvement',
    regularPrice: formatInr(TEST_ANALYSIS_PRICING.regularAmountInr),
    price: formatInr(TEST_ANALYSIS_PRICING.priceAmountInr),
    hasLaunchOffer: true,
  },
  {
    option: 'Long-Term NEET Mentorship Plans',
    format: 'Ongoing 1:1 + progress tracking',
    paymentType: 'Monthly / Yearly / NEET 2027',
    primaryFocus: 'Complete accountability & test tracking',
    price: `${formatInr(LONG_TERM_PRICING.monthly.priceAmountInr)}/mo – ${formatInr(LONG_TERM_PRICING.yearly.priceAmountInr)}/yr`,
    hasLaunchOffer: false,
    highlighted: true,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-seat-sprint',
    question: 'What is Seat Sprint NEET Mentorship?',
    answer:
      'Seat Sprint is a dedicated NEET mentorship platform offering personalized academic strategy, study planning, doubt-solving guidance, and 1:1 mentor accountability—without requiring a traditional coaching batch commitment.',
  },
  {
    id: 'which-plan',
    question: 'Which mentorship plan should I choose?',
    answer:
      'If you need quick doubt discussion or short-term clarity, start with Seven-Day Chat Mentorship. For live strategy or time-management help, book a One-to-One Mentorship Session (30 or 60 mins). If you want a deep dive into mock test mistakes, choose Live NEET Test Analysis. For ongoing accountability, pick one of our Long-Term NEET Mentorship Plans (Monthly, Yearly, or Complete NEET 2027).',
  },
  {
    id: 'single-consultation',
    question: 'Can I book a single consultation?',
    answer:
      'Yes. You can book a standalone 30-minute or 60-minute One-to-One Mentorship Session, or a single Live NEET Test Analysis session, with a one-time per-session payment and no recurring monthly fee.',
  },
  {
    id: 'chat-mentorship',
    question: 'How does chat mentorship work?',
    answer:
      'With Seven-Day Chat Mentorship, you make a single one-time payment and get direct chat access to your mentor for 7 days from activation during defined daily hours for quick guidance, doubt discussion, and study planning.',
  },
  {
    id: 'suitable-beginners',
    question: 'Is this suitable for beginners?',
    answer:
      'Yes. Whether you are starting Class 11, balancing Class 12 boards with NEET, or taking a focused drop year, your mentor adapts the plan to your current foundation.',
  },
  {
    id: 'study-plan-help',
    question: 'Can I get help with my study plan?',
    answer:
      'Absolutely. Building a realistic, chapter-level study plan around your coaching classes, school hours, and weak topics is a core part of every Seat Sprint service.',
  },
  {
    id: 'how-to-book',
    question: 'How do I book a session?',
    answer:
      'Click the button on any mentorship plan card or “Book a One-to-One Session” to open the booking popup. For live sessions, pick an available date and time slot, then enter your details to confirm.',
  },
];

export const INFO_DOCS: Record<LegalDocKey, InfoDocContent> = {
  privacy: {
    title: 'Privacy Policy',
    updatedLabel: 'Effective 2026',
    sections: [
      {
        heading: 'Information You Share',
        body: 'When you reserve a mentorship session, Seat Sprint collects only the details needed to tailor your preparation guidance, such as your name, email or WhatsApp contact, preparation stage, preferred time slot, and optional academic goals.',
      },
      {
        heading: 'How Information Is Used',
        body: 'Your syllabus status, mock score notes, and session preferences are used solely to prepare your mentor for 1:1 sessions, coordinate chat mentorship hours, and confirm your selected plan.',
      },
      {
        heading: 'Local Request Storage',
        body: 'Draft booking requests submitted on this website are saved locally in your browser so you can review them in My Bookings.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updatedLabel: 'Effective 2026',
    sections: [
      {
        heading: 'Scope of Mentorship',
        body: 'Seat Sprint provides personalized academic strategy, study planning, mock test analysis, and mentor accountability for NEET aspirants. Mentorship complements your primary classes and self-study rather than replacing formal institutional instruction.',
      },
      {
        heading: 'Session Scheduling & Chat Hours',
        body: 'One-to-One Mentorship Sessions and Live NEET Test Analysis calls are conducted at the confirmed date and slot. The Seven-Day Chat Mentorship plan remains active for seven consecutive days from activation during defined daily mentor hours.',
      },
      {
        heading: 'Student Conduct',
        body: 'Please share accurate test scorecards and backlog updates before live diagnostic sessions so your mentor can maximize the value of your call.',
      },
    ],
  },
  refund: {
    title: 'Refund Policy',
    updatedLabel: 'Effective 2026',
    sections: [
      {
        heading: 'One-Time Sessions',
        body: 'You may reschedule a One-to-One Mentorship Session or Live NEET Test Analysis session once at no extra charge by notifying your mentor at least 12 hours before the scheduled slot.',
      },
      {
        heading: '7-Day Chat & Long-Term Plans',
        body: 'Monthly plans can be cancelled before the next billing cycle with no mandatory lock-in. Yearly and Complete NEET 2027 plans are governed by the activation terms shared with your confirmation link prior to payment.',
      },
    ],
  },
  contact: {
    title: 'Contact Seat Sprint',
    updatedLabel: 'Mentor Support Hours: 10:00 AM – 9:00 PM IST',
    sections: [
      {
        heading: 'Direct Mentorship Inquiries',
        body: 'Questions about choosing between Seven-Day Chat Mentorship, a single 1:1 session, Test Analysis, or Long-Term plans? Click any plan card button to open the booking popup and add your question in the optional help box.',
      },
      {
        heading: 'Email Support',
        body: 'Reach our academic coordination desk at support@seatsprint.example for rescheduling requests, plan upgrades, or group counseling inquiries.',
      },
    ],
  },
};

export const GENERIC_ADVICE_POINTS = [
  'Same 14-hour timetable handed to every student',
  'No diagnosis of why mock test marks stagnate',
  'Requires expensive full-year batch lock-ins',
  'Surface-level motivation without follow-through',
];

export const SEAT_SPRINT_ADVICE_POINTS = [
  'Custom plan built around your backlogs & school hours',
  'Line-by-line test paper error & accuracy review',
  'Flexible 1:1 sessions, chat plans, or ongoing support',
  'Structured accountability built to improve performance',
];

export const WHY_CHECK_POINTS = [
  'Guidance based on your current preparation stage',
  'Personalized planning instead of generic timetables',
  'Accountability and consistency through regular reviews',
  'Strategic preparation focused on high-yield improvement',
];
