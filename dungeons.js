/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — SUBLEVEL DUNGEONS MODULE (v3.2.0)
 *   - Structure-Scaled Dungeon Floors (3 to 6 Sublevels per Sector Structure)
 *   - Locked Security Rooms & Keycard / Skeleton Key Scavenging
 *   - Randomized Floor & Wing Dungeon Mini-Boss Encounters
 * ============================================================================
 */
(function () {
  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const SECTOR_9_DUNGEONS = [
    {
      id: 'dng_rooftop_penthouse',
      zoneId: 'rooftop_skyline',
      name: 'Skyline Relay Penthouse & Comms Tower',
      structureType: 'HIGH-RISE RELAY',
      maxFloors: 3,
      difficultyRating: '3 FLOORS • MODERATE',
      hazard: 'HIGH WIND & SNIPER PERCHES',
      desc: 'Three interconnected executive comms floors above Sector 9. Search server suites for encrypted keycards to unlock the Broadcast Vault.',
      lootTiersByFloor: {
        1: ['common', 'uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare', 'legendary']
      },
      enemies: [
        { id: 'dng_sky_spotter', name: 'Penthouse Recon Marksman', category: 'HOSTILE SURVIVORS', tier: 'TOWER GUARD', hp: 52, maxHp: 52, dmg: 14, infRisk: 0, speedDC: 12, loot: { ammo: 6, scrap: 2, morale: 12 } },
        { id: 'dng_sky_leaper', name: 'Gale-Scarred Roof Stalker', category: 'SPECIAL INFECTED', tier: 'AGILE', hp: 50, maxHp: 50, dmg: 13, infRisk: 15, speedDC: 12, loot: { food: 2, water: 1, morale: 12 } }
      ],
      miniBoss: {
        id: 'mboss_skyline_director',
        name: 'WLS-9 Signal Warden (Mini-Boss)',
        category: 'MINI-BOSS // HOSTILE SURVIVORS',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 86,
        maxHp: 86,
        dmg: 16,
        infRisk: 0,
        speedDC: 12,
        loot: { ammo: 10, scrap: 4, meds: 1, morale: 20 }
      }
    },
    {
      id: 'dng_st_mercy_b4',
      zoneId: 'st_mercy_clinic',
      name: 'St. Mercy Bio-Sublevel 4 Containment',
      structureType: 'QUARANTINE HOSPITAL',
      maxFloors: 4,
      difficultyRating: '4 FLOORS • BIO-HAZARD',
      hazard: 'AEROSOL PATHOGEN & CRYO-LEAKS',
      desc: 'Four subterranean quarantine hospital decks descending beneath St. Mercy. Recover Bio-Keycards from triage wards to breach the Cold-Storage Antigen Vault.',
      lootTiersByFloor: {
        1: ['common', 'uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare'],
        4: ['rare', 'legendary']
      },
      enemies: [
        { id: 'dng_mercy_surgeon', name: 'Containment Hazmat Shambler', category: 'SPECIAL INFECTED', tier: 'BIO-WARD', hp: 56, maxHp: 56, dmg: 14, infRisk: 18, speedDC: 11, loot: { meds: 2, scrap: 2, morale: 14 } },
        { id: 'dng_mercy_crawler', name: 'Vented Specimen Crawler', category: 'INFECTED', tier: 'SUBLEVEL', hp: 48, maxHp: 48, dmg: 13, infRisk: 16, speedDC: 12, loot: { meds: 1, water: 1, morale: 12 } }
      ],
      miniBoss: {
        id: 'mboss_mercy_pathologist',
        name: 'Dr. Malakor, Mutated Chief Pathologist (Mini-Boss)',
        category: 'MINI-BOSS // SPECIAL INFECTED',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 96,
        maxHp: 96,
        dmg: 17,
        infRisk: 22,
        speedDC: 12,
        loot: { vaccines: 1, meds: 2, scrap: 4, morale: 22 }
      }
    },
    {
      id: 'dng_subway_metro',
      zoneId: 'subway_concourse',
      name: 'Silver-Line Deep Metro & Maintenance Labyrinth',
      structureType: 'SUBTERRANEAN TRANSIT',
      maxFloors: 4,
      difficultyRating: '4 FLOORS • SPORE DARK',
      hazard: 'FLOODED TUNNELS & SPORE CLUSTERS',
      desc: 'Four deep rail and aquifer maintenance levels under Sector 9. Search signal booths for Master Rail Keys to unlock sealed FEMA relief cars.',
      lootTiersByFloor: {
        1: ['common', 'uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare'],
        4: ['rare', 'legendary']
      },
      enemies: [
        { id: 'dng_sub_clicker', name: 'Echo-Blind Sub-Rail Clicker', category: 'SPECIAL INFECTED', tier: 'SPORE HOST', hp: 58, maxHp: 58, dmg: 15, infRisk: 18, speedDC: 12, loot: { food: 2, scrap: 3, morale: 14 } },
        { id: 'dng_sub_raider', name: 'Tunnel-Rat Smuggler Guard', category: 'HOSTILE SURVIVORS', tier: 'SMUGGLER', hp: 54, maxHp: 54, dmg: 14, infRisk: 0, speedDC: 12, loot: { ammo: 6, water: 2, morale: 12 } }
      ],
      miniBoss: {
        id: 'mboss_subway_goliath',
        name: 'Conductor-09 Spore Goliath (Mini-Boss)',
        category: 'MINI-BOSS // SPECIAL INFECTED',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 102,
        maxHp: 102,
        dmg: 18,
        infRisk: 20,
        speedDC: 11,
        loot: { food: 3, water: 2, meds: 1, scrap: 4, morale: 22 }
      }
    },
    {
      id: 'dng_neon_undercity',
      zoneId: 'neon_arcade',
      name: 'Neon-Alley Undercity Syndicate Vaults',
      structureType: 'ENTERTAINMENT & BLACK-MARKET',
      maxFloors: 3,
      difficultyRating: '3 FLOORS • BOOBY-TRAPPED',
      hazard: 'TRIPWIRES & SYNDICATE ENFORCERS',
      desc: 'Three hidden sub-basements beneath the Neon Bazaar packed with contraband cages and biometric syndicate safes.',
      lootTiersByFloor: {
        1: ['common', 'uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare', 'legendary']
      },
      enemies: [
        { id: 'dng_neon_bruiser', name: 'Syndicate Pit-Brawler', category: 'HOSTILE SURVIVORS', tier: 'ENFORCER', hp: 56, maxHp: 56, dmg: 15, infRisk: 0, speedDC: 11, loot: { scrap: 3, ammo: 5, morale: 14 } }
      ],
      miniBoss: {
        id: 'mboss_neon_kingpin',
        name: 'Viper-9 Syndicate Vault Boss (Mini-Boss)',
        category: 'MINI-BOSS // HOSTILE SURVIVORS',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 92,
        maxHp: 92,
        dmg: 17,
        infRisk: 0,
        speedDC: 13,
        loot: { scrap: 5, ammo: 8, food: 2, morale: 22 }
      }
    },
    {
      id: 'dng_overpass_silo',
      zoneId: 'overpass_9',
      name: 'Overpass 9 Emergency Civil-Defense Silo',
      structureType: 'HIGHWAY COMMAND BUNKER',
      maxFloors: 4,
      difficultyRating: '4 FLOORS • HEAVY GUARD',
      hazard: 'COLLAPSED RAMPS & RIOT TROOPERS',
      desc: 'Four reinforced concrete highway command decks buried beneath the central Overpass 9 interchange.',
      lootTiersByFloor: {
        1: ['uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare'],
        4: ['rare', 'legendary']
      },
      enemies: [
        { id: 'dng_ovp_riot', name: 'Bunker Riot-Shield Shambler', category: 'SPECIAL INFECTED', tier: 'ARMORED', hp: 62, maxHp: 62, dmg: 15, infRisk: 14, speedDC: 11, loot: { ammo: 7, scrap: 3, morale: 14 } }
      ],
      miniBoss: {
        id: 'mboss_overpass_centurion',
        name: 'Toll-Plaza Iron Centurion (Mini-Boss)',
        category: 'MINI-BOSS // SPECIAL INFECTED',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 106,
        maxHp: 106,
        dmg: 18,
        infRisk: 15,
        speedDC: 12,
        loot: { ammo: 12, scrap: 4, defense: 8, morale: 24 }
      }
    },
    {
      id: 'dng_ironworks_core',
      zoneId: 'iron_fab_bay',
      name: 'Ironworks Deep Foundry & Smelter Core',
      structureType: 'HEAVY INDUSTRIAL FOUNDRY',
      maxFloors: 5,
      difficultyRating: '5 FLOORS • EXTREME HEAT',
      hazard: 'MOLTEN SLAG & ARMORED BRUTES',
      desc: 'Five massive subterranean smelting and fabrication sublevels. Scavenge Foreman Keycards to unlock the Ballistics Alloy Vault on Floor 5.',
      lootTiersByFloor: {
        1: ['uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare'],
        4: ['rare', 'legendary'],
        5: ['legendary', 'mythic']
      },
      enemies: [
        { id: 'dng_iron_welder', name: 'Slag-Armored Foundry Brute', category: 'SPECIAL INFECTED', tier: 'HEAVY', hp: 66, maxHp: 66, dmg: 16, infRisk: 12, speedDC: 11, loot: { scrap: 4, defense: 5, morale: 15 } },
        { id: 'dng_iron_raider', name: 'Reaver Forge-Guard', category: 'HOSTILE SURVIVORS', tier: 'RAIDER', hp: 60, maxHp: 60, dmg: 16, infRisk: 0, speedDC: 12, loot: { ammo: 7, scrap: 4, morale: 14 } }
      ],
      miniBoss: {
        id: 'mboss_ironworks_furnace',
        name: 'Vulcan-04 Slag Juggernaut (Mini-Boss)',
        category: 'MINI-BOSS // SPECIAL INFECTED',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 118,
        maxHp: 118,
        dmg: 19,
        infRisk: 14,
        speedDC: 11,
        loot: { scrap: 7, defense: 10, ammo: 8, morale: 25 }
      }
    },
    {
      id: 'dng_pier4_bunker',
      zoneId: 'pier4_checkpoint',
      name: 'Pier 4 Sub-Surface Naval Command Bunker',
      structureType: 'MILITARY NAVAL CITADEL',
      maxFloors: 6,
      difficultyRating: '6 FLOORS • APEX RAID',
      hazard: 'ELITE SPEC-OPS & APEX MUTANTS',
      desc: 'Six fortified naval drydock sublevels housing Sector 9’s deepest strategic armory. Requires multiple Clearance Keycards to breach the Tier-6 Warhead & Gauss Vault.',
      lootTiersByFloor: {
        1: ['uncommon'],
        2: ['uncommon', 'rare'],
        3: ['rare'],
        4: ['rare', 'legendary'],
        5: ['legendary'],
        6: ['legendary', 'mythic']
      },
      enemies: [
        { id: 'dng_pier_specops', name: 'Drydock Rogue Black-Ops Sentry', category: 'HOSTILE SURVIVORS', tier: 'ELITE', hp: 68, maxHp: 68, dmg: 17, infRisk: 0, speedDC: 13, loot: { ammo: 9, scrap: 3, morale: 16 } },
        { id: 'dng_pier_abom', name: 'Tidal Bio-Abomination', category: 'SPECIAL INFECTED', tier: 'APEX', hp: 72, maxHp: 72, dmg: 18, infRisk: 20, speedDC: 12, loot: { meds: 1, scrap: 4, morale: 18 } }
      ],
      miniBoss: {
        id: 'mboss_pier4_admiral',
        name: 'Commander Vance-Zero, Rogue Naval Warden (Mini-Boss)',
        category: 'MINI-BOSS // HOSTILE SURVIVORS',
        tier: 'DUNGEON MINI-BOSS',
        isMiniBoss: true,
        hp: 128,
        maxHp: 128,
        dmg: 21,
        infRisk: 0,
        speedDC: 13,
        loot: { ammo: 14, grenades: 1, scrap: 6, meds: 2, morale: 28 }
      }
    }
  ];

  const DUNGEON_BY_ID = new Map(SECTOR_9_DUNGEONS.map((d) => [d.id, d]));

  function getDungeonForZone(zoneId) {
    return SECTOR_9_DUNGEONS.find((d) => d.zoneId === zoneId) || SECTOR_9_DUNGEONS[0];
  }

  function buildDungeonFloorPlan(dng, maxFloors) {
    const plan = {};
    const total = maxFloors || (dng && dng.maxFloors) || 3;
    for (let f = 1; f <= total; f++) {
      // Floor 1 has 1 locked room (Wing 3); Floors 2+ have 2 locked rooms (Wing 2 & Wing 3)
      const lockedWings = f === 1 ? [2] : [1, 2];
      // Place a keycard inside at least one unlocked wing on every floor
      const keyWing = f === 1 ? rInt(0, 1) : 0;
      plan[f] = {
        lockedWings,
        keyWing,
        unlockedWings: []
      };
    }
    return plan;
  }

  function getDungeonEncounterChance(dng, floor = 1, wingIndex = 0) {
    const base = 32 + floor * 7 + wingIndex * 10;
    return Math.min(82, base);
  }

  function rollDungeonEnemy(dng, floor = 1) {
    const pool = (dng && Array.isArray(dng.enemies) && dng.enemies.length > 0)
      ? dng.enemies
      : [{ id: 'dng_guard', name: 'Sublevel Guardian', category: 'SPECIAL INFECTED', tier: 'SUBLEVEL', hp: 54, maxHp: 54, dmg: 14, infRisk: 15, speedDC: 12, loot: { scrap: 3, meds: 1, morale: 14 } }];
    const base = pool[rInt(0, pool.length - 1)];
    const scale = 1 + (floor - 1) * 0.12;
    return {
      ...base,
      hp: Math.round((base.hp || 52) * scale),
      maxHp: Math.round((base.maxHp || 52) * scale),
      dmg: Math.round((base.dmg || 13) * scale)
    };
  }

  function buildDungeonMiniBoss(dng, floor = 2) {
    const mb = (dng && dng.miniBoss) || {
      id: 'mboss_sector_warden',
      name: 'Sublevel Vault Warden (Mini-Boss)',
      category: 'MINI-BOSS // APEX',
      tier: 'DUNGEON MINI-BOSS',
      isMiniBoss: true,
      hp: 95,
      maxHp: 95,
      dmg: 17,
      infRisk: 15,
      speedDC: 12,
      loot: { scrap: 5, ammo: 8, meds: 1, morale: 22 }
    };
    const scale = 1 + (floor - 1) * 0.10;
    return {
      ...mb,
      isMiniBoss: true,
      hp: Math.round((mb.hp || 95) * scale),
      maxHp: Math.round((mb.maxHp || 95) * scale),
      dmg: Math.round((mb.dmg || 17) * scale)
    };
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SECTOR_9_DUNGEONS = SECTOR_9_DUNGEONS;
  root.DUNGEON_BY_ID = DUNGEON_BY_ID;
  root.getDungeonForZone = getDungeonForZone;
  root.buildDungeonFloorPlan = buildDungeonFloorPlan;
  root.getDungeonEncounterChance = getDungeonEncounterChance;
  root.rollDungeonEnemy = rollDungeonEnemy;
  root.buildDungeonMiniBoss = buildDungeonMiniBoss;
})();