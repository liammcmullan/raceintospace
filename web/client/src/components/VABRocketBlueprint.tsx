import type { AgencyId, HardwareItem, VehicleStack } from '@ris/engine';

interface Props {
  agency: AgencyId;
  vehicle: VehicleStack;
  hardware: HardwareItem[];
}

export function VABRocketBlueprint({ agency, vehicle, hardware }: Props) {
  const byId = (id?: string) => (id ? hardware.find((h) => h.id === id) : undefined);

  const rocket = byId(vehicle.rocketId);
  const booster = byId(vehicle.boosterId);
  const capsule = byId(vehicle.capsuleId);
  const probe = byId(vehicle.probeId);
  const lm = byId(vehicle.lmId);
  const kicker = byId(vehicle.kickerId);

  const accent = agency === 'usa' ? '#38bdf8' : '#34d399';
  const rocketHeight =
    rocket?.id === 'rocket_mega'
      ? 110
      : rocket?.id === 'rocket_3stage'
        ? 98
        : rocket?.id === 'rocket_2stage'
          ? 80
          : 66;
  const rocketWidth =
    rocket?.id === 'rocket_mega'
      ? 40
      : rocket?.id === 'rocket_3stage'
        ? 34
        : rocket?.id === 'rocket_2stage'
          ? 26
          : 22;

  const baseY = 235;
  const rocketTopY = baseY - rocketHeight;
  const kickerHeight = kicker ? 22 : 0;
  const lmHeight = lm ? 28 : 0;
  const topStageY = rocketTopY - kickerHeight - lmHeight;

  return (
    <div className="p-3 rounded-xl bg-[#06101f] border border-sky-500/25 blueprint-grid">
      <div className="flex items-center justify-between text-[10px] font-mono-tabular text-sky-400 uppercase mb-1">
        <span>VAB Schematic Stack</span>
        <span>{agency === 'usa' ? 'USA SPEC' : 'OKB-1 SPEC'}</span>
      </div>

      <svg viewBox="0 0 280 255" className="w-full h-52">
        {/* Ground pad baseline */}
        <line x1="30" y1={baseY + 4} x2="250" y2={baseY + 4} stroke="#38bdf8" strokeOpacity="0.35" strokeDasharray="4 4" />

        {/* Rocket Stage */}
        {rocket ? (
          <g>
            {/* Strap-on boosters */}
            {booster && (
              <g>
                <rect
                  x={140 - rocketWidth / 2 - 12}
                  y={baseY - rocketHeight * 0.65}
                  width="10"
                  height={rocketHeight * 0.65}
                  rx="2"
                  fill="#0f172a"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                />
                <rect
                  x={140 + rocketWidth / 2 + 2}
                  y={baseY - rocketHeight * 0.65}
                  width="10"
                  height={rocketHeight * 0.65}
                  rx="2"
                  fill="#0f172a"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Main Core Body */}
            <rect
              x={140 - rocketWidth / 2}
              y={rocketTopY}
              width={rocketWidth}
              height={rocketHeight}
              rx="2"
              fill="#0f172a"
              stroke={accent}
              strokeWidth="1.8"
            />
            {/* Stage divider lines */}
            <line
              x1={140 - rocketWidth / 2}
              y1={rocketTopY + rocketHeight * 0.45}
              x2={140 + rocketWidth / 2}
              y2={rocketTopY + rocketHeight * 0.45}
              stroke={accent}
              strokeOpacity="0.5"
            />
            {/* Engine bells */}
            <polygon
              points={`${140 - rocketWidth / 3},${baseY} ${140 - rocketWidth / 2},${baseY + 8} ${140 + rocketWidth / 2},${baseY + 8} ${140 + rocketWidth / 3},${baseY}`}
              fill="#334155"
              stroke={accent}
              strokeWidth="1"
            />
            {/* Callout */}
            <line x1={140 + rocketWidth / 2 + 12} y1={rocketTopY + rocketHeight / 2} x2="205" y2={rocketTopY + rocketHeight / 2} stroke="#64748b" />
            <text x="208" y={rocketTopY + rocketHeight / 2 + 3} fill="#e2e8f0" fontSize="9" fontFamily="monospace">
              {rocket.name}
            </text>
          </g>
        ) : (
          <text x="140" y="150" textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="monospace">
            NO LAUNCH ROCKET
          </text>
        )}

        {/* Kicker Stage */}
        {kicker && rocket && (
          <g>
            <rect
              x={140 - 11}
              y={rocketTopY - kickerHeight}
              width="22"
              height={kickerHeight}
              fill="#1e293b"
              stroke="#fbbf24"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Lunar Module Fairing */}
        {lm && rocket && (
          <g>
            <polygon
              points={`${140 - 14},${rocketTopY - kickerHeight} ${140 - 10},${topStageY} ${140 + 10},${topStageY} ${140 + 14},${rocketTopY - kickerHeight}`}
              fill="#1e293b"
              stroke="#eab308"
              strokeWidth="1.5"
            />
            <line x1="156" y1={topStageY + 14} x2="205" y2={topStageY + 14} stroke="#eab308" strokeOpacity="0.6" />
            <text x="208" y={topStageY + 17} fill="#fde047" fontSize="9" fontFamily="monospace">
              {lm.name}
            </text>
          </g>
        )}

        {/* Capsule or Probe Nosecone */}
        {rocket && (capsule || probe) && (
          <g>
            {capsule ? (
              <>
                <polygon
                  points={`${140 - 11},${topStageY} 140,${topStageY - 26} ${140 + 11},${topStageY}`}
                  fill="#f8fafc"
                  stroke={accent}
                  strokeWidth="1.5"
                />
                {/* Escape Tower */}
                <line x1="140" y1={topStageY - 26} x2="140" y2={topStageY - 40} stroke="#ef4444" strokeWidth="2" />
                <line x1="126" y1={topStageY - 12} x2="72" y2={topStageY - 12} stroke="#38bdf8" strokeOpacity="0.7" />
                <text x="12" y={topStageY - 9} fill="#f8fafc" fontSize="9" fontFamily="monospace">
                  {capsule.name}
                </text>
              </>
            ) : (
              <>
                <circle cx="140" cy={topStageY - 12} r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
                <line x1="140" y1={topStageY - 21} x2="140" y2={topStageY - 34} stroke="#38bdf8" strokeWidth="1.2" />
                <line x1="131" y1={topStageY - 12} x2="72" y2={topStageY - 12} stroke="#38bdf8" strokeOpacity="0.7" />
                <text x="12" y={topStageY - 9} fill="#38bdf8" fontSize="9" fontFamily="monospace">
                  {probe?.name}
                </text>
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
