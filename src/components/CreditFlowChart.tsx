import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  formatSlotDateTime,
  type BalanceHistoryPoint,
} from '../engine/skillSwapEngine';

interface CreditFlowChartProps {
  points: BalanceHistoryPoint[];
  earned: number;
  refunded: number;
  spent: number;
  memberKey: string;
}

export function CreditFlowChart({
  points,
  earned,
  refunded,
  spent,
  memberKey,
}: CreditFlowChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    const width = 640;
    const height = 180;
    const padLeft = 36;
    const padRight = 20;
    const padTop = 18;
    const padBottom = 28;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const balances = points.map((p) => p.balance);
    const rawMin = Math.min(0, ...balances);
    const rawMax = Math.max(12, ...balances);
    const span = Math.max(4, rawMax - rawMin);
    const yMin = rawMin;
    const yMax = rawMin + Math.ceil(span / 2) * 2;

    const coords = points.map((pt, i) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (i / (points.length - 1)) * plotW;
      const y = padTop + plotH - ((pt.balance - yMin) / (yMax - yMin)) * plotH;
      return { ...pt, x, y };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const baselineY = padTop + plotH;
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
        : '';

    const yTicks = [yMin, Math.round((yMin + yMax) / 2), yMax];

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      plotW,
      plotH,
      baselineY,
      yMin,
      yMax,
      yTicks,
      coords,
      linePath,
      areaPath,
    };
  }, [points]);

  const activePoint =
    hoveredIdx !== null && chart.coords[hoveredIdx]
      ? chart.coords[hoveredIdx]
      : chart.coords[chart.coords.length - 1];

  const totalFlow = Math.max(1, earned + refunded + spent);
  const earnedPct = ((earned + refunded) / totalFlow) * 100;
  const spentPct = (spent / totalFlow) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Balance Over Time SVG Chart */}
      <div className="lg:col-span-8 bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 space-y-3 shadow-[0_4px_18px_rgba(29,111,226,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F2544] dark:text-[#EDF5FF]">
              Credit Flow Over Time
            </h2>
            <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
              Traces balance from 10 cr start through every ledger event
            </p>
          </div>

          {activePoint && (
            <div className="text-left sm:text-right font-mono text-xs tabular-nums">
              <p className="font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                {activePoint.type === 'Start'
                  ? 'Start · 10 cr'
                  : `${activePoint.type} (${activePoint.delta > 0 ? `+${activePoint.delta}` : activePoint.delta} cr) → ${activePoint.balance} cr`}
              </p>
              <p className="text-[11px] text-[#476282] dark:text-[#93B0D4]">
                {activePoint.bookingId ? `${activePoint.bookingId} · ` : ''}
                {formatSlotDateTime(activePoint.timestamp)}
              </p>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            role="img"
            aria-label="Credit balance progression chart"
            className="w-full h-auto min-w-[300px]"
          >
            <defs>
              <linearGradient id="creditFlowFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {chart.yTicks.map((tick) => {
              const y =
                chart.padTop +
                chart.plotH -
                ((tick - chart.yMin) / (chart.yMax - chart.yMin)) * chart.plotH;
              return (
                <g key={tick}>
                  <line
                    x1={chart.padLeft}
                    y1={y}
                    x2={chart.width - chart.padRight}
                    y2={y}
                    stroke="currentColor"
                    className="text-[#DCEBFC] dark:text-[#1E3252]"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chart.padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[#6D87A6] dark:fill-[#93B0D4] text-[10px] font-mono tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {chart.areaPath && (
              <motion.path
                key={`area-${memberKey}-${points.length}`}
                d={chart.areaPath}
                fill="url(#creditFlowFill)"
                className="text-[#1D6FE2] dark:text-[#38BDF8]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35 }}
              />
            )}

            {chart.coords.length > 1 && (
              <motion.path
                key={`line-${memberKey}-${points.length}`}
                d={chart.linePath}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-[#1D6FE2] dark:text-[#38BDF8]"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              />
            )}

            {chart.coords.map((pt, i) => {
              const isHighlighted =
                hoveredIdx === i || (hoveredIdx === null && i === chart.coords.length - 1);
              return (
                <g
                  key={pt.id}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHighlighted ? 5.2 : 3.6}
                    className={
                      pt.type === 'Booking'
                        ? 'fill-[#DC2626] dark:fill-[#F87171]'
                        : pt.type === 'Refund'
                          ? 'fill-[#B45309] dark:fill-[#FBBF24]'
                          : 'fill-[#1D6FE2] dark:fill-[#38BDF8]'
                    }
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  {(i === 0 || i === chart.coords.length - 1 || chart.coords.length <= 6) && (
                    <text
                      x={pt.x}
                      y={chart.height - 6}
                      textAnchor="middle"
                      className="fill-[#6D87A6] dark:fill-[#93B0D4] text-[10px] font-mono tabular-nums"
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Compact Earned vs Spent Visual Bar */}
      <div className="lg:col-span-4 bg-white/95 dark:bg-[#101C30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_4px_18px_rgba(29,111,226,0.06)]">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F2544] dark:text-[#EDF5FF]">
            Earned vs. Spent
          </h2>
          <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
            Inflows (earnings &amp; refunds) against session bookings
          </p>
        </div>

        <div className="space-y-4">
          <div className="h-3 w-full rounded-full bg-[#E8F3FF] dark:bg-[#172844] overflow-hidden flex">
            {earned + refunded + spent === 0 ? (
              <div className="w-full h-full bg-[#CFE2FA] dark:bg-[#243B61]" />
            ) : (
              <>
                <div
                  style={{ width: `${earnedPct}%` }}
                  className="h-full bg-[#1D6FE2] dark:bg-[#38BDF8] transition-[width] duration-300"
                  title={`Inflows: +${earned + refunded} cr`}
                />
                <div
                  style={{ width: `${spentPct}%` }}
                  className="h-full bg-[#DC2626] dark:bg-[#EF4444] transition-[width] duration-300"
                  title={`Spent: -${spent} cr`}
                />
              </>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#476282] dark:text-[#93B0D4]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1D6FE2] dark:bg-[#38BDF8]" />
                Mentor Earnings
              </span>
              <span className="font-mono font-semibold text-[#0F766E] dark:text-[#34D399] tabular-nums">
                +{earned} cr
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#476282] dark:text-[#93B0D4]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309] dark:bg-[#FBBF24]" />
                Cancellation Refunds
              </span>
              <span className="font-mono font-semibold text-[#B45309] dark:text-[#FCD34D] tabular-nums">
                +{refunded} cr
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#476282] dark:text-[#93B0D4]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] dark:bg-[#EF4444]" />
                Bookings Spent
              </span>
              <span className="font-mono font-semibold text-[#DC2626] dark:text-[#FCA5A5] tabular-nums">
                -{spent} cr
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E1EEFF] dark:border-[#1E3252] flex items-center justify-between text-xs">
          <span className="text-[#476282] dark:text-[#93B0D4]">Net Ledger Flow</span>
          <span className="font-mono font-semibold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
            {earned + refunded - spent >= 0 ? '+' : ''}
            {earned + refunded - spent} cr
          </span>
        </div>
      </div>
    </div>
  );
}
