import type { AgencyId } from '@ris/engine';

interface Props {
  missionId: number;
  missionName: string;
  agency: AgencyId;
  outcome: 'success' | 'partial' | 'aborted' | 'catastrophe';
}

export function MissionPatchSvg({ missionId, missionName, agency, outcome }: Props) {
  const ringColor =
    outcome === 'catastrophe'
      ? '#ef4444'
      : agency === 'usa'
        ? '#38bdf8'
        : '#34d399';
  const fillBg = agency === 'usa' ? '#0b1b36' : '#12261e';
  const shortCode = `M-${String(missionId).padStart(2, '0')}`;

  return (
    <svg
      viewBox="0 0 80 80"
      className="w-16 h-16 shrink-0 drop-shadow-md"
      aria-label={`Mission patch for ${missionName}`}
    >
      <circle cx="40" cy="40" r="37" fill={fillBg} stroke={ringColor} strokeWidth="3.5" />
      <circle cx="40" cy="40" r="31" fill="none" stroke="#f59e0b" strokeOpacity="0.65" strokeWidth="1" strokeDasharray="3 2" />
      {/* Orbit arc */}
      <ellipse cx="40" cy="40" rx="22" ry="9" fill="none" stroke={ringColor} strokeWidth="1.5" transform="rotate(-28 40 40)" />
      {/* Mini planet / Moon */}
      <circle cx="54" cy="26" r="5" fill="#f8fafc" opacity="0.9" />
      <circle cx="26" cy="52" r="7" fill={agency === 'usa' ? '#0284c7' : '#059669'} />
      {/* Mission Number */}
      <text x="40" y="44" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold" fontFamily="monospace">
        {shortCode}
      </text>
    </svg>
  );
}
