import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Download,
} from 'lucide-react';
import {
  INITIAL_CREDITS,
  exportMemberLedgerCsv,
  formatSlotDateTime,
  getMemberBalanceHistory,
  getMemberLedger,
  type LedgerEntryType,
} from '../engine/skillSwapEngine';
import { useSkillSwap } from '../context/SkillSwapContext';
import { AnimatedNumber } from './AnimatedNumber';
import { CreditFlowChart } from './CreditFlowChart';
import type { NavTab } from './Navbar';

interface WalletViewProps {
  onNavigateTab: (tab: NavTab) => void;
}

export function WalletView({ onNavigateTab }: WalletViewProps) {
  const { state, activeMember, activeBalance, pushToast } = useSkillSwap();
  const [typeFilter, setTypeFilter] = useState<LedgerEntryType | 'All'>('All');

  const allEntries = useMemo(
    () => getMemberLedger(state, activeMember.id),
    [state, activeMember.id]
  );

  const historyPoints = useMemo(
    () => getMemberBalanceHistory(state, activeMember.id),
    [state, activeMember.id]
  );

  const filteredEntries = useMemo(
    () =>
      typeFilter === 'All'
        ? allEntries
        : allEntries.filter((entry) => entry.type === typeFilter),
    [allEntries, typeFilter]
  );

  const summary = useMemo(() => {
    let spent = 0;
    let earned = 0;
    let refunded = 0;
    for (const entry of allEntries) {
      if (entry.type === 'Booking') spent += Math.abs(entry.amount);
      else if (entry.type === 'Earning') earned += entry.amount;
      else if (entry.type === 'Refund') refunded += entry.amount;
    }
    const ledgerSum = allEntries.reduce((acc, e) => acc + e.amount, 0);
    const reconciled = INITIAL_CREDITS + ledgerSum === activeBalance;
    return { spent, earned, refunded, ledgerSum, reconciled };
  }, [allEntries, activeBalance]);

  const handleExportCsv = () => {
    const csv = exportMemberLedgerCsv(state, activeMember.id);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const slug = activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({
      tone: 'success',
      title: 'Ledger exported as CSV',
      detail: `Downloaded skillswap-ledger-${slug}.csv (${allEntries.length} transactions).`,
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Light Blue Hero Header Card */}
      <section className="bg-white/90 dark:bg-[#101C30]/90 backdrop-blur-sm border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 sm:p-7 shadow-[0_6px_24px_rgba(29,111,226,0.07)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
                Time-Credit Ledger · {activeMember.name} · {activeMember.department}
              </p>
              <span
                title="Live verification that starting grant + sum(ledger entries) matches wallet balance"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border border-[#99F6E4] dark:border-[#0D9488] tabular-nums"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Ledger Reconciled {summary.reconciled ? '✓' : '!'} · {INITIAL_CREDITS}{' '}
                {summary.ledgerSum >= 0 ? '+' : '−'} {Math.abs(summary.ledgerSum)} = {activeBalance}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F2544] dark:text-[#EDF5FF] mt-2 text-balance">
              Credit Wallet
            </h1>
            <p className="text-sm sm:text-[15px] text-[#476282] dark:text-[#93B0D4] mt-2 leading-relaxed">
              Your live credit balance is computed directly from your starting grant plus every
              recorded booking, refund, and mentoring earning.
            </p>
          </div>

          <div className="flex flex-wrap items-end justify-between sm:justify-start gap-5 border-t lg:border-t-0 lg:border-l border-[#CFE2FA] dark:border-[#1E3252] pt-4 lg:pt-0 lg:pl-6 shrink-0">
            <div>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">Verified Live Balance</p>
              <p className="font-mono text-3xl font-bold text-[#1D6FE2] dark:text-[#60A5FA] mt-0.5">
                <AnimatedNumber value={activeBalance} suffix=" cr" />
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#155BC0] dark:text-[#93C5FD] bg-[#E8F3FF] dark:bg-[#172844] hover:bg-[#D8EBFF] dark:hover:bg-[#1E3458] border border-[#BEDBFF] dark:border-[#2B4875] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </motion.button>
          </div>
        </div>
      </section>

      {/* Balance Breakdown Strip */}
      <section
        aria-label="Credit summary breakdown"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        {[
          {
            label: 'Starting Grant',
            value: `+${INITIAL_CREDITS} cr`,
            sub: 'Initial member allocation',
            color: 'text-[#0F2544] dark:text-[#EDF5FF]',
          },
          {
            label: 'Mentor Earnings',
            value: `+${summary.earned} cr`,
            sub: 'Completed mentoring sessions',
            color: 'text-[#0F766E] dark:text-[#34D399]',
          },
          {
            label: 'Refunds Received',
            value: `+${summary.refunded} cr`,
            sub: '100% (≥2h) or 50% (<2h)',
            color: 'text-[#B45309] dark:text-[#FCD34D]',
          },
          {
            label: 'Session Bookings',
            value: `-${summary.spent} cr`,
            sub: 'Credits spent on bookings',
            color: 'text-[#DC2626] dark:text-[#FCA5A5]',
          },
        ].map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.04 }}
            className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-4 sm:p-5 shadow-[0_4px_14px_rgba(29,111,226,0.05)]"
          >
            <p className="text-xs text-[#476282] dark:text-[#93B0D4]">{item.label}</p>
            <p className={`font-mono text-xl font-bold mt-1 tabular-nums ${item.color}`}>
              {item.value}
            </p>
            <p className="text-xs text-[#6D87A6] dark:text-[#7E9CC2] mt-1">{item.sub}</p>
          </motion.div>
        ))}
      </section>

      {/* Credit Flow SVG Chart + Earned vs Spent Visual Bar */}
      <section aria-label="Credit flow analytics">
        <CreditFlowChart
          points={historyPoints}
          earned={summary.earned}
          refunded={summary.refunded}
          spent={summary.spent}
          memberKey={activeMember.id}
        />
      </section>

      {/* Chronological Transaction Ledger */}
      <section aria-label="Transaction ledger" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3.5 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF]">
              Transaction Ledger
            </h2>
            <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5 tabular-nums">
              {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'} shown ·
              Newest first
            </p>
          </div>

          {/* Floating Segmented Ledger Tabs */}
          <div
            role="group"
            aria-label="Filter transactions by type"
            className="inline-flex items-center bg-[#E4F0FF] dark:bg-[#0D182B] p-1 rounded-xl border border-[#CFE2FA] dark:border-[#1E3252] overflow-x-auto no-scrollbar max-w-full"
          >
            {(['All', 'Booking', 'Refund', 'Earning'] as const).map((type) => {
              const active = typeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  aria-pressed={active}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wallet-type-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{type}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl py-14 px-6 text-center">
            <h3 className="font-display text-lg font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
              {allEntries.length === 0
                ? 'No transactions recorded yet'
                : `No ${typeFilter.toLowerCase()} entries found`}
            </h3>
            <p className="text-sm text-[#476282] dark:text-[#93B0D4] mt-1.5 max-w-md mx-auto">
              {allEntries.length === 0
                ? `${activeMember.name} holds the full ${INITIAL_CREDITS}-credit starting grant. Book a session or complete a mentoring slot to record ledger activity.`
                : 'Switch the ledger filter back to All to inspect every credit transaction.'}
            </p>
            <div className="mt-5">
              {allEntries.length === 0 ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onNavigateTab('marketplace')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-xl transition-colors cursor-pointer"
                >
                  Browse Marketplace
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTypeFilter('All')}
                  className="px-4 py-2 text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF] bg-white dark:bg-[#172844] hover:bg-[#E8F3FF] border border-[#C6DFFA] dark:border-[#2B4875] rounded-xl transition-colors cursor-pointer"
                >
                  Show All Entries
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl overflow-hidden shadow-[0_4px_18px_rgba(29,111,226,0.06)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#CFE2FA] dark:border-[#1E3252] bg-[#F0F7FF] dark:bg-[#0D1729] text-xs font-semibold text-[#476282] dark:text-[#93B0D4]">
                    <th scope="col" className="py-3 px-4 whitespace-nowrap">
                      Type
                    </th>
                    <th scope="col" className="py-3 px-4 whitespace-nowrap">
                      Date &amp; Time
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Description
                    </th>
                    <th scope="col" className="py-3 px-4 whitespace-nowrap">
                      Booking ID
                    </th>
                    <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1EEFF] dark:divide-[#1E3252] text-sm">
                  {filteredEntries.map((entry) => {
                    const isPositive = entry.amount > 0;
                    const isZero = entry.amount === 0;
                    const TypeIcon =
                      entry.type === 'Booking'
                        ? ArrowUpRight
                        : entry.type === 'Refund'
                          ? RotateCcw
                          : ArrowDownLeft;

                    const badgeStyle =
                      entry.type === 'Booking'
                        ? 'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]'
                        : entry.type === 'Refund'
                          ? 'bg-[#FFFBEB] dark:bg-[#451A03]/65 text-[#B45309] dark:text-[#FCD34D] border-[#FDE68A] dark:border-[#92400E]'
                          : 'bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border-[#99F6E4] dark:border-[#0D9488]';

                    const formattedAmount = isPositive
                      ? `+${entry.amount} cr`
                      : isZero
                        ? `0 cr`
                        : `${entry.amount} cr`;

                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#F5FAFF] dark:hover:bg-[#14233C] transition-colors align-middle"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
                          >
                            <TypeIcon className="w-3 h-3" aria-hidden="true" />
                            {entry.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#476282] dark:text-[#93B0D4] whitespace-nowrap tabular-nums">
                          {formatSlotDateTime(entry.timestamp)}
                        </td>
                        <td className="py-3.5 px-4 text-[#0F2544] dark:text-[#EDF5FF] min-w-[200px]">
                          {entry.description}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#155BC0] dark:text-[#93C5FD] whitespace-nowrap tabular-nums">
                          {entry.bookingId}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums ${
                            isPositive
                              ? 'text-[#0F766E] dark:text-[#34D399]'
                              : isZero
                                ? 'text-[#476282] dark:text-[#93B0D4]'
                                : 'text-[#DC2626] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {formattedAmount}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
