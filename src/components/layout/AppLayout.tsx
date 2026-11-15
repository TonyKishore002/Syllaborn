import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomBar } from './BottomBar';
import { SyllabusUploadModal } from '../syllabus/SyllabusUploadModal';
import { ProfileModal } from '../profile/ProfileModal';
import { ProfessorPanic } from '../companion/ProfessorPanic';
import { RedSnowFall } from '../effects/RedSnowFall';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { triggerLevelUpCelebration } from '../../lib/celebration';

export const AppLayout: React.FC = () => {
  const { profile, levelInfo } = useSyllaborn();
  const location = useLocation();
  const isDashboard = location.pathname === '/dashboard';

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Track level changes to trigger celebratory fanfare
  const previousLevelRef = useRef<number>(levelInfo.level);

  useEffect(() => {
    if (levelInfo.level > previousLevelRef.current) {
      triggerLevelUpCelebration();
    }
    previousLevelRef.current = levelInfo.level;
  }, [levelInfo.level]);

  // First-time onboarding trigger
  const needsOnboarding = profile === null;

  return (
    <div className="min-h-screen w-full bg-[#080506] text-[#F5EBE0] antialiased overflow-x-hidden relative">
      {/* Ambient tactical red fog/fire glow from bottom inspired by Valorant First Strike victory screen */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_bottom,_rgba(255,70,85,0.12)_0%,_rgba(16,8,10,0.5)_50%,_rgba(8,5,6,0.95)_100%)] z-0" />
      <div className="fixed inset-0 pointer-events-none neo-canvas-grid opacity-25 z-0" />

      {/* Atmospheric Red Snow Fall Effect across Home, Quests, Realms, Boss Fights, and Rewards */}
      <RedSnowFall />

      {/* Whole-screen dynamic route view */}
      <div className="relative z-10 w-full min-h-screen flex flex-col">
        <main
          className={`flex-1 w-full ${
            isDashboard
              ? 'p-0 m-0 max-w-none pb-0'
              : 'max-w-[1500px] mx-auto p-3 sm:p-6 lg:p-8 pb-32'
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Tactical Bottom Bar (No Sidebar, No Top Bar) */}
      <BottomBar
        onUploadClick={() => setIsUploadModalOpen(true)}
        onProfileClick={() => setIsProfileModalOpen(true)}
      />

      {/* Floating Professor Panic Companion */}
      <div className="fixed bottom-24 right-4 sm:bottom-24 sm:right-6 z-40">
        <ProfessorPanic />
      </div>

      {/* Syllabus Upload Modal */}
      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      {/* Player Profile & Onboarding Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen || needsOnboarding}
        isOnboarding={needsOnboarding}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
};
