import { MAX_ACTIVE_BOOKINGS } from '../engine/skillSwapEngine';

interface BookingCapacityMeterProps {
  count: number;
  compact?: boolean;
}

export function BookingCapacityMeter({ count, compact = false }: BookingCapacityMeterProps) {
  const clamped = Math.min(MAX_ACTIVE_BOOKINGS, Math.max(0, count));
  const pct = (clamped / MAX_ACTIVE_BOOKINGS) * 100;
  const isAtLimit = clamped >= MAX_ACTIVE_BOOKINGS;

  return (
    <div
      className={`inline-flex items-center gap-2 ${
        compact
          ? 'px-3 py-1.5 rounded-full bg-[#E8F3FF] dark:bg-[#172844] border border-[#BEDBFF] dark:border-[#2B4875]'
          : 'w-full sm:w-56 flex-col items-stretch gap-1.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums whitespace-nowrap">
        <span
          className={
            isAtLimit
              ? 'font-semibold text-[#DC2626] dark:text-[#FCA5A5]'
              : 'font-semibold text-[#0F2544] dark:text-[#EDF5FF]'
          }
        >
          {clamped} / {MAX_ACTIVE_BOOKINGS} Active Bookings
        </span>
        {!compact && (
          <span className="text-[#476282] dark:text-[#93B0D4]">
            {isAtLimit ? 'Cap reached' : `${MAX_ACTIVE_BOOKINGS - clamped} left`}
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={MAX_ACTIVE_BOOKINGS}
        aria-label="Active booking capacity"
        className={`${compact ? 'w-10 h-1.5' : 'w-full h-2'} rounded-full bg-[#CFE2FA] dark:bg-[#1E3252] overflow-hidden`}
      >
        <div
          style={{ width: `${pct}%` }}
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${
            isAtLimit
              ? 'bg-[#DC2626] dark:bg-[#EF4444]'
              : 'bg-[#1D6FE2] dark:bg-[#38BDF8]'
          }`}
        />
      </div>
    </div>
  );
}
