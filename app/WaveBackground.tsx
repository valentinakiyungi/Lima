'use client';

import { useEffect, useRef } from 'react';

// Animated sound-wave background. The waves follow what Lima is doing:
// calm when idle, tall and red while listening, bright and pulsing while Lima speaks, slow while thinking.
export type WaveMode = 'idle' | 'listening' | 'speaking' | 'thinking';

type Palette = { colors: string[]; amp: number; speed: number; glow: string };

const PALETTES: Record<WaveMode, { light: Palette; dark: Palette }> = {
  idle: {
    light: { colors: ['#2563eb', '#0ea5e9', '#6366f1', '#38bdf8'], amp: 0.55, speed: 0.35, glow: 'rgba(37,99,235,0.10)' },
    dark: { colors: ['#3b82f6', '#22d3ee', '#818cf8', '#38bdf8'], amp: 0.55, speed: 0.35, glow: 'rgba(59,130,246,0.16)' },
  },
  listening: {
    light: { colors: ['#dc2626', '#f97316', '#e11d48', '#fb7185'], amp: 1.25, speed: 1.4, glow: 'rgba(220,38,38,0.12)' },
    dark: { colors: ['#ef4444', '#fb923c', '#f43f5e', '#fda4af'], amp: 1.25, speed: 1.4, glow: 'rgba(239,68,68,0.18)' },
  },
  speaking: {
    light: { colors: ['#2563eb', '#06b6d4', '#4f46e5', '#22d3ee'], amp: 1.0, speed: 1.0, glow: 'rgba(6,182,212,0.13)' },
    dark: { colors: ['#60a5fa', '#22d3ee', '#a5b4fc', '#67e8f9'], amp: 1.0, speed: 1.0, glow: 'rgba(34,211,238,0.18)' },
  },
  thinking: {
    light: { colors: ['#7c3aed', '#6366f1', '#a855f7', '#818cf8'], amp: 0.7, speed: 0.6, glow: 'rgba(124,58,237,0.11)' },
    dark: { colors: ['#a78bfa', '#818cf8', '#c084fc', '#a5b4fc'], amp: 0.7, speed: 0.6, glow: 'rgba(167,139,250,0.17)' },
  },
};

// Christmas mode swaps the calm and speaking colours for green, gold and red.
const FESTIVE: Partial<Record<WaveMode, { light: Palette; dark: Palette }>> = {
  idle: {
    light: { colors: ['#16a34a', '#dc2626', '#d97706', '#22c55e'], amp: 0.55, speed: 0.35, glow: 'rgba(22,163,74,0.10)' },
    dark: { colors: ['#22c55e', '#ef4444', '#fbbf24', '#4ade80'], amp: 0.55, speed: 0.35, glow: 'rgba(34,197,94,0.15)' },
  },
  speaking: {
    light: { colors: ['#d97706', '#16a34a', '#dc2626', '#f59e0b'], amp: 1.0, speed: 1.0, glow: 'rgba(217,119,6,0.13)' },
    dark: { colors: ['#fbbf24', '#4ade80', '#f87171', '#fcd34d'], amp: 1.0, speed: 1.0, glow: 'rgba(251,191,36,0.18)' },
  },
};

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const pick = (mode: WaveMode, dark: boolean, festive: boolean) =>
  ((festive && FESTIVE[mode]) || PALETTES[mode])[dark ? 'dark' : 'light'];

export default function WaveBackground({ mode, dark, festive = false }: { mode: WaveMode; dark: boolean; festive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef<Palette>(pick(mode, dark, festive));
  const darkRef = useRef(dark);

  // The draw loop eases toward the newest palette, so state changes blend instead of jumping.
  useEffect(() => {
    target.current = pick(mode, dark, festive);
    darkRef.current = dark;
  }, [mode, dark, festive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = performance.now();
    let phase = 0;
    let pulse = 0;
    // Current (eased) values
    const cur = {
      amp: target.current.amp,
      speed: target.current.speed,
      colors: target.current.colors.map(hexToRgb),
      glow: target.current.glow,
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // sharp on phones without drawing 3x pixels
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (dt: number) => {
      const t = target.current;
      const ease = 1 - Math.exp(-dt * 3); // about a third of a second to settle
      cur.amp = lerp(cur.amp, t.amp, ease);
      cur.speed = lerp(cur.speed, t.speed, ease);
      cur.colors = cur.colors.map((c, i) => {
        const to = hexToRgb(t.colors[i]);
        return c.map((v, k) => lerp(v, to[k], ease));
      });
      cur.glow = t.glow;
      phase += dt * cur.speed;
      pulse += dt * 2.2;

      ctx.clearRect(0, 0, width, height);

      // Soft glow in the middle, where the record button sits.
      const g = ctx.createRadialGradient(width / 2, height * 0.55, 0, width / 2, height * 0.55, Math.max(width, height) * 0.6);
      g.addColorStop(0, cur.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      // Three soft colour glows drifting slowly behind everything.
      const size = Math.max(width, height);
      const dark = darkRef.current;
      for (let k = 0; k < 3; k++) {
        const [r, gg, bb] = cur.colors[k];
        const cx = width * (0.5 + 0.38 * Math.sin(phase * 0.23 + k * 2.1));
        const cy = height * (0.45 + 0.3 * Math.cos(phase * 0.19 + k * 1.7));
        const orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
        orb.addColorStop(0, `rgba(${r | 0},${gg | 0},${bb | 0},${dark ? 0.2 : 0.14})`);
        orb.addColorStop(1, `rgba(${r | 0},${gg | 0},${bb | 0},0)`);
        ctx.fillStyle = orb;
        ctx.fillRect(0, 0, width, height);
      }

      // Layered waves along the lower half of the screen, plus a mirrored set near the top.
      const bands = [
        { y: 0.72, a: 0.11, f: 1.3, s: 1.0, w: 3, alpha: 0.8 },
        { y: 0.76, a: 0.085, f: 2.1, s: -0.8, w: 2.2, alpha: 0.62 },
        { y: 0.8, a: 0.07, f: 1.7, s: 1.3, w: 1.8, alpha: 0.5 },
        { y: 0.68, a: 0.06, f: 2.8, s: -1.1, w: 1.5, alpha: 0.42 },
        { y: 0.24, a: 0.05, f: 1.5, s: 0.7, w: 1.6, alpha: 0.32 },
        { y: 0.2, a: 0.04, f: 2.4, s: -0.9, w: 1.3, alpha: 0.24 },
      ];
      const breathing = 1 + 0.18 * Math.sin(pulse) * (cur.amp > 0.9 ? 1 : 0.3);
      const step = Math.max(6, width / 140);

      bands.forEach((b, i) => {
        const [r, gg, bb] = cur.colors[i % cur.colors.length];
        const amp = b.a * height * cur.amp * breathing;
        const baseY = b.y * height;
        ctx.beginPath();
        for (let x = -step; x <= width + step; x += step) {
          const u = x / width;
          // Taper at the edges so the waves look like a voice trace rather than a straight sine.
          const envelope = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
          const y =
            baseY +
            amp * envelope * Math.sin(u * Math.PI * 2 * b.f + phase * b.s * 2) +
            amp * 0.35 * envelope * Math.sin(u * Math.PI * 2 * b.f * 2.3 - phase * b.s * 1.4 + i);
          if (x === -step) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${r | 0},${gg | 0},${bb | 0},${b.alpha})`;
        ctx.lineWidth = b.w;
        ctx.stroke();

        // A faint fill under the two main waves gives the band some depth.
        if (i < 2) {
          ctx.lineTo(width + step, height);
          ctx.lineTo(-step, height);
          ctx.closePath();
          const fill = ctx.createLinearGradient(0, baseY - amp, 0, height);
          fill.addColorStop(0, `rgba(${r | 0},${gg | 0},${bb | 0},${b.alpha * 0.28})`);
          fill.addColorStop(1, `rgba(${r | 0},${gg | 0},${bb | 0},0)`);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(dt);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduceMotion.matches) {
        draw(1); // one still frame
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf); // no work while the tab is in the background
      else start();
    };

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

  return <canvas ref={canvasRef} className="wave-bg" aria-hidden="true" />;
}
