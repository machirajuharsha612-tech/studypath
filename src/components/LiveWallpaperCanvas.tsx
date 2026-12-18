import { useEffect, useRef } from 'react';
import type { WallpaperPreset } from '../types';

interface LiveWallpaperCanvasProps {
  preset: WallpaperPreset;
  paused?: boolean;
}

export function LiveWallpaperCanvas({ preset, paused = false }: LiveWallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 480;
    let rafId = 0;
    let time = 0;

    const resize = () => {
      width = canvas.clientWidth || 800;
      height = canvas.clientHeight || 480;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Pre-seeded particles/drops/stars for deterministic serene scenery
    const raindrops = Array.from({ length: 90 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      len: 14 + Math.random() * 26,
      speed: 2.2 + Math.random() * 3.8,
      alpha: 0.1 + Math.random() * 0.22,
    }));

    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      r: 0.7 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.08 + Math.random() * 0.14,
    }));

    const renderFrame = (t: number) => {
      if (preset === 'horizon') {
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#0a1628');
        bg.addColorStop(0.52, '#133052');
        bg.addColorStop(0.82, '#1e4b6e');
        bg.addColorStop(1, '#0c1c30');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Soft drifting glowing horizon sun orb
        const orbX = width * 0.5 + Math.sin(t * 0.18) * width * 0.09;
        const orbY = height * 0.58 + Math.cos(t * 0.14) * 14;
        const orb = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, width * 0.42);
        orb.addColorStop(0, 'rgba(186, 230, 253, 0.34)');
        orb.addColorStop(0.35, 'rgba(56, 189, 248, 0.16)');
        orb.addColorStop(0.7, 'rgba(99, 102, 241, 0.08)');
        orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = orb;
        ctx.fillRect(0, 0, width, height);

        // Layered drifting mist/mountain horizon ridges
        const layers = [
          { yBase: 0.62, amp: 26, freq: 0.0045, speed: 0.25, color: 'rgba(15, 36, 62, 0.58)' },
          { yBase: 0.72, amp: 22, freq: 0.006, speed: 0.42, color: 'rgba(12, 28, 48, 0.74)' },
          { yBase: 0.83, amp: 16, freq: 0.0085, speed: 0.62, color: 'rgba(8, 19, 34, 0.88)' },
        ];
        for (const l of layers) {
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width + 16; x += 16) {
            const y =
              height * l.yBase +
              Math.sin(x * l.freq + t * l.speed) * l.amp +
              Math.cos(x * l.freq * 0.5 - t * l.speed * 0.6) * (l.amp * 0.45);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fillStyle = l.color;
          ctx.fill();
        }
      } else if (preset === 'rain') {
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#09111f');
        bg.addColorStop(0.55, '#122136');
        bg.addColorStop(1, '#0c1828');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Soft diffused city/window bokeh glows
        const bokeh = [
          { x: 0.2, y: 0.72, r: 90, c: 'rgba(56, 189, 248, 0.14)' },
          { x: 0.76, y: 0.66, r: 120, c: 'rgba(148, 163, 184, 0.12)' },
          { x: 0.52, y: 0.42, r: 140, c: 'rgba(94, 234, 212, 0.09)' },
        ];
        for (const b of bokeh) {
          const bx = width * b.x + Math.sin(t * 0.25 + b.r) * 18;
          const by = height * b.y;
          const grad = ctx.createRadialGradient(bx, by, 4, bx, by, b.r);
          grad.addColorStop(0, b.c);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }

        // Falling twilight rain streaks
        ctx.lineCap = 'round';
        for (const d of raindrops) {
          const rx = ((d.x + t * 22) % (width + 60)) - 30;
          const ry = ((d.y + t * d.speed * 42) % (height + 60)) - 30;
          ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - d.len * 0.22, ry + d.len);
          ctx.stroke();
        }
      } else if (preset === 'ocean') {
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#071b2d');
        bg.addColorStop(0.45, '#0c3a54');
        bg.addColorStop(1, '#061a2c');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Undulating translucent aqua ribbons
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          const yCenter = height * (0.28 + i * 0.12);
          ctx.moveTo(0, height);
          for (let x = 0; x <= width + 20; x += 20) {
            const y =
              yCenter +
              Math.sin(x * 0.0055 + t * (0.45 + i * 0.08) + i) * (20 + i * 4) +
              Math.cos(x * 0.009 - t * 0.3 + i * 2) * 10;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fillStyle = `rgba(45, 212, 191, ${0.045 + i * 0.015})`;
          ctx.fill();
        }
      } else {
        // Starlight calm
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#070b18');
        bg.addColorStop(0.5, '#0f172a');
        bg.addColorStop(1, '#111b33');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const neb = ctx.createRadialGradient(
          width * 0.3 + Math.sin(t * 0.12) * 30,
          height * 0.36,
          10,
          width * 0.3,
          height * 0.36,
          width * 0.45,
        );
        neb.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
        neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.09)');
        neb.addColorStop(1, 'transparent');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, width, height);

        for (const s of stars) {
          const sx = (s.x + t * s.speed * 18) % width;
          const sy = s.y % height;
          const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.phase));
          ctx.fillStyle = `rgba(226, 232, 240, ${twinkle})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    renderFrame(0);

    if (!prefersReduced && !paused) {
      const loop = () => {
        time += 0.016;
        renderFrame(time);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [preset, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block"
    />
  );
}
