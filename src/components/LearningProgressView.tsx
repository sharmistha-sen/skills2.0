import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PlayCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Sprout,
  Clock,
  Plus,
  ArrowRight,
  Sparkles,
  BookOpenCheck,
  Target,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  SKILL_CATEGORIES,
  getMemberLearningSummary,
  type LearningProgressPoint,
  type SkillCategory,
} from '../engine/skillSwapEngine';
import { AnimatedNumber } from './AnimatedNumber';
import type { NavTab } from './Navbar';

interface LearningProgressViewProps {
  onNavigateTab: (tab: NavTab) => void;
}

type WatchFilter = 'All' | 'Completed' | 'In Progress';

function formatWatchDuration(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatShortDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatRelativeWatched(epochMs: number, now: number): string {
  const diffHrs = Math.max(1, Math.round((now - epochMs) / (60 * 60 * 1000)));
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.round(diffHrs / 24);
  return `${diffDays}d ago`;
}

function LearningProgressGraph({
  points,
  memberKey,
  trendDelta,
}: {
  points: LearningProgressPoint[];
  memberKey: string;
  trendDelta: number;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activePoint =
    points.find((p) => p.id === selectedId) ?? points[points.length - 1] ?? null;

  const width = 620;
  const height = 220;
  const padLeft = 40;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, i) => {
    const x =
      points.length <= 1 ? padLeft + plotW / 2 : padLeft + (i / (points.length - 1)) * plotW;
    const y = padTop + plotH - (pt.accuracyPercent / 100) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const benchmarkY = padTop + plotH - 0.8 * plotH;

  return (
    <div className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl p-5 sm:p-6 shadow-[0_10px_28px_rgba(7,22,52,0.18)] flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#FDF2F8] dark:bg-[#500724]/75 border border-[#F9A8D4] dark:border-[#BE185D] px-3 py-1 rounded-xl shadow-[0_3px_10px_rgba(244,114,182,0.18)]">
            <TrendingUp
              className="w-4 h-4 text-[#EC4899] dark:text-[#F9A8D4]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-bold text-[#DB2777] dark:text-[#FBCFE8]">
              Learning Progress Graph
            </h2>
          </div>
          <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
            Accuracy trajectory across practice checks · Tap any node to inspect Right vs. Wrong Qs
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 font-mono text-xs font-semibold px-2.5 py-1 rounded-full border tabular-nums ${
            trendDelta >= 0
              ? 'bg-[#E6F4FF] dark:bg-[#172B49] text-[#155BC0] dark:text-[#93C5FD] border-[#B8D7FA] dark:border-[#2B4B7D]'
              : 'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#991B1B]'
          }`}
        >
          {trendDelta >= 0 ? `+${trendDelta}%` : `${trendDelta}%`} growth
        </span>
      </div>

      {coords.length === 0 ? (
        <div className="py-12 text-center text-xs text-[#476282] dark:text-[#93B0D4]">
          Log your first practice check to plot your learning curve.
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto no-scrollbar">
            <svg
              key={`${memberKey}-${points.length}`}
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto min-w-[340px]"
              role="img"
              aria-label="Learning progress accuracy graph over practice sessions"
            >
              <defs>
                <linearGradient id="learningProgressFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D6FE2" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Y-Axis Gridlines */}
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padTop + plotH - (tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="currentColor"
                      className="text-[#DCEBFC] dark:text-[#1D3254]"
                      strokeDasharray={tick === 0 ? undefined : '3 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[#6482A6] dark:fill-[#7D9BC0] text-[10px] font-mono tabular-nums"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* 80% Mastery Target Line */}
              <line
                x1={padLeft}
                y1={benchmarkY}
                x2={width - padRight}
                y2={benchmarkY}
                stroke="#10B981"
                strokeDasharray="5 4"
                strokeWidth="1.25"
                opacity="0.7"
              />
              <text
                x={width - padRight}
                y={benchmarkY - 5}
                textAnchor="end"
                className="fill-[#059669] dark:fill-[#34D399] text-[9.5px] font-mono font-semibold"
              >
                80% Mastery Target
              </text>

              {/* Animated Area */}
              <motion.path
                d={areaPath}
                fill="url(#learningProgressFill)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
              />

              {/* Animated Line */}
              <motion.path
                d={linePath}
                fill="none"
                stroke="#1D6FE2"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              />

              {/* Interactive Session Nodes */}
              {coords.map((pt, idx) => {
                const isSelected = activePoint?.id === pt.id;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(pt.id)}
                    onMouseEnter={() => setSelectedId(pt.id)}
                  >
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="11"
                        fill="#1D6FE2"
                        opacity="0.18"
                      />
                    )}
                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4.5}
                      fill={isSelected ? '#1D6FE2' : '#FFFFFF'}
                      stroke="#1D6FE2"
                      strokeWidth="2.5"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.15 + idx * 0.06, duration: 0.2 }}
                    />
                    <text
                      x={pt.x}
                      y={height - 10}
                      textAnchor="middle"
                      className={`text-[10px] font-mono tabular-nums ${
                        isSelected
                          ? 'fill-[#155BC0] dark:fill-[#93C5FD] font-bold'
                          : 'fill-[#6482A6] dark:fill-[#7D9BC0]'
                      }`}
                    >
                      {formatShortDate(pt.date)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Active Session Detail Strip */}
          {activePoint && (
            <div className="mt-4 pt-3.5 border-t border-[#E1EEFF] dark:border-[#1E3252] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold text-[#155BC0] dark:text-[#93C5FD] mr-2">
                  {formatShortDate(activePoint.date)}
                </span>
                <span className="font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                  {activePoint.topic}
                </span>
                <span className="text-[#6482A6] dark:text-[#86A6CA] ml-2">
                  · {activePoint.category}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-[#E6F4FF] dark:bg-[#172B49] text-[#155BC0] dark:text-[#93C5FD] font-semibold">
                  {activePoint.correctCount} Right
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] dark:bg-[#450A0A]/80 text-[#DC2626] dark:text-[#FCA5A5] font-semibold">
                  {activePoint.wrongCount} Wrong
                </span>
                <span className="font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                  {activePoint.accuracyPercent}%
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function LearningProgressView({ onNavigateTab }: LearningProgressViewProps) {
  const { state, now, activeMember, recordQuizAttempt, markWatchCompleted } = useSkillSwap();
  const [watchFilter, setWatchFilter] = useState<WatchFilter>('All');
  const [showQuizForm, setShowQuizForm] = useState(false);

  // Interactive practice quiz form state
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Engineering');
  const [correctInput, setCorrectInput] = useState('8');
  const [wrongInput, setWrongInput] = useState('2');
  const [weakArea, setWeakArea] = useState('');

  const summary = useMemo(
    () => getMemberLearningSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const filteredWatches = useMemo(() => {
    if (watchFilter === 'All') return summary.watchHistory;
    return summary.watchHistory.filter((w) => w.status === watchFilter);
  }, [summary.watchHistory, watchFilter]);

  const handleQuizSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = recordQuizAttempt({
      topic,
      category,
      correctCount: Number.parseInt(correctInput, 10),
      wrongCount: Number.parseInt(wrongInput, 10),
      weakArea,
    });
    if (res.ok) {
      setTopic('');
      setWeakArea('');
      setCorrectInput('8');
      setWrongInput('2');
      setShowQuizForm(false);
    }
  };

  // Donut gauge geometry for Right vs. Wrong Questions
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const rightStroke = (summary.accuracyPercent / 100) * circumference;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Frosted Glass Hero Header */}
      <section className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl p-5 sm:p-7 shadow-[0_10px_28px_rgba(7,22,52,0.18)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5 bg-[#EBF4FF] dark:bg-[#162A4A] border border-[#BEDBFF] dark:border-[#2B4B7D] rounded-full pl-1.5 pr-3.5 py-1">
              <img
                src="/assets/aistudio/bg_acc_098d52e1.png"
                alt={activeMember.name}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-white dark:ring-[#3B649E]"
              />
              <span className="text-xs font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                {activeMember.name}
              </span>
              <span className="text-xs text-[#476282] dark:text-[#93B0D4]">
                · {activeMember.department}
              </span>
            </div>
            <h1 className="font-display inline-block text-2xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-[#FDF2F8] via-[#FCE7F3] to-[#FBCFE8] dark:from-[#500724]/85 dark:via-[#831843]/75 dark:to-[#500724]/85 border border-[#F9A8D4] dark:border-[#DB2777] text-[#DB2777] dark:text-[#FBCFE8] px-4 py-1.5 rounded-2xl shadow-[0_4px_16px_rgba(244,114,182,0.22)] mt-3 text-balance">
              Watch History &amp; Learning Progress
            </h1>
            <p className="text-sm sm:text-[15px] text-[#476282] dark:text-[#93B0D4] mt-2 leading-relaxed">
              Track recorded session replays, monitor accuracy growth over time, review how many
              questions went right or wrong, and focus on green-highlighted improvement scopes.
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowQuizForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-xl shadow-[0_6px_16px_rgba(29,111,226,0.3)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {showQuizForm ? 'Close Practice Logger' : 'Log Practice Check'}
          </motion.button>
        </div>

        {/* 4 Responsive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-5 border-t border-[#E1EEFF] dark:border-[#1E3252]">
          <div className="bg-[#F2F8FF] dark:bg-[#0D1A30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-xl p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1D6FE2] dark:text-[#60A5FA]" />
              Questions Right
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#155BC0] dark:text-[#60A5FA] mt-1 tabular-nums">
              <AnimatedNumber value={summary.totalCorrect} />
            </p>
            <p className="text-[11px] text-[#6482A6] dark:text-[#7D9BC0] mt-0.5 tabular-nums">
              of {summary.totalQuestions} attempted Qs
            </p>
          </div>

          <div className="bg-[#FFF5F5] dark:bg-[#2A1019]/70 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
              <XCircle className="w-3.5 h-3.5 text-[#DC2626] dark:text-[#F87171]" />
              Questions Wrong
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#DC2626] dark:text-[#F87171] mt-1 tabular-nums">
              <AnimatedNumber value={summary.totalWrong} />
            </p>
            <p className="text-[11px] text-[#B91C1C]/80 dark:text-[#FCA5A5]/80 mt-0.5 tabular-nums">
              {100 - summary.accuracyPercent}% miss rate
            </p>
          </div>

          <div className="bg-[#F2F8FF] dark:bg-[#0D1A30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-xl p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              <Target className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              Overall Accuracy
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-1 tabular-nums">
              <AnimatedNumber value={summary.accuracyPercent} />%
            </p>
            <p className="text-[11px] text-[#6482A6] dark:text-[#7D9BC0] mt-0.5 tabular-nums">
              Across {summary.quizAttempts.length} practice checks
            </p>
          </div>

          <div className="bg-[#F2F8FF] dark:bg-[#0D1A30] border border-[#CFE2FA] dark:border-[#1E3252] rounded-xl p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#476282] dark:text-[#93B0D4]">
              <Clock className="w-3.5 h-3.5 text-[#1D6FE2] dark:text-[#60A5FA]" />
              Total Watch Time
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-1 tabular-nums">
              {formatWatchDuration(summary.totalWatchedMinutes)}
            </p>
            <p className="text-[11px] text-[#6482A6] dark:text-[#7D9BC0] mt-0.5 tabular-nums">
              {summary.completedWatches} finished · {summary.inProgressWatches} in progress
            </p>
          </div>
        </div>

        {/* Collapsible Quick Practice Check Logger */}
        <AnimatePresence initial={false}>
          {showQuizForm && (
            <motion.form
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 20 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleQuizSubmit}
              className="overflow-hidden border-t border-[#E1EEFF] dark:border-[#1E3252] pt-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#476282] dark:text-[#93B0D4] mb-1">
                    Topic / Quiz Title
                  </label>
                  <input
                    type="text"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. React Hooks & State Updates"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F4F9FF] dark:bg-[#0D1A30] border border-[#C6DFFA] dark:border-[#24406E] rounded-xl text-[#0F2544] dark:text-[#EDF5FF] focus:outline-none focus:border-[#1D6FE2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#476282] dark:text-[#93B0D4] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SkillCategory)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F4F9FF] dark:bg-[#0D1A30] border border-[#C6DFFA] dark:border-[#24406E] rounded-xl text-[#0F2544] dark:text-[#EDF5FF] focus:outline-none focus:border-[#1D6FE2]"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#155BC0] dark:text-[#93C5FD] mb-1">
                      Q Right
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={correctInput}
                      onChange={(e) => setCorrectInput(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs sm:text-sm font-mono bg-[#F4F9FF] dark:bg-[#0D1A30] border border-[#C6DFFA] dark:border-[#24406E] rounded-xl text-[#0F2544] dark:text-[#EDF5FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#DC2626] dark:text-[#FCA5A5] mb-1">
                      Q Wrong
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={wrongInput}
                      onChange={(e) => setWrongInput(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs sm:text-sm font-mono bg-[#FFF5F5] dark:bg-[#2A1019]/70 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl text-[#0F2544] dark:text-[#EDF5FF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#059669] dark:text-[#34D399] mb-1">
                    Missed Concept (optional)
                  </label>
                  <input
                    type="text"
                    value={weakArea}
                    onChange={(e) => setWeakArea(e.target.value)}
                    placeholder="e.g. Effect cleanup"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#ECFDF5] dark:bg-[#06291D] border border-[#6EE7B7] dark:border-[#059669] rounded-xl text-[#064E3B] dark:text-[#D1FAE5] placeholder:text-[#059669]/60"
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D6FE2] hover:bg-[#155BC0] rounded-xl transition-colors cursor-pointer"
                >
                  Save to Learning Graph
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>

      {/* Learning Progress Graph + Right vs. Wrong Donut Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          <LearningProgressGraph
            points={summary.progressPoints}
            memberKey={activeMember.id}
            trendDelta={summary.trendDeltaPercent}
          />
        </div>

        {/* Right vs. Wrong Questions Breakdown Card */}
        <div className="lg:col-span-4 bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl p-5 sm:p-6 shadow-[0_10px_28px_rgba(7,22,52,0.18)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookOpenCheck
                className="w-4 h-4 text-[#1D6FE2] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                Right vs. Wrong Qs
              </h2>
            </div>
            <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
              Cumulative question accuracy breakdown
            </p>
          </div>

          {/* Animated SVG Donut */}
          <div className="my-5 flex items-center justify-center">
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#FCA5A5"
                  className="dark:stroke-[#991B1B]"
                  strokeWidth="12"
                />
                <motion.circle
                  key={`${activeMember.id}-${summary.totalCorrect}-${summary.totalWrong}`}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#1D6FE2"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: circumference - rightStroke }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-bold text-[#0F2544] dark:text-[#EDF5FF] tabular-nums">
                  {summary.accuracyPercent}%
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#476282] dark:text-[#93B0D4]">
                  Accuracy
                </span>
              </div>
            </div>
          </div>

          {/* Stacked Split Comparison Bar */}
          <div className="space-y-3">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#FEE2E2] dark:bg-[#450A0A]">
              <motion.div
                className="h-full bg-gradient-to-r from-[#1D6FE2] to-[#38BDF8]"
                initial={{ width: 0 }}
                animate={{ width: `${summary.accuracyPercent}%` }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl p-2.5 bg-[#EDF6FF] dark:bg-[#162947] border border-[#C6DFFA] dark:border-[#24406E]">
                <p className="text-[11px] font-medium text-[#476282] dark:text-[#93B0D4]">
                  Went Right
                </p>
                <p className="font-mono text-base font-bold text-[#155BC0] dark:text-[#60A5FA] tabular-nums">
                  {summary.totalCorrect} Qs
                </p>
              </div>
              <div className="rounded-xl p-2.5 bg-[#FFF5F5] dark:bg-[#2A1019]/80 border border-[#FECACA] dark:border-[#7F1D1D]">
                <p className="text-[11px] font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                  Went Wrong
                </p>
                <p className="font-mono text-base font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums">
                  {summary.totalWrong} Qs
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCOPE OF IMPROVEMENT — EXPLICITLY IN DISTINCTIVE GREEN */}
      <section aria-label="Scope of improvement" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECFDF5]/95 dark:bg-[#052E1C]/92 backdrop-blur-md border-2 border-[#34D399] dark:border-[#10B981] rounded-2xl px-4 sm:px-6 py-4 shadow-[0_10px_28px_rgba(5,150,105,0.22)]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#10B981] text-white shadow-[0_4px_12px_rgba(16,185,129,0.4)] shrink-0">
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-[#064E3B] dark:text-[#D1FAE5]">
                Scope of Improvement
              </h2>
              <p className="text-xs text-[#047857] dark:text-[#6EE7B7]">
                Highlighted in green · Targeted growth areas calculated from missed questions
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#D1FAE5] dark:bg-[#065F46] text-[#065F46] dark:text-[#A7F3D0] border border-[#6EE7B7] dark:border-[#10B981] tabular-nums">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            +{Math.max(0, 100 - summary.accuracyPercent)}% overall growth scope
          </span>
        </div>

        {summary.improvementAreas.length === 0 ? (
          <div className="bg-[#ECFDF5]/95 dark:bg-[#052E1C]/92 backdrop-blur-md border-2 border-[#34D399] dark:border-[#10B981] rounded-2xl p-6 text-center">
            <p className="font-display text-base font-bold text-[#064E3B] dark:text-[#D1FAE5]">
              100% Accuracy Achieved!
            </p>
            <p className="text-xs text-[#047857] dark:text-[#6EE7B7] mt-1">
              No missed questions yet — log a tougher practice quiz or explore an Advanced mentor
              session.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {summary.improvementAreas.map((area, idx) => (
              <motion.article
                key={area.category}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.24 }}
                whileHover={{ y: -4 }}
                className="bg-[#ECFDF5]/95 dark:bg-[#062E1F]/92 backdrop-blur-md border-2 border-[#34D399] dark:border-[#10B981] rounded-2xl p-5 flex flex-col justify-between shadow-[0_10px_26px_rgba(5,150,105,0.2)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                        Priority #{idx + 1} · {area.category}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#064E3B] dark:text-[#ECFDF5] mt-0.5">
                        +{area.scopeGainPercent}% Scope to Gain
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#10B981] text-white tabular-nums shrink-0 shadow-sm">
                      {area.wrongCount} Wrong
                    </span>
                  </div>

                  {/* Green Mastery & Growth Potential Meter */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-[#065F46] dark:text-[#A7F3D0] font-semibold">
                        Current: {area.accuracyPercent}% ({area.correctCount}✓ / {area.wrongCount}✗)
                      </span>
                      <span className="text-[#047857] dark:text-[#34D399] font-bold">
                        Target: 100%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#A7F3D0] dark:bg-[#064E3B] overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#059669] to-[#10B981]"
                        initial={{ width: 0 }}
                        animate={{ width: `${area.accuracyPercent}%` }}
                        transition={{ duration: 0.55, delay: 0.1 + idx * 0.06 }}
                      />
                    </div>
                  </div>

                  {/* Specific Missed Concepts */}
                  {area.weakTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {area.weakTopics.map((topicItem) => (
                        <span
                          key={topicItem}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#A7F3D0] border border-[#6EE7B7] dark:border-[#059669]"
                        >
                          {topicItem}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-[#047857] dark:text-[#A7F3D0] leading-relaxed">
                    {area.recommendedAction}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigateTab('marketplace')}
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] dark:bg-[#10B981] dark:hover:bg-[#059669] rounded-xl transition-colors cursor-pointer shadow-[0_4px_12px_rgba(5,150,105,0.3)]"
                >
                  Book {area.category} Mentor
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.button>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* WATCHING HISTORY SECTION */}
      <section aria-label="History of watching" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 dark:bg-[#101C30]/88 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl px-4 sm:px-5 py-3.5 shadow-[0_8px_24px_rgba(7,22,52,0.16)]">
          <div className="flex items-center gap-2">
            <PlayCircle
              className="w-4 h-4 text-[#1D6FE2] dark:text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F2544] dark:text-[#EDF5FF]">
                Watching History ({filteredWatches.length})
              </h2>
              <p className="text-xs text-[#476282] dark:text-[#93B0D4]">
                Recorded skill workshops &amp; replay progress for {activeMember.name}
              </p>
            </div>
          </div>

          {/* Floating Segmented Watch Filter Pills */}
          <div
            role="group"
            aria-label="Filter watching history"
            className="inline-flex items-center bg-[#E4F0FF] dark:bg-[#0D182B] p-1 rounded-xl border border-[#CFE2FA] dark:border-[#1E3252] overflow-x-auto no-scrollbar max-w-full"
          >
            {(['All', 'Completed', 'In Progress'] as const).map((status) => {
              const active = watchFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setWatchFilter(status)}
                  aria-pressed={active}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-[#476282] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="watch-filter-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#1D6FE2] dark:bg-[#2563EB] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{status}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredWatches.length === 0 ? (
          <div className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
              No recordings match this filter
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWatches.map((item, idx) => {
              const pct = Math.min(
                100,
                Math.round((item.watchedMinutes / Math.max(1, item.totalMinutes)) * 100)
              );
              const isCompleted = item.status === 'Completed';
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.22 }}
                  whileHover={{ y: -3 }}
                  className="bg-white/92 dark:bg-[#101C30]/90 backdrop-blur-md border border-white/75 dark:border-[#24406E] rounded-2xl p-4 sm:p-5 shadow-[0_8px_24px_rgba(7,22,52,0.16)] flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-semibold text-[#155BC0] dark:text-[#93C5FD] bg-[#E8F3FF] dark:bg-[#172B49] px-2 py-0.5 rounded-md">
                          {item.category}
                        </span>
                        <span className="text-[#6482A6] dark:text-[#86A6CA]">
                          Watched {formatRelativeWatched(item.watchedAt, now)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F2544] dark:text-[#EDF5FF] mt-1.5 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5">
                        Mentor: {item.mentorName}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                        isCompleted
                          ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/70 text-[#059669] dark:text-[#6EE7B7] border-[#A7F3D0] dark:border-[#059669]'
                          : 'bg-[#E6F4FF] dark:bg-[#172B49] text-[#155BC0] dark:text-[#93C5FD] border-[#B8D7FA] dark:border-[#2B4B7D]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-[#476282] dark:text-[#93B0D4]">
                        {item.watchedMinutes} / {item.totalMinutes} min watched
                      </span>
                      <span className="font-semibold text-[#0F2544] dark:text-[#EDF5FF]">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#DCEBFC] dark:bg-[#1A2D4D] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          isCompleted
                            ? 'bg-gradient-to-r from-[#059669] to-[#10B981]'
                            : 'bg-gradient-to-r from-[#1D6FE2] to-[#38BDF8]'
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.45 }}
                      />
                    </div>

                    {!isCompleted && (
                      <div className="pt-1 flex justify-end">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => markWatchCompleted(item.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D6FE2] dark:text-[#60A5FA] hover:text-[#155BC0] dark:hover:text-[#93C5FD] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Finished (100%)
                        </motion.button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
