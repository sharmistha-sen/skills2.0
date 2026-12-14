import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Clock,
  Calendar,
  Lock,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
} from 'lucide-react';
import {
  CANCELLATION_FULL_REFUND_MS,
  formatRelativeLeadTime,
  formatSlotDateTime,
  formatTimeOnly,
  getMemberActiveBookings,
  getOfferRatingStats,
  type BookSessionData,
  type SkillOffer,
} from '../engine/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import type { NavTab } from './Navbar';

interface OfferSlotsModalProps {
  offer: SkillOffer | null;
  onClose: () => void;
  onBookingConfirmed: (data: BookSessionData) => void;
  onNavigateTab: (tab: NavTab) => void;
}

function getLocalDayKey(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function OfferSlotsModal({
  offer,
  onClose,
  onBookingConfirmed,
  onNavigateTab,
}: OfferSlotsModalProps) {
  const { state, now, activeMember, activeBalance, activeBookingCount, bookSession, pushToast } =
    useSkillSwap();

  const [selectedDayKey, setSelectedDayKey] = useState<string>('all');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [errorShakeSeq, setErrorShakeSeq] = useState(0);
  const [confirmation, setConfirmation] = useState<BookSessionData | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const sevenDays = useMemo(() => {
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, idx) => {
      const date = new Date(startOfToday.getTime() + idx * 24 * 60 * 60 * 1000);
      return {
        key: getLocalDayKey(date.getTime()),
        weekday:
          idx === 0
            ? 'Today'
            : new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date),
        dayNum: date.getDate(),
        monthShort: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date),
      };
    });
  }, [now]);

  useEffect(() => {
    if (!offer) {
      setSelectedSlotId(null);
      setSelectedDayKey('all');
      setBlockError(null);
      setConfirmation(null);
      setCopiedId(false);
      return;
    }
    const sorted = [...offer.slots].sort((a, b) => a.startTime - b.startTime);
    const firstOpen = sorted.find((s) => s.bookingId === null && s.startTime > Date.now());
    setSelectedSlotId(firstOpen?.id ?? sorted[0]?.id ?? null);
    setSelectedDayKey('all');
    setBlockError(null);
    setConfirmation(null);
    setCopiedId(false);
  }, [offer?.id, activeMember.id]);

  useEffect(() => {
    if (!offer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [offer, onClose]);

  const sortedSlots = useMemo(
    () => (offer ? [...offer.slots].sort((a, b) => a.startTime - b.startTime) : []),
    [offer]
  );

  const visibleSlots = useMemo(() => {
    if (selectedDayKey === 'all') return sortedSlots;
    return sortedSlots.filter((s) => getLocalDayKey(s.startTime) === selectedDayKey);
  }, [sortedSlots, selectedDayKey]);

  const handleConfirmBooking = () => {
    if (!offer) return;
    if (!selectedSlotId) {
      setBlockError('Please select a time slot to continue.');
      setErrorShakeSeq((n) => n + 1);
      return;
    }
    const result = bookSession(offer.id, selectedSlotId);
    if (result.ok) {
      setBlockError(null);
      setConfirmation(result.data);
      onBookingConfirmed(result.data);
    } else {
      setBlockError(result.error);
      setErrorShakeSeq((n) => n + 1);
    }
  };

  const handleCopyBookingId = async (bookingId: string) => {
    try {
      await navigator.clipboard.writeText(bookingId);
      setCopiedId(true);
      pushToast({
        tone: 'info',
        title: `Copied ${bookingId}`,
        detail: 'Booking ID copied to clipboard.',
      });
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      pushToast({
        tone: 'info',
        title: `Booking ID: ${bookingId}`,
        detail: 'Select and copy the booking ID from your ticket.',
      });
    }
  };

  const isOwnOffer = offer ? offer.mentorId === activeMember.id : false;
  const ratingStats = offer ? getOfferRatingStats(state, offer) : { average: 0, count: 0 };
  const activeLearnerBookings = getMemberActiveBookings(state, activeMember.id);

  return (
    <AnimatePresence>
      {offer && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-slots-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B192E]/55 dark:bg-black/70 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 14 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
            className="w-full max-w-xl max-h-[92vh] flex flex-col bg-white dark:bg-[#101C30] border border-[#BEDBFF] dark:border-[#253F69] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(15,37,68,0.28)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            {confirmation ? (
              /* Boarding-Pass Style Session Ticket / Receipt Modal */
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-y-auto"
              >
                {/* Ticket Top Stub */}
                <div className="px-5 sm:px-6 py-5 bg-gradient-to-r from-[#155BC0] via-[#1D6FE2] to-[#3B82F6] text-white flex items-start justify-between gap-4 relative overflow-hidden">
                  <div className="flex items-start gap-3.5 relative z-10">
                    <div className="relative flex items-center justify-center mt-0.5">
                      <motion.span
                        initial={{ scale: 0.4, opacity: 0.9 }}
                        animate={{ scale: 2.2, opacity: 0 }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-[#BAE6FD]"
                      />
                      <CheckCircle2 className="w-6 h-6 text-[#BAE6FD] shrink-0" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#DBEAFE]">
                        SkillSwap Session Pass · Confirmed
                      </p>
                      <h2
                        id="offer-slots-title"
                        className="font-display text-xl font-bold text-white mt-0.5 leading-snug"
                      >
                        {confirmation.booking.offerTitle}
                      </h2>
                      <p className="text-xs text-[#E0F2FE] mt-1">
                        {confirmation.booking.category} · {confirmation.booking.durationMinutes} min
                        · Mentor: {confirmation.booking.mentorName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close session ticket"
                    className="p-1.5 text-white/80 hover:text-white hover:bg-white/15 rounded-lg transition-colors cursor-pointer relative z-10"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Perforated Boarding-Pass Divider */}
                <div className="relative h-5 bg-white dark:bg-[#101C30] flex items-center">
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full bg-[#0B192E]/55 dark:bg-black/70 -ml-2 shrink-0"
                  />
                  <div className="flex-1 border-t-2 border-dashed border-[#BEDBFF] dark:border-[#26416B] mx-2" />
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full bg-[#0B192E]/55 dark:bg-black/70 -mr-2 shrink-0"
                  />
                </div>

                {/* Ticket Body */}
                <div className="px-5 sm:px-6 pb-5 pt-1 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F0F7FF] dark:bg-[#16253E] border border-[#CFE2FA] dark:border-[#26416B] rounded-xl px-4 py-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#476282] dark:text-[#93B0D4]">
                        Unique Booking ID
                      </p>
                      <p className="font-mono text-2xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        {confirmation.booking.id}
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleCopyBookingId(confirmation.booking.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#155BC0] dark:text-[#93C5FD] bg-white dark:bg-[#1D3254] hover:bg-[#E8F3FF] dark:hover:bg-[#243E68] border border-[#BEDBFF] dark:border-[#305082] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedId ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#34D399]" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy ID
                        </>
                      )}
                    </motion.button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Learner</p>
                      <p className="font-semibold text-[#0F2544] dark:text-[#EDF5FF] mt-0.5">
                        {confirmation.booking.learnerName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Mentor</p>
                      <p className="font-semibold text-[#0F2544] dark:text-[#EDF5FF] mt-0.5">
                        {confirmation.booking.mentorName}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Date &amp; Time Block</p>
                      <p className="font-mono text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] mt-1 tabular-nums">
                        {formatSlotDateTime(confirmation.booking.startTime)} –{' '}
                        {formatTimeOnly(confirmation.booking.endTime)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Credits &amp; Balance</p>
                      <p className="font-mono text-xs font-semibold mt-1 tabular-nums">
                        <span className="text-[#DC2626] dark:text-[#FCA5A5]">
                          -{confirmation.booking.creditCost} cr
                        </span>
                        <span className="text-[#6D87A6] mx-1.5">→</span>
                        <span className="text-[#1D6FE2] dark:text-[#60A5FA]">
                          {confirmation.newBalance} cr remaining
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#476282] dark:text-[#93B0D4] border-t border-[#E1EEFF] dark:border-[#1E3252] pt-3.5 leading-relaxed">
                    Cancel ≥2 hours before start for a 100% refund, or &lt;2 hours before start for
                    a 50% refund (rounded down).
                  </p>
                </div>

                {/* Ticket Footer */}
                <div className="px-5 sm:px-6 py-4 bg-[#F0F7FF] dark:bg-[#0D1729] border-t border-[#CFE2FA] dark:border-[#1E3252] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        onClose();
                        onNavigateTab('sessions');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open My Sessions
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateTab('wallet');
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] dark:hover:bg-[#1E3458] border border-[#C6DFFA] dark:border-[#2B4875] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      View Ledger
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-semibold text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            ) : (
              /* 7-Day Visual Slot Strip & Booking Drawer */
              <div className="flex flex-col min-h-0 max-h-[92vh]">
                {/* Header */}
                <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#CFE2FA] dark:border-[#1E3252] flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <p className="text-xs text-[#476282] dark:text-[#93B0D4]">
                      {offer.category} · {offer.level} · {offer.durationMinutes} min ·{' '}
                      {ratingStats.count > 0 ? (
                        <>
                          ★{' '}
                          <span className="font-mono tabular-nums">
                            {ratingStats.average.toFixed(1)}
                          </span>{' '}
                          ({ratingStats.count})
                        </>
                      ) : (
                        <span>New offer</span>
                      )}
                    </p>
                    <h2
                      id="offer-slots-title"
                      className="font-display text-lg sm:text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-1 leading-snug"
                    >
                      {offer.title}
                    </h2>
                    <p className="text-sm text-[#476282] dark:text-[#93B0D4] mt-0.5">
                      Mentor:{' '}
                      <span className="font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                        {offer.mentorName}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close booking dialog"
                    className="p-1.5 text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF] hover:bg-[#E8F3FF] dark:hover:bg-[#172844] rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Summary Strip */}
                <div className="px-5 sm:px-6 py-2.5 bg-[#F0F7FF] dark:bg-[#0D1729] border-b border-[#CFE2FA] dark:border-[#1E3252] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-[#476282] dark:text-[#93B0D4]">
                      Cost:{' '}
                      <strong className="font-mono text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        {offer.creditCost} {offer.creditCost === 1 ? 'cr' : 'cr'}
                      </strong>
                    </span>
                    <span className="text-[#476282] dark:text-[#93B0D4]">
                      Balance:{' '}
                      <strong
                        className={`font-mono tabular-nums ${
                          activeBalance < offer.creditCost
                            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                            : 'text-[#1D6FE2] dark:text-[#60A5FA]'
                        }`}
                      >
                        {activeBalance} cr
                      </strong>
                    </span>
                    <span className="text-[#476282] dark:text-[#93B0D4]">
                      Bookings:{' '}
                      <strong
                        className={`font-mono tabular-nums ${
                          activeBookingCount >= 3
                            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                            : 'text-[#0F2544] dark:text-[#EDF5FF]'
                        }`}
                      >
                        {activeBookingCount}/3
                      </strong>
                    </span>
                  </div>
                  <span className="font-mono text-[#476282] dark:text-[#93B0D4]">
                    1 learner / slot
                  </span>
                </div>

                {/* 7-Day Horizontal Floating Strip */}
                <div className="px-5 sm:px-6 pt-3.5 pb-2 border-b border-[#CFE2FA] dark:border-[#1E3252] shrink-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                      7-Day Schedule Strip
                    </span>
                    <span className="text-[11px] text-[#476282] dark:text-[#93B0D4] hidden sm:inline">
                      All slots remain clickable to test blocks
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedDayKey('all')}
                      className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                        selectedDayKey === 'all'
                          ? 'bg-[#1D6FE2] dark:bg-[#2563EB] text-white border-[#1D6FE2] dark:border-[#2563EB] shadow-sm'
                          : 'bg-[#F0F7FF] dark:bg-[#16253E] text-[#0F2544] dark:text-[#EDF5FF] border-[#CFE2FA] dark:border-[#243B61] hover:border-[#1D6FE2]'
                      }`}
                    >
                      <div className="text-[10px] font-mono uppercase opacity-80">All</div>
                      <div className="text-xs font-bold tabular-nums mt-0.5">
                        {sortedSlots.length} slots
                      </div>
                    </button>

                    {sevenDays.map((day) => {
                      const daySlots = sortedSlots.filter(
                        (s) => getLocalDayKey(s.startTime) === day.key
                      );
                      const openOnDay = daySlots.filter(
                        (s) => s.bookingId === null && s.startTime > now
                      ).length;
                      const active = selectedDayKey === day.key;

                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => setSelectedDayKey(day.key)}
                          className={`min-w-[68px] px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                            active
                              ? 'bg-[#1D6FE2] dark:bg-[#2563EB] text-white border-[#1D6FE2] dark:border-[#2563EB] shadow-sm'
                              : daySlots.length > 0
                                ? 'bg-white dark:bg-[#16253E] text-[#0F2544] dark:text-[#EDF5FF] border-[#C6DFFA] dark:border-[#243B61] hover:border-[#1D6FE2]'
                                : 'bg-[#F7FBFF] dark:bg-[#0D1729] text-[#6D87A6] dark:text-[#5F7A9D] border-[#E1EEFF] dark:border-[#192A45]'
                          }`}
                        >
                          <div className="text-[10px] font-medium opacity-80 whitespace-nowrap">
                            {day.weekday}
                          </div>
                          <div className="text-xs font-mono font-bold tabular-nums mt-0.5 whitespace-nowrap">
                            {day.monthShort} {day.dayNum}
                          </div>
                          <div
                            className={`text-[10px] font-mono mt-0.5 tabular-nums whitespace-nowrap ${
                              active
                                ? 'text-[#DBEAFE]'
                                : openOnDay > 0
                                  ? 'text-[#0F766E] dark:text-[#34D399]'
                                  : 'opacity-70'
                            }`}
                          >
                            {daySlots.length === 0
                              ? 'No slots'
                              : openOnDay > 0
                                ? `${openOnDay} open`
                                : `${daySlots.length} full`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scrollable Body */}
                <div className="px-5 sm:px-6 py-4 overflow-y-auto flex-1 space-y-3">
                  {/* Prominent Error Banner with Micro-Shake Animation */}
                  {blockError && (
                    <div
                      key={`block-err-${errorShakeSeq}`}
                      role="alert"
                      className="animate-micro-shake px-4 py-3 bg-[#FEF2F2] dark:bg-[#450A0A]/75 border border-[#FECACA] dark:border-[#991B1B] rounded-xl flex items-start gap-2.5 text-xs text-[#DC2626] dark:text-[#FCA5A5]"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Booking Blocked</p>
                        <p className="mt-0.5 leading-relaxed">{blockError}</p>
                      </div>
                    </div>
                  )}

                  {isOwnOffer && !blockError && (
                    <div className="px-3.5 py-2.5 bg-[#FFFBEB] dark:bg-[#451A03]/55 border border-[#FDE68A] dark:border-[#92400E] rounded-xl flex items-center gap-2.5 text-xs text-[#B45309] dark:text-[#FCD34D]">
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        You are the mentor for this offer. Self-booking is blocked for{' '}
                        <strong>{activeMember.name}</strong>.
                      </span>
                    </div>
                  )}

                  {visibleSlots.length === 0 ? (
                    <div className="text-center py-8 text-xs text-[#476282] dark:text-[#93B0D4]">
                      No slots scheduled on this day.{' '}
                      <button
                        type="button"
                        onClick={() => setSelectedDayKey('all')}
                        className="font-semibold text-[#1D6FE2] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        View all {sortedSlots.length} slots
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {visibleSlots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id;
                        const isPast = slot.startTime <= now;
                        const isTaken = slot.bookingId !== null;
                        const linkedBooking = isTaken
                          ? state.bookings.find((b) => b.id === slot.bookingId)
                          : undefined;
                        const isUnderTwoHours =
                          !isPast && slot.startTime - now < CANCELLATION_FULL_REFUND_MS;
                        const overlappingBooking =
                          !isPast && !isTaken && !isOwnOffer
                            ? activeLearnerBookings.find(
                                (b) => slot.startTime < b.endTime && slot.endTime > b.startTime
                              )
                            : undefined;

                        const statusLabel = isTaken
                          ? linkedBooking?.status === 'Completed'
                            ? `Taken · Completed (${slot.bookingId})`
                            : `Taken (${slot.bookingId})`
                          : isPast
                            ? 'Past'
                            : overlappingBooking
                              ? `Conflicts with ${overlappingBooking.id}`
                              : 'Available';

                        const statusStyle = isTaken
                          ? 'bg-[#EEF4FC] dark:bg-[#1B2B45] text-[#476282] dark:text-[#93B0D4] border-[#CFE2FA] dark:border-[#2C456B]'
                          : isPast
                            ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#334155]'
                            : overlappingBooking
                              ? 'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]'
                              : 'bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border-[#99F6E4] dark:border-[#0D9488]';

                        return (
                          <motion.button
                            key={slot.id}
                            type="button"
                            whileTap={{ scale: 0.99 }}
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setBlockError(null);
                            }}
                            aria-pressed={isSelected}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                              isSelected
                                ? 'border-[#1D6FE2] dark:border-[#60A5FA] bg-[#EBF5FF] dark:bg-[#162C4F]'
                                : 'border-[#CFE2FA] dark:border-[#1E3252] bg-white dark:bg-[#142238] hover:border-[#1D6FE2] dark:hover:border-[#60A5FA]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm font-medium text-[#0F2544] dark:text-[#EDF5FF]">
                                <span
                                  aria-hidden="true"
                                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'border-[#1D6FE2] dark:border-[#60A5FA]'
                                      : 'border-[#A5C8F5] dark:border-[#385785]'
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="w-2 h-2 rounded-full bg-[#1D6FE2] dark:bg-[#60A5FA]" />
                                  )}
                                </span>
                                <Calendar
                                  className="w-3.5 h-3.5 text-[#476282] dark:text-[#93B0D4] shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="tabular-nums">
                                  {formatSlotDateTime(slot.startTime)}
                                </span>
                                <span className="text-[#6D87A6] dark:text-[#7E9CC2] font-normal tabular-nums">
                                  – {formatTimeOnly(slot.endTime)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1 pl-5.5 text-xs text-[#476282] dark:text-[#93B0D4]">
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                  <Clock className="w-3 h-3" aria-hidden="true" />
                                  {formatRelativeLeadTime(slot.startTime, now)}
                                </span>
                                {isUnderTwoHours && !isTaken && (
                                  <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FCD34D] font-medium">
                                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                    &lt; 2h notice (50% refund)
                                  </span>
                                )}
                              </div>
                            </div>

                            <span
                              className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap shrink-0 self-start sm:self-center ${statusStyle}`}
                            >
                              {statusLabel}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="px-5 sm:px-6 py-4 bg-[#F0F7FF] dark:bg-[#0D1729] border-t border-[#CFE2FA] dark:border-[#1E3252] flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2 text-[11px] text-[#476282] dark:text-[#93B0D4]">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#34D399]" />
                    Available
                    <span className="inline-block w-2 h-2 rounded-full bg-[#DC2626] dark:bg-[#F87171] ml-1.5" />
                    Conflict
                    <span className="inline-block w-2 h-2 rounded-full bg-[#94A3B8] ml-1.5" />
                    Taken/Past
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] dark:hover:bg-[#1E3458] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleConfirmBooking}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2]"
                    >
                      Confirm Booking ({offer.creditCost} cr)
                    </motion.button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
