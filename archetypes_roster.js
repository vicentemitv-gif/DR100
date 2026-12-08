/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — SURVIVOR ARCHETYPES & ROSTER (v3.3.0)
 * ============================================================================
 */
(function () {
  const ARCHETYPES = {
    medic: {
      id: 'medic',
      name: 'Field Medic',
      roleBadge: 'SURVIVAL // HEALER',
      difficultyBadge: 'RECOMMENDED',
      tagline: 'Former trauma surgeon. Medical kits heal +15 HP and cure +10% more infection. Starts with extra meds.',
      bonusLabel: '+15 Med Heal • -10% Extra Inf Cure',
      backstory: 'As St. Mercy’s Chief Trauma Surgeon on Day Zero, you stayed behind to evacuate ICU patients while your research partner Dr. Vance vanished into Bio-Sublevel 4 with the only prototype pathogen stabilizer.',
      progressionRule: 'PROGRESSION: +15 Med Heal & -10% Extra Inf Cure • Carries up to 5 Medkits • Unlocks Bio-Pulse Injector Lance & St. Mercy Hazmat Rig.',
      thumbUrl: './images/thumb/medic-thumb.png',
      hostedThumbUrl: 'https://deadreckoning100.gamer.gd/images/medic.png',
      fallbackThumbUrl: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%231b262c'/%3E%3Crect x='26' y='12' width='12' height='40' fill='%2334d399'/%3E%3Crect x='12' y='26' width='40' height='12' fill='%2334d399'/%3E%3C/svg%3E",
      medsCap: 5,
      ammoCap: 25,
      startStats: { health: 100, stamina: 85, hydration: 85, morale: 85, infection: 0, morality: 10, trauma: 0 },
      startInv: { food: 4, water: 2, meds: 5, ammo: 12, scrap: 3, defense: 20 },
      startWeaponId: 'wpn_medic_baton',
      startArmorId: 'arm_medic_vest',
      quip: '"Keep pressure on the wound—we survive this one heartbeat at a time."'
    },
    scavenger: {
      id: 'scavenger',
      name: 'Urban Scavenger',
      roleBadge: 'STEALTH // LOOTER',
      difficultyBadge: 'AGILE',
      tagline: 'Agile urban courier. +4 bonus to Stealth & Evade D20 rolls and finds bonus food/scrap on loot runs.',
      bonusLabel: '+4 Stealth/Evade D20 • +1 Loot Bonus',
      backstory: 'A rooftop bike-messenger who mapped every storm drain, skybridge, and contraband drop in Sector 9 before the quarantine walls sealed shut.',
      progressionRule: 'PROGRESSION: +4 Stealth/Evade D20 & +1 Bonus Food/Scrap on loot runs • Starts with Archery Quiver (12 Arrows) • Excels at rapid building sweeps.',
      thumbUrl: './images/thumb/scavenger-thumb.png',
      hostedThumbUrl: 'https://deadreckoning100.gamer.gd/images/urban.png',
      fallbackThumbUrl: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23232528'/%3E%3Cpolygon points='32,10 52,50 12,50' fill='%23fbbf24'/%3E%3C/svg%3E",
      medsCap: 3,
      ammoCap: 25,
      startStats: { health: 95, stamina: 95, hydration: 85, morale: 85, infection: 0, morality: 0, trauma: 0 },
      startInv: { food: 5, water: 2, meds: 3, ammo: 12, scrap: 5, defense: 18 },
      startWeaponId: 'wpn_scav_crowbar',
      startArmorId: 'arm_scav_jacket',
      quip: '"Quiet boots, light pack, eyes on the rooftops."'
    },
    veteran: {
      id: 'veteran',
      name: 'Veteran Marksman',
      roleBadge: 'BALLISTICS // DPS',
      difficultyBadge: 'COMBAT',
      tagline: 'Battle-tested marksman. Deals +8 Ranged DMG, gains +3 Headshot/Crit D20 bonus, and carries 2 rifle magazines.',
      bonusLabel: '+8 Ranged DMG • +3 Headshot D20',
      backstory: 'Former 3rd Recon designated marksman who refused evacuation orders to hold the Pier 4 ferry corridor until the last civilian boats cleared the harbor.',
      progressionRule: 'PROGRESSION: +8 Ranged DMG & +3 Headshot/Crit D20 • Carries 2 Rifle Magazines (32 rounds) • Unlocks Overmatch Marksman DMR.',
      thumbUrl: './images/thumb/marksman-thumb.png',
      hostedThumbUrl: 'https://deadreckoning100.gamer.gd/images/marksman.png',
      fallbackThumbUrl: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%231e242b'/%3E%3Ccircle cx='32' cy='32' r='20' fill='none' stroke='%2338bdf8' stroke-width='4'/%3E%3Ccircle cx='32' cy='32' r='5' fill='%2338bdf8'/%3E%3C/svg%3E",
      medsCap: 3,
      ammoCap: 60,
      startStats: { health: 100, stamina: 85, hydration: 85, morale: 80, infection: 0, morality: 0, trauma: 5 },
      startInv: { food: 4, water: 2, meds: 3, ammo: 32, scrap: 3, defense: 22 },
      startWeaponId: 'wpn_vet_carbine',
      startArmorId: 'arm_vet_rig',
      quip: '"One clean shot saves ten panicked ones."'
    },
    engineer: {
      id: 'engineer',
      name: 'Combat Engineer',
      roleBadge: 'FORTIFY // TANK',
      difficultyBadge: 'BASTION',
      tagline: 'Improvised fortifications grant +10 extra Defense, gear repairs restore +15% more durability, +5 Melee DMG.',
      bonusLabel: '+10 Fortify Def • +5 Melee DMG',
      backstory: 'Municipal structural and power-grid specialist who turned the Ironworks Fabrication Bay into an electrified bastion during the Day Zero riots.',
      progressionRule: 'PROGRESSION: +10 Fortify Defense, +15% Gear Repair & +5 Melee DMG • Starts with 6 Alloy Scrap • Excels at basecamp upgrades & armor.',
      thumbUrl: './images/thumb/engineer-thumb.png',
      hostedThumbUrl: 'https://deadreckoning100.gamer.gd/images/scrap.png',
      fallbackThumbUrl: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%2326221e'/%3E%3Crect x='16' y='16' width='32' height='32' fill='none' stroke='%23fb923c' stroke-width='5'/%3E%3C/svg%3E",
      medsCap: 3,
      ammoCap: 60,
      startStats: { health: 105, stamina: 85, hydration: 85, morale: 85, infection: 0, morality: 5, trauma: 0 },
      startInv: { food: 4, water: 2, meds: 3, ammo: 16, scrap: 6, defense: 26 },
      startWeaponId: 'wpn_eng_wrench',
      startArmorId: 'arm_eng_apron',
      quip: '"Give me two scrap plates and ten minutes—nothing gets through that door."'
    }
  };

  /* ==================== ARCHETYPE + STARTING LOCATION PROLOGUES & EPILOGUES ==================== */
  const ZONE_PROLOGUE_HOOKS = {
    st_mercy_clinic: {
      arrival: 'Emergency generators flicker across the blood-streaked triage bay of St. Mercy Clinic as the outer quarantine blast doors lock shut behind you. With sirens wailing across Sector 9 and sterile cabinets half-looted, your 100-day vigil begins among flickering surgical lamps and bolted ICU corridors.',
      deathSuffix: 'Your journey ended not far from the quarantine halls of St. Mercy—where your dog-eared medical logbook was later found beside an empty syringe tray.',
      victorySuffix: 'When Extraction Chopper Charlie lifted off over the quarantine wall, you carried St. Mercy’s surviving patient registry and pathogen research out of Sector 9 forever.'
    },
    rooftop_skyline: {
      arrival: 'Cold dawn wind whips across the solar arrays of Skyline Rooftop Relay as you peer down into the fog-choked canyons of Sector 9. High above the street-level groans, your makeshift catwalk outpost offers a commanding view of every flare, convoy, and creeping horde below.',
      deathSuffix: 'Above the clouds on Skyline Relay, your rooftop signal beacon kept blinking into the empty fog long after your radio went silent.',
      victorySuffix: 'Guided by your rooftop signal flares, Extraction Chopper Charlie touched down cleanly—immortalizing you as the watchful ghost of Skyline Relay.'
    },
    pier4_checkpoint: {
      arrival: 'Black river swells slap against the rusted bulkheads of Pier 4 Harbor Checkpoint as the last military evacuation barge pulls into the mist. Left behind on the sandbagged drydock with locked ordnance lockers and a hundred days until the next extraction window, you chamber a round and take watch.',
      deathSuffix: 'Along the rain-lashed pilings of Pier 4, the river tide washed over the sandbags where you made your final stand.',
      victorySuffix: 'On Day 100, you stood right where the evacuation had abandoned you—greeting Extraction Chopper Charlie on Helipad Charlie with weapon raised and pack intact.'
    },
    iron_fab_bay: {
      arrival: 'Sparks from a dying arc-welder illuminate the towering steel gantries of Ironworks Fabrication Bay as you bolt the foundry’s blast shutters from the inside. Surrounded by raw alloy, heavy tools, and the distant clang of shamblers against sheet metal, you begin forging your survival.',
      deathSuffix: 'Inside the silent foundry of Ironworks Bay, your reinforced steel barricades stood unbroken long after your final breath.',
      victorySuffix: 'Leaving behind a fortified steel bastion that sheltered future survivors, you boarded Extraction Chopper Charlie on Day 100 as the master builder of Sector 9.'
    },
    subway_concourse: {
      arrival: 'Distant water drips onto the third rail of Silver-Line Subway Vault as your flashlight sweeps across derailed relief cars and chalk-marked tunnel walls. Hidden beneath the ruined avenues of Sector 9, you tighten your pack straps and step out into the subterranean dark.',
      deathSuffix: 'Deep within the echoing tunnels of the Silver-Line Metro, your chalk trail ended beside a barricaded maintenance alcove.',
      victorySuffix: 'Emerging from the subterranean shadows of the Silver-Line into the Day 100 dawn, you boarded Extraction Chopper Charlie having outsmarted every predator in Sector 9.'
    }
  };

  function buildSurvivorPrologueStory(archetypeId = 'medic', survivorName = 'Mercer', startZoneId = 'st_mercy_clinic') {
    const arch = ARCHETYPES[archetypeId] || ARCHETYPES.medic;
    const zoneHook = ZONE_PROLOGUE_HOOKS[startZoneId] || ZONE_PROLOGUE_HOOKS.st_mercy_clinic;
    const callsign = (survivorName || 'Mercer').trim() || 'Mercer';

    const archetypeIntros = {
      medic: `Before the Sector 9 containment wall sealed, ${callsign} worked double shifts as St. Mercy’s Chief Trauma Surgeon—refusing the final airlift to stabilize critical ICU patients while Dr. Vance vanished into the quarantine sublevels with the prototype pathogen stabilizer.`,
      scavenger: `Before the Sector 9 containment wall sealed, ${callsign} was the fastest rooftop bike-courier in the district—memorizing every storm drain, skybridge, and contraband stash long before the military locked the perimeter gates.`,
      veteran: `Before the Sector 9 containment wall sealed, ${callsign} served as a 3rd Recon designated marksman—holding the harbor evacuation corridor alone until the last civilian ferries cleared the river, trading an extraction seat for lives saved.`,
      engineer: `Before the Sector 9 containment wall sealed, ${callsign} kept Sector 9’s municipal power grid and floodgates running—turning raw scrap, arc-welders, and concrete barriers into the only thing standing between the living and the infected.`
    };

    return {
      title: `PROLOGUE // ${callsign.toUpperCase()} — ${arch.name.toUpperCase()}`,
      subtitle: 'DAY 00 // SECTOR 9 CONTAINMENT BREACH',
      storyText: `${archetypeIntros[arch.id] || archetypeIntros.medic}\n\n${zoneHook.arrival}\n\nCommand’s automated broadcast repeats on a loop: "Quarantine extraction window locked for 100 days. Survive until Day 100."`
    };
  }

  function buildSurvivorEndgameEpilogue(s, victory, baseCauseText) {
    if (!s) return baseCauseText || '';
    const arch = ARCHETYPES[s.archetype] || ARCHETYPES.medic;
    const startZoneId = (Array.isArray(s.visitedZones) && s.visitedZones[0]) || s.currentZone || 'st_mercy_clinic';
    const zoneHook = ZONE_PROLOGUE_HOOKS[startZoneId] || ZONE_PROLOGUE_HOOKS.st_mercy_clinic;
    const callsign = s.survivorName || 'Mercer';
    const mor = (s.stats && typeof s.stats.morality === 'number') ? s.stats.morality : 0;
    const bossesKilled = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds.length : 0;

    if (victory) {
      const archLegacy = {
        medic: `Over 100 grueling days, ${callsign} turned medical triage into Sector 9’s lifeline—proving that compassion and surgical grit could outlast the deadliest outbreak.`,
        scavenger: `Over 100 grueling days, ${callsign} mapped every shadow and rooftop in Sector 9—outwitting hordes, raiders, and apex predators alike.`,
        veteran: `Over 100 grueling days, ${callsign} held the line with unmatched marksmanship and iron discipline—clearing ${bossesKilled} apex threat(s) on the road to extraction.`,
        engineer: `Over 100 grueling days, ${callsign} rebuilt hope out of scrap iron and reinforced concrete—turning Sector 9’s ruins into an unbreakable bastion.`
      };
      const moralNote = mor >= 15
        ? 'Fellow survivors remembered you as a beacon of mercy who never abandoned the helpless.'
        : mor <= -15
          ? 'Those who survived in your wake spoke of your ruthless pragmatism in hushed whispers.'
          : 'You walked the razor’s edge between mercy and necessity to make it home alive.';

      return `${baseCauseText}\n\n${archLegacy[arch.id] || archLegacy.medic} ${moralNote}\n\n${zoneHook.victorySuffix}`;
    }

    const archFallen = {
      medic: `Even with a surgeon’s resolve, ${callsign} finally succumbed on Day ${s.day} after fighting tirelessly against trauma and infection.`,
      scavenger: `On Day ${s.day}, Sector 9’s shifting dangers finally caught up with ${callsign}—leaving an unfinished map and a half-packed courier bag in the ruins.`,
      veteran: `On Day ${s.day}, ${callsign} fell with barrel hot and boots planted—having fought every step of the way through Sector 9.`,
      engineer: `On Day ${s.day}, even ${callsign}’s improvised armor and fortifications could no longer hold back the relentless tide of Sector 9.`
    };

    return `${baseCauseText}\n\n${archFallen[arch.id] || archFallen.medic} ${zoneHook.deathSuffix}`;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ARCHETYPES = ARCHETYPES;
  root.ZONE_PROLOGUE_HOOKS = ZONE_PROLOGUE_HOOKS;
  root.buildSurvivorPrologueStory = buildSurvivorPrologueStory;
  root.buildSurvivorEndgameEpilogue = buildSurvivorEndgameEpilogue;
  if (!root.SECTOR_9_MAP_ZONES) {
    root.SECTOR_9_MAP_ZONES = [];
    root.MAP_ZONE_BY_ID = new Map();
  }
})();