import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Sparkles,
  FileUp,
  Swords,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSyllaborn } from '../../hooks/useSyllaborn';

interface SidebarProps {
  onUploadClick: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onUploadClick,
  isMobileOpen = false,
  onMobileClose,
}) => {
  const { courses, milestones } = useSyllaborn();
  const pendingQuestsCount = milestones.filter((m) => m.status === 'pending').length;
  // High-stakes boss count
  const bossCount = milestones.filter(
    (m) =>
      m.status === 'pending' &&
      (m.difficultyCategory === 'boss_fight' ||
        m.difficultyCategory === 'final_raid' ||
        (m.weightPercent && m.weightPercent >= 20))
  ).length;

  const navLinks = [
    {
      to: '/dashboard',
      label: 'Home',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      to: '/quests',
      label: 'My Quests',
      icon: Swords,
      badge: pendingQuestsCount > 0 ? pendingQuestsCount : null,
    },
    {
      to: '/courses',
      label: 'My Courses',
      icon: BookOpen,
      badge: courses.length > 0 ? courses.length : null,
    },
    {
      to: '/bosses',
      label: 'Boss Fights',
      icon: ShieldAlert,
      badge: bossCount > 0 ? bossCount : null,
    },
    {
      to: '/rewards',
      label: 'Rewards',
      icon: Sparkles,
      badge: null,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-40 w-64 bg-[#0D0806] border-r border-[#F5EBE0]/10 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-white/10 bg-[#140D09]">
          <img
            src="/syllaborn-logo.png"
            alt="Syllaborn Logo"
            className="w-8 h-8 object-contain drop-shadow-[0_0_12px_rgba(255,70,85,0.6)]"
          />
          <div>
            <span className="font-gaming font-extrabold text-base tracking-wider text-[#F5EBE0]">
              SYLLABORN
            </span>
            <p className="text-[10px] text-[#FF4655] font-tech font-bold tracking-wider uppercase">
              The Semesterverse
            </p>
          </div>
        </div>

        {/* Quick Action Button */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              onUploadClick();
              if (onMobileClose) onMobileClose();
            }}
            className="w-full btn-gaming-primary text-xs py-2.5 px-3 flex items-center justify-center gap-2"
          >
            <FileUp className="w-4 h-4 text-black" />
            <span>Upload Syllabus PDF</span>
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-2 space-y-1.5 overflow-y-auto">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onMobileClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-tech font-bold uppercase tracking-wider transition-all duration-200 select-none',
                  isActive
                    ? 'bg-[#FACC15] text-[#0A0605] shadow-[0_0_16px_rgba(250,204,21,0.5)]'
                    : 'text-[#D7C8B8] hover:text-[#F5EBE0] hover:bg-white/5'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <item.icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-black' : 'text-[#D7C8B8]')} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== null && (
                    <span
                      className={cn(
                        'text-[10px] font-tech font-bold px-2 py-0.5 rounded-full border',
                        isActive
                          ? 'bg-black text-[#FACC15] border-black'
                          : 'bg-[#17100D] text-[#FACC15] border-[#FACC15]/40'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Semester Quest Summary Box in Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0B0705]">
          <div className="p-3.5 rounded-xl bg-[#140D09] border border-white/10">
            <div className="flex items-center justify-between text-xs mb-1 font-tech">
              <span className="text-[#F5EBE0] font-gaming text-xs font-bold uppercase">Pending Quests</span>
              <span className="font-tech text-[#FACC15] font-black">{pendingQuestsCount}</span>
            </div>
            <p className="text-[11px] text-[#D7C8B8] font-tech leading-tight">
              {pendingQuestsCount === 0
                ? 'All quests cleared! Peace in the realm.'
                : `${pendingQuestsCount} quests awaiting conquest.`}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

