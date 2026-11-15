import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, Shield, User, Sparkles, FileUp, Search } from 'lucide-react';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { ProgressBar } from '../ui/ProgressBar';

interface TopNavbarProps {
  onMobileMenuToggle: () => void;
  onUploadClick: () => void;
  onProfileClick: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  onMobileMenuToggle,
  onUploadClick,
  onProfileClick,
}) => {
  const { profile, levelInfo } = useSyllaborn();
  const navigate = useNavigate();
  const [navSearch, setNavSearch] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/quests?search=${encodeURIComponent(navSearch.trim())}`);
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'Home' },
    { to: '/quests', label: 'My Quests' },
    { to: '/courses', label: 'Course Realms' },
    { to: '/bosses', label: 'Boss Fights' },
    { to: '/rewards', label: 'Rewards' },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#100A08]/90 backdrop-blur-xl border-b border-[#F5EBE0]/15 px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu Toggle & Brand Crest */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          className="lg:hidden p-2 text-[#F5EBE0] fx-liquid-glass-pill rounded-2xl hover:fx-outer-glow transition-all active:translate-y-0.5"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2.5">
          <img
            src="/syllaborn-logo.png"
            alt="Syllaborn Logo"
            className="w-8 h-8 object-contain drop-shadow-[0_0_12px_rgba(255,70,85,0.6)]"
          />
          <div>
            <span className="font-gaming font-extrabold text-sm tracking-wider text-[#F5EBE0] block leading-none">
              SYLLABORN
            </span>
            <span className="text-[10px] font-tech text-[#FF4655] font-bold tracking-wider uppercase block">
              {profile?.universityName || 'Academic Realm'}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Console Navigation Links (like reference top bar) */}
      <nav className="hidden xl:flex items-center gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `px-3.5 py-1.5 rounded-full text-xs font-tech font-bold uppercase tracking-wider transition-all ${
                isActive
                  ? 'bg-[#FACC15] text-[#0A0605] shadow-[0_0_16px_rgba(250,204,21,0.5)]'
                  : 'text-[#D7C8B8] hover:text-[#F5EBE0] hover:bg-white/5'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Right: Quick Search, Player Level & Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Pill Search Input matching Skinwalker reference */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <div className="gaming-search-pill flex items-center px-3 py-1.5 gap-2 w-48 lg:w-56">
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search quest, boss..."
              className="bg-transparent border-none text-[11px] font-tech text-[#F5EBE0] placeholder:text-[#A8988A] focus:outline-none w-full"
            />
            <button type="submit" aria-label="Search" className="text-[#FACC15] hover:scale-110 transition-transform">
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* Level & XP Gauge */}
        <div className="flex items-center gap-2 bg-[#17100D]/80 border border-[#F5EBE0]/15 py-1 px-2.5 sm:px-3 rounded-full">
          <div className="w-6 h-6 rounded-full bg-[#FACC15] text-black font-tech font-black flex items-center justify-center text-[11px] shadow-[0_0_10px_rgba(250,204,21,0.6)]">
            {levelInfo.level}
          </div>
          <div className="w-20 sm:w-28 hidden xs:block">
            <div className="flex justify-between items-center text-[9px] font-tech text-[#F5EBE0] font-semibold mb-0.5">
              <span className="text-[#FACC15] truncate max-w-[60px]">
                {levelInfo.levelTitle}
              </span>
              <span className="text-[#D7C8B8]">
                {levelInfo.xpInCurrentLevel}/{levelInfo.xpRequiredForNextLevel} XP
              </span>
            </div>
            <ProgressBar
              value={levelInfo.xpInCurrentLevel}
              max={levelInfo.xpRequiredForNextLevel}
              size="sm"
              variant="xp"
            />
          </div>
        </div>

        {/* Upload Shortcut */}
        <button
          type="button"
          onClick={onUploadClick}
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#F5EBE0]/20 bg-white/5 hover:border-[#FACC15] hover:text-[#FACC15] text-[#F5EBE0] text-xs font-tech font-bold uppercase transition-all"
        >
          <FileUp className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Upload PDF</span>
        </button>

        {/* Profile Button */}
        <button
          type="button"
          onClick={onProfileClick}
          className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-full border border-white/15 bg-white/5 hover:border-[#FACC15] transition-all text-xs"
          title="Open Player Profile & Settings"
        >
          <div className="w-6 h-6 rounded-full bg-[#201510] border border-[#FACC15]/60 flex items-center justify-center text-[#FACC15]">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="hidden sm:inline font-tech font-bold text-[#F5EBE0] truncate max-w-[90px]">
            {profile?.displayName || 'Adventurer'}
          </span>
        </button>

        {/* Settings Icon */}
        <button
          type="button"
          onClick={onProfileClick}
          className="p-1.5 rounded-full border border-white/10 bg-white/5 text-[#D7C8B8] hover:text-[#FACC15] hover:border-[#FACC15]/50 transition-all"
          title="Settings & Data Sanctuary"
        >
          <Shield className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

