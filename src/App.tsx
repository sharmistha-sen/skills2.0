import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SkillSwapProvider, useSkillSwap } from './context/SkillSwapContext';
import { Navbar, MobileFloatingTabs, type NavTab } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { SessionsView } from './components/SessionsView';
import { LearningProgressView } from './components/LearningProgressView';
import { MentorDeskView } from './components/MentorDeskView';
import { ToastStack } from './components/ToastStack';

function SkillSwapShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('marketplace');
  const { activeMember } = useSkillSwap();

  return (
    <div className="relative min-h-screen flex flex-col bg-[#061229] text-[#0F2544] dark:text-[#EDF5FF] transition-colors duration-200 overflow-x-clip">
      {/* Full-Bleed Illuminated Blue Umbrellas Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <img
          src="/assets/aistudio/images_a33f48f8.jpeg"
          alt=""
          className="w-full h-full object-cover object-center animate-bg-drift select-none"
        />
        {/* Balanced Atmospheric Sky Scrim so the glowing umbrellas stay vivid while glass surfaces stay crisp */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#071636]/45 via-[#0B2354]/30 to-[#061430]/55 dark:from-[#040A18]/68 dark:via-[#071633]/55 dark:to-[#040A18]/76 transition-colors duration-300" />
        {/* Subtle Luminous Cobalt Glow Orbs */}
        <div className="animate-float-slow absolute -top-24 -left-20 w-[380px] h-[380px] rounded-full bg-[#38BDF8]/18 dark:bg-[#1D6FE2]/16 blur-3xl" />
        <div className="animate-float-slow-reverse absolute bottom-0 -right-24 w-[360px] h-[360px] rounded-full bg-[#60A5FA]/18 dark:bg-[#38BDF8]/12 blur-3xl" />
      </div>

      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:py-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${activeTab}-${activeMember.id}`}
            initial={{ opacity: 0, y: 12, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.995 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'marketplace' && <MarketplaceView onNavigateTab={setActiveTab} />}
            {activeTab === 'wallet' && <WalletView onNavigateTab={setActiveTab} />}
            {activeTab === 'sessions' && <SessionsView onNavigateTab={setActiveTab} />}
            {activeTab === 'progress' && <LearningProgressView onNavigateTab={setActiveTab} />}
            {activeTab === 'mentor' && <MentorDeskView />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 border-t border-white/30 dark:border-[#24406E] bg-white/85 dark:bg-[#0B162B]/85 backdrop-blur-md pb-20 md:pb-0 transition-colors duration-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#476282] dark:text-[#93B0D4]">
          <span>SkillSwap · Peer Skill Exchange &amp; Time-Credit Platform</span>
          <span className="font-mono tabular-nums text-[#0F2544] dark:text-[#EDF5FF] font-medium">
            Roll No: 2601010030
          </span>
        </div>
      </footer>

      {/* Mobile & Tablet Floating Bottom Dock Tabs */}
      <MobileFloatingTabs activeTab={activeTab} onSelectTab={setActiveTab} />

      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <SkillSwapShell />
    </SkillSwapProvider>
  );
}
