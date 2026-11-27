import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const gamedataDir = resolve(repoRoot, 'data/gamedata');
const outDir = resolve(__dirname, '../packages/engine/src/data');

mkdirSync(outDir, { recursive: true });

function unwrapValues(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj)
    .filter((k) => k.startsWith('value'))
    .sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)))
    .map((k) => obj[k]);
}

// 1. Normalize mission.json
const rawMissions = JSON.parse(readFileSync(resolve(gamedataDir, 'mission.json'), 'utf-8'));
const missions = rawMissions.missionData
  .filter((m) => m.Index > 0)
  .map((m) => ({
    id: m.Index,
    name: m.Name,
    abbr: m.Abbr,
    code: m.Code,
    days: m.Days,
    duration: m.Dur,
    docking: m.Doc,
    eva: m.EVA,
    lm: m.LM,
    joint: m.Jt,
    lunar: m.Lun,
    minCrew: m.mCrew,
    prestigeCategories: unwrapValues(m.PCat).filter((v) => v >= 0),
  }));

writeFileSync(resolve(outDir, 'missions.json'), JSON.stringify(missions, null, 2));

// 2. Normalize downgrades.json
const rawDowngrades = JSON.parse(readFileSync(resolve(gamedataDir, 'downgrades.json'), 'utf-8'));
const downgrades = {};
for (const entry of rawDowngrades.missions) {
  downgrades[entry.mission] = entry.downgrades.filter((d) => d > 0);
}
writeFileSync(resolve(outDir, 'downgrades.json'), JSON.stringify(downgrades, null, 2));

// 3. Normalize roster.json
const rawRoster = JSON.parse(readFileSync(resolve(gamedataDir, 'roster.json'), 'utf-8'));
const roster = {
  usa: rawRoster[0].groups.map((g, idx) => ({
    group: idx + 1,
    entries: g.entries.map((e, i) => ({
      id: `usa-g${idx + 1}-${i}`,
      name: e.name,
      sex: e.sex,
      capsule: e.capsule,
      lunar: e.lunar,
      eva: e.eva,
      docking: e.docking,
      endurance: e.endurance,
    })),
  })),
  ussr: rawRoster[1].groups.map((g, idx) => ({
    group: idx + 1,
    entries: g.entries.map((e, i) => ({
      id: `ussr-g${idx + 1}-${i}`,
      name: e.name,
      sex: e.sex,
      capsule: e.capsule,
      lunar: e.lunar,
      eva: e.eva,
      docking: e.docking,
      endurance: e.endurance,
    })),
  })),
};
writeFileSync(resolve(outDir, 'roster.json'), JSON.stringify(roster, null, 2));

// 4. Normalize event.json (seasonal news cards)
const rawEvents = JSON.parse(readFileSync(resolve(gamedataDir, 'event.json'), 'utf-8'));
const usEvents = Array.isArray(rawEvents.us_event) ? rawEvents.us_event : [];
const events = usEvents
  .slice(2)
  .filter((line) => typeof line === 'string' && line.length > 30 && !/\b[defghijm]\b/.test(line))
  .map((line, idx) => ({
    id: idx + 1,
    text: line.replace(/x/g, '').replace(/\s+/g, ' ').trim(),
  }));
writeFileSync(resolve(outDir, 'events.json'), JSON.stringify(events, null, 2));

console.log(
  `[normalize-data] Exported ${missions.length} missions, ${Object.keys(downgrades).length} downgrade chains, ` +
    `${roster.usa.reduce((s, g) => s + g.entries.length, 0)} US / ${roster.ussr.reduce((s, g) => s + g.entries.length, 0)} USSR crew, ` +
    `${events.length} events.`
);
