import { X, Download, Award } from 'lucide-react';
import type { AgencyId, Season } from '@ris/engine';
import { audioManager } from '../audio/audioManager';

export interface NewspaperEdition {
  agency: AgencyId;
  agencyName: string;
  year: number;
  season: Season;
  headline: string;
  subhead: string;
  body: string;
  missionName: string;
  prestigeDelta: number;
  milestones: string[];
  isTragedy?: boolean;
  isLunar?: boolean;
  isManned?: boolean;
}

interface Props {
  edition: NewspaperEdition | null;
  onClose: () => void;
}

export function NewspaperModal({ edition, onClose }: Props) {
  if (!edition) return null;

  const masthead = edition.agency === 'usa' ? 'THE WASHINGTON CHRONICLE' : 'PRAVDA — MOSCOW EDITION';
  const photo = edition.isLunar
    ? edition.agency === 'usa'
      ? '/assets/photos/lunar_eva.jpg'
      : '/assets/photos/lunar_eva_soyuz.jpg'
    : '/assets/photos/lunar_eva_jupiter.jpg';

  const handleDownloadPng = () => {
    audioManager.playClick();
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(masthead, 500, 88);

    ctx.font = '16px monospace';
    ctx.fillText(`${edition.season.toUpperCase()} ${edition.year}  •  SPECIAL SPACE EDITION`, 500, 120);

    ctx.beginPath();
    ctx.moveTo(48, 138);
    ctx.lineTo(952, 138);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(edition.headline.slice(0, 38), 500, 210);

    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillStyle = '#44403c';
    ctx.fillText(edition.subhead.slice(0, 68), 500, 255);

    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'left';
    const words = edition.body.split(' ');
    let line = '';
    let y = 330;
    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > 860) {
        ctx.fillText(line, 70, y);
        line = word + ' ';
        y += 32;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 70, y);

    ctx.font = 'bold 18px monospace';
    ctx.fillText(
      `MISSION: ${edition.missionName.toUpperCase()}  |  PRESTIGE: ${edition.prestigeDelta >= 0 ? '+' : ''}${edition.prestigeDelta} PR`,
      70,
      580
    );
    ctx.font = '14px monospace';
    ctx.fillStyle = '#57534e';
    ctx.fillText("Race Into Space: Mission Control  •  A LIam's HomeLab App", 70, 624);

    const link = document.createElement('a');
    link.download = `front-page-${edition.year}-${edition.season}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#f4ebd9] text-stone-900 rounded-xl shadow-2xl border-4 border-stone-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Strip */}
        <div className="px-5 py-2.5 bg-stone-900 text-stone-200 flex items-center justify-between text-xs">
          <span className="font-mono-tabular uppercase tracking-widest text-amber-300">
            Special Edition Front Page
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Save PNG
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-stone-800 text-stone-300 cursor-pointer"
              aria-label="Close newspaper"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Broadsheet Content */}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="text-center border-b-4 border-double border-stone-800 pb-3">
            <div className="font-editorial font-bold text-3xl sm:text-4xl tracking-tight text-stone-950">
              {masthead}
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] font-mono-tabular uppercase text-stone-600 border-t border-stone-400 pt-1.5">
              <span>{edition.agencyName} WIRE DISPATCH</span>
              <span>
                {edition.season.toUpperCase()} {edition.year}
              </span>
              <span>SPECIAL EDITION</span>
            </div>
          </div>

          <div className="text-center">
            <h2
              className={`font-editorial font-bold text-3xl sm:text-4xl leading-tight ${
                edition.isTragedy ? 'text-red-900' : 'text-stone-950'
              }`}
            >
              {edition.headline}
            </h2>
            <p className="font-editorial italic text-base sm:text-lg text-stone-700 mt-1.5">
              {edition.subhead}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start pt-2">
            <div className="sm:col-span-5">
              {edition.isLunar || edition.isManned ? (
                <img
                  src={photo}
                  alt={edition.missionName}
                  className="w-full h-44 object-cover rounded border-2 border-stone-800 grayscale contrast-125"
                />
              ) : (
                <svg
                  viewBox="0 0 320 200"
                  className="w-full h-44 rounded border-2 border-stone-800 bg-stone-900"
                  aria-label="Unmanned orbital satellite illustration"
                >
                  {/* Starry space + curved Earth limb */}
                  <circle cx="48" cy="36" r="1.5" fill="#e7e5e4" />
                  <circle cx="112" cy="24" r="1.2" fill="#e7e5e4" />
                  <circle cx="255" cy="40" r="1.5" fill="#e7e5e4" />
                  <circle cx="285" cy="82" r="1.2" fill="#e7e5e4" />
                  <circle cx="160" cy="310" r="165" fill="#57534e" stroke="#d6d3d1" strokeWidth="2" />
                  {/* Radio signal arcs */}
                  <path d="M 192 92 A 28 28 0 0 1 205 128" fill="none" stroke="#d6d3d1" strokeWidth="1.5" strokeDasharray="4 3" />
                  <path d="M 205 84 A 42 42 0 0 1 222 138" fill="none" stroke="#a8a29e" strokeWidth="1.5" strokeDasharray="4 3" />
                  {/* Satellite (Sputnik / Explorer retro engraving) */}
                  {edition.agency === 'ussr' ? (
                    <g transform="translate(155, 92)">
                      <line x1="-10" y1="6" x2="-58" y2="34" stroke="#e7e5e4" strokeWidth="2" />
                      <line x1="-10" y1="-2" x2="-62" y2="12" stroke="#e7e5e4" strokeWidth="2" />
                      <line x1="10" y1="8" x2="-46" y2="46" stroke="#e7e5e4" strokeWidth="1.5" />
                      <circle cx="0" cy="0" r="18" fill="#d6d3d1" stroke="#1c1917" strokeWidth="2" />
                      <circle cx="-5" cy="-5" r="4" fill="#fafaf9" />
                    </g>
                  ) : (
                    <g transform="translate(155, 92) rotate(-25)">
                      <rect x="-32" y="-7" width="64" height="14" rx="4" fill="#d6d3d1" stroke="#1c1917" strokeWidth="2" />
                      <rect x="-12" y="-7" width="16" height="14" fill="#44403c" />
                      <line x1="-4" y1="-7" x2="-4" y2="-32" stroke="#e7e5e4" strokeWidth="1.8" />
                      <line x1="-4" y1="7" x2="-4" y2="32" stroke="#e7e5e4" strokeWidth="1.8" />
                      <line x1="32" y1="0" x2="54" y2="0" stroke="#e7e5e4" strokeWidth="1.8" />
                    </g>
                  )}
                </svg>
              )}
              <div className="text-[11px] italic text-stone-600 mt-1.5 font-editorial">
                {edition.isManned || edition.isLunar
                  ? `Archival transmission from ${edition.missionName}.`
                  : `Artist's wire engraving of unmanned ${edition.missionName} in Earth orbit.`}
              </div>
            </div>
            <div className="sm:col-span-7 space-y-3">
              <p className="font-editorial text-sm sm:text-base leading-relaxed text-stone-800">
                {edition.body}
              </p>

              <div className="p-3 bg-stone-900/10 border border-stone-800/30 rounded font-mono-tabular text-xs space-y-1">
                <div>
                  <strong>MISSION:</strong> {edition.missionName}
                </div>
                <div>
                  <strong>PRESTIGE IMPACT:</strong>{' '}
                  {edition.prestigeDelta >= 0 ? `+${edition.prestigeDelta}` : edition.prestigeDelta} PR
                </div>
                {edition.milestones.length > 0 && (
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold pt-1">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>{edition.milestones.join(' • ')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
