import type { AgencyId, HardwareItem } from '@ris/engine';

interface Props {
  hw: HardwareItem;
  agency: AgencyId;
}

export function HardwareBlueprintSvg({ hw, agency }: Props) {
  const stroke = agency === 'usa' ? '#38bdf8' : '#34d399';
  const fill = '#081224';

  const renderShape = () => {
    if (hw.id.includes('probe_deepspace')) {
      return (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <ellipse cx="44" cy="24" rx="16" ry="7" />
          <line x1="44" y1="31" x2="44" y2="54" />
          <line x1="44" y1="40" x2="72" y2="48" />
          <line x1="44" y1="40" x2="14" y2="50" />
          <rect x="38" y="34" width="12" height="10" rx="2" />
        </g>
      );
    }
    if (hw.category === 'probe') {
      return agency === 'ussr' && hw.id === 'probe_orbital' ? (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <line x1="44" y1="32" x2="14" y2="54" />
          <line x1="44" y1="32" x2="22" y2="58" />
          <line x1="44" y1="32" x2="68" y2="56" />
          <circle cx="44" cy="30" r="12" />
          <circle cx="40" cy="26" r="2.5" fill={stroke} />
        </g>
      ) : (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <rect x="24" y="26" width="40" height="12" rx="6" />
          <line x1="44" y1="26" x2="44" y2="10" />
          <line x1="44" y1="38" x2="44" y2="54" />
          <line x1="64" y1="32" x2="78" y2="32" />
          <rect x="38" y="26" width="10" height="12" fill={stroke} fillOpacity="0.25" />
        </g>
      );
    }
    if (hw.id === 'rocket_booster') {
      return (
        <g stroke="#f59e0b" strokeWidth="1.6" fill={fill}>
          <rect x="26" y="16" width="10" height="36" rx="2" />
          <polygon points="26,16 31,8 36,16" />
          <rect x="52" y="16" width="10" height="36" rx="2" />
          <polygon points="52,16 57,8 62,16" />
          <line x1="36" y1="34" x2="52" y2="34" strokeDasharray="3 2" />
        </g>
      );
    }
    if (hw.category === 'rocket') {
      const w = hw.id === 'rocket_mega' ? 20 : hw.id === 'rocket_3stage' ? 16 : 12;
      return (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <polygon points={`${44 - w / 2},18 44,6 ${44 + w / 2},18`} />
          <rect x={44 - w / 2} y="18" width={w} height="34" />
          <line x1={44 - w / 2} y1="32" x2={44 + w / 2} y2="32" strokeOpacity="0.6" />
          <polygon points={`${44 - w / 2},42 ${44 - w / 2 - 7},54 ${44 - w / 2},52`} />
          <polygon points={`${44 + w / 2},42 ${44 + w / 2 + 7},54 ${44 + w / 2},52`} />
        </g>
      );
    }
    if (hw.id === 'manned_shuttle') {
      return (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <path d="M 44 8 L 51 22 L 70 46 L 51 46 L 49 54 L 39 54 L 37 46 L 18 46 L 37 22 Z" />
          <line x1="44" y1="16" x2="44" y2="52" strokeOpacity="0.5" />
        </g>
      );
    }
    if (hw.id.includes('lm') || hw.id.includes('mars_lander')) {
      const col = hw.id.includes('mars') ? '#fb923c' : '#eab308';
      return (
        <g stroke={col} strokeWidth="1.6" fill={fill}>
          <rect x="33" y="14" width="22" height="16" rx="4" />
          <rect x="28" y="30" width="32" height="12" rx="2" />
          <line x1="30" y1="42" x2="20" y2="54" />
          <line x1="58" y1="42" x2="68" y2="54" />
          <line x1="16" y1="54" x2="24" y2="54" />
          <line x1="64" y1="54" x2="72" y2="54" />
        </g>
      );
    }
    if (hw.category === 'manned') {
      return (
        <g stroke={stroke} strokeWidth="1.6" fill={fill}>
          <polygon points="34,36 44,12 54,36" />
          <rect x="32" y="36" width="24" height="14" rx="2" />
          <circle cx="44" cy="27" r="3" fill={stroke} />
          <line x1="44" y1="12" x2="44" y2="5" stroke="#ef4444" />
        </g>
      );
    }
    if (hw.id === 'misc_station') {
      return (
        <g stroke={stroke} strokeWidth="1.5" fill={fill}>
          <rect x="36" y="16" width="16" height="32" rx="3" />
          <rect x="10" y="24" width="24" height="12" fill={stroke} fillOpacity="0.2" />
          <rect x="54" y="24" width="24" height="12" fill={stroke} fillOpacity="0.2" />
        </g>
      );
    }
    // Misc (EVA, Docking, Kicker)
    return (
      <g stroke={stroke} strokeWidth="1.6" fill={fill}>
        <circle cx="44" cy="32" r="14" />
        <circle cx="44" cy="32" r="6" strokeDasharray="3 2" />
        <line x1="22" y1="32" x2="30" y2="32" />
        <line x1="58" y1="32" x2="66" y2="32" />
      </g>
    );
  };

  return (
    <div className="w-20 h-16 shrink-0 rounded-xl bg-[#060f1e] border border-sky-500/25 blueprint-grid flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 88 64" className="w-full h-full">
        {renderShape()}
      </svg>
    </div>
  );
}
