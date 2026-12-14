import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  bookSession as bookSessionInEngine,
  cancelBooking as cancelBookingInEngine,
  completeSession as completeSessionInEngine,
  createOffer as createOfferInEngine,
  getMemberActiveBookings,
  getMemberBalance,
  getMemberById,
  loadPersistedState,
  markWatchCompleted as markWatchCompletedInEngine,
  rateBooking as rateBookingInEngine,
  recordQuizAttempt as recordQuizAttemptInEngine,
  resetPersistedState,
  savePersistedState,
  setActiveMember as setActiveMemberInEngine,
  type BookSessionData,
  type CancelBookingData,
  type CompleteSessionData,
  type CreateOfferInput,
  type EngineResult,
  type Member,
  type QuizAttempt,
  type RateBookingData,
  type RecordQuizAttemptInput,
  type SkillOffer,
  type SkillSwapState,
  type WatchHistoryItem,
} from '../engine/skillSwapEngine';

export type ThemeMode = 'light' | 'dark';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export interface CreditDeltaEvent {
  id: number;
  memberId: string;
  delta: number;
}

const THEME_STORAGE_KEY = 'skillswap_theme_v1';

function loadTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

interface SkillSwapContextValue {
  state: SkillSwapState;
  now: number;
  theme: ThemeMode;
  toggleTheme: () => void;
  activeMember: Member;
  activeBalance: number;
  activeBookingCount: number;
  lastCreditDelta: CreditDeltaEvent | null;
  switchMember: (memberId: string) => void;
  resetDemo: () => void;
  bookSession: (offerId: string, slotId: string) => EngineResult<BookSessionData>;
  cancelBooking: (bookingId: string) => EngineResult<CancelBookingData>;
  rateBooking: (bookingId: string, rating: number) => EngineResult<RateBookingData>;
  createOffer: (
    input: Omit<CreateOfferInput, 'mentorId'>
  ) => EngineResult<{ offer: SkillOffer }>;
  completeSession: (bookingId: string) => EngineResult<CompleteSessionData>;
  recordQuizAttempt: (
    input: Omit<RecordQuizAttemptInput, 'memberId'>
  ) => EngineResult<{ attempt: QuizAttempt }>;
  markWatchCompleted: (watchId: string) => EngineResult<{ item: WatchHistoryItem }>;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export function SkillSwapProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());
  const [now, setNow] = useState<number>(() => Date.now());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastCreditDelta, setLastCreditDelta] = useState<CreditDeltaEvent | null>(null);

  const stateRef = useRef<SkillSwapState>(state);
  stateRef.current = state;
  const deltaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Sync Tailwind v4 `.dark` class on <html> and persist preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Keep real clock fresh every 30s for live 2-hour refund & start countdown pills
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const triggerCreditDelta = useCallback((memberId: string, delta: number) => {
    if (deltaTimerRef.current) {
      window.clearTimeout(deltaTimerRef.current);
    }
    setLastCreditDelta({ id: Date.now(), memberId, delta });
    deltaTimerRef.current = window.setTimeout(() => {
      setLastCreditDelta(null);
    }, 2600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const commitState = useCallback((next: SkillSwapState, timestamp: number) => {
    stateRef.current = next;
    savePersistedState(next);
    setState(next);
    setNow(timestamp);
  }, []);

  const switchMember = useCallback(
    (memberId: string) => {
      const current = stateRef.current;
      const next = setActiveMemberInEngine(current, memberId);
      const member = getMemberById(next, memberId);
      const ts = Date.now();
      setLastCreditDelta(null);
      commitState(next, ts);
      if (member && memberId !== current.activeMemberId) {
        pushToast({
          tone: 'info',
          title: `Switched to ${member.name}`,
          detail: `Live balance: ${getMemberBalance(next, memberId)} credits`,
        });
      }
    },
    [commitState, pushToast]
  );

  const resetDemo = useCallback(() => {
    const fresh = resetPersistedState();
    stateRef.current = fresh;
    setLastCreditDelta(null);
    setState(fresh);
    setNow(Date.now());
    pushToast({
      tone: 'success',
      title: 'Demo data restored',
      detail: 'All 5 members, 14 offers, bookings, and time-relative slots were re-seeded.',
    });
  }, [pushToast]);

  const bookSession = useCallback(
    (offerId: string, slotId: string): EngineResult<BookSessionData> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = bookSessionInEngine(
        current,
        { learnerId: current.activeMemberId, offerId, slotId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        triggerCreditDelta(result.data.booking.learnerId, -result.data.booking.creditCost);
        pushToast({
          tone: 'success',
          title: `Session booked (${result.data.booking.id})`,
          detail: `${result.data.booking.creditCost} cr deducted · New balance: ${result.data.newBalance} cr`,
        });
      } else {
        setNow(ts);
        pushToast({
          tone: 'error',
          title: 'Booking blocked',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast, triggerCreditDelta]
  );

  const cancelBooking = useCallback(
    (bookingId: string): EngineResult<CancelBookingData> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = cancelBookingInEngine(
        current,
        { bookingId, learnerId: current.activeMemberId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        triggerCreditDelta(result.data.booking.learnerId, result.data.refundAmount);
        pushToast({
          tone: 'success',
          title: `Booking ${bookingId} cancelled`,
          detail: `Refunded +${result.data.refundAmount} cr (${result.data.isFullRefund ? '100% ≥2h notice' : '50% <2h notice'}) · Slot reopened`,
        });
      } else {
        setNow(ts);
        pushToast({
          tone: 'error',
          title: 'Cancellation blocked',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast, triggerCreditDelta]
  );

  const rateBooking = useCallback(
    (bookingId: string, rating: number): EngineResult<RateBookingData> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = rateBookingInEngine(
        current,
        { bookingId, learnerId: current.activeMemberId, rating },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        pushToast({
          tone: 'success',
          title: `Rating submitted (${rating}/5)`,
          detail: `Offer average updated to ${result.data.newAverage.toFixed(1)} (${result.data.newCount} reviews).`,
        });
      } else {
        setNow(ts);
        pushToast({
          tone: 'error',
          title: 'Rating blocked',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast]
  );

  const createOffer = useCallback(
    (input: Omit<CreateOfferInput, 'mentorId'>): EngineResult<{ offer: SkillOffer }> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = createOfferInEngine(
        current,
        { ...input, mentorId: current.activeMemberId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        pushToast({
          tone: 'success',
          title: 'Skill offer published',
          detail: `"${result.data.offer.title}" is now live in the Marketplace with ${result.data.offer.slots.length} open ${result.data.offer.slots.length === 1 ? 'slot' : 'slots'}.`,
        });
      } else {
        setNow(ts);
        pushToast({
          tone: 'error',
          title: 'Offer could not be created',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast]
  );

  const completeSession = useCallback(
    (bookingId: string): EngineResult<CompleteSessionData> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = completeSessionInEngine(
        current,
        { bookingId, mentorId: current.activeMemberId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        triggerCreditDelta(result.data.booking.mentorId, result.data.booking.creditCost);
        pushToast({
          tone: 'success',
          title: `Session ${bookingId} completed`,
          detail: `Earned +${result.data.booking.creditCost} cr · New balance: ${result.data.newMentorBalance} cr`,
        });
      } else {
        setNow(ts);
        pushToast({
          tone: 'error',
          title: 'Completion blocked',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast, triggerCreditDelta]
  );

  const recordQuizAttempt = useCallback(
    (input: Omit<RecordQuizAttemptInput, 'memberId'>): EngineResult<{ attempt: QuizAttempt }> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = recordQuizAttemptInEngine(
        current,
        { ...input, memberId: current.activeMemberId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        const total = result.data.attempt.correctCount + result.data.attempt.wrongCount;
        const pct = Math.round((result.data.attempt.correctCount / total) * 100);
        pushToast({
          tone: 'success',
          title: `Practice check logged (${pct}%)`,
          detail: `${result.data.attempt.correctCount} right · ${result.data.attempt.wrongCount} wrong in ${result.data.attempt.topic}`,
        });
      } else {
        pushToast({
          tone: 'error',
          title: 'Could not log quiz',
          detail: result.error,
        });
      }
      return result;
    },
    [commitState, pushToast]
  );

  const markWatchCompleted = useCallback(
    (watchId: string): EngineResult<{ item: WatchHistoryItem }> => {
      const ts = Date.now();
      const current = stateRef.current;
      const result = markWatchCompletedInEngine(
        current,
        { watchId, memberId: current.activeMemberId },
        ts
      );
      if (result.ok) {
        commitState(result.state, ts);
        pushToast({
          tone: 'success',
          title: 'Recording marked completed',
          detail: `${result.data.item.title} (${result.data.item.totalMinutes}/${result.data.item.totalMinutes} min)`,
        });
      }
      return result;
    },
    [commitState, pushToast]
  );

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId) ?? state.members[0],
    [state]
  );

  const activeBalance = useMemo(
    () => getMemberBalance(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeBookingCount = useMemo(
    () => getMemberActiveBookings(state, activeMember.id).length,
    [state, activeMember.id]
  );

  const value = useMemo<SkillSwapContextValue>(
    () => ({
      state,
      now,
      theme,
      toggleTheme,
      activeMember,
      activeBalance,
      activeBookingCount,
      lastCreditDelta,
      switchMember,
      resetDemo,
      bookSession,
      cancelBooking,
      rateBooking,
      createOffer,
      completeSession,
      recordQuizAttempt,
      markWatchCompleted,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      state,
      now,
      theme,
      toggleTheme,
      activeMember,
      activeBalance,
      activeBookingCount,
      lastCreditDelta,
      switchMember,
      resetDemo,
      bookSession,
      cancelBooking,
      rateBooking,
      createOffer,
      completeSession,
      recordQuizAttempt,
      markWatchCompleted,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within SkillSwapProvider');
  }
  return ctx;
}
