import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vx: number;
  swayAngle: number;
  swaySpeed: number;
  swayAmount: number;
  opacity: number;
  colorIndex: number;
  glow: boolean;
}

const SNOW_COLORS = [
  '#FF4655', // Signature tactical red
  '#FF2D55', // Vivid crimson
  '#FF6B81', // Frost rose
  '#E02636', // Deep ruby
  '#FFA8B3', // Glowing snowflake highlight
];

export const RedSnowFall: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number | null = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Pre-render offscreen glow sprites once to avoid per-flake ctx.shadowBlur stalls
    const glowSprites: HTMLCanvasElement[] = SNOW_COLORS.map((color) => {
      const sprite = document.createElement('canvas');
      sprite.width = 24;
      sprite.height = 24;
      const sctx = sprite.getContext('2d');
      if (sctx) {
        const grad = sctx.createRadialGradient(12, 12, 1, 12, 12, 12);
        grad.addColorStop(0, color);
        grad.addColorStop(0.45, color);
        grad.addColorStop(1, 'rgba(255, 70, 85, 0)');
        sctx.fillStyle = grad;
        sctx.beginPath();
        sctx.arc(12, 12, 12, 0, Math.PI * 2);
        sctx.fill();
      }
      return sprite;
    });

    const flakeCount = Math.max(28, Math.min(60, Math.floor(width / 24)));

    const initFlake = (target: Snowflake, initialY?: number): Snowflake => {
      const isForeground = Math.random() < 0.2;
      const baseRadius = isForeground
        ? 2.6 + Math.random() * 1.4
        : 1.0 + Math.random() * 1.6;

      target.x = Math.random() * width;
      target.y = initialY !== undefined ? initialY : -10 - Math.random() * 20;
      target.radius = baseRadius;
      target.vy = isForeground ? 1.4 + Math.random() * 1.1 : 0.6 + Math.random() * 0.9;
      target.vx = (Math.random() - 0.5) * 0.4;
      target.swayAngle = Math.random() * Math.PI * 2;
      target.swaySpeed = 0.015 + Math.random() * 0.02;
      target.swayAmount = 0.4 + Math.random() * 0.8;
      target.opacity = isForeground ? 0.65 + Math.random() * 0.25 : 0.25 + Math.random() * 0.4;
      target.colorIndex = Math.floor(Math.random() * SNOW_COLORS.length);
      target.glow = isForeground;
      return target;
    };

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () =>
      initFlake(
        {
          x: 0,
          y: 0,
          radius: 1,
          vy: 1,
          vx: 0,
          swayAngle: 0,
          swaySpeed: 0.02,
          swayAmount: 0.5,
          opacity: 0.5,
          colorIndex: 0,
          glow: false,
        },
        Math.random() * height
      )
    );

    const isPaused = () =>
      document.hidden || document.body.dataset.pauseEffects === 'true';

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const render = () => {
      animationFrameId = null;
      if (isPaused()) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];

        flake.swayAngle += flake.swaySpeed;
        flake.x += Math.sin(flake.swayAngle) * flake.swayAmount + flake.vx;
        flake.y += flake.vy;

        if (flake.y > height + 10) {
          initFlake(flake, -10);
        } else if (flake.x < -10) {
          flake.x = width + 5;
        } else if (flake.x > width + 10) {
          flake.x = -5;
        }

        ctx.globalAlpha = flake.opacity;

        if (flake.glow) {
          const glowRadius = flake.radius * 2.4;
          ctx.drawImage(
            glowSprites[flake.colorIndex],
            flake.x - glowRadius,
            flake.y - glowRadius,
            glowRadius * 2,
            glowRadius * 2
          );
        } else {
          ctx.fillStyle = SNOW_COLORS[flake.colorIndex];
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(render);
    };

    const syncPlaybackState = () => {
      if (isPaused()) {
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
        ctx.clearRect(0, 0, width, height);
      } else if (animationFrameId === null) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', syncPlaybackState);
    window.addEventListener('syllaborn:effects-pause', syncPlaybackState);

    syncPlaybackState();

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', syncPlaybackState);
      window.removeEventListener('syllaborn:effects-pause', syncPlaybackState);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[15] w-full h-full select-none"
      aria-hidden="true"
    />
  );
};
