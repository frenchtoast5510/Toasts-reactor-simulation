import React, { useEffect, useRef } from 'react';

interface DebrisCanvasProps {
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vr: number;
  kind: 'ash' | 'ember' | 'shard';
  settled: boolean;
}

export const DebrisCanvas: React.FC<DebrisCanvasProps> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const count = 165;
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      const kind: Particle['kind'] = roll < 0.58 ? 'ash' : roll < 0.82 ? 'shard' : 'ember';
      particles.push({
        x: Math.random() * canvas.width,
        y: -Math.random() * canvas.height * 0.45,
        vx: (Math.random() - 0.5) * (kind === 'shard' ? 140 : 65),
        vy:
          kind === 'shard'
            ? 240 + Math.random() * 260
            : kind === 'ember'
            ? 85 + Math.random() * 120
            : 55 + Math.random() * 95,
        size:
          kind === 'shard'
            ? 3 + Math.random() * 5.5
            : kind === 'ember'
            ? 1.5 + Math.random() * 2.5
            : 2 + Math.random() * 3.5,
        alpha: 0.7 + Math.random() * 0.3,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 6,
        kind,
        settled: false,
      });
    }

    let rafId = 0;
    let lastMs = performance.now();
    const startMs = lastMs;

    const frame = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const globalFade = elapsed > 3.2 ? Math.max(0, 1 - (elapsed - 3.2) / 1.4) : 1;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.settled) {
          p.x += p.vx * dt + Math.sin(elapsed * 3 + i) * 14 * dt;
          p.y += p.vy * dt;
          p.vy += (p.kind === 'shard' ? 180 : 28) * dt;
          p.vx *= 0.992;
          p.rotation += p.vr * dt;

          if (p.y >= canvas.height - 6) {
            p.y = canvas.height - 6;
            p.settled = true;
          }
        }

        const drawAlpha = p.alpha * globalFade;
        if (drawAlpha <= 0.01) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = drawAlpha;

        if (p.kind === 'ember') {
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'shard') {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < 4.7) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
};
