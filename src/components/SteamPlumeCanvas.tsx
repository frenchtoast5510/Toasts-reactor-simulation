import React, { useEffect, useRef } from 'react';

interface SteamPlumeCanvasProps {
  intensity: number;
}

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  shade: number;
}

interface VentNozzle {
  edge: 'left' | 'right' | 'top';
  posFrac: number;
}

const NOZZLES: VentNozzle[] = [
  { edge: 'left', posFrac: 0.24 },
  { edge: 'left', posFrac: 0.56 },
  { edge: 'left', posFrac: 0.82 },
  { edge: 'right', posFrac: 0.28 },
  { edge: 'right', posFrac: 0.62 },
  { edge: 'right', posFrac: 0.85 },
  { edge: 'top', posFrac: 0.28 },
  { edge: 'top', posFrac: 0.68 },
];

export const SteamPlumeCanvas: React.FC<SteamPlumeCanvasProps> = ({ intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef<number>(intensity);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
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

    const puffs: SteamPuff[] = [];
    let rafId = 0;
    let lastMs = performance.now();
    let spawnAccum = 0;

    const spawnFromNozzle = (level: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const nozzle = NOZZLES[Math.floor(Math.random() * NOZZLES.length)];
      const jetSpeed = 290 + level * 640 + Math.random() * 210;

      let x = 0;
      let y = 0;
      let vx = 0;
      let vy = 0;

      if (nozzle.edge === 'left') {
        x = 6;
        y = h * nozzle.posFrac + (Math.random() - 0.5) * 14;
        vx = jetSpeed;
        vy = (Math.random() - 0.5) * 180;
      } else if (nozzle.edge === 'right') {
        x = w - 6;
        y = h * nozzle.posFrac + (Math.random() - 0.5) * 14;
        vx = -jetSpeed;
        vy = (Math.random() - 0.5) * 180;
      } else {
        x = w * nozzle.posFrac + (Math.random() - 0.5) * 18;
        y = 6;
        vx = (Math.random() - 0.5) * 190;
        vy = jetSpeed * 0.85;
      }

      const startRadius = 18 + Math.random() * 26;
      puffs.push({
        x,
        y,
        vx,
        vy,
        radius: startRadius,
        maxRadius: startRadius + 90 + level * 155,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.9,
        shade: 222 + Math.floor(Math.random() * 33),
      });
    };

    const drawNozzleFlanges = (level: number, nowMs: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const glow = 0.55 + 0.45 * Math.sin(nowMs * 0.02);

      NOZZLES.forEach((n) => {
        ctx.save();
        if (n.edge === 'left') {
          ctx.translate(0, h * n.posFrac);
        } else if (n.edge === 'right') {
          ctx.translate(w, h * n.posFrac);
          ctx.scale(-1, 1);
        } else {
          ctx.translate(w * n.posFrac, 0);
          ctx.rotate(Math.PI / 2);
        }

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.5 + glow * 0.5})`;
        ctx.lineWidth = 2;
        ctx.fillRect(0, -10, 14, 20);
        ctx.strokeRect(0, -10, 14, 20);

        const flare = ctx.createRadialGradient(14, 0, 1, 14, 0, 18 + level * 16);
        flare.addColorStop(0, `rgba(255, 255, 255, ${0.4 + level * 0.5})`);
        flare.addColorStop(0.5, `rgba(251, 146, 60, ${0.28 * glow})`);
        flare.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(14, 0, 18 + level * 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });
    };

    const frame = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const level = Math.max(0, Math.min(1, intensityRef.current));
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (level > 0.02) {
        drawNozzleFlanges(level, nowMs);
        const spawnRate = 24 + level * 135;
        spawnAccum += dt * spawnRate;
        while (spawnAccum >= 1) {
          spawnFromNozzle(level);
          spawnAccum -= 1;
        }
      }

      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          puffs.splice(i, 1);
          continue;
        }

        const progress = p.life / p.maxLife;
        p.x += p.vx * dt + Math.sin(p.life * 14 + i) * 35 * dt;
        p.y += p.vy * dt + Math.cos(p.life * 12 + i) * 35 * dt;
        p.vx *= 0.982;
        p.vy *= 0.982;
        p.radius = p.radius + (p.maxRadius - p.radius) * dt * 2.1;

        const alpha = Math.sin(progress * Math.PI) * (0.18 + level * 0.42);
        if (alpha <= 0.005) continue;

        const grad = ctx.createRadialGradient(p.x, p.y, p.radius * 0.1, p.x, p.y, p.radius);
        grad.addColorStop(0, `rgba(${p.shade}, ${p.shade + 2}, 255, ${alpha})`);
        grad.addColorStop(0.5, `rgba(203, 213, 225, ${alpha * 0.6})`);
        grad.addColorStop(1, 'rgba(148, 163, 184, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (intensity <= 0.01) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30"
      aria-hidden="true"
    />
  );
};
