export type SkillCategory =
  | 'Engineering'
  | 'Design'
  | 'Data & AI'
  | 'Communication'
  | 'Craft & Studio';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'Booking' | 'Refund' | 'Earning';

export type MarketplaceSort = 'featured' | 'cost-asc' | 'cost-desc' | 'rating-desc';

export interface Member {
  id: string;
  name: string;
  department: string;
  cohort: string;
  initials: string;
}

export interface TimeSlot {
  id: string;
  startTime: number; // epoch ms
  endTime: number; // epoch ms
  bookingId: string | null;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: 1 | 2 | 3 | 4 | 5;
  baseRatingSum: number;
  baseRatingCount: number;
  slots: TimeSlot[];
  createdAt: number;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  offerTitle: string;
  mentorName: string;
  learnerName: string;
  category: SkillCategory;
  startTime: number;
  endTime: number;
  durationMinutes: 30 | 60;
  creditCost: number;
  status: BookingStatus;
  createdAt: number;
  completedAt?: number;
  cancelledAt?: number;
  refundAmount?: number;
  rating?: number;
  ratedAt?: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // negative for Booking, positive for Refund or Earning
  timestamp: number;
  bookingId: string;
  description: string;
}

export interface WatchHistoryItem {
  id: string;
  memberId: string;
  title: string;
  mentorName: string;
  category: SkillCategory;
  watchedMinutes: number;
  totalMinutes: number;
  watchedAt: number; // epoch ms
  status: 'Completed' | 'In Progress';
}

export interface QuizAttempt {
  id: string;
  memberId: string;
  topic: string;
  category: SkillCategory;
  date: number; // epoch ms
  correctCount: number;
  wrongCount: number;
  weakAreas: string[];
}

export interface SkillSwapState {
  version: number;
  seededAt: number;
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  nextBookingSeq: number;
  watchHistory: WatchHistoryItem[];
  quizAttempts: QuizAttempt[];
}

export interface MarketplaceFilterOptions {
  search: string;
  category: SkillCategory | 'All';
  level: SkillLevel | 'All';
  sort: MarketplaceSort;
}

export const INITIAL_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCELLATION_FULL_REFUND_MS = 2 * 60 * 60 * 1000; // 2 hours
export const STORAGE_KEY = 'skillswap_state_v1';
export const STATE_VERSION = 1;

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Engineering',
  'Design',
  'Data & AI',
  'Communication',
  'Craft & Studio',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const MIN = 60 * 1000;
const HR = 60 * MIN;
const DAY = 24 * HR;

function roundToNearestFiveMin(ms: number): number {
  const step = 5 * MIN;
  return Math.round(ms / step) * step;
}

function makeSlot(
  id: string,
  startTime: number,
  durationMinutes: 30 | 60,
  bookingId: string | null = null
): TimeSlot {
  return {
    id,
    startTime,
    endTime: startTime + durationMinutes * MIN,
    bookingId,
  };
}

/**
 * Generates deterministic, time-relative seed data anchored to `now`.
 * All balances derive strictly from INITIAL_CREDITS + sum(ledger entries).
 */
export function createSeedState(now: number = Date.now()): SkillSwapState {
  const base = roundToNearestFiveMin(now);

  const members: Member[] = [
    {
      id: 'm1',
      name: 'Maya Lin',
      department: 'Computer Science',
      cohort: 'Year 3',
      initials: 'ML',
    },
    {
      id: 'm2',
      name: 'Devon Brooks',
      department: 'Industrial Design',
      cohort: 'Year 4',
      initials: 'DB',
    },
    {
      id: 'm3',
      name: 'Priya Nair',
      department: 'Data Science',
      cohort: 'Year 2',
      initials: 'PN',
    },
    {
      id: 'm4',
      name: 'Tomas Vega',
      department: 'Economics & Media',
      cohort: 'Year 4',
      initials: 'TV',
    },
    {
      id: 'm5',
      name: 'Hannah Okafor',
      department: 'Architecture & Studio Arts',
      cohort: 'Year 3',
      initials: 'HO',
    },
  ];

  // Key dynamic timestamps for immediate evaluation of all edge cases
  const startedSlotTime = now - 20 * MIN; // Already started 20 min ago (mentor completion ready)
  const underTwoHrSlotTime = now + 55 * MIN; // < 2h away (50% refund test)
  const overTwoHrSlotTime = base + 5 * HR; // >= 2h away (100% refund test)
  const futureMentorSlotTime = base + 6 * HR; // Future session (mentor completion blocked)
  const completedPastSlotTime = base - 26 * HR; // Past completed session (unrated)
  const sharedOverlapSlotTime = base + 3 * HR + 30 * MIN; // Shared open slot across 2 offers for overlap testing

  const offers: SkillOffer[] = [
    {
      id: 'off-1',
      title: 'TypeScript Generics & Type Systems',
      description:
        'Hands-on walkthrough of discriminated unions, conditional types, and zero-any API contracts.',
      mentorId: 'm1',
      mentorName: 'Maya Lin',
      category: 'Engineering',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 2,
      baseRatingSum: 48,
      baseRatingCount: 10,
      createdAt: base - 10 * DAY,
      slots: [
        makeSlot('sl-101', startedSlotTime, 60, 'BK-1003'),
        makeSlot('sl-102', now + 80 * MIN, 60, null),
        makeSlot('sl-103', base + 1 * DAY + 3 * HR, 60, null),
        makeSlot('sl-104', base + 3 * DAY + 2 * HR, 60, null),
      ],
    },
    {
      id: 'off-2',
      title: 'React Performance & Render Profiling',
      description:
        'Diagnose wasted re-renders with React DevTools flamegraphs and structure fast client state.',
      mentorId: 'm1',
      mentorName: 'Maya Lin',
      category: 'Engineering',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 3,
      baseRatingSum: 49,
      baseRatingCount: 10,
      createdAt: base - 9 * DAY,
      slots: [
        makeSlot('sl-201', futureMentorSlotTime, 60, 'BK-1004'),
        makeSlot('sl-202', base + 1 * DAY + 6 * HR, 60, null),
        makeSlot('sl-203', base + 4 * DAY + 1 * HR, 60, null),
      ],
    },
    {
      id: 'off-3',
      title: 'Git Branching, Rebasing & Clean PRs',
      description:
        'Practical workflows for interactive rebase, conflict resolution, and atomic commit histories.',
      mentorId: 'm2',
      mentorName: 'Devon Brooks',
      category: 'Engineering',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      baseRatingSum: 46,
      baseRatingCount: 10,
      createdAt: base - 8 * DAY,
      slots: [
        makeSlot('sl-300', now - 90 * MIN, 30, null),
        makeSlot('sl-301', now + 75 * MIN, 30, null),
        makeSlot('sl-302', futureMentorSlotTime + 30 * MIN, 30, null),
        makeSlot('sl-303', base + 2 * DAY + 4 * HR, 30, null),
        makeSlot('sl-304', base + 5 * DAY + 2 * HR, 30, null),
      ],
    },
    {
      id: 'off-4',
      title: 'REST API Design & Rate Limiting',
      description:
        'Schema ergonomics, idempotency keys, pagination patterns, and token-bucket rate limiting.',
      mentorId: 'm3',
      mentorName: 'Priya Nair',
      category: 'Engineering',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      baseRatingSum: 39,
      baseRatingCount: 8,
      createdAt: base - 8 * DAY,
      slots: [
        makeSlot('sl-401', base + 4 * HR, 60, null),
        makeSlot('sl-402', base + 1 * DAY + 5 * HR, 60, null),
        makeSlot('sl-403', base + 3 * DAY + 4 * HR, 60, null),
      ],
    },
    {
      id: 'off-5',
      title: 'SQL Query Tuning & Indexing',
      description:
        'Read EXPLAIN ANALYZE plans, design composite indexes, and eliminate sequential scan bottlenecks.',
      mentorId: 'm4',
      mentorName: 'Tomas Vega',
      category: 'Data & AI',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      baseRatingSum: 47,
      baseRatingCount: 10,
      createdAt: base - 7 * DAY,
      slots: [
        makeSlot('sl-501', underTwoHrSlotTime, 60, 'BK-1001'),
        makeSlot('sl-502', now + 95 * MIN, 60, null),
        makeSlot('sl-503', base + 2 * DAY + 1 * HR, 60, null),
        makeSlot('sl-504', base + 5 * DAY + 3 * HR, 60, null),
      ],
    },
    {
      id: 'off-6',
      title: 'Figma Component Architecture',
      description:
        'Build resilient auto-layout primitives, variable tokens, and responsive variant sets for teams.',
      mentorId: 'm5',
      mentorName: 'Hannah Okafor',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      baseRatingSum: 59,
      baseRatingCount: 12,
      createdAt: base - 7 * DAY,
      // Fully booked offer: 0 open slots remaining
      slots: [
        makeSlot('sl-601', overTwoHrSlotTime, 60, 'BK-1002'),
        makeSlot('sl-602', base + 26 * HR, 60, 'BK-1006'),
      ],
    },
    {
      id: 'off-7',
      title: 'Technical Pitch Deck Critique',
      description:
        'Sharpen narrative pacing, trim slide density, and frame project metrics for capstone juries.',
      mentorId: 'm4',
      mentorName: 'Tomas Vega',
      category: 'Communication',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      baseRatingSum: 36,
      baseRatingCount: 8,
      createdAt: base - 6 * DAY,
      slots: [
        makeSlot('sl-701', completedPastSlotTime, 30, 'BK-1005'),
        makeSlot('sl-702', now + 70 * MIN, 30, null),
        makeSlot('sl-703', base + 8 * HR, 30, null),
        makeSlot('sl-704', base + 2 * DAY + 5 * HR, 30, null),
      ],
    },
    {
      id: 'off-8',
      title: 'Statistical A/B Testing Lab',
      description:
        'Power analysis, sample-size traps, sequential testing pitfalls, and interpreting confidence intervals.',
      mentorId: 'm3',
      mentorName: 'Priya Nair',
      category: 'Data & AI',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 2,
      baseRatingSum: 42,
      baseRatingCount: 9,
      createdAt: base - 6 * DAY,
      slots: [
        makeSlot('sl-801', base + 50 * HR, 60, 'BK-1007'),
        makeSlot('sl-802', sharedOverlapSlotTime, 60, null),
        makeSlot('sl-803', base + 3 * DAY + 5 * HR, 60, null),
        makeSlot('sl-804', base + 6 * DAY + 1 * HR, 60, null),
      ],
    },
    {
      id: 'off-9',
      title: 'Editorial Grid Systems & Typography',
      description:
        'Construct modular Swiss grids, typographic scales, and high-contrast layouts for print or web.',
      mentorId: 'm2',
      mentorName: 'Devon Brooks',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      baseRatingSum: 24,
      baseRatingCount: 5,
      createdAt: base - 5 * DAY,
      slots: [
        makeSlot('sl-901', now + 100 * MIN, 30, null),
        makeSlot('sl-902', overTwoHrSlotTime + 30 * MIN, 30, null),
        makeSlot('sl-903', base + 1 * DAY + 2 * HR, 30, null),
        makeSlot('sl-904', base + 4 * DAY + 3 * HR, 30, null),
      ],
    },
    {
      id: 'off-10',
      title: 'Ceramic Wheel Throwing Basics',
      description:
        'Centering stoneware clay, pulling even cylinder walls, and trimming clean foot rings in studio.',
      mentorId: 'm5',
      mentorName: 'Hannah Okafor',
      category: 'Craft & Studio',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 2,
      baseRatingSum: 23,
      baseRatingCount: 5,
      createdAt: base - 5 * DAY,
      slots: [
        makeSlot('sl-1001', base + 74 * HR, 60, 'BK-1008'),
        makeSlot('sl-1002', base + 7 * HR, 60, null),
        makeSlot('sl-1003', base + 2 * DAY + 6 * HR, 60, null),
        makeSlot('sl-1004', base + 5 * DAY + 5 * HR, 60, null),
      ],
    },
    {
      id: 'off-11',
      title: 'Prompt Evaluation & Structured Outputs',
      description:
        'Design deterministic test rubrics, schema validators, and regression harnesses for LLM pipelines.',
      mentorId: 'm3',
      mentorName: 'Priya Nair',
      category: 'Data & AI',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      baseRatingSum: 30,
      baseRatingCount: 6,
      createdAt: base - 4 * DAY,
      slots: [
        makeSlot('sl-1101', sharedOverlapSlotTime, 60, null),
        makeSlot('sl-1102', base + 2 * DAY + 2 * HR, 60, null),
        makeSlot('sl-1103', base + 6 * DAY + 2 * HR, 60, null),
      ],
    },
    {
      id: 'off-12',
      title: 'Architectural Model Photography',
      description:
        'Light scale basswood models with diffused bounce cards and tilt-shift perspective correction.',
      mentorId: 'm5',
      mentorName: 'Hannah Okafor',
      category: 'Craft & Studio',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      baseRatingSum: 34,
      baseRatingCount: 7,
      createdAt: base - 4 * DAY,
      slots: [
        makeSlot('sl-1201', base + 1 * DAY + 4 * HR, 60, null),
        makeSlot('sl-1202', base + 4 * DAY + 4 * HR, 60, null),
        makeSlot('sl-1203', base + 6 * DAY + 4 * HR, 60, null),
      ],
    },
    {
      id: 'off-13',
      title: 'System Design Whiteboard Mock',
      description:
        'Live 60-minute architecture drill covering throughput math, storage trade-offs, and clear narration.',
      mentorId: 'm1',
      mentorName: 'Maya Lin',
      category: 'Communication',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      baseRatingSum: 43,
      baseRatingCount: 9,
      createdAt: base - 3 * DAY,
      slots: [
        makeSlot('sl-1301', base + 4 * HR + 30 * MIN, 60, null),
        makeSlot('sl-1302', base + 1 * DAY + 7 * HR, 60, null),
        makeSlot('sl-1303', base + 3 * DAY + 6 * HR, 60, null),
      ],
    },
    {
      id: 'off-14',
      title: 'Color Theory & Print Risograph Prep',
      description:
        'Separate spot-color channels, set halftone screens, and prepare clean two-drum zine masters.',
      mentorId: 'm2',
      mentorName: 'Devon Brooks',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 1,
      baseRatingSum: 22,
      baseRatingCount: 5,
      createdAt: base - 2 * DAY,
      slots: [
        makeSlot('sl-1401', now + 65 * MIN, 30, null),
        makeSlot('sl-1402', base + 9 * HR, 30, null),
        makeSlot('sl-1403', base + 2 * DAY + 3 * HR, 30, null),
        makeSlot('sl-1404', base + 5 * DAY + 6 * HR, 30, null),
      ],
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'BK-1001',
      offerId: 'off-5',
      slotId: 'sl-501',
      learnerId: 'm2',
      mentorId: 'm4',
      offerTitle: 'SQL Query Tuning & Indexing',
      mentorName: 'Tomas Vega',
      learnerName: 'Devon Brooks',
      category: 'Data & AI',
      startTime: underTwoHrSlotTime,
      endTime: underTwoHrSlotTime + 60 * MIN,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAt: base - 4 * HR,
    },
    {
      id: 'BK-1002',
      offerId: 'off-6',
      slotId: 'sl-601',
      learnerId: 'm2',
      mentorId: 'm5',
      offerTitle: 'Figma Component Architecture',
      mentorName: 'Hannah Okafor',
      learnerName: 'Devon Brooks',
      category: 'Design',
      startTime: overTwoHrSlotTime,
      endTime: overTwoHrSlotTime + 60 * MIN,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAt: base - 3 * HR,
    },
    {
      id: 'BK-1003',
      offerId: 'off-1',
      slotId: 'sl-101',
      learnerId: 'm3',
      mentorId: 'm1',
      offerTitle: 'TypeScript Generics & Type Systems',
      mentorName: 'Maya Lin',
      learnerName: 'Priya Nair',
      category: 'Engineering',
      startTime: startedSlotTime,
      endTime: startedSlotTime + 60 * MIN,
      durationMinutes: 60,
      creditCost: 2,
      status: 'Booked',
      createdAt: base - 12 * HR,
    },
    {
      id: 'BK-1004',
      offerId: 'off-2',
      slotId: 'sl-201',
      learnerId: 'm3',
      mentorId: 'm1',
      offerTitle: 'React Performance & Render Profiling',
      mentorName: 'Maya Lin',
      learnerName: 'Priya Nair',
      category: 'Engineering',
      startTime: futureMentorSlotTime,
      endTime: futureMentorSlotTime + 60 * MIN,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAt: base - 6 * HR,
    },
    {
      id: 'BK-1005',
      offerId: 'off-7',
      slotId: 'sl-701',
      learnerId: 'm3',
      mentorId: 'm4',
      offerTitle: 'Technical Pitch Deck Critique',
      mentorName: 'Tomas Vega',
      learnerName: 'Priya Nair',
      category: 'Communication',
      startTime: completedPastSlotTime,
      endTime: completedPastSlotTime + 30 * MIN,
      durationMinutes: 30,
      creditCost: 2,
      status: 'Completed',
      createdAt: base - 48 * HR,
      completedAt: completedPastSlotTime + 35 * MIN,
    },
    {
      id: 'BK-1006',
      offerId: 'off-6',
      slotId: 'sl-602',
      learnerId: 'm4',
      mentorId: 'm5',
      offerTitle: 'Figma Component Architecture',
      mentorName: 'Hannah Okafor',
      learnerName: 'Tomas Vega',
      category: 'Design',
      startTime: base + 26 * HR,
      endTime: base + 27 * HR,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAt: base - 10 * HR,
    },
    {
      id: 'BK-1007',
      offerId: 'off-8',
      slotId: 'sl-801',
      learnerId: 'm4',
      mentorId: 'm3',
      offerTitle: 'Statistical A/B Testing Lab',
      mentorName: 'Priya Nair',
      learnerName: 'Tomas Vega',
      category: 'Data & AI',
      startTime: base + 50 * HR,
      endTime: base + 51 * HR,
      durationMinutes: 60,
      creditCost: 2,
      status: 'Booked',
      createdAt: base - 8 * HR,
    },
    {
      id: 'BK-1008',
      offerId: 'off-10',
      slotId: 'sl-1001',
      learnerId: 'm4',
      mentorId: 'm5',
      offerTitle: 'Ceramic Wheel Throwing Basics',
      mentorName: 'Hannah Okafor',
      learnerName: 'Tomas Vega',
      category: 'Craft & Studio',
      startTime: base + 74 * HR,
      endTime: base + 75 * HR,
      durationMinutes: 60,
      creditCost: 2,
      status: 'Booked',
      createdAt: base - 5 * HR,
    },
  ];

  // Every balance is strictly INITIAL_CREDITS (10) + sum(member ledger entries)
  const ledger: LedgerEntry[] = [
    {
      id: 'led-1',
      memberId: 'm3',
      type: 'Booking',
      amount: -2,
      timestamp: base - 48 * HR,
      bookingId: 'BK-1005',
      description: 'Booked Technical Pitch Deck Critique with Tomas Vega',
    },
    {
      id: 'led-2',
      memberId: 'm4',
      type: 'Earning',
      amount: 2,
      timestamp: completedPastSlotTime + 35 * MIN,
      bookingId: 'BK-1005',
      description: 'Completed Technical Pitch Deck Critique for Priya Nair',
    },
    {
      id: 'led-3',
      memberId: 'm3',
      type: 'Booking',
      amount: -2,
      timestamp: base - 12 * HR,
      bookingId: 'BK-1003',
      description: 'Booked TypeScript Generics & Type Systems with Maya Lin',
    },
    {
      id: 'led-4',
      memberId: 'm4',
      type: 'Booking',
      amount: -3,
      timestamp: base - 10 * HR,
      bookingId: 'BK-1006',
      description: 'Booked Figma Component Architecture with Hannah Okafor',
    },
    {
      id: 'led-5',
      memberId: 'm4',
      type: 'Booking',
      amount: -2,
      timestamp: base - 8 * HR,
      bookingId: 'BK-1007',
      description: 'Booked Statistical A/B Testing Lab with Priya Nair',
    },
    {
      id: 'led-6',
      memberId: 'm3',
      type: 'Booking',
      amount: -3,
      timestamp: base - 6 * HR,
      bookingId: 'BK-1004',
      description: 'Booked React Performance & Render Profiling with Maya Lin',
    },
    {
      id: 'led-7',
      memberId: 'm4',
      type: 'Booking',
      amount: -2,
      timestamp: base - 5 * HR,
      bookingId: 'BK-1008',
      description: 'Booked Ceramic Wheel Throwing Basics with Hannah Okafor',
    },
    {
      id: 'led-8',
      memberId: 'm2',
      type: 'Booking',
      amount: -3,
      timestamp: base - 4 * HR,
      bookingId: 'BK-1001',
      description: 'Booked SQL Query Tuning & Indexing with Tomas Vega',
    },
    {
      id: 'led-9',
      memberId: 'm2',
      type: 'Booking',
      amount: -3,
      timestamp: base - 3 * HR,
      bookingId: 'BK-1002',
      description: 'Booked Figma Component Architecture with Hannah Okafor',
    },
  ];

  const { watchHistory, quizAttempts } = createSeedLearningData(base);

  return {
    version: STATE_VERSION,
    seededAt: now,
    activeMemberId: 'm1',
    members,
    offers,
    bookings,
    ledger,
    nextBookingSeq: 1009,
    watchHistory,
    quizAttempts,
  };
}

function createSeedLearningData(base: number): {
  watchHistory: WatchHistoryItem[];
  quizAttempts: QuizAttempt[];
} {
  const watchHistory: WatchHistoryItem[] = [
    // m1: Maya Lin
    {
      id: 'wh-101',
      memberId: 'm1',
      title: 'React Concurrent Rendering & Profiler Clinic',
      mentorName: 'Priya Nair',
      category: 'Engineering',
      watchedMinutes: 60,
      totalMinutes: 60,
      watchedAt: base - 5 * HR,
      status: 'Completed',
    },
    {
      id: 'wh-102',
      memberId: 'm1',
      title: 'Figma Component Architecture & Design Tokens',
      mentorName: 'Hannah Okafor',
      category: 'Design',
      watchedMinutes: 42,
      totalMinutes: 60,
      watchedAt: base - 1 * DAY - 2 * HR,
      status: 'In Progress',
    },
    {
      id: 'wh-103',
      memberId: 'm1',
      title: 'SQL Window Functions & Query Plans',
      mentorName: 'Tomas Herrera',
      category: 'Data & AI',
      watchedMinutes: 30,
      totalMinutes: 30,
      watchedAt: base - 3 * DAY,
      status: 'Completed',
    },
    {
      id: 'wh-104',
      memberId: 'm1',
      title: 'Technical Presentation & Demo Storytelling',
      mentorName: 'Devon Brooks',
      category: 'Communication',
      watchedMinutes: 18,
      totalMinutes: 30,
      watchedAt: base - 5 * DAY,
      status: 'In Progress',
    },
    // m2: Devon Brooks
    {
      id: 'wh-201',
      memberId: 'm2',
      title: 'TypeScript Generics & Type Narrowing Lab',
      mentorName: 'Maya Lin',
      category: 'Engineering',
      watchedMinutes: 60,
      totalMinutes: 60,
      watchedAt: base - 8 * HR,
      status: 'Completed',
    },
    {
      id: 'wh-202',
      memberId: 'm2',
      title: 'Interactive Micro-Animations with CSS & Motion',
      mentorName: 'Hannah Okafor',
      category: 'Design',
      watchedMinutes: 25,
      totalMinutes: 45,
      watchedAt: base - 2 * DAY,
      status: 'In Progress',
    },
    {
      id: 'wh-203',
      memberId: 'm2',
      title: 'Prompt Evaluation & LLM Rubric Design',
      mentorName: 'Priya Nair',
      category: 'Data & AI',
      watchedMinutes: 30,
      totalMinutes: 30,
      watchedAt: base - 4 * DAY,
      status: 'Completed',
    },
    // m3: Priya Nair
    {
      id: 'wh-301',
      memberId: 'm3',
      title: 'Systems Architecture & State Machine Patterns',
      mentorName: 'Maya Lin',
      category: 'Engineering',
      watchedMinutes: 60,
      totalMinutes: 60,
      watchedAt: base - 6 * HR,
      status: 'Completed',
    },
    {
      id: 'wh-302',
      memberId: 'm3',
      title: 'Editorial Typography & Grid Rhythm',
      mentorName: 'Devon Brooks',
      category: 'Design',
      watchedMinutes: 30,
      totalMinutes: 30,
      watchedAt: base - 2 * DAY - 4 * HR,
      status: 'Completed',
    },
    {
      id: 'wh-303',
      memberId: 'm3',
      title: 'Executive Pitch Deck Critique Session',
      mentorName: 'Tomas Herrera',
      category: 'Communication',
      watchedMinutes: 20,
      totalMinutes: 30,
      watchedAt: base - 4 * DAY,
      status: 'In Progress',
    },
    // m4: Tomas Herrera
    {
      id: 'wh-401',
      memberId: 'm4',
      title: 'Python Asyncio & Concurrency Patterns',
      mentorName: 'Priya Nair',
      category: 'Engineering',
      watchedMinutes: 48,
      totalMinutes: 60,
      watchedAt: base - 10 * HR,
      status: 'In Progress',
    },
    {
      id: 'wh-402',
      memberId: 'm4',
      title: 'Design Systems Accessibility Audit',
      mentorName: 'Hannah Okafor',
      category: 'Design',
      watchedMinutes: 30,
      totalMinutes: 30,
      watchedAt: base - 3 * DAY,
      status: 'Completed',
    },
    // m5: Hannah Okafor
    {
      id: 'wh-501',
      memberId: 'm5',
      title: 'Machine Learning Feature Engineering Walkthrough',
      mentorName: 'Priya Nair',
      category: 'Data & AI',
      watchedMinutes: 60,
      totalMinutes: 60,
      watchedAt: base - 7 * HR,
      status: 'Completed',
    },
    {
      id: 'wh-502',
      memberId: 'm5',
      title: 'Frontend Performance & Core Web Vitals',
      mentorName: 'Maya Lin',
      category: 'Engineering',
      watchedMinutes: 35,
      totalMinutes: 60,
      watchedAt: base - 2 * DAY,
      status: 'In Progress',
    },
    {
      id: 'wh-503',
      memberId: 'm5',
      title: 'Studio Lighting & Product Photography',
      mentorName: 'Devon Brooks',
      category: 'Craft & Studio',
      watchedMinutes: 30,
      totalMinutes: 30,
      watchedAt: base - 5 * DAY,
      status: 'Completed',
    },
  ];

  const quizAttempts: QuizAttempt[] = [
    // m1: Maya Lin (steady upward progression)
    {
      id: 'qa-101',
      memberId: 'm1',
      topic: 'CSS Grid & Layout Basics',
      category: 'Design',
      date: base - 12 * DAY,
      correctCount: 6,
      wrongCount: 4,
      weakAreas: ['Responsive subgrid alignment', 'Accessible contrast scaling'],
    },
    {
      id: 'qa-102',
      memberId: 'm1',
      topic: 'SQL Indexing & Joins',
      category: 'Data & AI',
      date: base - 9 * DAY,
      correctCount: 7,
      wrongCount: 3,
      weakAreas: ['Composite index ordering', 'Window frame bounds'],
    },
    {
      id: 'qa-103',
      memberId: 'm1',
      topic: 'Storytelling & Technical Framing',
      category: 'Communication',
      date: base - 6 * DAY,
      correctCount: 8,
      wrongCount: 2,
      weakAreas: ['Concise tradeoff summaries'],
    },
    {
      id: 'qa-104',
      memberId: 'm1',
      topic: 'Figma Token Architecture',
      category: 'Design',
      date: base - 3 * DAY,
      correctCount: 9,
      wrongCount: 3,
      weakAreas: ['Semantic dark-mode token mapping'],
    },
    {
      id: 'qa-105',
      memberId: 'm1',
      topic: 'React Concurrent State & Memoization',
      category: 'Engineering',
      date: base - 1 * DAY,
      correctCount: 11,
      wrongCount: 1,
      weakAreas: ['Transition priority batching'],
    },
    // m2: Devon Brooks
    {
      id: 'qa-201',
      memberId: 'm2',
      topic: 'TypeScript Strict Types',
      category: 'Engineering',
      date: base - 10 * DAY,
      correctCount: 5,
      wrongCount: 5,
      weakAreas: ['Discriminated unions', 'Generic constraints'],
    },
    {
      id: 'qa-202',
      memberId: 'm2',
      topic: 'Motion Easing & Keyframes',
      category: 'Design',
      date: base - 7 * DAY,
      correctCount: 8,
      wrongCount: 2,
      weakAreas: ['Spring damping tuning'],
    },
    {
      id: 'qa-203',
      memberId: 'm2',
      topic: 'Prompt Rubric Evaluation',
      category: 'Data & AI',
      date: base - 4 * DAY,
      correctCount: 7,
      wrongCount: 3,
      weakAreas: ['Edge-case hallucination checks'],
    },
    {
      id: 'qa-204',
      memberId: 'm2',
      topic: 'React Component Composition',
      category: 'Engineering',
      date: base - 1 * DAY,
      correctCount: 9,
      wrongCount: 2,
      weakAreas: ['Custom hook memoization'],
    },
    // m3: Priya Nair
    {
      id: 'qa-301',
      memberId: 'm3',
      topic: 'State Machines & Edge Cases',
      category: 'Engineering',
      date: base - 11 * DAY,
      correctCount: 9,
      wrongCount: 1,
      weakAreas: ['Race-condition guards'],
    },
    {
      id: 'qa-302',
      memberId: 'm3',
      topic: 'Editorial Grid Typography',
      category: 'Design',
      date: base - 7 * DAY,
      correctCount: 7,
      wrongCount: 3,
      weakAreas: ['Vertical rhythm spacing'],
    },
    {
      id: 'qa-303',
      memberId: 'm3',
      topic: 'Executive Pitch Structure',
      category: 'Communication',
      date: base - 3 * DAY,
      correctCount: 8,
      wrongCount: 2,
      weakAreas: ['Audience Q&A pacing'],
    },
    {
      id: 'qa-304',
      memberId: 'm3',
      topic: 'Distributed Ledger Invariants',
      category: 'Engineering',
      date: base - 12 * HR,
      correctCount: 10,
      wrongCount: 1,
      weakAreas: ['Idempotency keys'],
    },
    // m4: Tomas Herrera
    {
      id: 'qa-401',
      memberId: 'm4',
      topic: 'Asyncio Event Loops',
      category: 'Engineering',
      date: base - 9 * DAY,
      correctCount: 6,
      wrongCount: 4,
      weakAreas: ['Task cancellation cleanup', 'Backpressure queues'],
    },
    {
      id: 'qa-402',
      memberId: 'm4',
      topic: 'Accessibility Keyboard Flows',
      category: 'Design',
      date: base - 5 * DAY,
      correctCount: 8,
      wrongCount: 2,
      weakAreas: ['Focus trapping in dialogs'],
    },
    {
      id: 'qa-403',
      memberId: 'm4',
      topic: 'Query Latency Optimization',
      category: 'Data & AI',
      date: base - 2 * DAY,
      correctCount: 10,
      wrongCount: 2,
      weakAreas: ['Partition pruning'],
    },
    // m5: Hannah Okafor
    {
      id: 'qa-501',
      memberId: 'm5',
      topic: 'Feature Scaling & Validation',
      category: 'Data & AI',
      date: base - 10 * DAY,
      correctCount: 6,
      wrongCount: 4,
      weakAreas: ['Cross-validation data leakage', 'Precision-recall tradeoffs'],
    },
    {
      id: 'qa-502',
      memberId: 'm5',
      topic: 'Studio Composition & Lighting',
      category: 'Craft & Studio',
      date: base - 6 * DAY,
      correctCount: 9,
      wrongCount: 1,
      weakAreas: ['Diffuser fill balance'],
    },
    {
      id: 'qa-503',
      memberId: 'm5',
      topic: 'Core Web Vitals Profiling',
      category: 'Engineering',
      date: base - 2 * DAY,
      correctCount: 8,
      wrongCount: 2,
      weakAreas: ['Layout shift attribution'],
    },
  ];

  return { watchHistory, quizAttempts };
}

/**
 * Single source of truth for credit balances.
 * Invariant: Balance === INITIAL_CREDITS (10) + sum(ledger entries for member).
 */
export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const delta = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return INITIAL_CREDITS + delta;
}

export function getMemberById(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberActiveBookings(state: SkillSwapState, memberId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked');
}

export function getMemberLedger(state: SkillSwapState, memberId: string): LedgerEntry[] {
  return state.ledger
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => entry.memberId === memberId)
    .sort((a, b) => b.entry.timestamp - a.entry.timestamp || b.idx - a.idx)
    .map(({ entry }) => entry);
}

export function getOfferRatingStats(
  state: SkillSwapState,
  offer: SkillOffer
): { average: number; count: number } {
  const ratedBookings = state.bookings.filter(
    (b) => b.offerId === offer.id && typeof b.rating === 'number'
  );
  const extraSum = ratedBookings.reduce((sum, b) => sum + (b.rating ?? 0), 0);
  const count = offer.baseRatingCount + ratedBookings.length;
  if (count === 0) {
    return { average: 0, count: 0 };
  }
  const average = (offer.baseRatingSum + extraSum) / count;
  return { average, count };
}

/**
 * Returns future, unbooked time slots relative to `now` sorted chronologically.
 */
export function getOpenFutureSlots(offer: SkillOffer, now: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookingId === null && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);
}

export function isOfferFullyBooked(offer: SkillOffer, now: number = Date.now()): boolean {
  return getOpenFutureSlots(offer, now).length === 0;
}

export function filterAndSortOffers(
  state: SkillSwapState,
  options: MarketplaceFilterOptions
): SkillOffer[] {
  const query = options.search.trim().toLowerCase();

  const filtered = state.offers.filter((offer) => {
    if (options.category !== 'All' && offer.category !== options.category) {
      return false;
    }
    if (options.level !== 'All' && offer.level !== options.level) {
      return false;
    }
    if (query.length > 0) {
      const matchesTitle = offer.title.toLowerCase().includes(query);
      const matchesMentor = offer.mentorName.toLowerCase().includes(query);
      if (!matchesTitle && !matchesMentor) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  if (options.sort === 'cost-asc') {
    sorted.sort((a, b) => a.creditCost - b.creditCost || a.title.localeCompare(b.title));
  } else if (options.sort === 'cost-desc') {
    sorted.sort((a, b) => b.creditCost - a.creditCost || a.title.localeCompare(b.title));
  } else if (options.sort === 'rating-desc') {
    sorted.sort((a, b) => {
      const ratingA = getOfferRatingStats(state, a);
      const ratingB = getOfferRatingStats(state, b);
      return (
        ratingB.average - ratingA.average ||
        ratingB.count - ratingA.count ||
        a.creditCost - b.creditCost ||
        a.title.localeCompare(b.title)
      );
    });
  } else {
    // Featured order: preserve catalog order, with newer offers naturally surfaced
    sorted.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
  }

  return sorted;
}

export function setActiveMember(state: SkillSwapState, memberId: string): SkillSwapState {
  if (!state.members.some((m) => m.id === memberId)) {
    return state;
  }
  return {
    ...state,
    activeMemberId: memberId,
  };
}

export function formatSlotDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function formatTimeOnly(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function formatRelativeLeadTime(startTime: number, now: number = Date.now()): string {
  const diffMs = startTime - now;
  if (diffMs <= 0) {
    const minsAgo = Math.max(1, Math.floor(Math.abs(diffMs) / MIN));
    if (minsAgo < 60) return `Started ${minsAgo}m ago`;
    const hrsAgo = Math.floor(minsAgo / 60);
    return hrsAgo < 24 ? `Started ${hrsAgo}h ago` : `Started ${Math.floor(hrsAgo / 24)}d ago`;
  }
  const mins = Math.floor(diffMs / MIN);
  if (mins < 60) return `In ${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return remMins > 0 ? `In ${hrs}h ${remMins}m` : `In ${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `In ${days}d`;
}

export function loadPersistedState(): SkillSwapState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedState(Date.now());
      savePersistedState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      parsed.version !== STATE_VERSION ||
      typeof parsed.nextBookingSeq !== 'number' ||
      !Array.isArray(parsed.members) ||
      parsed.members.length === 0 ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      const fresh = createSeedState(Date.now());
      savePersistedState(fresh);
      return fresh;
    }
    if (!Array.isArray(parsed.watchHistory) || !Array.isArray(parsed.quizAttempts)) {
      const learningSeed = createSeedLearningData(roundToNearestFiveMin(Date.now()));
      const hydrated: SkillSwapState = {
        ...parsed,
        watchHistory: Array.isArray(parsed.watchHistory)
          ? parsed.watchHistory
          : learningSeed.watchHistory,
        quizAttempts: Array.isArray(parsed.quizAttempts)
          ? parsed.quizAttempts
          : learningSeed.quizAttempts,
      };
      savePersistedState(hydrated);
      return hydrated;
    }
    return parsed;
  } catch {
    const fresh = createSeedState(Date.now());
    savePersistedState(fresh);
    return fresh;
  }
}

export function savePersistedState(state: SkillSwapState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restrictions gracefully
  }
}

export function resetPersistedState(): SkillSwapState {
  const fresh = createSeedState(Date.now());
  savePersistedState(fresh);
  return fresh;
}

export type EngineErrorCode =
  | 'NOT_FOUND'
  | 'SELF_BOOKING'
  | 'SLOT_TAKEN'
  | 'SLOT_IN_PAST'
  | 'MAX_ACTIVE_BOOKINGS'
  | 'SLOT_OVERLAP'
  | 'INSUFFICIENT_CREDITS'
  | 'INVALID_STATUS'
  | 'UNAUTHORIZED'
  | 'ALREADY_RATED'
  | 'INVALID_INPUT'
  | 'BEFORE_START_TIME';

export type EngineResult<T> =
  | { ok: true; state: SkillSwapState; data: T }
  | { ok: false; error: string; code: EngineErrorCode };

export interface BookSessionInput {
  learnerId: string;
  offerId: string;
  slotId: string;
}

export interface BookSessionData {
  booking: Booking;
  ledgerEntry: LedgerEntry;
  newBalance: number;
}

/**
 * Module C: Session Booking
 * Strictly enforces all 5 booking blocks and writes both booking and ledger atomically.
 */
export function bookSession(
  state: SkillSwapState,
  input: BookSessionInput,
  now: number = Date.now()
): EngineResult<BookSessionData> {
  const learner = getMemberById(state, input.learnerId);
  if (!learner) {
    return { ok: false, code: 'NOT_FOUND', error: 'Selected member could not be found.' };
  }

  const offer = state.offers.find((o) => o.id === input.offerId);
  if (!offer) {
    return { ok: false, code: 'NOT_FOUND', error: 'Skill offer could not be found.' };
  }

  // Block 5: Self-booking
  if (offer.mentorId === learner.id) {
    return {
      ok: false,
      code: 'SELF_BOOKING',
      error: `Self-booking is blocked: ${learner.name} is the mentor for "${offer.title}".`,
    };
  }

  const slot = offer.slots.find((s) => s.id === input.slotId);
  if (!slot) {
    return { ok: false, code: 'NOT_FOUND', error: 'Selected time slot could not be found.' };
  }

  // Block 2a: Slot already taken
  if (slot.bookingId !== null) {
    return {
      ok: false,
      code: 'SLOT_TAKEN',
      error: `This time slot is already booked (${slot.bookingId}). Please choose an open slot.`,
    };
  }

  // Block 2b: Slot in the past (real time)
  if (slot.startTime <= now) {
    return {
      ok: false,
      code: 'SLOT_IN_PAST',
      error: 'This time slot is already in the past and cannot be booked.',
    };
  }

  // Block 3: Max 3 active bookings per learner
  const activeBookings = getMemberActiveBookings(state, learner.id);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      code: 'MAX_ACTIVE_BOOKINGS',
      error: `Booking limit reached: ${learner.name} already holds ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Block 4: Overlapping active session for the same learner
  const overlapping = activeBookings.find(
    (b) => slot.startTime < b.endTime && slot.endTime > b.startTime
  );
  if (overlapping) {
    return {
      ok: false,
      code: 'SLOT_OVERLAP',
      error: `Schedule overlap detected: this slot conflicts with "${overlapping.offerTitle}" (${overlapping.id}, ${formatSlotDateTime(overlapping.startTime)} – ${formatTimeOnly(overlapping.endTime)}).`,
    };
  }

  // Block 1: Insufficient credits
  const currentBalance = getMemberBalance(state, learner.id);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      code: 'INSUFFICIENT_CREDITS',
      error: `Insufficient credits: "${offer.title}" costs ${offer.creditCost} credits, but ${learner.name} only has ${currentBalance} credits available.`,
    };
  }

  const bookingId = `BK-${state.nextBookingSeq}`;
  const booking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: learner.id,
    mentorId: offer.mentorId,
    offerTitle: offer.title,
    mentorName: offer.mentorName,
    learnerName: learner.name,
    category: offer.category,
    startTime: slot.startTime,
    endTime: slot.endTime,
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: now,
  };

  const ledgerEntry: LedgerEntry = {
    id: `led-${now}-${state.ledger.length + 1}`,
    memberId: learner.id,
    type: 'Booking',
    amount: -offer.creditCost,
    timestamp: now,
    bookingId,
    description: `Booked ${offer.title} with ${offer.mentorName}`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId } : s)),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: [booking, ...state.bookings],
    ledger: [...state.ledger, ledgerEntry],
    nextBookingSeq: state.nextBookingSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    data: {
      booking,
      ledgerEntry,
      newBalance: getMemberBalance(nextState, learner.id),
    },
  };
}

export interface CancelBookingData {
  booking: Booking;
  ledgerEntry: LedgerEntry;
  refundAmount: number;
  isFullRefund: boolean;
  newBalance: number;
}

export function getCancellationRefundPreview(
  booking: Pick<Booking, 'startTime' | 'creditCost'>,
  now: number = Date.now()
): { refundAmount: number; isFullRefund: boolean } {
  const isFullRefund = booking.startTime - now >= CANCELLATION_FULL_REFUND_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);
  return { refundAmount, isFullRefund };
}

/**
 * Module D: Cancel a Booked session.
 * >= 2h before start -> 100% refund; < 2h -> 50% rounded down. Reopens slot immediately.
 */
export function cancelBooking(
  state: SkillSwapState,
  input: { bookingId: string; learnerId: string },
  now: number = Date.now()
): EngineResult<CancelBookingData> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, code: 'NOT_FOUND', error: 'Booking record could not be found.' };
  }

  if (booking.learnerId !== input.learnerId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the learner who booked this session can cancel it.',
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: `Cannot cancel ${booking.id}: completed sessions cannot be cancelled.`,
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: `Session ${booking.id} has already been cancelled.`,
    };
  }

  const { refundAmount, isFullRefund } = getCancellationRefundPreview(booking, now);

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: now,
    refundAmount,
  };

  const ledgerEntry: LedgerEntry = {
    id: `led-${now}-${state.ledger.length + 1}`,
    memberId: booking.learnerId,
    type: 'Refund',
    amount: refundAmount,
    timestamp: now,
    bookingId: booking.id,
    description: isFullRefund
      ? `Full refund (≥2h notice) for ${booking.offerTitle}`
      : `50% refund (<2h notice, rounded down) for ${booking.offerTitle}`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== booking.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId && s.bookingId === booking.id
              ? { ...s, bookingId: null }
              : s
          ),
        }
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [...state.ledger, ledgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    data: {
      booking: updatedBooking,
      ledgerEntry,
      refundAmount,
      isFullRefund,
      newBalance: getMemberBalance(nextState, booking.learnerId),
    },
  };
}

export interface RateBookingData {
  booking: Booking;
  newAverage: number;
  newCount: number;
}

/**
 * Module D: Submit a one-time 1–5 star rating for a Completed session.
 */
export function rateBooking(
  state: SkillSwapState,
  input: { bookingId: string; learnerId: string; rating: number },
  now: number = Date.now()
): EngineResult<RateBookingData> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, code: 'NOT_FOUND', error: 'Booking record could not be found.' };
  }

  if (booking.learnerId !== input.learnerId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the learner who attended this session can submit a rating.',
    };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: 'Ratings can only be submitted after a session has been marked Completed.',
    };
  }

  if (typeof booking.rating === 'number') {
    return {
      ok: false,
      code: 'ALREADY_RATED',
      error: `Session ${booking.id} has already been rated (${booking.rating}/5). Repeat ratings are blocked.`,
    };
  }

  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Rating must be a whole number from 1 to 5 stars.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    rating: input.rating,
    ratedAt: now,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
  };

  const offer = nextState.offers.find((o) => o.id === booking.offerId);
  const stats = offer ? getOfferRatingStats(nextState, offer) : { average: input.rating, count: 1 };

  return {
    ok: true,
    state: nextState,
    data: {
      booking: updatedBooking,
      newAverage: stats.average,
      newCount: stats.count,
    },
  };
}

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  slotStartTimes: number[];
}

/**
 * Module E: Create a new skill offer with strict field and future-slot validation.
 */
export function createOffer(
  state: SkillSwapState,
  input: CreateOfferInput,
  now: number = Date.now()
): EngineResult<{ offer: SkillOffer }> {
  const mentor = getMemberById(state, input.mentorId);
  if (!mentor) {
    return { ok: false, code: 'NOT_FOUND', error: 'Active mentor could not be found.' };
  }

  const cleanTitle = input.title.trim();
  if (cleanTitle.length < 3) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Offer title must be at least 3 characters long.',
    };
  }

  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, code: 'INVALID_INPUT', error: 'Please select a valid skill category.' };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, code: 'INVALID_INPUT', error: 'Please select a valid difficulty level.' };
  }

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Session duration must be either 30 or 60 minutes.',
    };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Credit cost must be a whole number between 1 and 5.',
    };
  }

  if (!Array.isArray(input.slotStartTimes) || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Add at least one valid future time slot before publishing your offer.',
    };
  }

  const sortedTimes = [...input.slotStartTimes].sort((a, b) => a - b);
  const durationMs = input.durationMinutes * MIN;

  for (let i = 0; i < sortedTimes.length; i++) {
    const start = sortedTimes[i];
    if (!Number.isFinite(start) || start <= now) {
      return {
        ok: false,
        code: 'SLOT_IN_PAST',
        error: 'Every time slot must be scheduled in the future.',
      };
    }
    if (i > 0 && sortedTimes[i - 1] + durationMs > start) {
      return {
        ok: false,
        code: 'SLOT_OVERLAP',
        error: 'Two or more time slots in this offer overlap with each other.',
      };
    }
  }

  const offerId = `off-${now}-${state.offers.length + 1}`;
  const cleanDescription =
    input.description.trim() ||
    `Focused ${input.durationMinutes}-minute ${input.level.toLowerCase()} peer session led by ${mentor.name}.`;

  const offer: SkillOffer = {
    id: offerId,
    title: cleanTitle,
    description: cleanDescription,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost as 1 | 2 | 3 | 4 | 5,
    baseRatingSum: 0,
    baseRatingCount: 0,
    createdAt: now,
    slots: sortedTimes.map((start, idx) =>
      makeSlot(`sl-${offerId}-${idx + 1}`, start, input.durationMinutes, null)
    ),
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [offer, ...state.offers],
  };

  return {
    ok: true,
    state: nextState,
    data: { offer },
  };
}

export interface CompleteSessionData {
  booking: Booking;
  ledgerEntry: LedgerEntry;
  newMentorBalance: number;
}

/**
 * Module E: Mentor marks a Booked session as Completed after its start time.
 * Credits mentor's wallet with an Earning ledger entry.
 */
export function completeSession(
  state: SkillSwapState,
  input: { bookingId: string; mentorId: string },
  now: number = Date.now()
): EngineResult<CompleteSessionData> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, code: 'NOT_FOUND', error: 'Booking record could not be found.' };
  }

  if (booking.mentorId !== input.mentorId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the assigned mentor can mark this session completed.',
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: `Cannot complete ${booking.id}: cancelled sessions can never be marked completed.`,
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: `Session ${booking.id} has already been marked completed.`,
    };
  }

  if (now < booking.startTime) {
    return {
      ok: false,
      code: 'BEFORE_START_TIME',
      error: `Cannot mark ${booking.id} completed before its start time (${formatSlotDateTime(booking.startTime)}).`,
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: now,
  };

  const ledgerEntry: LedgerEntry = {
    id: `led-${now}-${state.ledger.length + 1}`,
    memberId: booking.mentorId,
    type: 'Earning',
    amount: booking.creditCost,
    timestamp: now,
    bookingId: booking.id,
    description: `Completed ${booking.offerTitle} for ${booking.learnerName}`,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [...state.ledger, ledgerEntry],
  };

  return {
    ok: true,
    state: nextState,
    data: {
      booking: updatedBooking,
      ledgerEntry,
      newMentorBalance: getMemberBalance(nextState, booking.mentorId),
    },
  };
}

// ============================================================================
// Phase 3 Read-Only Derived Helpers (do not mutate state or alter core rules)
// ============================================================================

export interface BalanceHistoryPoint {
  id: string;
  label: string;
  timestamp: number;
  balance: number;
  delta: number;
  type: 'Start' | LedgerEntryType;
  bookingId?: string;
  description: string;
}

/**
 * Traces a member's balance chronologically from INITIAL_CREDITS (10) through every ledger entry.
 */
export function getMemberBalanceHistory(
  state: SkillSwapState,
  memberId: string
): BalanceHistoryPoint[] {
  const chronological = state.ledger
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => entry.memberId === memberId)
    .sort((a, b) => a.entry.timestamp - b.entry.timestamp || a.idx - b.idx)
    .map(({ entry }) => entry);

  const startTime =
    chronological.length > 0 ? chronological[0].timestamp - 60_000 : state.seededAt;

  let running = INITIAL_CREDITS;
  const points: BalanceHistoryPoint[] = [
    {
      id: 'start',
      label: 'Start',
      timestamp: startTime,
      balance: INITIAL_CREDITS,
      delta: INITIAL_CREDITS,
      type: 'Start',
      description: 'Starting grant (+10 cr)',
    },
  ];

  chronological.forEach((entry, index) => {
    running += entry.amount;
    points.push({
      id: entry.id,
      label: `#${index + 1}`,
      timestamp: entry.timestamp,
      balance: running,
      delta: entry.amount,
      type: entry.type,
      bookingId: entry.bookingId,
      description: entry.description,
    });
  });

  return points;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC-4180 CSV export of the active member's ledger with running balance.
 */
export function exportMemberLedgerCsv(state: SkillSwapState, memberId: string): string {
  const history = getMemberBalanceHistory(state, memberId);
  const headers = [
    'Sequence',
    'Type',
    'Date & Time',
    'Booking ID',
    'Description',
    'Delta (Credits)',
    'Balance After (Credits)',
  ];

  const rows = history.map((pt, idx) => [
    idx,
    pt.type,
    new Date(pt.timestamp).toISOString(),
    pt.bookingId ?? '',
    pt.description,
    pt.type === 'Start' ? `+${pt.delta}` : pt.delta > 0 ? `+${pt.delta}` : `${pt.delta}`,
    pt.balance,
  ]);

  return [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\n');
}

export interface RecommendationBundle {
  personalized: boolean;
  categories: SkillCategory[];
  offers: SkillOffer[];
}

/**
 * Recommends up to 3 open, non-own skill offers matching categories the member has booked.
 * Falls back to highest-rated open offers when the member has no prior bookings.
 */
export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  now: number = Date.now()
): RecommendationBundle {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const categoryFrequency = new Map<SkillCategory, number>();
  for (const booking of memberBookings) {
    categoryFrequency.set(
      booking.category,
      (categoryFrequency.get(booking.category) ?? 0) + 1
    );
  }

  const bookedOfferIds = new Set(
    memberBookings.filter((b) => b.status === 'Booked').map((b) => b.offerId)
  );

  const preferredCategories = [...categoryFrequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  const candidates = state.offers.filter(
    (offer) =>
      offer.mentorId !== memberId &&
      !isOfferFullyBooked(offer, now) &&
      !bookedOfferIds.has(offer.id)
  );

  const sortByRating = (a: SkillOffer, b: SkillOffer) => {
    const rA = getOfferRatingStats(state, a);
    const rB = getOfferRatingStats(state, b);
    return rB.average - rA.average || rB.count - rA.count || a.creditCost - b.creditCost;
  };

  if (preferredCategories.length > 0) {
    const matching = candidates
      .filter((o) => preferredCategories.includes(o.category))
      .sort((a, b) => {
        const freqDiff =
          (categoryFrequency.get(b.category) ?? 0) -
          (categoryFrequency.get(a.category) ?? 0);
        return freqDiff !== 0 ? freqDiff : sortByRating(a, b);
      });

    if (matching.length > 0) {
      return {
        personalized: true,
        categories: preferredCategories,
        offers: matching.slice(0, 3),
      };
    }
  }

  return {
    personalized: false,
    categories: [],
    offers: [...candidates].sort(sortByRating).slice(0, 3),
  };
}

export interface MentorLeaderboardEntry {
  member: Member;
  completedSessions: number;
  totalEarned: number;
  averageRating: number;
  ratingCount: number;
  offerCount: number;
}

/**
 * Ranks all campus mentors by completed sessions (tie-breaking by average rating, then earnings).
 */
export function getTopMentorsLeaderboard(state: SkillSwapState): MentorLeaderboardEntry[] {
  return state.members
    .map((member) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed'
      );
      const totalEarned = completed.reduce((sum, b) => sum + b.creditCost, 0);
      const memberOffers = state.offers.filter((o) => o.mentorId === member.id);

      let ratingSum = 0;
      let ratingCount = 0;
      for (const offer of memberOffers) {
        const stats = getOfferRatingStats(state, offer);
        ratingSum += stats.average * stats.count;
        ratingCount += stats.count;
      }

      return {
        member,
        completedSessions: completed.length,
        totalEarned,
        averageRating: ratingCount > 0 ? ratingSum / ratingCount : 0,
        ratingCount,
        offerCount: memberOffers.length,
      };
    })
    .sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.averageRating - a.averageRating ||
        b.totalEarned - a.totalEarned ||
        a.member.name.localeCompare(b.member.name)
    );
}

export function formatExactCountdown(startTime: number, now: number = Date.now()): string {
  const diffMs = startTime - now;
  if (diffMs <= 0) {
    return 'Started';
  }
  const totalMins = Math.max(1, Math.ceil(diffMs / MIN));
  const days = Math.floor(totalMins / (60 * 24));
  const hrs = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
  if (hrs > 0) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  return `${mins}m`;
}

export interface LearningProgressPoint {
  id: string;
  label: string;
  topic: string;
  category: SkillCategory;
  date: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  accuracyPercent: number;
}

export interface ImprovementArea {
  category: SkillCategory;
  accuracyPercent: number;
  scopeGainPercent: number; // room to reach 100% mastery
  correctCount: number;
  wrongCount: number;
  weakTopics: string[];
  recommendedAction: string;
}

export interface MemberLearningSummary {
  watchHistory: WatchHistoryItem[];
  totalWatchedMinutes: number;
  completedWatches: number;
  inProgressWatches: number;
  quizAttempts: QuizAttempt[];
  progressPoints: LearningProgressPoint[];
  totalQuestions: number;
  totalCorrect: number;
  totalWrong: number;
  accuracyPercent: number;
  trendDeltaPercent: number;
  improvementAreas: ImprovementArea[];
}

const IMPROVEMENT_ACTIONS: Record<SkillCategory, string> = {
  Engineering: 'Practice live debugging drills and book a 1:1 code walkthrough session.',
  Design: 'Review component token checklists and refine responsive layout critiques.',
  'Data & AI': 'Drill query/model edge cases and run timed rubric verification exercises.',
  Communication: 'Rehearse 3-minute structured demos with live peer Q&A feedback.',
  'Craft & Studio': 'Run quick composition studies and calibrate lighting/framing setups.',
};

export function getMemberLearningSummary(
  state: SkillSwapState,
  memberId: string
): MemberLearningSummary {
  const watchHistory = (state.watchHistory ?? [])
    .filter((w) => w.memberId === memberId)
    .sort((a, b) => b.watchedAt - a.watchedAt);

  const totalWatchedMinutes = watchHistory.reduce((sum, w) => sum + w.watchedMinutes, 0);
  const completedWatches = watchHistory.filter((w) => w.status === 'Completed').length;
  const inProgressWatches = watchHistory.filter((w) => w.status === 'In Progress').length;

  const quizAttempts = (state.quizAttempts ?? [])
    .filter((q) => q.memberId === memberId)
    .sort((a, b) => a.date - b.date);

  const progressPoints: LearningProgressPoint[] = quizAttempts.map((attempt, idx) => {
    const total = attempt.correctCount + attempt.wrongCount;
    const accuracyPercent = total > 0 ? Math.round((attempt.correctCount / total) * 100) : 0;
    return {
      id: attempt.id,
      label: `S${idx + 1}`,
      topic: attempt.topic,
      category: attempt.category,
      date: attempt.date,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      totalQuestions: total,
      accuracyPercent,
    };
  });

  const totalCorrect = quizAttempts.reduce((sum, q) => sum + q.correctCount, 0);
  const totalWrong = quizAttempts.reduce((sum, q) => sum + q.wrongCount, 0);
  const totalQuestions = totalCorrect + totalWrong;
  const accuracyPercent =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  const trendDeltaPercent =
    progressPoints.length >= 2
      ? progressPoints[progressPoints.length - 1].accuracyPercent -
        progressPoints[0].accuracyPercent
      : 0;

  // Group by category to surface prioritized green "Scope of Improvement" cards
  const byCategory = new Map<
    SkillCategory,
    { correct: number; wrong: number; weakTopics: Set<string> }
  >();

  for (const attempt of quizAttempts) {
    const entry = byCategory.get(attempt.category) ?? {
      correct: 0,
      wrong: 0,
      weakTopics: new Set<string>(),
    };
    entry.correct += attempt.correctCount;
    entry.wrong += attempt.wrongCount;
    for (const weak of attempt.weakAreas) {
      if (weak.trim()) entry.weakTopics.add(weak.trim());
    }
    byCategory.set(attempt.category, entry);
  }

  const improvementAreas: ImprovementArea[] = [...byCategory.entries()]
    .map(([category, stats]) => {
      const total = stats.correct + stats.wrong;
      const catAccuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 100;
      const scopeGainPercent = Math.max(0, 100 - catAccuracy);
      return {
        category,
        accuracyPercent: catAccuracy,
        scopeGainPercent,
        correctCount: stats.correct,
        wrongCount: stats.wrong,
        weakTopics: [...stats.weakTopics],
        recommendedAction: IMPROVEMENT_ACTIONS[category],
      };
    })
    .filter((area) => area.wrongCount > 0 || area.scopeGainPercent > 0)
    .sort((a, b) => b.scopeGainPercent - a.scopeGainPercent || b.wrongCount - a.wrongCount);

  return {
    watchHistory,
    totalWatchedMinutes,
    completedWatches,
    inProgressWatches,
    quizAttempts,
    progressPoints,
    totalQuestions,
    totalCorrect,
    totalWrong,
    accuracyPercent,
    trendDeltaPercent,
    improvementAreas,
  };
}

export interface RecordQuizAttemptInput {
  memberId: string;
  topic: string;
  category: SkillCategory;
  correctCount: number;
  wrongCount: number;
  weakArea?: string;
}

export function recordQuizAttempt(
  state: SkillSwapState,
  input: RecordQuizAttemptInput,
  now: number = Date.now()
): EngineResult<{ attempt: QuizAttempt }> {
  const trimmedTopic = input.topic.trim();
  if (trimmedTopic.length < 2) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Enter a topic name (at least 2 characters) to log your practice check.',
    };
  }
  if (
    !Number.isInteger(input.correctCount) ||
    !Number.isInteger(input.wrongCount) ||
    input.correctCount < 0 ||
    input.wrongCount < 0 ||
    input.correctCount + input.wrongCount === 0
  ) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Enter valid non-negative Right and Wrong question counts (at least 1 question total).',
    };
  }

  const attempt: QuizAttempt = {
    id: `qa-${now}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: input.memberId,
    topic: trimmedTopic,
    category: input.category,
    date: now,
    correctCount: input.correctCount,
    wrongCount: input.wrongCount,
    weakAreas:
      input.wrongCount > 0 && input.weakArea && input.weakArea.trim().length > 0
        ? [input.weakArea.trim()]
        : input.wrongCount > 0
          ? [`Review missed items in ${trimmedTopic}`]
          : [],
  };

  return {
    ok: true,
    state: {
      ...state,
      quizAttempts: [...(state.quizAttempts ?? []), attempt],
    },
    data: { attempt },
  };
}

export function markWatchCompleted(
  state: SkillSwapState,
  input: { memberId: string; watchId: string },
  now: number = Date.now()
): EngineResult<{ item: WatchHistoryItem }> {
  const existing = (state.watchHistory ?? []).find(
    (w) => w.id === input.watchId && w.memberId === input.memberId
  );
  if (!existing) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Watch history record could not be found.',
    };
  }

  const updated: WatchHistoryItem = {
    ...existing,
    watchedMinutes: existing.totalMinutes,
    watchedAt: now,
    status: 'Completed',
  };

  return {
    ok: true,
    state: {
      ...state,
      watchHistory: (state.watchHistory ?? []).map((w) => (w.id === existing.id ? updated : w)),
    },
    data: { item: updated },
  };
}


