import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  cleanupEarlyHeroHost,
  getOrCreateHeroVideo,
  HERO_POSTER_SRC,
  prewarmHeroVideo,
} from '../lib/hero-video';
import { castRedSpellTransition, preloadHomeAppChunks } from '../lib/spell-transition';
import { soundFX } from '../lib/audio-effects';
import {
  Car,
  Flame,
  Zap,
  Brain,
  Shield,
  FileText,
  BarChart3,
  Sparkles,
  Trophy,
  Compass,
  ArrowRight,
  SlidersHorizontal,
  Dices,
  Maximize2,
  Heart,
  CheckCircle2,
  Swords,
} from 'lucide-react';

interface GameMode {
  name: string;
  tagline: string;
  description: string;
  icon: React.ReactNode;
  ctaText: string;
  route: string;
  backgroundImage: string;
}

const gameModesData: GameMode[] = [
  {
    name: 'Car Game',
    tagline: 'Neon Circuit • 3D Highway Racer & Superpowers',
    description:
      'Race down the neon midnight circuit at full speed. Smash glowing Powerboxes to activate Robot Transform, Flight Mode, Twin Cannons, Hyper Speed, Forcefield Shield, and 100% Nitro as you master syllabus questions.',
    icon: <Car className="w-8 h-8 text-[#ff5623]" />,
    ctaText: 'Play Car Game',
    route: '/quests',
    backgroundImage: '/_next/static/media/background.0kzxmn3myd28s.jpg',
  },
  {
    name: 'Temple Run',
    tagline: 'Lost Ruins • 3D Relic Survival & Guardians',
    description:
      'Sprint, jump, and slide across ancient temple pathways while outrunning the Guardian Monster. Grab oversized Power Boxes for Coin Magnet, Aegis Shield, Speed Boost, Super Jump, and Ankh of Rebirth across every syllabus checkpoint.',
    icon: <Flame className="w-8 h-8 text-[#ff5623]" />,
    ctaText: 'Play Temple Run',
    route: '/quests',
    backgroundImage: '/_next/static/media/background.1g0xcnp65cqm_.jpg',
  },
  {
    name: 'AI Syllabus Parser',
    tagline: 'Instant PDF Document Extraction',
    description:
      'Upload university course syllabi to extract real units, exam weights, and study topics—then choose 5 to 20 syllabus-grounded questions per run.',
    icon: <FileText className="w-8 h-8 text-[#ff5623]" />,
    ctaText: 'Upload PDF',
    route: '/dashboard',
    backgroundImage: '/_next/static/media/background.3fct0xenr1mod.jpg',
  },
  {
    name: 'Fate Die & RPG Hub',
    tagline: 'Random Mode Roll, Custom Qs & XP Progress',
    description:
      'Roll the 3D Fate Die with LET\'S BEGIN to jump randomly into Car Game or Temple Run in full screen, climbing ranks alongside Professor Panic.',
    icon: <Dices className="w-8 h-8 text-[#ff5623]" />,
    ctaText: 'View RPG Hub',
    route: '/dashboard',
    backgroundImage: '/_next/static/media/lunar-space.3u5cl68x8az_8.jpg',
  },
];

interface FeatureSlot {
  primary: { title: string; subtitle: string; icon: React.ReactNode };
  secondary: { title: string; subtitle: string; icon: React.ReactNode };
}

const featureSlotsData: FeatureSlot[] = [
  {
    primary: { title: 'PDF Ingestion', subtitle: 'Automated Text Extraction', icon: <FileText className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Smart Parsing', subtitle: 'Grade Weights & Dates', icon: <Brain className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Car Game: Neon Circuit', subtitle: 'High-Speed 3D Highway Racer', icon: <Car className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Powerbox Powers', subtitle: 'Robot, Flight, Cannons & Nitro', icon: <Zap className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Temple Run: Lost Ruins', subtitle: '3D Jungle & Shrine Runner', icon: <Flame className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Relic Power-Ups', subtitle: 'Magnet, Shield, Boost & Ankh', icon: <Shield className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: '5 to 20 Questions', subtitle: 'Pick Lowest 5 or Max 20 Qs', icon: <SlidersHorizontal className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Syllabus Grounded', subtitle: 'Real Extracted Course Topics', icon: <CheckCircle2 className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: '3D Fate Die Roll', subtitle: 'Odd: Car • Even: Temple Run', icon: <Dices className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Full-Screen Stage', subtitle: 'Immersive Edge-to-Edge Play', icon: <Maximize2 className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'XP Progression', subtitle: 'Rank & Mastery Scaling', icon: <Trophy className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Academic Tiers', subtitle: 'Freshman to Archmage', icon: <CheckCircle2 className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Professor Panic', subtitle: 'Interactive Character Guide', icon: <Brain className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Live Commentary', subtitle: 'Contextual Reactions', icon: <Sparkles className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Daily Streaks', subtitle: 'Consistency Multipliers', icon: <Flame className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Streak Shields', subtitle: 'Missed-Day Protection', icon: <Shield className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Exam Milestones', subtitle: 'Linked to Syllabus %', icon: <BarChart3 className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Practice Replay', subtitle: 'Review Any Cleared Quest', icon: <Zap className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Instant Feedback', subtitle: 'Explanations & Study Hints', icon: <CheckCircle2 className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Active Recall', subtitle: 'Spaced Memory Retrieval', icon: <Brain className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: '100% Local Storage', subtitle: 'Zero External Database', icon: <Shield className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Privacy Preserved', subtitle: 'Offline-First Security', icon: <Heart className="w-6 h-6 text-[#fdfcf4]" /> },
  },
  {
    primary: { title: 'Semester Roadmap', subtitle: 'Milestones & Deadlines', icon: <Compass className="w-6 h-6 text-[#ff5623]" /> },
    secondary: { title: 'Burndown Analytics', subtitle: 'Weekly Workload Tracking', icon: <BarChart3 className="w-6 h-6 text-[#fdfcf4]" /> },
  },
];

const footerGameModes = [
  'Car Game — Neon Circuit',
  'Temple Run — Lost Ruins',
  '5–20 Custom Questions',
  '3D Fate Die Randomizer',
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [glitchingSlotIndex, setGlitchingSlotIndex] = useState<number | null>(null);
  const [activeSlotStates, setActiveSlotStates] = useState<boolean[]>(featureSlotsData.map(() => false));
  const [footerModeIndex, setFooterModeIndex] = useState(0);

  // Counter animation states
  const [statsVisible, setStatsVisible] = useState(false);
  const [modesCount, setModesCount] = useState(0);
  const [xpCount, setXpCount] = useState(0);
  const [privacyPercent, setPrivacyPercent] = useState(0);
  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection observer for stats
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setStatsVisible(true);
        }
      },
      { threshold: 0.2 }
    );
    if (statsRef.current) {
      observer.observe(statsRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Stats number counter animation
  useEffect(() => {
    if (!statsVisible) return;
    const duration = 1600;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

      setModesCount(Math.round(ease * 2));
      setXpCount(Math.round(ease * 50));
      setPrivacyPercent(Math.round(ease * 100));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }, [statsVisible]);

  // Feature Glitch Interval (toggles slot every 2 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * featureSlotsData.length);
      setGlitchingSlotIndex(randomIndex);

      setTimeout(() => {
        setActiveSlotStates((prev) => {
          const next = [...prev];
          next[randomIndex] = !next[randomIndex];
          return next;
        });
      }, 200);

      setTimeout(() => {
        setGlitchingSlotIndex(null);
      }, 500);
    }, 2200);

    return () => clearInterval(interval);
  }, []);

  const heroVideoSlotRef = useRef<HTMLDivElement>(null);

  const ensureHeroVideoPlaying = useCallback(() => {
    const video = getOrCreateHeroVideo();
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {
        // Ignore transient browser autoplay promise rejections before user gesture/data
      });
    }
  }, []);

  // Mount pre-warmed / same-origin background video so playback starts immediately
  useEffect(() => {
    const slot = heroVideoSlotRef.current;
    const video = getOrCreateHeroVideo();
    if (!slot || !video) return;

    const slotWithMove = slot as HTMLDivElement & {
      moveBefore?: (node: Node, child: Node | null) => void;
    };
    if (video.parentNode !== slot) {
      if (typeof slotWithMove.moveBefore === 'function' && video.parentNode) {
        slotWithMove.moveBefore(video, null);
      } else {
        slot.appendChild(video);
      }
    }
    cleanupEarlyHeroHost();

    ensureHeroVideoPlaying();

    const onReady = () => ensureHeroVideoPlaying();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        ensureHeroVideoPlaying();
      }
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
    window.addEventListener('pageshow', onReady);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      window.removeEventListener('pageshow', onReady);
      document.removeEventListener('visibilitychange', onVisibility);
      video.pause();
      if (video.parentNode === slot) {
        slot.removeChild(video);
      }
    };
  }, [ensureHeroVideoPlaying]);

  const handleHomeNavTouch = useCallback(() => {
    prewarmHeroVideo();
    ensureHeroVideoPlaying();
  }, [ensureHeroVideoPlaying]);

  const handleSpellNavigate = useCallback(
    (route: string, e?: React.MouseEvent<HTMLElement>) => {
      const rect = e?.currentTarget?.getBoundingClientRect();
      const originX =
        e && e.clientX > 0 ? e.clientX : rect ? rect.left + rect.width / 2 : undefined;
      const originY =
        e && e.clientY > 0 ? e.clientY : rect ? rect.top + rect.height / 2 : undefined;

      soundFX.playRedSpell();
      void castRedSpellTransition({
        to: route,
        navigate,
        originX,
        originY,
      });
    },
    [navigate]
  );

  const warmDestinationChunks = useCallback(() => {
    void preloadHomeAppChunks();
  }, []);

  // Footer mode ticker
  useEffect(() => {
    const interval = window.setInterval(() => {
      setFooterModeIndex((prev) => (prev + 1) % footerGameModes.length);
    }, 2500);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="XAjNtG_variable _0mu-Sa_variable min-h-screen flex flex-col bg-black text-[#fdfcf4] antialiased selection:bg-[#ff5623] selection:text-[#fdfcf4]">
      {/* Top Header */}
      <header
        className={`pointer-events-auto w-full max-w-5xl max-h-dvh pb-0 px-4 pt-3 flex flex-col fixed top-0 z-50 transition-all duration-300 lg:gap-2.5 lg:left-[50%] lg:translate-x-[-50%] ${isMenuOpen ? 'bg-black' : isScrolled ? 'bg-black/85 backdrop-blur-md' : 'bg-transparent'
          }`}
      >
        {/* Sub-header game mode ticker (desktop) */}
        <div className="w-full max-w-5xl mx-auto px-1 max-lg:hidden">
          <div className="w-full flex items-center justify-between gap-3">
            <a
              href="#modes"
              className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap shrink-0"
            >
              <Car className="w-3.5 h-3.5 text-[#ff5623] shrink-0" />
              <span className="text-[11px] font-mono tracking-tight">Car Game — Neon Circuit</span>
            </a>
            <div className="w-px h-3.5 bg-white/20 shrink-0" />
            <a
              href="#modes"
              className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5 text-[#ff5623] shrink-0" />
              <span className="text-[11px] font-mono tracking-tight">Temple Run — Lost Ruins</span>
            </a>
            <div className="w-px h-3.5 bg-white/20 shrink-0" />
            <a
              href="#modes"
              className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap shrink-0"
            >
              <Dices className="w-3.5 h-3.5 text-[#ff5623] shrink-0" />
              <span className="text-[11px] font-mono tracking-tight">3D Fate Die Launcher</span>
            </a>
            <div className="w-px h-3.5 bg-white/20 shrink-0" />
            <a
              href="#mechanics"
              className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#ff5623] shrink-0" />
              <span className="text-[11px] font-mono tracking-tight">5–20 Custom Questions</span>
            </a>
          </div>
        </div>

        {/* Main Nav Bar */}
        <div>
          <nav className="w-full max-w-5xl mx-auto rounded-md flex items-center justify-between gap-5 px-3.5 py-2 lg:px-4 lg:py-2.5 lg:bg-white/5 lg:backdrop-blur-xl border border-white/10">
            {/* Syllaborn Brand Mark */}
            <a
              className="cursor-pointer flex items-center gap-2.5 shrink-0"
              href="#hero"
              onPointerDown={handleHomeNavTouch}
              onTouchStart={handleHomeNavTouch}
              onClick={(e) => {
                e.preventDefault();
                handleHomeNavTouch();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <div className="flex items-center justify-center w-6 h-6 rounded-sm bg-gradient-to-tr from-[#ff5623] to-[#ff8450] p-[1px]">
                <div className="w-full h-full bg-black flex items-center justify-center">
                  <Swords className="w-3.5 h-3.5 text-[#ff5623]" />
                </div>
              </div>
              <span className="text-lg font-mono tracking-tight font-bold text-[#fdfcf4]">
                SYLLABORN<span className="text-secondary">.</span>
              </span>
            </a>

            {/* Navigation links */}
            <div className="w-full flex justify-center gap-6 max-lg:hidden">
              <a
                className="text-xs sm:text-sm font-mono flex gap-1.5 transition hover:text-[#ff5623]"
                href="#hero"
                onPointerDown={handleHomeNavTouch}
                onTouchStart={handleHomeNavTouch}
                onClick={handleHomeNavTouch}
              >
                <span className="whitespace-nowrap">Home</span>
              </a>
              <a
                className="text-xs sm:text-sm font-mono flex gap-1.5 transition hover:text-[#ff5623]"
                href="#stats"
              >
                <span className="whitespace-nowrap">Features</span>
              </a>
              <a
                className="text-xs sm:text-sm font-mono flex gap-1.5 transition hover:text-[#ff5623]"
                href="#modes"
              >
                <span className="whitespace-nowrap">Game Modes</span>
              </a>
              <a
                className="text-xs sm:text-sm font-mono flex gap-1.5 transition hover:text-[#ff5623]"
                href="#mechanics"
              >
                <span className="whitespace-nowrap">Mechanics</span>
              </a>
              <a
                className="text-xs sm:text-sm font-mono flex gap-1.5 transition hover:text-[#ff5623]"
                href="#cta"
              >
                <span className="whitespace-nowrap">Get Started</span>
              </a>
            </div>

            {/* Header Right Action */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-full flex justify-end max-lg:hidden">
                <button
                  onPointerEnter={warmDestinationChunks}
                  onFocus={warmDestinationChunks}
                  onClick={(e) => handleSpellNavigate('/dashboard', e)}
                  className="w-fit bg-secondary px-5 py-2 flex justify-center items-center cursor-pointer transition-all duration-200 hover:brightness-110 active:scale-95 shadow-lg shadow-[#ff5623]/20"
                >
                  <span className="text-xs sm:text-sm font-mono whitespace-nowrap text-[#fdfcf4] font-medium flex items-center gap-1.5">
                    <span>Start Adventure</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>

              {/* Mobile hamburger button */}
              <button
                aria-pressed={isMenuOpen}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="w-10 h-2.5 relative cursor-pointer before:w-full before:h-0.5 before:bg-white before:block before:absolute before:top-0 before:transition-all after:w-full after:h-0.5 after:bg-white after:block after:absolute after:bottom-0 after:transition-all aria-pressed:before:top-[50%] aria-pressed:before:translate-y-[-50%] aria-pressed:after:bottom-[50%] aria-pressed:after:translate-y-[50%] lg:hidden"
              />
            </div>
          </nav>
        </div>

        {/* Mobile menu overlay */}
        {isMenuOpen && (
          <div className="w-full h-[calc(100vh-100px)] flex flex-col items-center justify-center gap-8 bg-black/95 backdrop-blur-2xl lg:hidden border-t border-white/10 mt-2">
            <a
              href="#hero"
              onPointerDown={handleHomeNavTouch}
              onTouchStart={handleHomeNavTouch}
              onClick={() => {
                handleHomeNavTouch();
                setIsMenuOpen(false);
              }}
              className="text-2xl font-mono hover:text-[#ff5623]"
            >
              Home
            </a>
            <a
              href="#stats"
              onClick={() => setIsMenuOpen(false)}
              className="text-2xl font-mono hover:text-[#ff5623]"
            >
              Features
            </a>
            <a
              href="#modes"
              onClick={() => setIsMenuOpen(false)}
              className="text-2xl font-mono hover:text-[#ff5623]"
            >
              Game Modes
            </a>
            <a
              href="#mechanics"
              onClick={() => setIsMenuOpen(false)}
              className="text-2xl font-mono hover:text-[#ff5623]"
            >
              Mechanics
            </a>
            <a
              href="#cta"
              onClick={() => setIsMenuOpen(false)}
              className="text-2xl font-mono hover:text-[#ff5623]"
            >
              Get Started
            </a>
            <button
              onPointerEnter={warmDestinationChunks}
              onClick={(e) => {
                setIsMenuOpen(false);
                handleSpellNavigate('/dashboard', e);
              }}
              className="w-64 bg-secondary py-3 text-center text-lg font-mono text-[#fdfcf4] font-medium cursor-pointer"
            >
              Start Adventure
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex flex-col gap-20 lg:gap-24 pt-0!">
        {/* HERO SECTION */}
        <section
          id="hero"
          className="max-w-full w-screen h-svh p-5 relative flex items-center justify-center overflow-hidden"
        >
          {/* Center Title & Crosshairs */}
          <div className="max-w-240 w-full flex items-center justify-center relative z-2">
            {/* Right Crosshairs */}
            <div className="size-7.5 absolute right-0">
              <svg
                width="30"
                height="30"
                viewBox="0 0 30 30"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute top-0 opacity-100"
              >
                <path d="M14.5 0H15.5V30H14.5V0Z" fill="#FDFCF4" />
                <path d="M30 14.5V15.5L0 15.5L4.37103e-08 14.5L30 14.5Z" fill="#FDFCF4" />
              </svg>
            </div>

            {/* Left Crosshairs */}
            <div className="size-7.5 absolute left-0">
              <svg
                width="30"
                height="30"
                viewBox="0 0 30 30"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute top-0 opacity-100"
              >
                <path d="M14.5 0H15.5V30H14.5V0Z" fill="#FDFCF4" />
                <path d="M30 14.5V15.5L0 15.5L4.37103e-08 14.5L30 14.5Z" fill="#FDFCF4" />
              </svg>
            </div>

            <div className="flex flex-col gap-5 text-center">
              <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/20 w-fit mx-auto">
                <Sparkles className="w-3.5 h-3.5 text-[#ff5623]" />
                <span className="text-xs font-mono uppercase tracking-widest text-[#fdfcf4]">
                  AI-Powered Academic RPG
                </span>
              </div>

              <h1 className="text-[clamp(2.75rem,5.5vw,4.5rem)] text-center leading-none tracking-tight">
                Turn Your Syllabus <br />
                Into Your Next Play
              </h1>

              <p className="text-lg text-center font-mono max-lg:text-base opacity-80 max-w-xl mx-auto">
                Syllaborn converts course PDFs into 3D Car Game highway races and Temple Run relic
                sprints—powering full-screen syllabus quests with custom 5–20 question runs and XP.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  onPointerEnter={warmDestinationChunks}
                  onFocus={warmDestinationChunks}
                  onClick={(e) => handleSpellNavigate('/dashboard', e)}
                  className="bg-secondary px-8 py-3.5 flex items-center gap-2 cursor-pointer transition-all duration-200 hover:brightness-110 active:scale-95 shadow-xl shadow-[#ff5623]/25"
                >
                  <span className="text-base font-mono text-[#fdfcf4] font-medium">
                    Upload Syllabus PDF
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#fdfcf4]" />
                </button>
                <a
                  href="#modes"
                  className="px-8 py-3.5 border border-white/20 bg-white/5 backdrop-blur-md font-mono text-base text-[#fdfcf4] hover:bg-white/10 transition-colors"
                >
                  Explore Car &amp; Temple Run
                </a>
              </div>
            </div>
          </div>

          {/* Background Video (Fast-Start Same-Origin Atmospheric Backdrop) */}
          <div
            aria-hidden="true"
            className="w-screen h-screen absolute inset-0 overflow-hidden pointer-events-none opacity-45"
          >
            <img
              src={HERO_POSTER_SRC}
              alt=""
              width={1280}
              height={720}
              fetchPriority="high"
              className="w-full h-full object-cover absolute inset-0 pointer-events-none select-none"
            />
            <div
              ref={heroVideoSlotRef}
              className="w-full h-full absolute inset-0 pointer-events-none"
            />
          </div>
        </section>

        {/* STATS / FEATURES OVERVIEW SECTION */}
        <section
          id="stats"
          ref={statsRef}
          className="max-w-400 w-full px-5 mx-auto flex flex-col items-center gap-12 max-lg:gap-8"
        >
          <h2 className="text-[clamp(1.75rem,5vw,2.75rem)] text-center leading-none tracking-tight max-lg:text-left">
            Syllaborn pairs <span className="text-secondary">AI syllabus parsing</span> with fast 3D
            Car Game and Temple Run gameplay — turning deadlines and course topics into Powerbox
            challenges and semester victories.
          </h2>

          <div className="w-full flex gap-5 max-lg:flex-col">
            {/* Stat 1 */}
            <div className="w-full min-h-[200px] py-10 px-6 bg-white/5 flex flex-col items-center justify-center border border-white/20 transition-all duration-300 hover:border-white/40">
              <span className="text-[clamp(3.75rem,7vw,6.5rem)] font-mono tracking-tight leading-none">
                {modesCount > 0 ? `${modesCount}` : '0'}
              </span>
              <span className="text-base sm:text-lg font-mono opacity-65 mt-2">
                Car Game &amp; Temple Run
              </span>
            </div>

            {/* Stat 2 */}
            <div className="w-full min-h-[200px] py-10 px-6 bg-white/5 flex flex-col items-center justify-center border border-white/20 transition-all duration-300 hover:border-white/40">
              <span className="text-[clamp(3.75rem,7vw,6.5rem)] font-mono tracking-tight leading-none">
                {xpCount > 0 ? '5–20' : '0'}
              </span>
              <span className="text-base sm:text-lg font-mono opacity-65 mt-2">
                Custom Questions per Run
              </span>
            </div>

            {/* Stat 3 */}
            <div className="w-full min-h-[200px] py-10 px-6 bg-white/5 flex flex-col items-center justify-center border border-white/20 transition-all duration-300 hover:border-white/40">
              <span className="text-[clamp(3.75rem,7vw,6.5rem)] font-mono tracking-tight leading-none">
                {privacyPercent > 0 ? `${privacyPercent}%` : '0'}
              </span>
              <span className="text-base sm:text-lg font-mono opacity-65 mt-2">
                Local-First &amp; Offline Privacy
              </span>
            </div>
          </div>

          {/* Syllaborn 3-Step Workflow Strip */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="p-6 bg-white/[0.03] border border-white/15 flex flex-col gap-2.5">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5623]">
                01 // Upload Syllabus PDF
              </span>
              <h3 className="text-lg font-bold text-[#fdfcf4]">Extract Real Course Quests</h3>
              <p className="text-sm font-mono opacity-70 leading-relaxed">
                AI reads your actual syllabus PDF for units, exams, and grading weights—plus lets
                you choose 5 to 20 questions per run.
              </p>
            </div>

            <div className="p-6 bg-white/[0.03] border border-white/15 flex flex-col gap-2.5">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5623]">
                02 // Roll the 3D Fate Die
              </span>
              <h3 className="text-lg font-bold text-[#fdfcf4]">Random Game Selection</h3>
              <p className="text-sm font-mono opacity-70 leading-relaxed">
                Click LET&apos;S BEGIN to cast the Fate Die—odd rolls launch Neon Circuit Car Game,
                even rolls launch Lost Ruins Temple Run.
              </p>
            </div>

            <div className="p-6 bg-white/[0.03] border border-white/15 flex flex-col gap-2.5">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5623]">
                03 // Smash Powerboxes Full Screen
              </span>
              <h3 className="text-lg font-bold text-[#fdfcf4]">Supercharge &amp; Earn XP</h3>
              <p className="text-sm font-mono opacity-70 leading-relaxed">
                Answer syllabus checkpoints in full-screen 3D action to supercharge game powers,
                complete quests, and track semester mastery.
              </p>
            </div>
          </div>
        </section>

        {/* GAME MODES */}
        <section
          id="modes"
          className="max-w-400 w-full px-5 mx-auto flex flex-col gap-12 max-lg:gap-8"
        >
          <div className="flex flex-col items-center justify-center gap-5">
            <h2 className="text-center text-[clamp(1.75rem,5vw,2.75rem)] leading-none tracking-tight">
              Playable 3D Games &amp; Core Tools
            </h2>
            <p className="max-w-180 text-center font-mono text-lg opacity-70 max-lg:text-base">
              Choose between Car Game — Neon Circuit and Temple Run — Lost Ruins, or roll the Fate
              Die to conquer 5 to 20 syllabus-grounded questions every run.
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-5 max-lg:grid-cols-1">
            {gameModesData.map((mode, index) => (
              <div
                key={index}
                className="group w-full aspect-7/5 flex items-center justify-center relative max-lg:aspect-square overflow-hidden border border-white/10"
              >
                {/* Foreground Content */}
                <div className="flex flex-col items-center gap-4 relative z-2 p-8 text-center max-w-md">
                  <div className="p-3 rounded-md bg-white/10 backdrop-blur-md border border-white/10">
                    {mode.icon}
                  </div>

                  <h3 className="text-[clamp(2rem,4vw,2.75rem)] font-bold text-center leading-none tracking-tight text-[#fdfcf4]">
                    {mode.name}
                  </h3>

                  <span className="text-xs font-mono tracking-wider uppercase text-[#ff5623]">
                    {mode.tagline}
                  </span>

                  <p className="font-mono text-base text-center opacity-75 leading-relaxed line-clamp-3">
                    {mode.description}
                  </p>

                  <button
                    onPointerEnter={warmDestinationChunks}
                    onFocus={warmDestinationChunks}
                    onClick={(e) => handleSpellNavigate(mode.route, e)}
                    className="w-fit bg-secondary px-8 py-2.5 mt-2 flex justify-center cursor-pointer transition-all duration-200 hover:brightness-110 active:scale-95"
                  >
                    <span className="text-sm font-mono whitespace-nowrap text-[#fdfcf4] font-medium flex items-center gap-2">
                      <span>{mode.ctaText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>

                {/* Background Image with Hover Scale */}
                <div className="w-full h-full absolute top-0 pointer-events-none z-1 overflow-hidden transition duration-500 group-hover:scale-75 after:w-full after:h-full after:bg-black after:absolute after:top-0 after:opacity-60 after:block">
                  <img
                    alt={`${mode.name} Background`}
                    className="object-cover w-full h-full opacity-100 blur-xs transition-all duration-500"
                    src={mode.backgroundImage}
                  />
                </div>

                {/* 4 Corner Crosshairs */}
                <div className="w-full h-full p-4 grid grid-cols-[auto_auto] justify-between content-between absolute top-0 opacity-100 z-[-1] transition duration-500 group-hover:scale-100 group-hover:opacity-100 scale-75 pointer-events-none">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <svg
                      key={i}
                      width="30"
                      height="30"
                      viewBox="0 0 30 30"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M14.5 0H15.5V30H14.5V0Z" fill="#FDFCF4" />
                      <path
                        d="M30 14.5V15.5L0 15.5L4.37103e-08 14.5L30 14.5Z"
                        fill="#FDFCF4"
                      />
                    </svg>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MECHANICS & CAPABILITIES GLITCH GRID */}
        <section
          id="mechanics"
          className="max-w-400 w-full px-5 mx-auto flex flex-col gap-12 max-lg:gap-8"
        >
          <div className="flex flex-col items-center justify-center gap-5">
            <h2 className="text-center text-[clamp(1.75rem,5vw,2.75rem)] leading-none tracking-tight">
              Engineered for Academic Mastery
            </h2>
            <p className="max-w-180 text-center font-mono text-lg opacity-70 max-lg:text-base">
              Every Car Game race and Temple Run sprint is powered by syllabus-grounded AI, custom
              5–20 question checkpoints, and pedagogical reinforcement.
            </p>
          </div>

          <div className="grid grid-cols-4 max-lg:grid-cols-2 border-t border-l border-white/10">
            {featureSlotsData.map((slot, slotIndex) => {
              const isToggled = activeSlotStates[slotIndex];
              const isGlitching = glitchingSlotIndex === slotIndex;
              const activeItem = isToggled ? slot.secondary : slot.primary;

              return (
                <div
                  key={slotIndex}
                  className="w-full aspect-4/3 flex flex-col items-center justify-center relative pointer-events-none border-b border-r border-white/10 p-6 overflow-hidden text-center transition-all duration-300"
                >
                  <div
                    className={`flex flex-col items-center gap-2 transition-all duration-300 ${isGlitching ? 'scale-105 filter drop-shadow-[2px_0_0_#ff5623]' : 'scale-100'
                      }`}
                  >
                    <div className="mb-1 p-2 rounded-full bg-white/5 border border-white/10">
                      {activeItem.icon}
                    </div>
                    <span className="font-mono font-bold text-base tracking-tight text-[#fdfcf4]">
                      {activeItem.title}
                    </span>
                    <span className="font-mono text-xs opacity-60 uppercase tracking-wider">
                      {activeItem.subtitle}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA SECTION */}
        <section
          id="cta"
          className="max-w-full w-screen min-h-[540px] py-24 p-5 relative flex items-center justify-center overflow-hidden"
        >
          {/* Background Image */}
          <div className="w-full h-full absolute flex items-center justify-center">
            <img
              alt="Call to Action"
              loading="lazy"
              className="object-cover w-full h-full brightness-50"
              src="/_next/static/media/studio.3wbsa-185wa4x.jpg"
            />
          </div>

          {/* Crosshairs & Content */}
          <div className="max-w-240 w-full flex items-center justify-center relative z-2">
            {/* Right Crosshair */}
            <div className="size-7.5 absolute right-0">
              <svg
                width="30"
                height="30"
                viewBox="0 0 30 30"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute top-0 opacity-100"
              >
                <path d="M14.5 0H15.5V30H14.5V0Z" fill="#FDFCF4" />
                <path d="M30 14.5V15.5L0 15.5L4.37103e-08 14.5L30 14.5Z" fill="#FDFCF4" />
              </svg>
            </div>

            {/* Left Crosshair */}
            <div className="size-7.5 absolute left-0">
              <svg
                width="30"
                height="30"
                viewBox="0 0 30 30"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute top-0 opacity-100"
              >
                <path d="M14.5 0H15.5V30H14.5V0Z" fill="#FDFCF4" />
                <path d="M30 14.5V15.5L0 15.5L4.37103e-08 14.5L30 14.5Z" fill="#FDFCF4" />
              </svg>
            </div>

            <div className="flex flex-col items-center gap-6 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff5623]/20 border border-[#ff5623]/40 text-[#ff8450] text-xs font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>NO ACCOUNTS REQUIRED • 100% OFFLINE FIRST</span>
              </div>

              <h2 className="text-[clamp(2rem,5vw,3.75rem)] text-center leading-none tracking-tight font-bold">
                Ready to Conquer Your Semester?
              </h2>

              <p className="text-lg text-center font-mono opacity-75 max-lg:text-base max-w-xl">
                Upload your course syllabus PDF, let our AI extract your academic quests, and level up
                your grades with interactive games.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  onPointerEnter={warmDestinationChunks}
                  onFocus={warmDestinationChunks}
                  onClick={(e) => handleSpellNavigate('/dashboard', e)}
                  className="w-fit bg-secondary px-10 py-3.5 flex justify-center items-center cursor-pointer transition-all duration-200 hover:brightness-110 active:scale-95 shadow-xl shadow-[#ff5623]/25"
                >
                  <span className="text-base font-mono whitespace-nowrap text-[#fdfcf4] font-medium flex items-center gap-2">
                    <span>Enter Syllaborn</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
                <button
                  onClick={(e) => handleSpellNavigate('/quest-map', e)}
                  className="w-fit border border-white/20 bg-white/5 backdrop-blur-md px-8 py-3.5 font-mono text-base text-[#fdfcf4] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  View Quest Map
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="max-w-400 w-full p-5 pt-16 pb-8 mx-auto flex flex-col justify-between gap-12 border-t border-white/10 mt-8">
        <div className="w-full grid grid-cols-[1fr_0.75fr] gap-10 max-lg:grid-cols-1">
          <div className="flex flex-col gap-7 justify-between">
            <h2 className="text-[clamp(1.75rem,5vw,3rem)] leading-none tracking-tight">
              Crafting academic games <br className="max-xl:hidden" /> trusted by ambitious
              students.
            </h2>

            {/* Logo Ticker */}
            <div className="w-full flex items-center gap-7 pointer-events-none overflow-hidden max-lg:gap-5">
              <div className="max-w-fit h-full flex items-center gap-3">
                <div className="w-7 h-7 rounded-sm bg-gradient-to-tr from-[#ff5623] to-[#ff8450] p-[1px]">
                  <div className="w-full h-full bg-black flex items-center justify-center">
                    <Swords className="w-3.5 h-3.5 text-[#ff5623]" />
                  </div>
                </div>
                <span className="text-xl font-mono font-bold text-[#fdfcf4]">SYLLABORN</span>
              </div>

              <div className="w-px h-14 bg-white/20" />

              <div className="w-1/2 h-14 relative flex items-center">
                <span className="text-base font-mono text-[#ff8450] tracking-wider uppercase font-semibold">
                  {footerGameModes[footerModeIndex]}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-flow-col gap-10">
            <div className="flex flex-col gap-6">
              <h4 className="text-xl opacity-60 font-mono">Navigation</h4>
              <div className="flex flex-col gap-3">
                <a
                  className="text-base font-mono flex gap-2 transition hover:text-[#ff5623]"
                  href="#hero"
                  onPointerDown={handleHomeNavTouch}
                  onTouchStart={handleHomeNavTouch}
                  onClick={handleHomeNavTouch}
                >
                  <span className="whitespace-nowrap">Home</span>
                </a>
                <a
                  className="text-base font-mono flex gap-2 transition hover:text-[#ff5623]"
                  href="#stats"
                >
                  <span className="whitespace-nowrap">Features</span>
                </a>
                <a
                  className="text-base font-mono flex gap-2 transition hover:text-[#ff5623]"
                  href="#modes"
                >
                  <span className="whitespace-nowrap">Game Modes</span>
                </a>
                <a
                  className="text-base font-mono flex gap-2 transition hover:text-[#ff5623]"
                  href="#mechanics"
                >
                  <span className="whitespace-nowrap">Mechanics</span>
                </a>
                <button
                  onPointerEnter={warmDestinationChunks}
                  onClick={(e) => handleSpellNavigate('/dashboard', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Dashboard</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <h4 className="text-xl opacity-60 font-mono">Adventure</h4>
              <div className="flex flex-col gap-3">
                <button
                  onClick={(e) => handleSpellNavigate('/quests', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Quest Log</span>
                </button>
                <button
                  onClick={(e) => handleSpellNavigate('/bosses', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Boss Battles</span>
                </button>
                <button
                  onClick={(e) => handleSpellNavigate('/quest-map', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Semester Map</span>
                </button>
                <button
                  onClick={(e) => handleSpellNavigate('/analytics', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Analytics</span>
                </button>
                <button
                  onClick={(e) => handleSpellNavigate('/rewards', e)}
                  className="text-base font-mono text-left transition hover:text-[#ff5623] cursor-pointer"
                >
                  <span className="whitespace-nowrap">Trophy Case</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Credits & Alignment */}
        <div className="w-full pt-8 border-t border-white/10 flex flex-col gap-3.5">
          <div className="w-full grid grid-cols-1 lg:grid-cols-3 items-center gap-3 text-xs sm:text-sm font-mono">
            <span className="text-[#fdfcf4]/65 text-left lg:justify-self-start">
              Offline-First &amp; LocalStorage Powered
            </span>

            <span className="text-[#fdfcf4]/65 text-left lg:text-center lg:justify-self-center">
              Zero External Database Required
            </span>

            <span className="text-[#fdfcf4]/90 text-left lg:text-right lg:justify-self-end">
              Turn Your Syllabus Into Your Next Adventure
            </span>
          </div>

          <div className="w-full flex items-center justify-end">
            <span
              className="text-[8px] leading-none font-mono text-[#ff8450]/75 tracking-wide"
              style={{ fontSize: '8px', lineHeight: 1 }}
            >
              Admin: Tony K
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
