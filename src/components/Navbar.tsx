import { AnimatePresence, motion } from 'motion/react';
import {
  RotateCcw,
  ChevronDown,
  Sun,
  Moon,
  Store,
  Wallet,
  CalendarCheck,
  GraduationCap,
  LineChart,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getMemberBalance } from '../engine/skillSwapEngine';
import { BookingCapacityMeter } from './BookingCapacityMeter';

export type NavTab = 'marketplace' | 'wallet' | 'sessions' | 'progress' | 'mentor';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof Store }[] = [
  { id: 'marketplace', label: 'Marketplace', shortLabel: 'Market', icon: Store },
  { id: 'wallet', label: 'Credit Wallet', shortLabel: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', shortLabel: 'Sessions', icon: CalendarCheck },
  { id: 'progress', label: 'Learning Hub', shortLabel: 'Progress', icon: LineChart },
  { id: 'mentor', label: 'Mentor Desk', shortLabel: 'Mentor', icon: GraduationCap },
];

export function Navbar({ activeTab, onSelectTab }: NavbarProps) {
  const {
    state,
    theme,
    toggleTheme,
    activeMember,
    activeBookingCount,
    lastCreditDelta,
    switchMember,
    resetDemo,
  } = useSkillSwap();

  const showDelta =
    lastCreditDelta && lastCreditDelta.memberId === activeMember.id ? lastCreditDelta : null;

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3 pb-1 pointer-events-none">
      <div className="pointer-events-auto max-w-[1280px] mx-auto bg-white/88 dark:bg-[#101C30]/88 backdrop-blur-md border border-[#C6DFFA] dark:border-[#21375A] rounded-2xl shadow-[0_8px_28px_rgba(29,111,226,0.09)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)] px-3 sm:px-5 transition-colors duration-200">
        <div className="py-2 sm:py-0 sm:h-16 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 lg:gap-4">
          {/* Zone 1: Brand Wordmark & Prominent Roll Number */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectTab('marketplace')}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] hover:text-[#1D6FE2] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D6FE2]"
            >
              SkillSwap
            </motion.button>
            <span className="font-mono text-[10px] sm:text-[11px] lg:text-xs font-medium text-[#155BC0] dark:text-[#93C5FD] bg-[#E8F3FF] dark:bg-[#172B49] border border-[#BEDBFF] dark:border-[#294775] px-2 py-0.5 sm:py-1 rounded-lg whitespace-nowrap shrink-0 tabular-nums">
              Roll No: 2601010030
            </span>
          </div>

          {/* Zone 2: Desktop & Tablet Floating Pill Tabs */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-0.5 xl:gap-1 p-1 rounded-xl bg-[#EAF3FF]/90 dark:bg-[#0B1526]/90 border border-[#CFE2FA] dark:border-[#1E3252]"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex items-center gap-1.5 px-2 lg:px-2.5 xl:px-3 py-1.5 xl:py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2] ${
                    isActive
                      ? 'text-white'
                      : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-floating-tab-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-[0_4px_12px_rgba(29,111,226,0.32)]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" aria-hidden="true" />
                  <span className="relative z-10 xl:hidden">{item.shortLabel}</span>
                  <span className="relative z-10 hidden xl:inline">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>

          {/* Zone 3: Capacity Meter (2xl), Member Switcher + Animated Delta, Theme Toggle, Reset */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
            <div className="hidden 2xl:flex">
              <BookingCapacityMeter count={activeBookingCount} compact />
            </div>

            <div className="relative flex items-center flex-1 sm:flex-initial">
              <label htmlFor="member-switcher" className="sr-only">
                Active Demo Member
              </label>
              <img
                src="/assets/aistudio/bg_acc_098d52e1.png"
                alt=""
                aria-hidden="true"
                className="w-6 h-6 rounded-full object-cover pointer-events-none absolute left-2 ring-1 ring-[#9CC7FA] dark:ring-[#3B649E] shadow-xs"
              />
              <select
                id="member-switcher"
                value={activeMember.id}
                onChange={(e) => switchMember(e.target.value)}
                className="appearance-none w-full sm:w-auto bg-[#EEF6FF] dark:bg-[#172844] hover:bg-[#E1EEFF] dark:hover:bg-[#1E3458] border border-[#BEDBFF] dark:border-[#2B4875] text-[#0F2544] dark:text-[#EDF5FF] text-xs sm:text-sm font-medium rounded-xl pl-9 pr-7 sm:pr-8 py-1.5 sm:py-2 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2] sm:max-w-[162px] lg:max-w-[196px] truncate tabular-nums"
              >
                {state.members.map((member) => {
                  const balance = getMemberBalance(state, member.id);
                  return (
                    <option key={member.id} value={member.id}>
                      {member.name} ({balance} cr)
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#476282] dark:text-[#93B0D4] pointer-events-none absolute right-2 sm:right-2.5"
              />

              {/* Animated Credit Delta Tag */}
              <AnimatePresence>
                {showDelta && (
                  <motion.span
                    key={showDelta.id}
                    initial={{ opacity: 0, y: 6, scale: 0.85 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className={`pointer-events-none absolute -bottom-7 right-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border shadow-md tabular-nums ${
                      showDelta.delta > 0
                        ? 'bg-[#ECFDF5] dark:bg-[#064E3B] text-[#0F766E] dark:text-[#6EE7B7] border-[#99F6E4] dark:border-[#0D9488]'
                        : showDelta.delta < 0
                          ? 'bg-[#FEF2F2] dark:bg-[#450A0A] text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]'
                          : 'bg-[#E8F3FF] dark:bg-[#172844] text-[#476282] dark:text-[#93B0D4] border-[#BEDBFF] dark:border-[#2B4875]'
                    }`}
                  >
                    {showDelta.delta > 0 ? `+${showDelta.delta} cr` : `${showDelta.delta} cr`}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] dark:hover:bg-[#1E3458] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#1D6FE2]" aria-hidden="true" />
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={resetDemo}
              aria-label="Reset Demo"
              title="Restore initial seed data and reset localStorage"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] dark:hover:bg-[#1E3458] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6FE2]"
            >
              <RotateCcw
                className="w-3.5 h-3.5 text-[#1D6FE2] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
              <span className="hidden lg:inline">Reset Demo</span>
            </motion.button>
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Responsive Floating Bottom Tab Dock for Mobile & Tablet (< md)
 */
export function MobileFloatingTabs({ activeTab, onSelectTab }: NavbarProps) {
  return (
    <div className="md:hidden fixed bottom-3 inset-x-3 z-40 pointer-events-none flex justify-center">
      <nav
        aria-label="Mobile floating navigation"
        className="pointer-events-auto w-full max-w-lg bg-white/92 dark:bg-[#101C30]/92 backdrop-blur-lg border border-[#B8D7FA] dark:border-[#253F69] rounded-2xl shadow-[0_12px_34px_rgba(29,111,226,0.2)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.6)] p-1.5 grid grid-cols-5 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer min-h-[46px] ${
                isActive
                  ? 'text-white'
                  : 'text-[#476282] dark:text-[#93B0D4]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-floating-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-[#1D6FE2] dark:bg-[#2563EB] shadow-[0_4px_12px_rgba(29,111,226,0.34)]"
                />
              )}
              <Icon className="w-4 h-4 relative z-10 shrink-0" aria-hidden="true" />
              <span className="relative z-10 whitespace-nowrap">{item.shortLabel}</span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
}
