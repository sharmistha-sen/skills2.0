import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  X,
  Star,
  Clock,
  ArrowUpDown,
  Lock,
  Ban,
  CheckCircle2,
  ArrowRight,
  Award,
  Compass,
} from 'lucide-react';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  filterAndSortOffers,
  formatRelativeLeadTime,
  formatSlotDateTime,
  getOfferRatingStats,
  getOpenFutureSlots,
  getRecommendedOffers,
  getTopMentorsLeaderboard,
  isOfferFullyBooked,
  type BookSessionData,
  type MarketplaceSort,
  type SkillCategory,
  type SkillLevel,
  type SkillOffer,
} from '../engine/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import { OfferSlotsModal } from './OfferSlotsModal';
import { BookingCapacityMeter } from './BookingCapacityMeter';
import type { NavTab } from './Navbar';

interface MarketplaceViewProps {
  onNavigateTab: (tab: NavTab) => void;
}

export function MarketplaceView({ onNavigateTab }: MarketplaceViewProps) {
  const { state, now, activeMember, activeBalance, activeBookingCount, pushToast } =
    useSkillSwap();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SkillCategory | 'All'>('All');
  const [level, setLevel] = useState<SkillLevel | 'All'>('All');
  const [sort, setSort] = useState<MarketplaceSort>('featured');
  const [inspectedOfferId, setInspectedOfferId] = useState<string | null>(null);
  const [recentBooking, setRecentBooking] = useState<BookSessionData | null>(null);

  const visibleOffers = useMemo(
    () => filterAndSortOffers(state, { search, category, level, sort }),
    [state, search, category, level, sort]
  );

  const recommended = useMemo(
    () => getRecommendedOffers(state, activeMember.id, now),
    [state, activeMember.id, now]
  );

  const leaderboard = useMemo(() => getTopMentorsLeaderboard(state), [state]);

  const inspectedOffer: SkillOffer | null = useMemo(
    () => state.offers.find((o) => o.id === inspectedOfferId) ?? null,
    [state.offers, inspectedOfferId]
  );

  const hasActiveFilters =
    search.trim().length > 0 || category !== 'All' || level !== 'All' || sort !== 'featured';

  const openOffersCount = useMemo(
    () => state.offers.filter((offer) => !isOfferFullyBooked(offer, now)).length,
    [state.offers, now]
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSort('featured');
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Light Blue Hero Header Card */}
      <section className="bg-white/90 dark:bg-[#101C30]/90 backdrop-blur-sm border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 sm:p-7 shadow-[0_6px_24px_rgba(29,111,226,0.07)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              Peer Skill Exchange · Campus Time Bank ·{' '}
              <span className="font-mono text-[#155BC0] dark:text-[#93C5FD] font-semibold tabular-nums">
                Roll No: 2601010030
              </span>
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] mt-2 text-balance">
              Skill Marketplace
            </h1>
            <p className="text-sm sm:text-[15px] text-[#476282] dark:text-[#93B0D4] mt-2 leading-relaxed">
              Browse 30- and 60-minute peer mentoring sessions across studio, engineering, and
              research tracks. Every credit spent or earned is anchored to your live ledger.
            </p>
          </div>

          {/* Responsive Active Member Summary Strip */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-3 border-t lg:border-t-0 lg:border-l border-[#CFE2FA] dark:border-[#1E3252] pt-4 lg:pt-0 lg:pl-6 shrink-0">
            <div className="col-span-2 sm:col-span-1 relative overflow-hidden rounded-xl border border-[#B8D7FA] dark:border-[#2B4B7D] bg-gradient-to-r from-[#EBF4FF] via-[#E2F0FF] to-[#D8EAFF] dark:from-[#162A4A] dark:via-[#12233E] dark:to-[#0E1B31] px-3 py-2 flex items-center gap-3 shadow-xs">
              <img
                src="/assets/aistudio/bg_acc_098d52e1.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-3 -top-3 w-16 h-16 rounded-full object-cover opacity-15 dark:opacity-20 blur-[1px]"
              />
              <img
                src="/assets/aistudio/bg_acc_098d52e1.png"
                alt={activeMember.name}
                className="relative z-10 w-10 h-10 rounded-full object-cover ring-2 ring-white dark:ring-[#3B649E] shadow-sm shrink-0"
              />
              <div className="relative z-10 min-w-0">
                <p className="text-[11px] font-medium text-[#476282] dark:text-[#93B0D4] leading-tight">
                  Active Member
                </p>
                <p className="text-sm font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-0.5 truncate">
                  {activeMember.name}
                </p>
                <p className="text-[10px] text-[#5B789A] dark:text-[#86A6CA] truncate">
                  {activeMember.department}
                </p>
              </div>
            </div>
            <div
              className="h-8 w-px bg-[#CFE2FA] dark:bg-[#1E3252] hidden sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Credit Balance</p>
              <p className="font-mono text-base font-bold text-[#1D6FE2] dark:text-[#60A5FA] mt-0.5 tabular-nums">
                {activeBalance} cr
              </p>
            </div>
            <div
              className="h-8 w-px bg-[#CFE2FA] dark:bg-[#1E3252] hidden sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Open Offers</p>
              <p className="font-mono text-base font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-0.5 tabular-nums">
                {openOffersCount} / {state.offers.length}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 sm:w-auto xl:hidden">
              <BookingCapacityMeter count={activeBookingCount} compact />
            </div>
          </div>
        </div>
      </section>

      {/* Latest Booking Confirmation Banner */}
      {recentBooking && recentBooking.booking.learnerId === activeMember.id && (
        <motion.section
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          aria-live="polite"
          className="bg-[#E6F3FF] dark:bg-[#13294B] border border-[#9CC7FA] dark:border-[#28538E] rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-[#1D6FE2] dark:text-[#60A5FA] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="text-xs sm:text-sm text-[#0F2544] dark:text-[#EDF5FF]">
              <span className="font-semibold">Booking confirmed:</span>{' '}
              <span className="font-mono font-semibold text-[#155BC0] dark:text-[#93C5FD] tabular-nums">
                {recentBooking.booking.id}
              </span>{' '}
              — {recentBooking.booking.offerTitle} with {recentBooking.booking.mentorName} on{' '}
              <span className="tabular-nums">
                {formatSlotDateTime(recentBooking.booking.startTime)}
              </span>{' '}
              (-{recentBooking.booking.creditCost} cr).
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onNavigateTab('sessions')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              My Sessions
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </motion.button>
            <button
              type="button"
              onClick={() => setRecentBooking(null)}
              aria-label="Dismiss booking banner"
              className="p-1 text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </motion.section>
      )}

      {/* Tie-Breaker: Personalized "Recommended for You" Strip */}
      {recommended.offers.length > 0 && !hasActiveFilters && (
        <section
          aria-label="Recommended for you"
          className="bg-white/90 dark:bg-[#101C30]/90 backdrop-blur-sm border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_4px_18px_rgba(29,111,226,0.05)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass
                className="w-4 h-4 text-[#1D6FE2] dark:text-[#60A5FA] shrink-0"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                Recommended for {activeMember.name}
              </h2>
            </div>
            <span className="text-xs text-[#476282] dark:text-[#93B0D4]">
              {recommended.personalized
                ? `Based on your bookings in ${recommended.categories.slice(0, 2).join(' & ')}`
                : 'Top-rated open sessions to get started'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommended.offers.map((offer, i) => {
              const openCount = getOpenFutureSlots(offer, now).length;
              const rating = getOfferRatingStats(state, offer);
              return (
                <motion.div
                  key={`rec-${offer.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.04 }}
                  whileHover={{ y: -2 }}
                  className="bg-[#F2F8FF] dark:bg-[#16253E] border border-[#CFE2FA] dark:border-[#243B61] rounded-xl p-3.5 flex items-center justify-between gap-3 transition-shadow hover:shadow-[0_8px_18px_rgba(29,111,226,0.1)]"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#476282] dark:text-[#93B0D4] truncate">
                      {offer.category} · {offer.mentorName}
                    </p>
                    <p className="text-sm font-semibold text-[#0F2544] dark:text-[#EDF5FF] truncate mt-0.5">
                      {offer.title}
                    </p>
                    <p className="font-mono text-[11px] text-[#476282] dark:text-[#93B0D4] mt-1 tabular-nums">
                      {offer.creditCost} cr · ★ {rating.average.toFixed(1)} · {openCount} open
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setInspectedOfferId(offer.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                  >
                    Book
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Control Bar */}
      <section aria-label="Marketplace search and filters" className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <label htmlFor="marketplace-search" className="sr-only">
              Search offers by skill title or mentor name
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#6D87A6] dark:text-[#93B0D4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="marketplace-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by skill title or mentor..."
              className="w-full h-11 bg-white/95 dark:bg-[#101C30] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] dark:focus:border-[#60A5FA] rounded-xl pl-10 pr-9 text-sm text-[#0F2544] dark:text-[#EDF5FF] placeholder:text-[#6D87A6] dark:placeholder:text-[#7E9CC2] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6D87A6] hover:text-[#0F2544] dark:hover:text-[#EDF5FF] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filter 1: Category */}
          <div className="lg:col-span-3">
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory | 'All')}
              className="w-full h-11 bg-white/95 dark:bg-[#101C30] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] dark:focus:border-[#60A5FA] rounded-xl px-3.5 text-sm text-[#0F2544] dark:text-[#EDF5FF] cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25"
            >
              <option value="All">All Categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="lg:col-span-4 relative">
            <label htmlFor="sort-offers" className="sr-only">
              Sort skill offers
            </label>
            <ArrowUpDown
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#6D87A6] dark:text-[#93B0D4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              id="sort-offers"
              value={sort}
              onChange={(e) => setSort(e.target.value as MarketplaceSort)}
              className="w-full h-11 bg-white/95 dark:bg-[#101C30] border border-[#C6DFFA] dark:border-[#243B61] focus:border-[#1D6FE2] dark:focus:border-[#60A5FA] rounded-xl pl-9 pr-3.5 text-sm text-[#0F2544] dark:text-[#EDF5FF] cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FE2]/25"
            >
              <option value="featured">Sort: Featured</option>
              <option value="cost-asc">Credit Cost: Low to High</option>
              <option value="cost-desc">Credit Cost: High to Low</option>
              <option value="rating-desc">Rating: Highest First</option>
            </select>
          </div>
        </div>

        {/* Filter 2: Floating Segmented Level Tabs + Results Count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by difficulty level"
            className="inline-flex items-center bg-[#E4F0FF] dark:bg-[#0D182B] p-1 rounded-xl border border-[#CFE2FA] dark:border-[#1E3252] overflow-x-auto no-scrollbar max-w-full"
          >
            {(['All', ...SKILL_LEVELS] as const).map((lvl) => {
              const active = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  aria-pressed={active}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="level-filter-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{lvl === 'All' ? 'All Levels' : lvl}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#476282] dark:text-[#93B0D4]">
            <span className="tabular-nums">
              Showing{' '}
              <strong className="text-[#0F2544] dark:text-[#EDF5FF]">{visibleOffers.length}</strong>{' '}
              of{' '}
              <strong className="text-[#0F2544] dark:text-[#EDF5FF]">{state.offers.length}</strong>{' '}
              offers
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-semibold text-[#1D6FE2] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Offer Grid or Empty State */}
      {visibleOffers.length === 0 ? (
        <section className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl py-16 px-6 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
            No matching skill offers
          </h2>
          <p className="text-sm text-[#476282] dark:text-[#93B0D4] mt-1.5 max-w-md mx-auto">
            Try widening your search query or resetting the category and level filters to view all
            available campus sessions.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-xl transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </section>
      ) : (
        <section
          aria-label="Skill offers catalog"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5"
        >
          {visibleOffers.map((offer, idx) => {
            const isOwnOffer = offer.mentorId === activeMember.id;
            const openSlots = getOpenFutureSlots(offer, now);
            const fullyBooked = openSlots.length === 0;
            const nextSlot = openSlots[0] ?? null;
            const rating = getOfferRatingStats(state, offer);
            const mentor = state.members.find((m) => m.id === offer.mentorId);

            return (
              <motion.article
                key={offer.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: Math.min(idx * 0.03, 0.22),
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={fullyBooked ? undefined : { y: -4 }}
                className={`border rounded-2xl p-5 flex flex-col justify-between transition-[border-color,box-shadow] duration-200 ${
                  fullyBooked
                    ? 'bg-[#F5F9FF]/80 dark:bg-[#0D1728]/80 border-[#D8E7FA] dark:border-[#1B2C47]'
                    : isOwnOffer
                      ? 'bg-white/95 dark:bg-[#101C30] border-[#A5C8F5] dark:border-[#2C4B7A] shadow-[0_4px_16px_rgba(29,111,226,0.06)]'
                      : 'bg-white/95 dark:bg-[#101C30] border-[#CFE2FA] dark:border-[#1E3252] shadow-[0_4px_16px_rgba(29,111,226,0.06)] hover:border-[#1D6FE2] dark:hover:border-[#60A5FA] hover:shadow-[0_14px_30px_rgba(29,111,226,0.14)]'
                }`}
              >
                <div>
                  {/* Top unboxed metadata kicker + Cost */}
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-[#476282] dark:text-[#93B0D4] leading-snug">
                      <span>{offer.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{offer.level}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{offer.durationMinutes} min</span>
                    </p>
                    <span className="font-mono text-sm font-bold text-[#155BC0] dark:text-[#60A5FA] whitespace-nowrap shrink-0 tabular-nums">
                      {offer.creditCost} cr
                    </span>
                  </div>

                  {/* Title */}
                  <h2 className="font-display text-lg font-bold text-[#0F2544] dark:text-[#EDF5FF] leading-snug mt-2.5">
                    {offer.title}
                  </h2>

                  {/* Architectural Status Indicators */}
                  {(fullyBooked || isOwnOffer) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {fullyBooked && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#991B1B]">
                          <Ban className="w-3 h-3" aria-hidden="true" />
                          Fully Booked
                        </span>
                      )}
                      {isOwnOffer && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F3FF] dark:bg-[#172844] text-[#155BC0] dark:text-[#93C5FD] border border-[#BEDBFF] dark:border-[#2B4875]">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          Your Offer
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-sm text-[#476282] dark:text-[#93B0D4] mt-2.5 leading-relaxed line-clamp-2">
                    {offer.description}
                  </p>

                  {/* Mentor & Rating Row */}
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-lg bg-[#E8F3FF] dark:bg-[#172844] border border-[#CFE2FA] dark:border-[#2B4875] flex items-center justify-center font-mono text-[11px] font-bold text-[#155BC0] dark:text-[#93C5FD] shrink-0"
                      >
                        {mentor?.initials ?? offer.mentorName.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] truncate">
                        {offer.mentorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-xs shrink-0">
                      {rating.count > 0 ? (
                        <>
                          <Star
                            className="w-3.5 h-3.5 fill-[#1D6FE2] dark:fill-[#60A5FA] text-[#1D6FE2] dark:text-[#60A5FA]"
                            aria-hidden="true"
                          />
                          <span className="font-mono font-semibold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                            {rating.average.toFixed(1)}
                          </span>
                          <span className="text-[#6D87A6] dark:text-[#93B0D4] tabular-nums">
                            ({rating.count})
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-[11px] text-[#6D87A6] dark:text-[#93B0D4]">
                          No ratings yet
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Slot Availability & Action Footer */}
                <div className="mt-5 pt-4 border-t border-[#E1EEFF] dark:border-[#1E3252] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {fullyBooked ? (
                      <span className="text-[#DC2626] dark:text-[#FCA5A5] font-semibold">
                        0 open slots remaining
                      </span>
                    ) : (
                      <span className="text-[#0F766E] dark:text-[#34D399] font-semibold tabular-nums">
                        {openSlots.length} open {openSlots.length === 1 ? 'slot' : 'slots'}
                      </span>
                    )}
                    {nextSlot && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#476282] dark:text-[#93B0D4] tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatRelativeLeadTime(nextSlot.startTime, now)}
                      </span>
                    )}
                  </div>

                  {nextSlot && (
                    <p className="text-xs text-[#476282] dark:text-[#93B0D4] tabular-nums truncate">
                      Next: {formatSlotDateTime(nextSlot.startTime)}
                    </p>
                  )}

                  {/* Footer CTA Buttons */}
                  {isOwnOffer ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          pushToast({
                            tone: 'error',
                            title: 'Self-booking is blocked',
                            detail: `You cannot book your own offer "${offer.title}". Switch members to test booking.`,
                          })
                        }
                        aria-disabled="true"
                        className="flex-1 py-2.5 px-3 text-xs font-semibold text-[#476282] dark:text-[#93B0D4] bg-[#E8F3FF] dark:bg-[#172844] border border-[#CFE2FA] dark:border-[#2B4875] rounded-xl cursor-not-allowed whitespace-nowrap"
                      >
                        Your Offer · Cannot Book
                      </button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setInspectedOfferId(offer.id)}
                        className="py-2.5 px-3.5 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#16253E] hover:bg-[#E8F3FF] dark:hover:bg-[#1E3458] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Slots
                      </motion.button>
                    </div>
                  ) : fullyBooked ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 text-xs font-semibold text-[#6D87A6] dark:text-[#7E9CC2] bg-[#E8F3FF]/80 dark:bg-[#142238] border border-[#CFE2FA] dark:border-[#1E3252] rounded-xl cursor-not-allowed whitespace-nowrap"
                    >
                      Fully Booked
                    </button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setInspectedOfferId(offer.id)}
                      className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(29,111,226,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2]"
                    >
                      Book Session ({openSlots.length} open)
                    </motion.button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </section>
      )}

      {/* Tie-Breaker: Top Mentors Leaderboard */}
      <section
        aria-label="Top Mentors Leaderboard"
        className="pt-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3.5 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
          <div className="flex items-center gap-2">
            <Award
              className="w-4 h-4 text-[#1D6FE2] dark:text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF]">
              Top Mentors Leaderboard
            </h2>
          </div>
          <p className="text-xs text-[#476282] dark:text-[#93B0D4]">
            Ranked by completed sessions, then average offer rating
          </p>
        </div>

        <div className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(7,22,52,0.2)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CFE2FA] dark:border-[#1E3252] bg-[#F0F7FF] dark:bg-[#0D1729] text-xs font-semibold text-[#476282] dark:text-[#93B0D4]">
                  <th scope="col" className="py-3 px-4 whitespace-nowrap w-14">
                    Rank
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Mentor
                  </th>
                  <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                    Completed
                  </th>
                  <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                    Avg Rating
                  </th>
                  <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                    Credits Earned
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1EEFF] dark:divide-[#1E3252] text-sm">
                {leaderboard.map((entry, idx) => {
                  const isActive = entry.member.id === activeMember.id;
                  return (
                    <tr
                      key={entry.member.id}
                      className={`transition-colors ${
                        isActive
                          ? 'bg-[#E8F3FF]/70 dark:bg-[#15294A]'
                          : 'hover:bg-[#F5FAFF] dark:hover:bg-[#14233C]'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#1D6FE2] dark:text-[#60A5FA] tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="w-7 h-7 rounded-lg bg-[#E8F3FF] dark:bg-[#172844] border border-[#CFE2FA] dark:border-[#2B4875] flex items-center justify-center font-mono text-[11px] font-bold text-[#155BC0] dark:text-[#93C5FD] shrink-0"
                          >
                            {entry.member.initials}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0F2544] dark:text-[#EDF5FF] text-sm">
                              {entry.member.name}
                              {isActive && (
                                <span className="ml-2 font-mono text-[11px] font-semibold text-[#1D6FE2] dark:text-[#60A5FA]">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#476282] dark:text-[#93B0D4]">
                              {entry.member.department} · {entry.offerCount} offers
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        {entry.completedSessions}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                        ★ {entry.averageRating.toFixed(1)}{' '}
                        <span className="text-[#6D87A6] dark:text-[#93B0D4]">
                          ({entry.ratingCount})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#0F766E] dark:text-[#34D399] tabular-nums">
                        +{entry.totalEarned} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <OfferSlotsModal
        offer={inspectedOffer}
        onClose={() => setInspectedOfferId(null)}
        onBookingConfirmed={(data) => setRecentBooking(data)}
        onNavigateTab={onNavigateTab}
      />
    </div>
  );
}
