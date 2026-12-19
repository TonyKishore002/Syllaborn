import React, { useEffect, useState } from 'react';
import { consumeSwordsmanGhostSummon } from '../../lib/spell-transition';

const SPARK_OFFSETS = [
  { left: '42%', bottom: '8%', sx: '-32px', sy: '-240px', delay: '0ms', size: 6 },
  { left: '54%', bottom: '6%', sx: '26px', sy: '-270px', delay: '90ms', size: 8 },
  { left: '47%', bottom: '10%', sx: '-18px', sy: '-290px', delay: '160ms', size: 5 },
  { left: '59%', bottom: '9%', sx: '44px', sy: '-220px', delay: '220ms', size: 7 },
  { left: '38%', bottom: '12%', sx: '-54px', sy: '-250px', delay: '290ms', size: 6 },
  { left: '51%', bottom: '7%', sx: '14px', sy: '-320px', delay: '340ms', size: 9 },
  { left: '44%', bottom: '14%', sx: '-24px', sy: '-210px', delay: '420ms', size: 5 },
  { left: '56%', bottom: '12%', sx: '36px', sy: '-260px', delay: '480ms', size: 6 },
  { left: '49%', bottom: '5%', sx: '-10px', sy: '-300px', delay: '560ms', size: 7 },
  { left: '62%', bottom: '10%', sx: '48px', sy: '-200px', delay: '640ms', size: 5 },
  { left: '36%', bottom: '8%', sx: '-40px', sy: '-230px', delay: '710ms', size: 6 },
  { left: '52%', bottom: '15%', sx: '22px', sy: '-250px', delay: '780ms', size: 5 },
];

export const SwordsmanGhostStage: React.FC = () => {
  const [isSummoning, setIsSummoning] = useState(() => consumeSwordsmanGhostSummon());

  useEffect(() => {
    if (!isSummoning) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const timer = window.setTimeout(() => {
      setIsSummoning(false);
    }, reducedMotion ? 320 : 2450);

    return () => window.clearTimeout(timer);
  }, [isSummoning]);

  return (
    <div className="absolute inset-0 flex items-end justify-center pointer-events-none z-2 overflow-hidden">
      {/* Swirling Crimson Fog & Rolling Smoke behind the Swordsman */}
      {isSummoning && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Base & Chest Swirling Crimson Fog */}
          <div
            className="swordsman-fog-band absolute left-1/2 bottom-2 -translate-x-1/2 w-[540px] sm:w-[680px] h-56 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255,55,75,0.48) 0%, rgba(153,27,27,0.34) 48%, transparent 76%)',
            }}
          />
          <div
            className="swordsman-fog-band absolute left-1/2 bottom-24 -translate-x-1/2 w-[420px] sm:w-[540px] h-48 rounded-full blur-3xl"
            style={{
              animationDelay: '180ms',
              background:
                'radial-gradient(ellipse at center, rgba(255,86,35,0.36) 0%, rgba(185,28,28,0.28) 52%, transparent 78%)',
            }}
          />

          {/* Billowing Red Smoke Plumes (Left & Right) */}
          <div
            className="swordsman-smoke-l absolute left-1/2 bottom-10 -translate-x-1/2 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 42% 48%, rgba(220,38,38,0.52) 0%, rgba(127,29,29,0.38) 45%, transparent 74%)',
            }}
          />
          <div
            className="swordsman-smoke-r absolute left-1/2 bottom-10 -translate-x-1/2 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-2xl"
            style={{
              animationDelay: '120ms',
              background:
                'radial-gradient(circle at 58% 48%, rgba(255,70,85,0.5) 0%, rgba(127,29,29,0.36) 46%, transparent 74%)',
            }}
          />
        </div>
      )}

      {/* Center Shadow Swordsman + Spectral Red Ghost Aura */}
      <div className="relative h-[80%] sm:h-[86%] max-h-[760px] flex items-end justify-center">
        <img
          src="/assets/swordsman-hero.png"
          alt="Shadow Swordsman Hero"
          width={810}
          height={1080}
          className={`h-full w-auto object-contain object-bottom drop-shadow-[0_20px_50px_rgba(0,0,0,0.95)] ${
            isSummoning ? 'swordsman-hero-summon' : ''
          }`}
          style={{
            maskImage: 'linear-gradient(to bottom, black 74%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 74%, transparent 100%)',
          }}
        />

        {isSummoning && (
          <img
            src="/assets/swordsman-hero.png"
            alt=""
            aria-hidden="true"
            width={810}
            height={1080}
            className="swordsman-ghost-echo absolute inset-0 h-full w-auto object-contain object-bottom mix-blend-screen pointer-events-none select-none"
            style={{
              filter:
                'brightness(1.45) sepia(1) hue-rotate(-52deg) saturate(5) blur(2px) drop-shadow(0 0 36px rgba(255,45,70,0.95))',
              maskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
            }}
          />
        )}
      </div>

      {/* Foreground Fire Tongues, Rising Sparks & Subtle Front Fog */}
      {isSummoning && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Flame Plumes licking upward from the Swordsman's center base */}
          <div
            className="swordsman-flame-plume absolute left-1/2 bottom-0 -translate-x-1/2 w-48 sm:w-64 h-64 rounded-full blur-xl mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse at 50% 78%, rgba(251,146,60,0.72) 0%, rgba(255,70,85,0.62) 42%, rgba(185,28,28,0.22) 70%, transparent 86%)',
            }}
          />
          <div
            className="swordsman-flame-plume absolute left-[46%] bottom-2 -translate-x-1/2 w-32 sm:w-44 h-52 rounded-full blur-lg mix-blend-screen"
            style={{
              animationDelay: '160ms',
              background:
                'radial-gradient(ellipse at 50% 80%, rgba(254,215,170,0.6) 0%, rgba(255,86,35,0.62) 38%, transparent 78%)',
            }}
          />
          <div
            className="swordsman-flame-plume absolute left-[54%] bottom-2 -translate-x-1/2 w-32 sm:w-44 h-52 rounded-full blur-lg mix-blend-screen"
            style={{
              animationDelay: '300ms',
              background:
                'radial-gradient(ellipse at 50% 80%, rgba(253,164,175,0.55) 0%, rgba(255,70,85,0.62) 40%, transparent 78%)',
            }}
          />

          {/* Subtle translucent crimson foreground fog wisp */}
          <div
            className="swordsman-fog-band absolute left-1/2 bottom-0 -translate-x-1/2 w-[500px] sm:w-[620px] h-40 rounded-full blur-2xl mix-blend-screen opacity-65"
            style={{
              animationDelay: '80ms',
              background:
                'radial-gradient(ellipse at center, rgba(255,70,85,0.34) 0%, rgba(153,27,27,0.18) 55%, transparent 78%)',
            }}
          />

          {/* Rising Fire Embers around the Swordsman */}
          {SPARK_OFFSETS.map((spark, idx) => (
            <span
              key={idx}
              className="swordsman-fire-spark absolute rounded-full"
              style={
                {
                  left: spark.left,
                  bottom: spark.bottom,
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  animationDelay: spark.delay,
                  '--spark-x': spark.sx,
                  '--spark-y': spark.sy,
                  background: idx % 3 === 0 ? '#fed7aa' : idx % 2 === 0 ? '#ff5623' : '#FF4655',
                  boxShadow: '0 0 12px 3px rgba(255, 70, 85, 0.85)',
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
