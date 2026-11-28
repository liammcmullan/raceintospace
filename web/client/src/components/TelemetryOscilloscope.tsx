import { useEffect, useRef } from 'react';
import type { ActiveMissionState } from '@ris/engine';

interface Props {
  active: ActiveMissionState;
}

export function TelemetryOscilloscope({ active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let phase = 0;

    const isAlert = active.status === 'awaiting_decision' || active.status === 'failed';
    const isManned = active.crewIds.length > 0;
    const strokeColor = isAlert ? '#fb7185' : '#34d399';

    const draw = () => {
      phase += isAlert ? 0.22 : 0.1;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#040b14';
      ctx.fillRect(0, 0, w, h);

      // Subtle grid
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Scrolling ECG / G-Load waveform
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const t = x * 0.085 + phase;
        let y = h / 2;
        if (active.status === 'failed') {
          y = h / 2 + (Math.random() - 0.5) * 3;
        } else if (isManned) {
          // Sharp heart-rate ECG pulse
          const cycle = ((t % 6.28) + 6.28) % 6.28;
          if (cycle > 2.6 && cycle < 2.9) y -= 14;
          else if (cycle >= 2.9 && cycle < 3.15) y += 8;
          else y += Math.sin(t * 2) * 2;
        } else {
          // Radio carrier wave
          y += Math.sin(t * 1.4) * 9 + Math.cos(t * 3.1) * 3;
        }
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [active.status, active.crewIds.length]);

  const lastResult = active.results[active.results.length - 1];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
      {/* Oscilloscope */}
      <div className="sm:col-span-6 rounded-xl border border-emerald-500/25 bg-[#040b14] overflow-hidden">
        <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-mono-tabular text-emerald-300 border-b border-emerald-500/15">
          <span>{active.crewIds.length > 0 ? 'CREW BIOMED ECG' : 'CARRIER TELEMETRY'}</span>
          <span>{active.status === 'failed' ? 'SIGNAL LOST' : active.status === 'awaiting_decision' ? 'SPIKE DETECTED' : 'LOCKED'}</span>
        </div>
        <canvas ref={canvasRef} width={360} height={46} className="w-full h-11 block" />
      </div>

      {/* Visual Roll vs Target Safety Bar */}
      <div className="sm:col-span-6 p-2.5 rounded-xl border border-slate-800 bg-slate-950/85 font-mono-tabular">
        <div className="flex items-center justify-between text-[10px] mb-1.5">
          <span className="text-slate-400 uppercase">Last Safety Check Roll</span>
          {lastResult ? (
            <span
              className={
                lastResult.outcome === 'success' || lastResult.outcome === 'recovered'
                  ? 'text-emerald-400 font-bold'
                  : 'text-rose-400 font-bold'
              }
            >
              Roll {lastResult.roll} vs Target ≤ {lastResult.targetSafety}%
            </span>
          ) : (
            <span className="text-slate-500">Awaiting first check...</span>
          )}
        </div>

        <div className="relative h-4 rounded-full bg-rose-950/70 border border-slate-700 overflow-hidden">
          {lastResult && (
            <>
              {/* Safe Green Zone */}
              <div
                className="absolute inset-y-0 left-0 bg-emerald-500/45 border-r-2 border-emerald-300"
                style={{ width: `${lastResult.targetSafety}%` }}
              />
              {/* Roll Needle */}
              <div
                className="absolute top-0 bottom-0 w-1.5 -ml-0.5 bg-white shadow-[0_0_8px_#fff] transition-all duration-300"
                style={{ left: `${Math.min(99, Math.max(1, lastResult.roll))}%` }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
