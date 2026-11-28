import type { AgencyId, Astronaut } from '@ris/engine';

interface Props {
  astro: Astronaut;
  agency: AgencyId;
}

export function AstronautPortraitSvg({ astro, agency }: Props) {
  const isUS = agency === 'usa';
  const isHero = astro.perks.includes('Moonwalker') || astro.perks.includes('National Hero');
  const isDead = astro.status === 'deceased';

  // Deterministic visual variety from astronaut name
  let hash = 0;
  for (let i = 0; i < astro.name.length; i++) hash = (hash * 33 + astro.name.charCodeAt(i)) % 997;

  const skinTones = ['#f3d2b3', '#e8be96', '#d4a373', '#c68b59', '#f6dcc4'];
  const hairTones = ['#292524', '#44403c', '#78350f', '#1c1917', '#57534e'];
  const skin = skinTones[hash % skinTones.length];
  const hair = hairTones[(hash >> 2) % hairTones.length];

  const suitColor = isUS ? '#e2e8f0' : '#ea580c';
  const suitTrim = isUS ? '#0284c7' : '#facc15';
  const ringBorder = isDead
    ? 'border-rose-500/60 grayscale'
    : isHero
      ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
      : isUS
        ? 'border-sky-400/50'
        : 'border-emerald-400/50';

  return (
    <div
      className={`w-12 h-12 shrink-0 rounded-xl overflow-hidden border-2 bg-gradient-to-b from-slate-800 to-slate-950 ${ringBorder}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Background halo */}
        <circle cx="32" cy="24" r="22" fill={isUS ? '#0c4a6e' : '#064e3b'} opacity="0.45" />
        {/* Flight Suit Shoulders */}
        <path d="M 10 64 C 12 46 22 44 32 44 C 42 44 52 46 54 64 Z" fill={suitColor} />
        <rect x="24" y="45" width="16" height="5" rx="2" fill={suitTrim} />
        {/* Helmet Shell */}
        <circle cx="32" cy="28" r="16" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
        {/* Visor Cavity */}
        <ellipse cx="32" cy="29" rx="11.5" ry="10.5" fill="#1e293b" />
        {/* Face */}
        <ellipse cx="32" cy="30" rx="8.5" ry="8.5" fill={skin} />
        {/* Hair */}
        <path d="M 24 27 C 24 21 40 21 40 27 C 37 24 27 24 24 27 Z" fill={hair} />
        {/* Eyes */}
        <circle cx="29" cy="30" r="1.1" fill="#0f172a" />
        <circle cx="35" cy="30" r="1.1" fill="#0f172a" />
        {/* Visor Glare */}
        <path d="M 24 24 Q 27 21 31 22" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" fill="none" />
      </svg>
    </div>
  );
}
