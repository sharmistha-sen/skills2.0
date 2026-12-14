import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Plus,
  Trash2,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Lock,
  AlertCircle,
  Star,
} from 'lucide-react';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  formatRelativeLeadTime,
  formatSlotDateTime,
  formatTimeOnly,
  getOfferRatingStats,
  getOpenFutureSlots,
  type SkillCategory,
  type SkillLevel,
} from '../engine/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import { CountdownPill } from './CountdownPill';

function toLocalDateTimeInputValue(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function MentorDeskView() {
  const { state, now, activeMember, activeBalance, createOffer, completeSession } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Engineering');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<string>('2');
  const [slotInput, setSlotInput] = useState<string>(() =>
    toLocalDateTimeInputValue(Date.now() + 3 * 60 * 60 * 1000)
  );
  const [stagedSlots, setStagedSlots] = useState<number[]>([]);
  const [formErrors, setFormErrors] = useState<{
    title?: string;
    creditCost?: string;
    slots?: string;
    general?: string;
  }>({});
  const [formShakeSeq, setFormShakeSeq] = useState(0);
  const [actionErrorByBooking, setActionErrorByBooking] = useState<
    Record<string, { message: string; seq: number }>
  >({});
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

  useEffect(() => {
    setFormErrors({});
    setActionErrorByBooking({});
    setJustCompletedId(null);
  }, [activeMember.id]);

  const incomingBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === activeMember.id)
        .sort((a, b) => a.startTime - b.startTime),
    [state.bookings, activeMember.id]
  );

  const mentorOffers = useMemo(
    () =>
      state.offers
        .filter((o) => o.mentorId === activeMember.id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [state.offers, activeMember.id]
  );

  const readyToCompleteCount = useMemo(
    () => incomingBookings.filter((b) => b.status === 'Booked' && now >= b.startTime).length,
    [incomingBookings, now]
  );

  const addSlotTimestamp = (ms: number) => {
    const currentNow = Date.now();
    if (!Number.isFinite(ms) || ms <= currentNow) {
      setFormErrors((prev) => ({ ...prev, slots: 'Time slot must be in the future.' }));
      setFormShakeSeq((n) => n + 1);
      return;
    }

    const durationMs = durationMinutes * 60 * 1000;
    const overlapsExisting = stagedSlots.some(
      (existing) => ms < existing + durationMs && ms + durationMs > existing
    );
    if (overlapsExisting) {
      setFormErrors((prev) => ({
        ...prev,
        slots: 'This time slot overlaps with another staged slot in this offer.',
      }));
      setFormShakeSeq((n) => n + 1);
      return;
    }

    setStagedSlots((prev) => [...prev, ms].sort((a, b) => a - b));
    setFormErrors((prev) => ({ ...prev, slots: undefined, general: undefined }));
  };

  const handleAddFromPicker = () => {
    if (!slotInput) {
      setFormErrors((prev) => ({
        ...prev,
        slots: 'Choose a valid date and time before adding a slot.',
      }));
      setFormShakeSeq((n) => n + 1);
      return;
    }
    const parsed = new Date(slotInput).getTime();
    addSlotTimestamp(parsed);
  };

  const handleQuickAdd = (offsetHours: number) => {
    const step = 5 * 60 * 1000;
    const candidate = Math.ceil((Date.now() + offsetHours * 60 * 60 * 1000) / step) * step;
    addSlotTimestamp(candidate);
  };

  const handleRemoveSlot = (startTime: number) => {
    setStagedSlots((prev) => prev.filter((t) => t !== startTime));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      title?: string;
      creditCost?: string;
      slots?: string;
      general?: string;
    } = {};

    if (title.trim().length < 3) {
      nextErrors.title = 'Enter a skill title (at least 3 characters).';
    }

    const parsedCost = Number(creditCost);
    if (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
      nextErrors.creditCost = 'Credit cost must be a whole number between 1 and 5.';
    }

    if (stagedSlots.length === 0) {
      nextErrors.slots = 'Add at least one valid future time slot before publishing.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setFormShakeSeq((n) => n + 1);
      createOffer({
        title,
        description,
        category,
        level,
        durationMinutes,
        creditCost: Number.isFinite(parsedCost) ? parsedCost : 0,
        slotStartTimes: stagedSlots,
      });
      return;
    }

    const result = createOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost: parsedCost,
      slotStartTimes: stagedSlots,
    });

    if (result.ok) {
      setTitle('');
      setDescription('');
      setCategory('Engineering');
      setLevel('Intermediate');
      setDurationMinutes(60);
      setCreditCost('2');
      setStagedSlots([]);
      setSlotInput(toLocalDateTimeInputValue(Date.now() + 3 * 60 * 60 * 1000));
      setFormErrors({});
    } else {
      setFormErrors({ general: result.error });
      setFormShakeSeq((n) => n + 1);
    }
  };

  const handleCompleteBooking = (bookingId: string) => {
    const result = completeSession(bookingId);
    if (result.ok) {
      setJustCompletedId(bookingId);
      setActionErrorByBooking((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
      window.setTimeout(() => {
        setJustCompletedId((cur) => (cur === bookingId ? null : cur));
      }, 1200);
    } else {
      setActionErrorByBooking((prev) => ({
        ...prev,
        [bookingId]: { message: result.error, seq: (prev[bookingId]?.seq ?? 0) + 1 },
      }));
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Light Blue Hero Header Card */}
      <section className="bg-white/90 dark:bg-[#101C30]/90 backdrop-blur-sm border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 sm:p-7 shadow-[0_6px_24px_rgba(29,111,226,0.07)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              Mentor Workspace · {activeMember.name} · Completion gated by real clock
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] mt-2 text-balance">
              Mentor Desk
            </h1>
            <p className="text-sm sm:text-[15px] text-[#476282] dark:text-[#93B0D4] mt-2 leading-relaxed">
              Publish new peer mentoring offers with future time slots, review incoming bookings by
              start time, and mark started sessions completed to earn credits.
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-x-6 gap-y-3 border-t lg:border-t-0 lg:border-l border-[#CFE2FA] dark:border-[#1E3252] pt-4 lg:pt-0 lg:pl-6 shrink-0">
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Published</p>
              <p className="font-mono text-base font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-0.5 tabular-nums">
                {mentorOffers.length}
              </p>
            </div>
            <div
              className="h-8 w-px bg-[#CFE2FA] dark:bg-[#1E3252] hidden sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Ready</p>
              <p className="font-mono text-base font-bold text-[#0F766E] dark:text-[#34D399] mt-0.5 tabular-nums">
                {readyToCompleteCount}
              </p>
            </div>
            <div
              className="h-8 w-px bg-[#CFE2FA] dark:bg-[#1E3252] hidden sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Balance</p>
              <p className="font-mono text-base font-bold text-[#1D6FE2] dark:text-[#60A5FA] mt-0.5 tabular-nums">
                {activeBalance} cr
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column: Create New Offer Form */}
        <section
          aria-label="Create new skill offer"
          className="lg:col-span-5 bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_18px_rgba(29,111,226,0.06)]"
        >
          <div className="border-b border-[#E1EEFF] dark:border-[#1E3252] pb-4">
            <h2 className="font-display text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF]">
              Publish a New Offer
            </h2>
            <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-1">
              Publishing as{' '}
              <strong className="text-[#0F2544] dark:text-[#EDF5FF]">{activeMember.name}</strong>.
              At least one valid future slot is required.
            </p>
          </div>

          {formErrors.general && (
            <div
              key={`form-gen-${formShakeSeq}`}
              role="alert"
              className="animate-micro-shake px-3.5 py-2.5 bg-[#FEF2F2] dark:bg-[#450A0A]/75 border border-[#FECACA] dark:border-[#991B1B] rounded-xl flex items-start gap-2 text-xs text-[#DC2626] dark:text-[#FCA5A5]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formErrors.general}</span>
            </div>
          )}

          <form onSubmit={handleSubmitOffer} noValidate className="space-y-4">
            {/* Title */}
            <div>
              <label
                htmlFor="offer-title"
                className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
              >
                Skill Title <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormErrors((prev) => ({ ...prev, title: undefined, general: undefined }));
                }}
                placeholder="e.g., Portfolio Case Study Review"
                className={`mt-1.5 w-full h-11 bg-[#F8FBFF] dark:bg-[#16253E] border rounded-xl px-3.5 text-sm text-[#0F2544] dark:text-[#EDF5FF] placeholder:text-[#6D87A6] dark:placeholder:text-[#7E9CC2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25 ${
                  formErrors.title
                    ? 'border-[#DC2626] dark:border-[#EF4444]'
                    : 'border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] dark:focus:border-[#60A5FA]'
                }`}
              />
              {formErrors.title && (
                <p
                  key={`err-title-${formShakeSeq}`}
                  role="alert"
                  className="animate-micro-shake text-xs text-[#DC2626] dark:text-[#FCA5A5] mt-1"
                >
                  {formErrors.title}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="offer-description"
                className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
              >
                Short Description
              </label>
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What learners will walk away with in this session..."
                className="mt-1.5 w-full bg-[#F8FBFF] dark:bg-[#16253E] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] dark:focus:border-[#60A5FA] rounded-xl px-3.5 py-2.5 text-sm text-[#0F2544] dark:text-[#EDF5FF] placeholder:text-[#6D87A6] dark:placeholder:text-[#7E9CC2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25 resize-none"
              />
            </div>

            {/* Category & Level */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="mt-1.5 w-full h-11 bg-[#F8FBFF] dark:bg-[#16253E] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] rounded-xl px-3 text-sm text-[#0F2544] dark:text-[#EDF5FF] cursor-pointer"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="mt-1.5 w-full h-11 bg-[#F8FBFF] dark:bg-[#16253E] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] rounded-xl px-3 text-sm text-[#0F2544] dark:text-[#EDF5FF] cursor-pointer"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Duration & Credit Cost */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                  Duration
                </span>
                <div
                  role="group"
                  aria-label="Session duration"
                  className="mt-1.5 grid grid-cols-2 bg-[#E4F0FF] dark:bg-[#0D182B] p-1 rounded-xl border border-[#CFE2FA] dark:border-[#1E3252]"
                >
                  {([30, 60] as const).map((dur) => {
                    const active = durationMinutes === dur;
                    return (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setDurationMinutes(dur)}
                        aria-pressed={active}
                        className={`relative py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'text-white'
                            : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="duration-pill"
                            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{dur} min</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="block text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
                >
                  Credit Cost (1–5) <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => {
                    setCreditCost(e.target.value);
                    setFormErrors((prev) => ({
                      ...prev,
                      creditCost: undefined,
                      general: undefined,
                    }));
                  }}
                  className={`mt-1.5 w-full h-11 bg-[#F8FBFF] dark:bg-[#16253E] border rounded-xl px-3.5 text-sm font-mono text-[#0F2544] dark:text-[#EDF5FF] tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25 ${
                    formErrors.creditCost
                      ? 'border-[#DC2626] dark:border-[#EF4444]'
                      : 'border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2]'
                  }`}
                />
                {formErrors.creditCost && (
                  <p
                    key={`err-cost-${formShakeSeq}`}
                    role="alert"
                    className="animate-micro-shake text-xs text-[#DC2626] dark:text-[#FCA5A5] mt-1"
                  >
                    {formErrors.creditCost}
                  </p>
                )}
              </div>
            </div>

            {/* Time Slots Builder */}
            <div className="pt-2 border-t border-[#E1EEFF] dark:border-[#1E3252] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slot-datetime"
                  className="text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]"
                >
                  Future Time Slots <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '+3h', hrs: 3 },
                    { label: '+1d', hrs: 24 },
                    { label: '+2d', hrs: 48 },
                  ].map((preset) => (
                    <motion.button
                      key={preset.label}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleQuickAdd(preset.hrs)}
                      className="font-mono text-[11px] font-semibold px-2.5 py-1 bg-[#E8F3FF] dark:bg-[#172844] hover:bg-[#D5E9FF] dark:hover:bg-[#1E3458] text-[#155BC0] dark:text-[#93C5FD] rounded-lg cursor-pointer transition-colors"
                    >
                      {preset.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="flex-1 min-w-0 h-11 bg-[#F8FBFF] dark:bg-[#16253E] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] rounded-xl px-3 text-xs font-mono text-[#0F2544] dark:text-[#EDF5FF]"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleAddFromPicker}
                  className="inline-flex items-center justify-center gap-1 h-11 px-3.5 text-xs font-semibold text-[#155BC0] dark:text-[#93C5FD] bg-[#E8F3FF] dark:bg-[#172844] hover:bg-[#D5E9FF] dark:hover:bg-[#1E3458] border border-[#BEDBFF] dark:border-[#2B4875] rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Slot
                </motion.button>
              </div>

              {formErrors.slots && (
                <p
                  key={`err-slots-${formShakeSeq}`}
                  role="alert"
                  className="animate-micro-shake text-xs text-[#DC2626] dark:text-[#FCA5A5]"
                >
                  {formErrors.slots}
                </p>
              )}

              {stagedSlots.length === 0 ? (
                <p className="text-xs text-[#6D87A6] dark:text-[#7E9CC2] bg-[#F5FAFF] dark:bg-[#0D1729] border border-dashed border-[#BEDBFF] dark:border-[#243B61] rounded-xl px-3.5 py-3">
                  No time slots staged yet. Pick a future date/time or use a quick-add button above.
                </p>
              ) : (
                <ul className="divide-y divide-[#E1EEFF] dark:divide-[#1E3252] border border-[#CFE2FA] dark:border-[#243B61] rounded-xl bg-[#F5FAFF] dark:bg-[#0D1729] overflow-hidden">
                  {stagedSlots.map((startMs) => (
                    <li
                      key={startMs}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        {formatSlotDateTime(startMs)} –{' '}
                        {formatTimeOnly(startMs + durationMinutes * 60 * 1000)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(startMs)}
                        aria-label={`Remove slot ${formatSlotDateTime(startMs)}`}
                        className="p-1 text-[#6D87A6] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              className="w-full py-3 px-4 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer shadow-[0_4px_14px_rgba(29,111,226,0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2]"
            >
              Publish Offer to Marketplace
            </motion.button>
          </form>
        </section>

        {/* Right Column: Incoming Bookings & Published Offers */}
        <div className="lg:col-span-7 space-y-8">
          <section aria-label="Incoming bookings on your offers" className="space-y-4">
            <div className="bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3.5 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
              <h2 className="font-display text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                Incoming Bookings ({incomingBookings.length})
              </h2>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
                Sorted by start time. Mark Completed is unlocked once the session&apos;s start time
                has passed.
              </p>
            </div>

            {incomingBookings.length === 0 ? (
              <div className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl py-12 px-6 text-center">
                <h3 className="font-display text-base font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                  No incoming bookings yet
                </h3>
                <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-1">
                  When learners reserve slots on {activeMember.name}&apos;s offers, they will appear
                  here in chronological order.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomingBookings.map((booking, idx) => {
                  const hasStarted = now >= booking.startTime;
                  const canComplete = booking.status === 'Booked' && hasStarted;
                  const inlineError = actionErrorByBooking[booking.id];
                  const isCelebrating = justCompletedId === booking.id;

                  const statusStyle =
                    booking.status === 'Booked'
                      ? 'bg-[#E8F3FF] dark:bg-[#172844] text-[#155BC0] dark:text-[#93C5FD] border-[#BEDBFF] dark:border-[#2B4875]'
                      : booking.status === 'Completed'
                        ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border-[#99F6E4] dark:border-[#0D9488]'
                        : 'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]';

                  return (
                    <motion.article
                      key={booking.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2) }}
                      whileHover={{ y: -2 }}
                      className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_4px_16px_rgba(29,111,226,0.06)]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-[#155BC0] dark:text-[#93C5FD] tabular-nums">
                              {booking.id}
                            </span>
                            <span aria-hidden="true" className="text-[#A5C8F5] dark:text-[#334E78]">
                              ·
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusStyle}`}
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

                          <h3 className="font-display text-base font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                            {booking.offerTitle}
                          </h3>
                          <p className="text-xs text-[#476282] dark:text-[#93B0D4]">
                            Learner:{' '}
                            <strong className="text-[#0F2544] dark:text-[#EDF5FF]">
                              {booking.learnerName}
                            </strong>{' '}
                            · Earning:{' '}
                            <span className="font-mono font-bold text-[#0F766E] dark:text-[#34D399] tabular-nums">
                              +{booking.creditCost} cr
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-[#476282] dark:text-[#93B0D4]">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Calendar
                                className="w-3 h-3 text-[#6D87A6] dark:text-[#93B0D4]"
                                aria-hidden="true"
                              />
                              {formatSlotDateTime(booking.startTime)} –{' '}
                              {formatTimeOnly(booking.endTime)}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock
                                className="w-3 h-3 text-[#6D87A6] dark:text-[#93B0D4]"
                                aria-hidden="true"
                              />
                              {formatRelativeLeadTime(booking.startTime, now)}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-start sm:items-end gap-1.5">
                          {booking.status === 'Booked' && (
                            <motion.button
                              type="button"
                              whileTap={canComplete ? { scale: 0.96 } : undefined}
                              onClick={() => handleCompleteBooking(booking.id)}
                              aria-disabled={!canComplete}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                                canComplete
                                  ? 'text-white bg-[#1D6FE2] hover:bg-[#155BC0] shadow-sm cursor-pointer'
                                  : 'text-[#476282] dark:text-[#93B0D4] bg-[#E8F3FF] dark:bg-[#172844] border border-[#CFE2FA] dark:border-[#2B4875] cursor-not-allowed'
                              }`}
                            >
                              {!canComplete && <Lock className="w-3 h-3" aria-hidden="true" />}
                              {canComplete
                                ? `Mark Completed (+${booking.creditCost} cr)`
                                : 'Mark Completed (Before Start)'}
                            </motion.button>
                          )}

                          {booking.status === 'Completed' && (
                            <div className="relative inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0F766E] dark:text-[#34D399] tabular-nums">
                              {isCelebrating && (
                                <motion.span
                                  initial={{ scale: 0.5, opacity: 0.9 }}
                                  animate={{ scale: 2, opacity: 0 }}
                                  transition={{ duration: 0.45, ease: 'easeOut' }}
                                  aria-hidden="true"
                                  className="absolute -inset-2 rounded-full border-2 border-[#38BDF8]"
                                />
                              )}
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Earned +{booking.creditCost} cr
                            </div>
                          )}

                          {booking.status === 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleCompleteBooking(booking.id)}
                              aria-disabled="true"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#6D87A6] dark:text-[#7E9CC2] bg-[#EEF6FF] dark:bg-[#16253E] border border-[#CFE2FA] dark:border-[#243B61] rounded-xl cursor-not-allowed whitespace-nowrap"
                            >
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              Cancelled · Blocked
                            </button>
                          )}
                        </div>
                      </div>

                      {inlineError && (
                        <div
                          key={`book-err-${booking.id}-${inlineError.seq}`}
                          role="alert"
                          className="animate-micro-shake px-3 py-2 bg-[#FEF2F2] dark:bg-[#450A0A]/75 border border-[#FECACA] dark:border-[#991B1B] rounded-xl flex items-center gap-2 text-xs text-[#DC2626] dark:text-[#FCA5A5]"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{inlineError.message}</span>
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mentor's Published Offers Summary */}
          <section aria-label="Your published offers" className="space-y-3">
            <div className="bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
              <h2 className="font-display text-lg font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                Your Published Offers ({mentorOffers.length})
              </h2>
            </div>
            <div className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl divide-y divide-[#E1EEFF] dark:divide-[#1E3252] overflow-hidden shadow-[0_10px_28px_rgba(7,22,52,0.2)]">
              {mentorOffers.map((offer) => {
                const openCount = getOpenFutureSlots(offer, now).length;
                const rating = getOfferRatingStats(state, offer);
                return (
                  <div
                    key={offer.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F5FAFF] dark:hover:bg-[#14233C] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2544] dark:text-[#EDF5FF] truncate">
                        {offer.title}
                      </p>
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5 tabular-nums">
                        {offer.category} · {offer.level} · {offer.durationMinutes} min ·{' '}
                        <span className="font-mono font-semibold text-[#155BC0] dark:text-[#93C5FD]">
                          {offer.creditCost} cr
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs shrink-0">
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          openCount === 0
                            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                            : 'text-[#0F766E] dark:text-[#34D399]'
                        }`}
                      >
                        {openCount} / {offer.slots.length} open
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        <Star
                          className="w-3 h-3 fill-[#1D6FE2] dark:fill-[#60A5FA] text-[#1D6FE2] dark:text-[#60A5FA]"
                          aria-hidden="true"
                        />
                        {rating.count > 0 ? `${rating.average.toFixed(1)} (${rating.count})` : 'New'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
