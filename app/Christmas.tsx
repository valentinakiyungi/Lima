'use client';

import { useEffect, useRef } from 'react';

// Christmas mode: falling snow and a string of twinkling fairy lights along the top of the page.
// It turns itself on from 15 December to 6 January; the 🎄 button in the header overrides that.

export const isChristmasSeason = (d = new Date()) => {
  const m = d.getMonth(); // 0 = January
  const day = d.getDate();
  return (m === 11 && day >= 15) || (m === 0 && day <= 6);
};

const BULB_COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f97316', '#e879f9'];

function Snow({ dark }: { dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(dark);

  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = performance.now();
    type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number };
    let flakes: Flake[] = [];

    const makeFlake = (anywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -10,
      r: 1 + Math.random() * 2.6,
      speed: 18 + Math.random() * 34, // px per second
      drift: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(140, (width * height) / 11000)); // fewer flakes on small screens
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = darkRef.current;
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.phase) * f.drift, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? `rgba(255,255,255,${0.45 + f.r * 0.15})` : 'rgba(255,255,255,0.95)';
        ctx.fill();
        if (!isDark) {
          // A soft blue edge so white flakes show on the light background.
          ctx.strokeStyle = 'rgba(100,116,139,0.35)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.phase += dt * 0.8;
        if (f.y > height + 10) Object.assign(f, makeFlake(false));
      }
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduceMotion.matches) {
        draw(); // a still snowy scene
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    reduceMotion.addEventListener?.('change', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      reduceMotion.removeEventListener?.('change', start);
    };
  }, []);

  return <canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />;
}

function FairyLights() {
  // Enough bulbs for very wide screens; the strip hides any overflow.
  const bulbs = Array.from({ length: 48 }, (_, i) => i);
  return (
    <div className="xmas-lights" aria-hidden="true">
      {bulbs.map((i) => (
        <span
          key={i}
          className="xmas-bulb"
          style={{
            left: `${i * 72 + 36}px`,
            ['--bulb' as string]: BULB_COLORS[i % BULB_COLORS.length],
            animationDelay: `${(i % 7) * 0.35}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function ChristmasScene({ dark }: { dark: boolean }) {
  return (
    <>
      <Snow dark={dark} />
      <FairyLights />
    </>
  );
}
