import { Clock, AlertTriangle, PlayCircle } from 'lucide-react';
import {
  CANCELLATION_FULL_REFUND_MS,
  formatExactCountdown,
} from '../engine/skillSwapEngine';

interface CountdownPillProps {
  startTime: number;
  now: number;
}

/**
 * Live 2-Hour Refund & Start Countdown Pill for Booked sessions:
 * - >= 2h before start: Green pill ("Starts in 5h 12m • 100% refund")
 * - < 2h before start: Amber pill ("Starts in 1h 18m • 50% refund")
 * - After start time: Blue pill ("Session Started • Ready to Complete")
 */
export function CountdownPill({ startTime, now }: CountdownPillProps) {
  const diffMs = startTime - now;

  if (diffMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E0F2FE] dark:bg-[#0C4A6E]/70 text-[#0369A1] dark:text-[#7DD3FC] border border-[#7DD3FC] dark:border-[#0284C7] whitespace-nowrap tabular-nums">
        <PlayCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Session Started • Ready to Complete
      </span>
    );
  }

  const countdown = formatExactCountdown(startTime, now);
  if (diffMs < CANCELLATION_FULL_REFUND_MS) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FFFBEB] dark:bg-[#451A03]/65 text-[#B45309] dark:text-[#FCD34D] border border-[#FDE68A] dark:border-[#92400E] whitespace-nowrap tabular-nums">
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Starts in {countdown} • 50% refund
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#0F766E] dark:text-[#6EE7B7] border border-[#99F6E4] dark:border-[#0D9488] whitespace-nowrap tabular-nums">
      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      Starts in {countdown} • 100% refund
    </span>
  );
}
