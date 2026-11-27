import { useEffect, useRef } from 'react';
import type { ActiveMissionState, AgencyId } from '@ris/engine';

interface Props {
  active: ActiveMissionState;
  agency: AgencyId;
}

type SceneMode =
  | 'liftoff'
  | 'orbit'
  | 'tli'
  | 'lunar_descent'
  | 'mars_descent'
  | 'reentry'
  | 'anomaly'
  | 'catastrophe'
  | 'victory';

function detectSceneMode(active: ActiveMissionState): SceneMode {
  if (active.status === 'failed') return 'catastrophe';
  if (active.status === 'awaiting_decision') return 'anomaly';
  if (active.status === 'completed') return 'victory';

  const current = active.steps[active.currentStepIndex] ?? active.steps[active.steps.length - 1];
  const label = (current?.label ?? '').toLowerCase();
  if (label.includes('liftoff') || label.includes('booster')) return 'liftoff';
  if (label.includes('lunar descent') || label.includes('lunar surface')) {
    return active.missionId === 73 || active.missionName.toLowerCase().includes('mars')
      ? 'mars_descent'
      : 'lunar_descent';
  }
  if (label.includes('trans-lunar') || label.includes('lunar orbit')) return 'tli';
  if (label.includes('re-entry') || label.includes('splashdown')) return 'reentry';
  return 'orbit';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export function FlightVisualizerCanvas({ active, agency }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = detectSceneMode(active);
  const progress = active.steps.length > 0 ? active.results.length / active.steps.length : 0;

  // Derived telemetry values
  const altitudeKm =
    mode === 'liftoff'
      ? Math.round(12 + progress * 140)
      : mode === 'tli' || mode === 'lunar_descent'
        ? Math.round(180000 + progress * 204400)
        : mode === 'reentry'
          ? 42
          : Math.round(220 + progress * 180);

  const velocityMs =
    mode === 'liftoff'
      ? Math.round(2400 + progress * 4800)
      : mode === 'tli'
        ? 10840
        : mode === 'lunar_descent'
          ? 1620
          : mode === 'reentry'
            ? 7450
            : 7780;

  const gForce =
    mode === 'liftoff'
      ? '3.4 G'
      : mode === 'reentry'
        ? '6.2 G'
        : mode === 'anomaly'
          ? '4.8 G'
          : mode === 'catastrophe'
            ? '0.0 G'
            : '0.0 G';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let frame = 0;
    const particles: Particle[] = [];

    const stars = Array.from({ length: 75 }, (_, i) => ({
      x: ((i * 97) % 800),
      y: ((i * 53) % 260),
      r: (i % 3) * 0.6 + 0.6,
      twinkle: (i * 19) % 60,
    }));

    const spawn = (x: number, y: number, vx: number, vy: number, size: number, color: string, maxLife: number) => {
      if (particles.length > 220) return;
      particles.push({ x, y, vx, vy, size, color, life: 0, maxLife });
    };

    const render = () => {
      frame += 1;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Sky / Space Background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (mode === 'liftoff') {
        bg.addColorStop(0, '#040a18');
        bg.addColorStop(0.55, '#0e294d');
        bg.addColorStop(1, '#264b6e');
      } else if (mode === 'reentry') {
        bg.addColorStop(0, '#070b16');
        bg.addColorStop(0.6, '#2b1322');
        bg.addColorStop(1, '#6b2718');
      } else if (mode === 'catastrophe') {
        bg.addColorStop(0, '#140507');
        bg.addColorStop(1, '#2b0b12');
      } else {
        bg.addColorStop(0, '#03060f');
        bg.addColorStop(1, '#091428');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Stars
      for (const s of stars) {
        const alpha = mode === 'liftoff' ? 0.35 : 0.45 + 0.45 * Math.sin((frame + s.twinkle) * 0.05);
        ctx.fillStyle = `rgba(226,232,240,${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Celestial Bodies & Horizon
      if (mode === 'orbit' || mode === 'anomaly' || mode === 'victory') {
        // Curved Earth limb
        const earthGrad = ctx.createRadialGradient(w * 0.5, h + 260, 240, w * 0.5, h + 260, 355);
        earthGrad.addColorStop(0, '#0284c7');
        earthGrad.addColorStop(0.75, '#0ea5e9');
        earthGrad.addColorStop(0.92, '#38bdf8');
        earthGrad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = earthGrad;
        ctx.beginPath();
        ctx.arc(w * 0.5, h + 260, 355, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      if (mode === 'tli') {
        // Distant Earth left, Moon right
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(110, h * 0.58, 42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(w - 130, h * 0.44, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(w - 146, h * 0.38, 12, 0, Math.PI * 2);
        ctx.arc(w - 108, h * 0.52, 16, 0, Math.PI * 2);
        ctx.fill();

        // Dashed transfer trajectory arc
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(152, h * 0.56);
        ctx.quadraticCurveTo(w * 0.5, h * 0.14, w - 188, h * 0.44);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (mode === 'lunar_descent' || mode === 'mars_descent') {
        const isMars = mode === 'mars_descent';
        if (isMars) {
          const marsSky = ctx.createLinearGradient(0, 0, 0, h);
          marsSky.addColorStop(0, '#1a0a06');
          marsSky.addColorStop(0.65, '#5c2012');
          marsSky.addColorStop(1, '#9a3412');
          ctx.fillStyle = marsSky;
          ctx.fillRect(0, 0, w, h);
        }
        // Cratered Lunar or Martian Surface
        ctx.fillStyle = isMars ? '#b45309' : '#475569';
        ctx.beginPath();
        ctx.moveTo(0, h - 42);
        ctx.quadraticCurveTo(w * 0.25, h - 58, w * 0.5, h - 40);
        ctx.quadraticCurveTo(w * 0.78, h - 28, w, h - 46);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isMars ? '#7c2d12' : '#334155';
        ctx.beginPath();
        ctx.ellipse(220, h - 22, 42, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(580, h - 20, 56, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Spacecraft & Effects
      const accent = agency === 'usa' ? '#38bdf8' : '#34d399';
      const shakeX = mode === 'liftoff' || mode === 'anomaly' || mode === 'reentry' ? (Math.random() - 0.5) * 3.5 : 0;
      const shakeY = mode === 'liftoff' || mode === 'anomaly' || mode === 'reentry' ? (Math.random() - 0.5) * 3.5 : 0;

      if (mode === 'liftoff') {
        // Launch pad base sliding down slightly
        const liftOffset = Math.min(48, (frame % 240) * 0.35);
        const rx = w * 0.5 + shakeX;
        const ry = h * 0.54 - liftOffset + shakeY;

        // Exhaust particles
        for (let i = 0; i < 4; i++) {
          spawn(
            rx + (Math.random() - 0.5) * 14,
            ry + 44,
            (Math.random() - 0.5) * 1.8,
            2.2 + Math.random() * 2.4,
            5 + Math.random() * 7,
            Math.random() > 0.35 ? '#f59e0b' : '#e2e8f0',
            38
          );
        }

        // Rocket Body
        ctx.save();
        ctx.translate(rx, ry);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-10, -40, 20, 76);
        ctx.fillStyle = accent;
        ctx.fillRect(-10, -10, 20, 14);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(-10, -40);
        ctx.lineTo(0, -64);
        ctx.lineTo(10, -40);
        ctx.closePath();
        ctx.fill();
        // Fins
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(-10, 20);
        ctx.lineTo(-22, 38);
        ctx.lineTo(-10, 36);
        ctx.moveTo(10, 20);
        ctx.lineTo(22, 38);
        ctx.lineTo(10, 36);
        ctx.fill();
        // Flame cone
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-8, 36);
        ctx.lineTo(0, 62 + Math.random() * 14);
        ctx.lineTo(8, 36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (mode === 'lunar_descent' || mode === 'mars_descent') {
        const hover = Math.sin(frame * 0.06) * 6;
        const lx = w * 0.5;
        const ly = h * 0.48 + hover;

        // Thruster dust
        for (let i = 0; i < 2; i++) {
          spawn(
            lx + (Math.random() - 0.5) * 20,
            h - 40,
            (Math.random() - 0.5) * 3.5,
            -0.5 - Math.random() * 0.8,
            3 + Math.random() * 4,
            mode === 'mars_descent' ? '#ea580c' : '#94a3b8',
            32
          );
        }

        ctx.save();
        ctx.translate(lx, ly);
        // Landing legs
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-14, 14);
        ctx.lineTo(-28, 34);
        ctx.moveTo(14, 14);
        ctx.lineTo(28, 34);
        ctx.stroke();
        // Descent stage (gold foil)
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-18, 0, 36, 16);
        // Ascent cabin
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(-13, -18, 26, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-7, -12, 5, 5);
        ctx.fillRect(2, -12, 5, 5);
        // Descent engine glow
        ctx.fillStyle = 'rgba(253,224,71,0.75)';
        ctx.beginPath();
        ctx.moveTo(-6, 16);
        ctx.lineTo(0, 42 + Math.random() * 8);
        ctx.lineTo(6, 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (mode === 'catastrophe') {
        const cx = w * 0.5;
        const cy = h * 0.48;
        for (let i = 0; i < 5; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1 + Math.random() * 3.5;
          spawn(
            cx,
            cy,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            4 + Math.random() * 8,
            Math.random() > 0.4 ? '#ef4444' : '#f59e0b',
            45
          );
        }
      } else {
        // Orbit / TLI / Re-entry / Anomaly / Victory spacecraft
        const driftX = mode === 'tli' ? w * 0.25 + ((frame * 1.4) % (w * 0.5)) : w * 0.5;
        const driftY = h * 0.44 + Math.sin(frame * 0.04) * 8;
        const angle = mode === 'anomaly' ? Math.sin(frame * 0.14) * 0.55 : mode === 'reentry' ? 0.35 : 0;

        if (mode === 'reentry') {
          for (let i = 0; i < 4; i++) {
            spawn(
              driftX + 20,
              driftY + (Math.random() - 0.5) * 26,
              -3.5 - Math.random() * 2,
              -1 + (Math.random() - 0.5) * 1.4,
              4 + Math.random() * 5,
              Math.random() > 0.5 ? '#f97316' : '#fde047',
              26
            );
          }
        }

        ctx.save();
        ctx.translate(driftX + shakeX, driftY + shakeY);
        ctx.rotate(angle);

        if (mode === 'reentry') {
          // Glowing plasma bow shock
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(8, 0, 26, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
        }

        // Service module + Capsule
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-34, -12, 32, 24);
        ctx.fillStyle = accent;
        ctx.fillRect(-28, -12, 8, 24);
        // Solar panels
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.fillRect(-24, -40, 12, 26);
        ctx.strokeRect(-24, -40, 12, 26);
        ctx.fillRect(-24, 14, 12, 26);
        ctx.strokeRect(-24, 14, 12, 26);
        // Conical capsule
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-2, -12);
        ctx.lineTo(24, -5);
        ctx.lineTo(24, 5);
        ctx.lineTo(-2, 12);
        ctx.closePath();
        ctx.fill();

        if (mode === 'anomaly' && frame % 24 < 12) {
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 44, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Update & Draw Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [mode, agency]);

  return (
    <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-800 bg-[#040812]">
      <canvas ref={canvasRef} width={800} height={260} className="w-full h-full object-cover block" />

      {/* Live Telemetry HUD Overlay */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-2 font-mono-tabular text-[11px]">
        <div className="px-2.5 py-1 rounded bg-slate-950/80 border border-slate-700/80 text-sky-300">
          ALT: <strong className="text-white">{altitudeKm.toLocaleString()} km</strong>
        </div>
        <div className="px-2.5 py-1 rounded bg-slate-950/80 border border-slate-700/80 text-emerald-300">
          VEL: <strong className="text-white">{velocityMs.toLocaleString()} m/s</strong>
        </div>
        <div className="px-2.5 py-1 rounded bg-slate-950/80 border border-slate-700/80 text-amber-300">
          LOAD: <strong className="text-white">{gForce}</strong>
        </div>
      </div>

      {/* Stage Label */}
      <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-slate-950/80 border border-slate-700/80 font-mono-tabular text-[11px] uppercase text-slate-300">
        FEED: {mode.replace('_', ' ')} CAM
      </div>
    </div>
  );
}
