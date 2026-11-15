import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  baseRadius: number;
  vy: number;
  vx: number;
  swayAngle: number;
  swaySpeed: number;
  swayAmount: number;
  opacity: number;
  color: string;
  glow: boolean;
}

export const RedSnowFall: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Color palette of glowing crimson, ruby, and icy frost-red
    const colors = [
      '#FF4655', // Signature tactical red
      '#FF2D55', // Vivid crimson
      '#FF6B81', // Frost rose
      '#E02636', // Deep ruby
      '#FFA8B3', // Glowing snowflake highlight
    ];

    // Determine count based on screen width (around 70 on desktop)
    const flakeCount = Math.max(35, Math.min(85, Math.floor(width / 18)));

    const createFlake = (initialY?: number): Snowflake => {
      const isForeground = Math.random() < 0.2; // 20% large glowing foreground flakes
      const baseRadius = isForeground
        ? 2.8 + Math.random() * 1.6
        : 1.0 + Math.random() * 1.8;

      return {
        x: Math.random() * width,
        y: initialY !== undefined ? initialY : -10 - Math.random() * 20,
        radius: baseRadius,
        baseRadius,
        vy: isForeground ? 1.4 + Math.random() * 1.2 : 0.6 + Math.random() * 1.0,
        vx: (Math.random() - 0.5) * 0.4,
        swayAngle: Math.random() * Math.PI * 2,
        swaySpeed: 0.015 + Math.random() * 0.02,
        swayAmount: 0.4 + Math.random() * 0.8,
        opacity: isForeground ? 0.65 + Math.random() * 0.3 : 0.25 + Math.random() * 0.45,
        color: colors[Math.floor(Math.random() * colors.length)],
        glow: isForeground,
      };
    };

    // Pre-populate so snowflakes are already gently falling across the screen on load
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () =>
      createFlake(Math.random() * height)
    );

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];

        // Organic sway and drift
        flake.swayAngle += flake.swaySpeed;
        flake.x += Math.sin(flake.swayAngle) * flake.swayAmount + flake.vx;
        flake.y += flake.vy;

        // Reset when snowflake reaches below the viewport or floats off sides
        if (flake.y > height + 10) {
          flakes[i] = createFlake(-10);
        } else if (flake.x < -10) {
          flake.x = width + 5;
        } else if (flake.x > width + 10) {
          flake.x = -5;
        }

        ctx.save();
        ctx.globalAlpha = flake.opacity;
        ctx.fillStyle = flake.color;

        if (flake.glow) {
          ctx.shadowBlur = 8;
          ctx.shadowColor = '#FF4655';
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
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
