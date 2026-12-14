import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Clock,
  Star,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  formatRelativeLeadTime,
  formatSlotDateTime,
  formatTimeOnly,
  getCancellationRefundPreview,
  type Booking,
  type BookingStatus,
} from '../engine/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import { CountdownPill } from './CountdownPill';
import { BookingCapacityMeter } from './BookingCapacityMeter';
import type { NavTab } from './Navbar';

interface SessionsViewProps {
  onNavigateTab: (tab: NavTab) => void;
}

export function SessionsView({ onNavigateTab }: SessionsViewProps) {
  const {
    state,
    now,
    activeMember,
    activeBalance,
    activeBookingCount,
    cancelBooking,
    rateBooking,
  } = useSkillSwap();

  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'All'>('All');
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmCancelId(null);
  }, [activeMember.id]);

  const memberBookings = useMemo(() => {
    const list = state.bookings.filter((b) => b.learnerId === activeMember.id);
    return list.sort((a, b) => {
      if (a.status === 'Booked' && b.status !== 'Booked') return -1;
      if (a.status !== 'Booked' && b.status === 'Booked') return 1;
      if (a.status === 'Booked' && b.status === 'Booked') return a.startTime - b.startTime;
      return b.startTime - a.startTime;
    });
  }, [state.bookings, activeMember.id]);

  const filteredBookings = useMemo(
    () =>
      statusFilter === 'All'
        ? memberBookings
        : memberBookings.filter((b) => b.status === statusFilter),
    [memberBookings, statusFilter]
  );

  const counts = useMemo(
    () => ({
      all: memberBookings.length,
      booked: memberBookings.filter((b) => b.status === 'Booked').length,
      completed: memberBookings.filter((b) => b.status === 'Completed').length,
      cancelled: memberBookings.filter((b) => b.status === 'Cancelled').length,
    }),
    [memberBookings]
  );

  const handleCancel = (booking: Booking) => {
    const result = cancelBooking(booking.id);
    if (result.ok) {
      setConfirmCancelId(null);
    }
  };

  const handleRateSubmit = (booking: Booking) => {
    const chosen = draftRatings[booking.id] ?? 0;
    const result = rateBooking(booking.id, chosen);
    if (result.ok) {
      setDraftRatings((prev) => {
        const next = { ...prev };
        delete next[booking.id];
        return next;
      });
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Light Blue Hero Header Card */}
      <section className="bg-white/90 dark:bg-[#101C30]/90 backdrop-blur-sm border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 sm:p-7 shadow-[0_6px_24px_rgba(29,111,226,0.07)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              Learner Schedule · {activeMember.name} · Refund Window: ≥2h = 100%, &lt;2h = 50%
              (rounded down)
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] mt-2 text-balance">
              My Sessions
            </h1>
            <p className="text-sm sm:text-[15px] text-[#476282] dark:text-[#93B0D4] mt-2 leading-relaxed">
              Manage your upcoming bookings, track live refund countdowns, cancel under the 2-hour
              policy, and submit one-time ratings after sessions are marked completed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t lg:border-t-0 lg:border-l border-[#CFE2FA] dark:border-[#1E3252] pt-4 lg:pt-0 lg:pl-6 shrink-0">
            <BookingCapacityMeter count={activeBookingCount} />
            <div
              className="h-8 w-px bg-[#CFE2FA] dark:bg-[#1E3252] hidden sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Wallet Balance</p>
              <p className="font-mono text-base font-bold text-[#1D6FE2] dark:text-[#60A5FA] mt-0.5 tabular-nums">
                {activeBalance} cr
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Status Filter Tabs */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
        <div
          role="group"
          aria-label="Filter sessions by status"
          className="inline-flex items-center bg-[#E4F0FF] dark:bg-[#0D182B] p-1 rounded-xl border border-[#CFE2FA] dark:border-[#1E3252] overflow-x-auto no-scrollbar max-w-full"
        >
          {(
            [
              { id: 'All', label: `All (${counts.all})` },
              { id: 'Booked', label: `Booked (${counts.booked})` },
              { id: 'Completed', label: `Completed (${counts.completed})` },
              { id: 'Cancelled', label: `Cancelled (${counts.cancelled})` },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                aria-pressed={active}
                className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  active
                    ? 'text-white'
                    : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sessions-status-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('marketplace')}
          className="text-xs font-semibold text-[#1D6FE2] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 cursor-pointer self-start sm:self-center"
        >
          Book another session
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </section>

      {/* Sessions List or Empty State */}
      {filteredBookings.length === 0 ? (
        <section className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl py-14 px-6 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
            {memberBookings.length === 0
              ? `No sessions booked for ${activeMember.name}`
              : `No ${statusFilter.toLowerCase()} sessions`}
          </h2>
          <p className="text-sm text-[#476282] dark:text-[#93B0D4] mt-1.5 max-w-md mx-auto">
            {memberBookings.length === 0
              ? 'Head to the Skill Marketplace to reserve a 30- or 60-minute mentoring slot using your time credits.'
              : 'Switch the status filter back to All to view your other sessions.'}
          </p>
          <div className="mt-5">
            {memberBookings.length === 0 ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onNavigateTab('marketplace')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-xl transition-colors cursor-pointer"
              >
                Explore Marketplace
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.button>
            ) : (
              <button
                type="button"
                onClick={() => setStatusFilter('All')}
                className="px-4 py-2 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors cursor-pointer"
              >
                Show All Sessions
              </button>
            )}
          </div>
        </section>
      ) : (
        <section aria-label="Learner sessions" className="space-y-4">
          {filteredBookings.map((booking, idx) => {
            const refundPreview = getCancellationRefundPreview(booking, now);
            const isConfirmingCancel = confirmCancelId === booking.id;
            const selectedStars = draftRatings[booking.id] ?? 0;

            const statusBadge =
              booking.status === 'Booked'
                ? 'bg-[#E8F3FF] dark:bg-[#172844] text-[#155BC0] dark:text-[#93C5FD] border-[#BEDBFF] dark:border-[#2B4875]'
                : booking.status === 'Completed'
                  ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border-[#99F6E4] dark:border-[#0D9488]'
                  : 'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]';

            return (
              <motion.article
                key={booking.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.2) }}
                whileHover={{ y: -2 }}
                className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 space-y-4 shadow-[0_4px_16px_rgba(29,111,226,0.06)] transition-shadow hover:shadow-[0_10px_24px_rgba(29,111,226,0.1)]"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#155BC0] dark:text-[#93C5FD] tabular-nums">
                        {booking.id}
                      </span>
                      <span aria-hidden="true" className="text-[#A5C8F5] dark:text-[#334E78]">
                        ·
                      </span>
                      <span className="text-[#476282] dark:text-[#93B0D4]">{booking.category}</span>
                      <span aria-hidden="true" className="text-[#A5C8F5] dark:text-[#334E78]">
                        ·
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge}`}
                      >
                        {booking.status === 'Completed' && (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {booking.status === 'Cancelled' && (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        )}
                        {booking.status}
                      </span>
                      {booking.status === 'Booked' && (
                        <CountdownPill startTime={booking.startTime} now={now} />
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold text-[#0F2544] dark:text-[#EDF5FF] leading-snug">
                      {booking.offerTitle}
                    </h2>

                    <p className="text-sm text-[#476282] dark:text-[#93B0D4]">
                      Mentor:{' '}
                      <span className="font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                        {booking.mentorName}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#476282] dark:text-[#93B0D4]">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar
                          className="w-3.5 h-3.5 text-[#6D87A6] dark:text-[#93B0D4]"
                          aria-hidden="true"
                        />
                        {formatSlotDateTime(booking.startTime)} – {formatTimeOnly(booking.endTime)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock
                          className="w-3 h-3 text-[#6D87A6] dark:text-[#93B0D4]"
                          aria-hidden="true"
                        />
                        {formatRelativeLeadTime(booking.startTime, now)}
                      </span>
                      <span className="font-mono font-semibold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        {booking.creditCost} cr ({booking.durationMinutes} min)
                      </span>
                    </div>
                  </div>

                  {/* Right Action Column */}
                  <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
                    {booking.status === 'Booked' && (
                      <AnimatePresence mode="wait" initial={false}>
                        {!isConfirmingCancel ? (
                          <motion.div
                            key="cancel-btn"
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.15 }}
                          >
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setConfirmCancelId(booking.id)}
                              className="px-3.5 py-2 text-xs font-semibold text-[#DC2626] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/65 hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/65 border border-[#FECACA] dark:border-[#991B1B] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Cancel Booking (+{refundPreview.refundAmount} cr)
                            </motion.button>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="cancel-confirm"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.16 }}
                            className="bg-[#FEF2F2] dark:bg-[#450A0A]/75 border border-[#FECACA] dark:border-[#991B1B] rounded-xl p-3 space-y-2 max-w-xs"
                          >
                            <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5] leading-snug">
                              Cancel <strong>{booking.id}</strong>? You will receive{' '}
                              <strong className="font-mono tabular-nums">
                                +{refundPreview.refundAmount} cr
                              </strong>{' '}
                              (
                              {refundPreview.isFullRefund
                                ? '100% ≥2h notice'
                                : '50% <2h notice, rounded down'}
                              ) and the slot will reopen immediately.
                            </p>
                            <div className="flex items-center gap-2">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => handleCancel(booking)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Confirm Cancel (+{refundPreview.refundAmount} cr)
                              </motion.button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] border border-[#C6DFFA] dark:border-[#2B4875] rounded-lg cursor-pointer"
                              >
                                Keep
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}

                    {booking.status === 'Completed' && (
                      <button
                        type="button"
                        onClick={() => cancelBooking(booking.id)}
                        aria-disabled="true"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6D87A6] dark:text-[#7E9CC2] bg-[#EEF6FF] dark:bg-[#16253E] border border-[#CFE2FA] dark:border-[#243B61] rounded-xl cursor-not-allowed whitespace-nowrap"
                      >
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        Cancel Blocked (Completed)
                      </button>
                    )}

                    {booking.status === 'Cancelled' && (
                      <div className="text-left md:text-right text-xs text-[#476282] dark:text-[#93B0D4]">
                        <p className="font-mono font-bold text-[#0F766E] dark:text-[#34D399] tabular-nums">
                          Refunded +{booking.refundAmount ?? 0} cr
                        </p>
                        {booking.cancelledAt && (
                          <p className="text-[11px] text-[#6D87A6] dark:text-[#7E9CC2] mt-0.5 tabular-nums">
                            Cancelled {formatSlotDateTime(booking.cancelledAt)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Rating Section for Completed Sessions */}
                {booking.status === 'Completed' && (
                  <div className="pt-4 border-t border-[#E1EEFF] dark:border-[#1E3252] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {typeof booking.rating === 'number' ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <div
                          className="flex items-center gap-1"
                          aria-label={`Rated ${booking.rating} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= (booking.rating ?? 0)
                                  ? 'fill-[#1D6FE2] dark:fill-[#60A5FA] text-[#1D6FE2] dark:text-[#60A5FA]'
                                  : 'text-[#CFE2FA] dark:text-[#2B4875]'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <span className="font-mono text-xs font-bold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                          Rated {booking.rating}/5
                        </span>
                        <button
                          type="button"
                          onClick={() => rateBooking(booking.id, booking.rating ?? 5)}
                          aria-disabled="true"
                          className="text-xs text-[#6D87A6] dark:text-[#7E9CC2] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] underline decoration-dotted cursor-not-allowed"
                        >
                          One rating per session (locked)
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                            Rate this completed session:
                          </span>
                          <div
                            role="radiogroup"
                            aria-label={`Rate ${booking.offerTitle}`}
                            className="inline-flex items-center gap-1"
                          >
                            {[1, 2, 3, 4, 5].map((star) => {
                              const active = star <= selectedStars;
                              return (
                                <motion.button
                                  key={star}
                                  type="button"
                                  whileTap={{ scale: 0.85 }}
                                  role="radio"
                                  aria-checked={selectedStars === star}
                                  aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                                  onClick={() =>
                                    setDraftRatings((prev) => ({ ...prev, [booking.id]: star }))
                                  }
                                  className="p-1.5 rounded-lg hover:bg-[#E8F3FF] dark:hover:bg-[#172844] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D6FE2]"
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      active
                                        ? 'fill-[#1D6FE2] dark:fill-[#60A5FA] text-[#1D6FE2] dark:text-[#60A5FA]'
                                        : 'text-[#A5C8F5] dark:text-[#334E78] hover:text-[#1D6FE2]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                </motion.button>
                              );
                            })}
                          </div>
                          {selectedStars > 0 && (
                            <span className="font-mono text-xs text-[#476282] dark:text-[#93B0D4] tabular-nums">
                              {selectedStars}/5 selected
                            </span>
                          )}
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleRateSubmit(booking)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-xl transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center shadow-sm"
                        >
                          Submit Rating
                        </motion.button>
                      </>
                    )}
                  </div>
                )}
              </motion.article>
            );
          })}
        </section>
      )}
    </div>
  );
}
