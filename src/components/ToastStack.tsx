import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';

export function ToastStack() {
  const { toasts, dismissToast } = useSkillSwap();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 right-3 sm:right-4 z-50 flex flex-col gap-2 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'error'
                ? AlertCircle
                : Info;
          const iconColor =
            toast.tone === 'success'
              ? 'text-[#0F766E] dark:text-[#34D399]'
              : toast.tone === 'error'
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : 'text-[#1D6FE2] dark:text-[#60A5FA]';
          const borderColor =
            toast.tone === 'error'
              ? 'border-[#FCA5A5] dark:border-[#991B1B]'
              : 'border-[#B8D7FA] dark:border-[#26416B]';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className={`pointer-events-auto bg-white/95 dark:bg-[#111D31]/95 backdrop-blur-md border ${borderColor} rounded-xl p-3.5 shadow-[0_12px_30px_rgba(29,111,226,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] flex items-start gap-3`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0F2544] dark:text-[#EDF5FF] leading-snug">
                  {toast.title}
                </p>
                {toast.detail && (
                  <p className="text-xs text-[#476282] dark:text-[#93B0D4] mt-0.5 leading-relaxed">
                    {toast.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#6D87A6] dark:text-[#93B0D4] hover:text-[#0F2544] dark:hover:text-[#EDF5FF] p-1 -m-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
