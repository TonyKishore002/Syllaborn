import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Swords,
  Layers,
  ShieldAlert,
  Trophy,
  FileUp,
  User,
} from 'lucide-react';
import { useSyllaborn } from '../../hooks/useSyllaborn';

interface BottomBarProps {
  onUploadClick: () => void;
  onProfileClick: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  onUploadClick,
  onProfileClick,
}) => {
  const { profile, levelInfo, milestones, courses } = useSyllaborn();
  const location = useLocation();
  const isHome = location.pathname === '/dashboard';

  const pendingQuests = milestones.filter((m) => m.status === 'pending').length;
  const pendingBosses = milestones.filter(
    (m) =>
      m.status === 'pending' &&
      (m.difficultyCategory === 'boss_fight' ||
        m.difficultyCategory === 'final_raid' ||
        (m.weightPercent && m.weightPercent >= 20))
  ).length;

  const navItems = [
    {
      to: '/dashboard',
      label: 'Home',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/quests',
      label: 'Quests',
      icon: Swords,
      badge: pendingQuests > 0 ? pendingQuests : null,
    },
    {
      to: '/courses',
      label: 'Realms',
      icon: Layers,
      badge: courses.length > 0 ? courses.length : null,
    },
    {
      to: '/bosses',
      label: 'Boss Fights',
      icon: ShieldAlert,
      badge: pendingBosses > 0 ? pendingBosses : null,
    },
    {
      to: '/rewards',
      label: 'Rewards',
      icon: Trophy,
      badge: null,
    },
  ];

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 z-50 select-none transition-colors duration-300 ${
        isHome
          ? 'bg-transparent border-none'
          : 'bg-[#070405]/85 backdrop-blur-md border-t border-white/10'
      }`}
    >
      {/* Subtle bottom underglow only on other pages */}
      {!isHome && (
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#FF4655]/50 to-transparent pointer-events-none" />
      )}

      <div
        className={`relative ${
          isHome ? 'w-full px-4 sm:px-8 lg:px-12' : 'max-w-6xl mx-auto px-4 sm:px-8'
        } py-2 flex items-center ${
          isHome ? 'justify-center' : 'justify-between gap-4'
        }`}
      >
        {/* Simple Brand Identification (hidden on home page since it moved to the top-left space) */}
        {!isHome && (
          <div className="hidden md:flex items-center gap-2.5">
            <img
              src="/syllaborn-logo.png"
              alt="Syllaborn Logo"
              className="w-5 h-5 object-contain drop-shadow-[0_0_8px_rgba(255,70,85,0.7)]"
            />
            <div>
              <span className="font-gaming font-extrabold text-xs tracking-wider text-[#F5EBE0] block leading-none">
                SYLLABORN
              </span>
              <span className="text-[10px] font-tech text-[#A89A8E] tracking-wider block">
                LVL {levelInfo.level}
              </span>
            </div>
          </div>
        )}

        {/* Minimal Nav Items (Centered in the bottom on Home page) */}
        <div
          className={`flex items-center ${
            isHome
              ? 'justify-center gap-6 sm:gap-10 md:gap-12'
              : 'justify-around flex-1 md:flex-initial md:gap-8'
          }`}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group relative flex flex-col items-center py-1 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#FF4655]'
                    : 'text-[#A89A8E] hover:text-[#F5EBE0]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative">
                    <item.icon
                      className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                        isActive
                          ? 'text-[#FF4655] drop-shadow-[0_0_8px_rgba(255,70,85,0.8)]'
                          : 'text-[#A89A8E]'
                      }`}
                    />
                    {item.badge !== null && (
                      <span className="absolute -top-1 -right-2.5 min-w-3.5 h-3.5 px-0.5 rounded-full text-[8px] font-tech font-black bg-[#FF4655] text-white flex items-center justify-center leading-none shadow-[0_0_6px_rgba(255,70,85,0.9)]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-tech uppercase tracking-widest mt-1">
                    {item.label}
                  </span>
                  {/* Simple underline indicator instead of a bulky box */}
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-[#FF4655] shadow-[0_0_8px_#FF4655]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Right Actions: Sits in flex row on regular pages, or absolute right on home so it doesn't offset centered nav */}
        {!isHome ? (
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            <button
              type="button"
              onClick={onUploadClick}
              className="flex items-center gap-1.5 text-[#A89A8E] hover:text-[#FF4655] transition-colors py-1 group"
              title="Upload Syllabus PDF"
            >
              <FileUp className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline text-[10px] font-tech uppercase tracking-widest font-bold">
                Upload
              </span>
            </button>

            <button
              type="button"
              onClick={onProfileClick}
              className="flex items-center gap-1.5 text-[#A89A8E] hover:text-[#FF4655] transition-colors py-1 group"
              title="Player Profile"
            >
              <User className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline text-[10px] font-tech uppercase tracking-widest font-bold max-w-[80px] truncate">
                {profile?.displayName || 'Player'}
              </span>
            </button>
          </div>
        ) : (
          <div className="absolute right-4 sm:right-8 lg:right-12 flex items-center">
            <button
              type="button"
              onClick={onProfileClick}
              className="flex items-center gap-1.5 text-[#A89A8E] hover:text-[#FF4655] transition-colors py-1 group cursor-pointer"
              title="Player Profile"
            >
              <User className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="hidden md:inline text-[10px] font-tech uppercase tracking-widest font-bold max-w-[80px] truncate">
                {profile?.displayName || 'Player'}
              </span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};
