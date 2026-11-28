import { useEffect, useRef } from 'react';
import type { AgencyId } from '@ris/engine';

interface Props {
  agency: AgencyId;
}

export function TitleBackdropCanvas({ agency }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 3 parallax star layers
    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000,
      y: ((i * 313.7) % 1000) / 1000,
      size: (i % 3) * 0.55 + 0.6,
      speed: ((i % 3) + 1) * 0.000035,
      phase: i * 0.7,
    }));

    let t = 0;

    const draw = () => {
      if (!prefersReduced) t += 1;

      ctx.clearRect(0, 0, width, height);

      const isUS = agency === 'usa';
      const primary = isUS ? '#38bdf8' : '#34d399';
      const glowRgba = isUS ? 'rgba(56, 189, 248,' : 'rgba(52, 211, 153,';

      // 1. Parallax Starfield
      for (const s of stars) {
        const sx = ((s.x + t * s.speed) % 1) * width;
        const sy = s.y * height;
        const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.03 + s.phase));
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Subtle Shooting Star every ~4.5s
      const meteorCycle = t % 280;
      if (meteorCycle < 28) {
        const p = meteorCycle / 28;
        const mx = width * (0.18 + p * 0.24);
        const my = height * (0.12 + p * 0.14);
        const grad = ctx.createLinearGradient(mx - 65, my - 35, mx, my);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(248,250,252,0.85)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 65, my - 35);
        ctx.lineTo(mx, my);
        ctx.stroke();
      }

      // 3. Curved Earth Horizon (bottom-left)
      const earthX = width * 0.16;
      const earthY = height * 1.28;
      const earthR = Math.max(width, height) * 0.58;

      const atmo = ctx.createRadialGradient(earthX, earthY, earthR * 0.92, earthX, earthY, earthR * 1.09);
      atmo.addColorStop(0, `${glowRgba}0.0)`);
      atmo.addColorStop(0.5, `${glowRgba}0.24)`);
      atmo.addColorStop(1, `${glowRgba}0.0)`);
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR * 1.09, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `${glowRgba}0.45)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Glowing Moon (upper-right)
      const moonX = width * 0.84;
      const moonY = height * 0.22;
      const moonR = Math.min(width, height) * 0.062;

      const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.8, moonX, moonY, moonR * 2.4);
      moonHalo.addColorStop(0, 'rgba(248,250,252,0.18)');
      moonHalo.addColorStop(1, 'rgba(248,250,252,0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(226,232,240,0.88)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      // Moon craters
      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      ctx.beginPath();
      ctx.arc(moonX - moonR * 0.28, moonY - moonR * 0.18, moonR * 0.22, 0, Math.PI * 2);
      ctx.arc(moonX + moonR * 0.3, moonY + moonR * 0.2, moonR * 0.28, 0, Math.PI * 2);
      ctx.arc(moonX + moonR * 0.05, moonY - moonR * 0.42, moonR * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // 5. Dashed Trans-Lunar Trajectory Arc (Earth -> Moon) + Gliding Spacecraft
      const startX = width * 0.22;
      const startY = height * 0.72;
      const ctrlX = width * 0.44;
      const ctrlY = height * 0.14;
      const endX = moonX - moonR * 1.15;
      const endY = moonY + moonR * 0.2;

      ctx.strokeStyle = `${glowRgba}0.32)`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -t * 0.25;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spacecraft gliding along quadratic Bezier
      const u = (t * 0.0014) % 1;
      const inv = 1 - u;
      const craftX = inv * inv * startX + 2 * inv * u * ctrlX + u * u * endX;
      const craftY = inv * inv * startY + 2 * inv * u * ctrlY + u * u * endY;

      // Pulsing telemetry ping around craft
      const pingR = 5 + ((t * 0.35) % 18);
      const pingAlpha = Math.max(0, 0.55 - pingR / 36);
      ctx.strokeStyle = `${glowRgba}${pingAlpha.toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(craftX, craftY, pingR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(craftX, craftY, 3, 0, Math.PI * 2);
      ctx.fill();

      // 6. Low-Earth Orbiting Satellite
      const satAngle = -Math.PI * 0.62 + Math.sin(t * 0.004) * 0.28;
      const satR = earthR + 34;
      const satX = earthX + Math.cos(satAngle) * satR;
      const satY = earthY + Math.sin(satAngle) * satR;

      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(satX, satY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [agency]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
      aria-hidden="true"
    />
  );
}
