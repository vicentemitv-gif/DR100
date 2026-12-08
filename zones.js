/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — SECTOR 9 ZONES & ROUTES
 *   - 10 Interconnected Sector 9 Districts:
 *       * 7 Core Districts
 *       * 2 Condition & Progress-Rate Unlockable Districts (Bio-Lab & Black-Site)
 *       * 1 Hidden Day 90+ Extraction District (Helipad Charlie)
 *   - Zone-Specific Electronic Access Panels (`hasAccessPanel`, `accessPanelName`)
 *   - BFS Shortest-Path Route, Hop Count, AP Cost & Distance Calculator
 *   - Fog-of-War Residential Homes & Landmark Exploration Nodes with Sensory Clues
 *   - Inline SVG Icons & Location-Specific Hostile Encounters
 * ============================================================================
 */
(function () {
  const SECTOR_9_MAP_ZONES = [
    {
      id: 'st_mercy_clinic',
      name: 'St. Mercy Triage Clinic',
      shortName: 'ST. MERCY',
      icon: 'MED',
      x: 22,
      y: 28,
      specialty: 'MEDICAL +MEDS',
      neighbors: ['rooftop_skyline', 'neon_arcade', 'subway_concourse', 'bio_research_lab'],
      startBonus: { meds: 1, health: 5 },
      hintText: 'Quarantine hospital wing. Starts with +1 Medkit, +5 HP, and anchors your Home Basecamp in the medical district.',
      desc: 'Quarantine hospital wing. Aligns encounters toward medical triage, infection recovery, and Dr. Thorne / Field Medic arcs.',
      sweepLocations: [
        {
          id: 'loc_mercy_pharmacy',
          name: 'Locked Trauma Dispensary',
          icon: '💊',
          iconType: 'med',
          questType: 'med',
          hasAccessPanel: true,
          accessPanelName: 'St. Mercy BSL-3 Quarantine Airlock',
          dc: 10,
          ambushChance: 32,
          vaccineChance: 35,
          sensoryClue: 'Faint smell of spilled isopropyl alcohol and antiseptic drifting under a reinforced glass door.',
          homeStateTag: 'MEDICAL WING',
          delta: { meds: 2, water: 1, scrap: 1, morale: 6 },
          enemy: {
            id: 'foe_mercy_orderly',
            name: 'Quarantine Ward Shambler',
            category: 'INFECTED',
            tier: 'CLINIC HOSTILE',
            hp: 44,
            maxHp: 44,
            dmg: 11,
            infRisk: 16,
            speedDC: 10,
            loot: { meds: 1, scrap: 2, morale: 10 }
          }
        },
        {
          id: 'loc_mercy_rowhouse',
          name: 'Nurse Holloway’s Adjacent Townhouse',
          icon: '🏠',
          isResidential: true,
          questType: 'med',
          dc: 10,
          ambushChance: 28,
          vaccineChance: 22,
          rooms: ['Front Parlor & Coat Closet', 'Upstairs Bedroom & Vanity', 'Basement Pantry & Medicine Cabinet'],
          sensoryClue: 'A blue medical cross is taped inside the front bay window; curtains are drawn tight.',
          homeStateTag: 'RESIDENTIAL HOME',
          delta: { food: 2, water: 2, meds: 1, morale: 8 },
          enemy: {
            id: 'foe_mercy_lurker',
            name: 'Bloated Quarantine Lurker',
            category: 'SPECIAL INFECTED',
            tier: 'BIO-HAZARD',
            hp: 52,
            maxHp: 52,
            dmg: 13,
            infRisk: 18,
            speedDC: 11,
            loot: { meds: 1, food: 1, scrap: 2, morale: 12 }
          }
        },
        {
          id: 'loc_mercy_ambulance',
          name: 'Overturned FEMA Ambulance Bay',
          icon: '🚑',
          iconType: 'med',
          questType: 'med',
          dc: 11,
          ambushChance: 38,
          vaccineChance: 28,
          accessoryChance: 30,
          sensoryClue: 'Amber emergency strobes still pulse weakly on a dead battery beside scattered trauma bags.',
          homeStateTag: 'TRIAGE BAY',
          delta: { meds: 1, scrap: 2, ammo: 4, morale: 6 },
          enemy: {
            id: 'foe_mercy_raider',
            name: 'Desperate Med-Looter',
            category: 'HOSTILE SURVIVOR',
            tier: 'SCAVENGER',
            hp: 48,
            maxHp: 48,
            dmg: 12,
            infRisk: 6,
            speedDC: 11,
            loot: { meds: 1, ammo: 5, scrap: 2, morale: 12 }
          }
        }
      ]
    },
    {
      id: 'rooftop_skyline',
      name: 'Skyline Rooftop Relay',
      shortName: 'SKYLINE ROOF',
      icon: 'COM',
      x: 48,
      y: 18,
      specialty: 'RECON +H2O/OPTICS',
      neighbors: ['st_mercy_clinic', 'neon_arcade', 'overpass_9'],
      startBonus: { food: 1, threat: -5 },
      hintText: 'High-altitude comms terrace above the street fog. Starts with +1 Food, -5% Initial Threat, and clear sightlines.',
      desc: 'High-altitude penthouse gardens, rainwater cisterns, and Sector 9 radio relay masts above the street-level fog.',
      sweepLocations: [
        {
          id: 'loc_roof_cistern',
          name: 'Penthouse Rainwater Cistern & Greenhouse',
          icon: '💧',
          iconType: 'water',
          questType: 'water',
          dc: 9,
          ambushChance: 24,
          sensoryClue: 'Steady dripping of filtered rainwater into plastic drums behind shattered atrium glass.',
          homeStateTag: 'ROOFTOP TERRACE',
          delta: { water: 3, food: 2, morale: 8 },
          enemy: {
            id: 'foe_roof_stalker',
            name: 'Rooftop Gutter Leaper',
            category: 'SPECIAL INFECTED',
            tier: 'AGILE HUNTER',
            hp: 46,
            maxHp: 46,
            dmg: 12,
            infRisk: 14,
            speedDC: 12,
            loot: { water: 2, scrap: 2, morale: 11 }
          }
        },
        {
          id: 'loc_roof_penthouse',
          name: 'Suite 14B — Signal Engineer’s Apartment',
          icon: '🏠',
          isResidential: true,
          questType: 'scrap',
          dc: 10,
          ambushChance: 30,
          accessoryChance: 35,
          rooms: ['Foyer & Radio Desk', 'Master Bedroom', 'Balcony Storage Locker'],
          sensoryClue: 'Hand-crank weather radio murmurs static behind a bolted oak apartment door.',
          homeStateTag: 'RESIDENTIAL SUITE',
          delta: { food: 2, scrap: 2, ammo: 4, morale: 7 },
          enemy: {
            id: 'foe_roof_sniper',
            name: 'Rooftop Lookout Raider',
            category: 'HOSTILE SURVIVOR',
            tier: 'MARKSMAN',
            hp: 50,
            maxHp: 50,
            dmg: 14,
            infRisk: 4,
            speedDC: 12,
            loot: { ammo: 6, scrap: 3, morale: 14 }
          }
        },
        {
          id: 'loc_roof_relay',
          name: 'Sector 9 Microwave Relay Shack',
          icon: '📡',
          questType: 'scrap',
          hasAccessPanel: true,
          accessPanelName: 'Skyline Microwave Telemetry Server',
          dc: 11,
          ambushChance: 34,
          accessoryChance: 40,
          sensoryClue: 'Hum of a solar-charged battery inverter and a red beacon blinking atop the antenna mast.',
          homeStateTag: 'COMMS RELAY',
          delta: { scrap: 3, ammo: 4, threat: -5, morale: 8 },
          enemy: {
            id: 'foe_roof_drone_guard',
            name: 'Scavenger Signal-Jack',
            category: 'HOSTILE SURVIVOR',
            tier: 'TECH RAIDER',
            hp: 50,
            maxHp: 50,
            dmg: 13,
            infRisk: 5,
            speedDC: 11,
            loot: { scrap: 3, ammo: 5, morale: 13 }
          }
        }
      ]
    },
    {
      id: 'neon_arcade',
      name: 'Neon Alley Arcade',
      shortName: 'NEON ALLEY',
      icon: 'SUP',
      x: 42,
      y: 48,
      specialty: 'RATIONS +FOOD/TECH',
      neighbors: ['st_mercy_clinic', 'rooftop_skyline', 'subway_concourse', 'overpass_9', 'iron_fab_bay'],
      startBonus: { food: 2, scrap: 1 },
      hintText: 'Central commercial crossroads with 5 adjacent routes, diner pantries, and electronics shops.',
      desc: 'Rain-slicked commercial boulevard packed with shuttered diners, pawnshops, and Vex’s alley shortcuts.',
      sweepLocations: [
        {
          id: 'loc_neon_diner',
          name: 'Starlight 24-Hour Diner Kitchen',
          icon: '🥫',
          iconType: 'diner',
          questType: 'diner',
          dc: 10,
          ambushChance: 36,
          sensoryClue: 'Rusted roll-up security gate pried halfway open; faint clatter of tin cans inside.',
          homeStateTag: 'COMMERCIAL DINER',
          delta: { food: 3, water: 2, morale: 7 },
          enemy: {
            id: 'foe_neon_shamblers',
            name: 'Alley Shambler Cluster',
            category: 'INFECTED',
            tier: 'STREET PACK',
            hp: 46,
            maxHp: 46,
            dmg: 11,
            infRisk: 15,
            speedDC: 10,
            loot: { food: 2, scrap: 2, morale: 10 }
          }
        },
        {
          id: 'loc_neon_apartments',
          name: 'Marlowe Walk-Up Brownstone (Apt 2A)',
          icon: '🏠',
          isResidential: true,
          questType: 'diner',
          dc: 10,
          ambushChance: 32,
          rooms: ['Stairwell Landing', 'Kitchenette & Pantry', 'Back Bedroom'],
          sensoryClue: 'Chalk tally marks beside the buzzer and a bicycle chained across the lower banister.',
          homeStateTag: 'RESIDENTIAL HOME',
          delta: { food: 2, water: 1, scrap: 2, morale: 8 },
          enemy: {
            id: 'foe_neon_looter',
            name: 'Neon Alley Cutthroat',
            category: 'HOSTILE SURVIVOR',
            tier: 'AMBUSHER',
            hp: 48,
            maxHp: 48,
            dmg: 13,
            infRisk: 5,
            speedDC: 12,
            loot: { scrap: 2, food: 1, ammo: 4, morale: 12 }
          }
        },
        {
          id: 'loc_neon_pawn',
          name: 'Kowalski’s Pawn & Electronics',
          icon: '🔋',
          questType: 'scrap',
          hasAccessPanel: true,
          accessPanelName: 'Kowalski’s Backroom Cage Keypad',
          dc: 11,
          ambushChance: 40,
          accessoryChance: 42,
          grenadeChance: 6,
          sensoryClue: 'Cracked display cases glinting with copper wire, battery packs, and gun-cleaning kits.',
          homeStateTag: 'PAWNSHOP',
          delta: { scrap: 3, ammo: 5, morale: 7 },
          enemy: {
            id: 'foe_neon_enforcer',
            name: 'Black-Market Enforcer',
            category: 'HOSTILE SURVIVOR',
            tier: 'HEAVY RAIDER',
            hp: 54,
            maxHp: 54,
            dmg: 14,
            infRisk: 5,
            speedDC: 11,
            loot: { ammo: 6, scrap: 3, morale: 14 }
          }
        }
      ]
    },
    {
      id: 'overpass_9',
      name: 'Collapsed Overpass 9',
      shortName: 'OVERPASS 9',
      icon: 'HWY',
      x: 74,
      y: 26,
      specialty: 'CONVOY +AMMO/SCRAP',
      neighbors: ['rooftop_skyline', 'neon_arcade', 'iron_fab_bay', 'pier4_checkpoint', 'black_site_bunker'],
      startBonus: { ammo: 6, scrap: 1 },
      hintText: 'Gridlocked highway evacuation bottleneck rich in military convoy crates and vehicle scrap.',
      desc: 'Jackknifed evacuation rigs, abandoned National Guard Humvees, and wind-whipped concrete spans.',
      sweepLocations: [
        {
          id: 'loc_overpass_convoy',
          name: 'Stranded Guard Supply Truck',
          icon: '🚛',
          questType: 'ammo',
          hasAccessPanel: true,
          accessPanelName: 'National Guard Mobile Armory Lock',
          dc: 11,
          ambushChance: 42,
          accessoryChance: 38,
          grenadeChance: 8,
          sensoryClue: 'Olive-drab canvas tarp flapping violently over stenciled ammunition crates.',
          homeStateTag: 'MILITARY CONVOY',
          delta: { ammo: 8, food: 2, scrap: 2, morale: 8 },
          enemy: {
            id: 'foe_overpass_raider',
            name: 'Highway Reaver Gunner',
            category: 'HOSTILE SURVIVOR',
            tier: 'CONVOY RAIDER',
            hp: 56,
            maxHp: 56,
            dmg: 14,
            infRisk: 5,
            speedDC: 11,
            loot: { ammo: 8, scrap: 3, morale: 15 }
          }
        },
        {
          id: 'loc_overpass_camper',
          name: 'Barricaded RV & Tollbooth Shelter',
          icon: '🏠',
          isResidential: true,
          questType: 'diner',
          dc: 10,
          ambushChance: 30,
          rooms: ['Tollbooth Office', 'RV Galley & Dinette', 'Rear Bunk Compartment'],
          sensoryClue: 'Solar trickle-charger wired to an RV roof vent; canned soup stacked inside.',
          homeStateTag: 'MOBILE SHELTER',
          delta: { food: 2, water: 2, scrap: 2, morale: 8 },
          enemy: {
            id: 'foe_overpass_runner',
            name: 'Asphalt Sprinter Pack',
            category: 'INFECTED',
            tier: 'FAST PACK',
            hp: 48,
            maxHp: 48,
            dmg: 13,
            infRisk: 15,
            speedDC: 12,
            loot: { food: 1, scrap: 2, morale: 12 }
          }
        },
        {
          id: 'loc_overpass_wreck',
          name: 'Under-Span Salvage Pileup',
          icon: '🔩',
          questType: 'scrap',
          dc: 10,
          ambushChance: 35,
          sensoryClue: 'Groaning suspension struts and toolboxes spilled across the concrete median.',
          homeStateTag: 'WRECKAGE',
          delta: { scrap: 4, water: 1, morale: 6 },
          enemy: {
            id: 'foe_overpass_brute',
            name: 'Riot-Gear Infected',
            category: 'SPECIAL INFECTED',
            tier: 'ARMORED',
            hp: 60,
            maxHp: 60,
            dmg: 14,
            infRisk: 16,
            speedDC: 10,
            loot: { scrap: 4, ammo: 4, morale: 14 }
          }
        }
      ]
    },
    {
      id: 'subway_concourse',
      name: 'Silver-Line Subway Vault',
      shortName: 'SUBWAY VAULT',
      icon: 'SUB',
      x: 24,
      y: 68,
      specialty: 'TUNNELS +WATER/STEALTH',
      neighbors: ['st_mercy_clinic', 'neon_arcade', 'iron_fab_bay', 'bio_research_lab'],
      startBonus: { water: 2, scrap: 1 },
      hintText: 'Subterranean transit hub shielded from surface weather. Starts with +2 Water and +1 Scrap.',
      desc: 'Flooded lower concourses, emergency FEMA relief lockers, and echo-filled maintenance tunnels.',
      sweepLocations: [
        {
          id: 'loc_subway_aquifer',
          name: 'Platform B Aquifer Pump & Relief Locker',
          icon: '🚰',
          iconType: 'water',
          questType: 'water',
          hasAccessPanel: true,
          accessPanelName: 'Silver-Line FEMA Sub-Vault Door',
          dc: 10,
          ambushChance: 34,
          sensoryClue: 'Cold underground spring water trickling cleanly from a brass maintenance valve.',
          homeStateTag: 'TRANSIT PLATFORM',
          delta: { water: 3, food: 1, scrap: 2, morale: 7 },
          enemy: {
            id: 'foe_subway_crawler',
            name: 'Tunnel Echo-Stalker',
            category: 'SPECIAL INFECTED',
            tier: 'SUBTERRANEAN',
            hp: 50,
            maxHp: 50,
            dmg: 13,
            infRisk: 16,
            speedDC: 12,
            loot: { water: 2, scrap: 2, morale: 12 }
          }
        },
        {
          id: 'loc_subway_quarters',
          name: 'Stationmaster’s Living Quarters',
          icon: '🏠',
          isResidential: true,
          questType: 'med',
          dc: 10,
          ambushChance: 30,
          vaccineChance: 20,
          rooms: ['Ticket Booth & Vestibule', 'Breakroom Kitchenette', 'Cot & Locker Alcove'],
          sensoryClue: 'Heavy steel fire door wedged shut with a crowbar and a lantern glow through the mail slot.',
          homeStateTag: 'STATION QUARTERS',
          delta: { food: 2, water: 2, meds: 1, morale: 8 },
          enemy: {
            id: 'foe_subway_scav',
            name: 'Tunnel Rat Ambushers',
            category: 'HOSTILE SURVIVOR',
            tier: 'UNDERGROUND',
            hp: 50,
            maxHp: 50,
            dmg: 13,
            infRisk: 5,
            speedDC: 12,
            loot: { ammo: 5, scrap: 2, morale: 13 }
          }
        },
        {
          id: 'loc_subway_train',
          name: 'Derailed Evacuation Car #402',
          icon: '🚇',
          questType: 'scrap',
          dc: 11,
          ambushChance: 40,
          accessoryChance: 32,
          sensoryClue: 'Luggage suitcases and abandoned emergency packs scattered down the tilted subway aisle.',
          homeStateTag: 'DERAILED CAR',
          delta: { scrap: 3, food: 1, ammo: 4, morale: 6 },
          enemy: {
            id: 'foe_subway_horde',
            name: 'Subway Commuter Shamblers',
            category: 'INFECTED',
            tier: 'TUNNEL PACK',
            hp: 52,
            maxHp: 52,
            dmg: 12,
            infRisk: 15,
            speedDC: 10,
            loot: { scrap: 3, food: 1, morale: 12 }
          }
        }
      ]
    },
    {
      id: 'iron_fab_bay',
      name: 'Ironworks Fabrication Bay',
      shortName: 'IRONWORKS',
      icon: 'IND',
      x: 56,
      y: 74,
      specialty: 'FORGE +SCRAP/DEF',
      neighbors: ['subway_concourse', 'neon_arcade', 'overpass_9', 'pier4_checkpoint'],
      startBonus: { scrap: 3, defense: 10 },
      hintText: 'Heavy steel foundry & machine shop. Starts with +3 Scrap, +10 Camp Defense, and upgrade parts.',
      desc: 'Smelting furnaces, CNC machine bays, and reinforced steel stockyards ideal for Basecamp upgrades.',
      sweepLocations: [
        {
          id: 'loc_iron_foundry',
          name: 'Foundry Tool Crib & Plate Rack',
          icon: '🔩',
          questType: 'scrap',
          hasAccessPanel: true,
          accessPanelName: 'Ironworks Smelter Blast-Gate Panel',
          dc: 10,
          ambushChance: 36,
          grenadeChance: 8,
          sensoryClue: 'Stacks of cold-rolled steel plates, welding rods, and heavy titanium bolts beside an idle gantry.',
          homeStateTag: 'FOUNDRY BAY',
          delta: { scrap: 4, defense: 8, morale: 7 },
          enemy: {
            id: 'foe_iron_welder',
            name: 'Welding-Mask Juggernaut',
            category: 'SPECIAL INFECTED',
            tier: 'HEAVY BRUTE',
            hp: 64,
            maxHp: 64,
            dmg: 15,
            infRisk: 14,
            speedDC: 10,
            loot: { scrap: 4, ammo: 4, morale: 15 }
          }
        },
        {
          id: 'loc_iron_foreman_house',
          name: 'Foreman’s Brick Gatehouse',
          icon: '🏠',
          isResidential: true,
          questType: 'scrap',
          dc: 10,
          ambushChance: 30,
          rooms: ['Mudroom & Workbench', 'Living Room', 'Upstairs Bedroom & Safe'],
          sensoryClue: 'Reinforced security bars over every window and a freshly oiled padlock on the porch gate.',
          homeStateTag: 'RESIDENTIAL HOME',
          delta: { food: 2, water: 2, scrap: 3, morale: 8 },
          enemy: {
            id: 'foe_iron_raider',
            name: 'Iron-Reaver Scrapper',
            category: 'HOSTILE SURVIVOR',
            tier: 'ARMORED RAIDER',
            hp: 54,
            maxHp: 54,
            dmg: 14,
            infRisk: 4,
            speedDC: 11,
            loot: { scrap: 3, ammo: 6, morale: 14 }
          }
        },
        {
          id: 'loc_iron_substation',
          name: 'High-Voltage Transformer Yard',
          icon: '⚡',
          questType: 'scrap',
          dc: 11,
          ambushChance: 38,
          accessoryChance: 36,
          sensoryClue: 'Spools of heavy copper wiring, lithium battery banks, and power inverters under a corrugated awning.',
          homeStateTag: 'SUBSTATION',
          delta: { scrap: 3, ammo: 5, morale: 7 },
          enemy: {
            id: 'foe_iron_hounds',
            name: 'Feral Yard Hound Pack',
            category: 'INFECTED',
            tier: 'PACK',
            hp: 48,
            maxHp: 48,
            dmg: 13,
            infRisk: 15,
            speedDC: 12,
            loot: { scrap: 3, food: 1, morale: 12 }
          }
        }
      ]
    },
    {
      id: 'pier4_checkpoint',
      name: 'Pier 4 Harbor Checkpoint',
      shortName: 'PIER 4 HARBOR',
      icon: 'EXT',
      x: 84,
      y: 62,
      specialty: 'HARBOR +ORDNANCE',
      neighbors: ['overpass_9', 'iron_fab_bay', 'helipad_charlie_pad'],
      startBonus: { ammo: 6, defense: 10 },
      hintText: 'Quarantine harbor checkpoint & drydocks leading to Helipad Charlie. Starts with +6 Ammo and +10 Defense.',
      desc: 'Barbed-wire naval pier, container drydocks, and the fortified causeway leading to Extraction Helipad Charlie.',
      sweepLocations: [
        {
          id: 'loc_pier_armory',
          name: 'Quarantine Gatehouse Armory',
          icon: '🎯',
          questType: 'ammo',
          hasAccessPanel: true,
          accessPanelName: 'Pier 4 Naval Ordnance Bulkhead',
          dc: 11,
          ambushChance: 44,
          accessoryChance: 48,
          grenadeChance: 10,
          sensoryClue: 'Sandbagged gun emplacement and Kevlar-lined ordnance lockers behind a blast gate.',
          homeStateTag: 'CHECKPOINT ARMORY',
          delta: { ammo: 9, scrap: 3, defense: 6, morale: 9 },
          enemy: {
            id: 'foe_pier_corsair',
            name: 'Harbor Corsair Breacher',
            category: 'HOSTILE SURVIVOR',
            tier: 'ELITE RAIDER',
            hp: 62,
            maxHp: 62,
            dmg: 15,
            infRisk: 4,
            speedDC: 12,
            loot: { ammo: 9, scrap: 4, morale: 16 }
          }
        },
        {
          id: 'loc_pier_harbormaster',
          name: 'Harbormaster’s Cliffside Cottage',
          icon: '🏠',
          isResidential: true,
          questType: 'diner',
          dc: 10,
          ambushChance: 32,
          vaccineChance: 22,
          rooms: ['Chart Room & Sunporch', 'Galley Kitchen', 'Captain’s Quarters'],
          sensoryClue: 'Salt-weathered shutters and a brass telescope aimed toward the quarantined bay.',
          homeStateTag: 'RESIDENTIAL HOME',
          delta: { food: 2, water: 2, meds: 1, morale: 9 },
          enemy: {
            id: 'foe_pier_bloater',
            name: 'Brine-Bloated Dock Shambler',
            category: 'SPECIAL INFECTED',
            tier: 'DOCKSIDE',
            hp: 58,
            maxHp: 58,
            dmg: 14,
            infRisk: 17,
            speedDC: 10,
            loot: { meds: 1, scrap: 3, morale: 14 }
          }
        },
        {
          id: 'loc_pier_containers',
          name: 'Container Yard Bravo (Relief Cargo)',
          icon: '📦',
          questType: 'ammo',
          dc: 11,
          ambushChance: 42,
          grenadeChance: 8,
          sensoryClue: 'Corrugated shipping containers stamped with red bio-containment seals and UN relief stencils.',
          homeStateTag: 'CONTAINER YARD',
          delta: { food: 2, ammo: 6, scrap: 3, morale: 8 },
          enemy: {
            id: 'foe_pier_specops',
            name: 'Rogue Quarantine Mercenary',
            category: 'HOSTILE SURVIVOR',
            tier: 'SPEC-OPS',
            hp: 60,
            maxHp: 60,
            dmg: 15,
            infRisk: 4,
            speedDC: 12,
            loot: { ammo: 8, meds: 1, scrap: 3, morale: 16 }
          }
        }
      ]
    },
    {
      id: 'bio_research_lab',
      name: 'Vanguard Bio-Research Lab',
      shortName: 'BIO-LAB',
      icon: 'BIO',
      x: 11,
      y: 48,
      isUnlockable: true,
      unlockRuleText: 'Day 20+ & 55% Sector Recon (4+ Sectors) OR 1+ Apex Boss Slain',
      specialty: 'UNLOCKABLE // +VACCINES/BIO-SEALANT',
      neighbors: ['st_mercy_clinic', 'subway_concourse'],
      desc: 'Sealed BSL-4 pathogen synthesis facility hidden behind St. Mercy Clinic. Contains antiviral vaccines, bio-sealant, and mutated test subjects.',
      sweepLocations: [
        {
          id: 'loc_biolab_cryo',
          name: 'Cryo-Antigen Vault B',
          icon: '💉',
          iconType: 'med',
          questType: 'med',
          hasAccessPanel: true,
          accessPanelName: 'BSL-4 Pathogen Cryo-Vault Keypad',
          dc: 12,
          ambushChance: 46,
          vaccineChance: 65,
          sensoryClue: 'Liquid nitrogen vapor hisses from a cracked bio-containment airlock.',
          homeStateTag: 'BSL-4 LAB',
          delta: { vaccines: 1, meds: 2, scrap: 3, morale: 10 },
          enemy: {
            id: 'foe_biolab_aberration',
            name: 'BSL-4 Chimera Subject',
            category: 'SPECIAL INFECTED',
            tier: 'MUTANT HORROR',
            hp: 72,
            maxHp: 72,
            dmg: 16,
            infRisk: 22,
            speedDC: 12,
            loot: { vaccines: 1, meds: 2, scrap: 4, morale: 18 }
          }
        },
        {
          id: 'loc_biolab_dorm',
          name: 'Lead Virologist’s Quarantine Suite',
          icon: '🏠',
          isResidential: true,
          questType: 'med',
          dc: 11,
          ambushChance: 34,
          vaccineChance: 40,
          rooms: ['Decontamination Vestibule', 'Research Study', 'Emergency Safe-Bunk'],
          sensoryClue: 'Keycard reader blinks amber beside a stack of sealed MRE crates and distilled water.',
          homeStateTag: 'RESEARCH QUARTERS',
          delta: { food: 2, water: 3, meds: 2, morale: 10 },
          enemy: {
            id: 'foe_biolab_hazmat',
            name: 'Feral Hazmat Technician',
            category: 'SPECIAL INFECTED',
            tier: 'CONTAMINATED',
            hp: 62,
            maxHp: 62,
            dmg: 14,
            infRisk: 20,
            speedDC: 11,
            loot: { meds: 1, scrap: 3, morale: 15 }
          }
        }
      ]
    },
    {
      id: 'black_site_bunker',
      name: 'Black-Site Command Bunker',
      shortName: 'BLACK-SITE',
      icon: 'CMD',
      x: 90,
      y: 38,
      isUnlockable: true,
      unlockRuleText: 'Day 45+ & Basecamp HQ Lv.4+ & 75% Campaign Progress Rate',
      specialty: 'UNLOCKABLE // +PROTOTYPE ORDNANCE',
      neighbors: ['overpass_9', 'pier4_checkpoint', 'helipad_charlie_pad'],
      desc: 'Deep subterranean military command bunker sealed behind blast doors. Houses prototype railgun cells, high-grade armor, and rogue black-ops defenders.',
      sweepLocations: [
        {
          id: 'loc_blacksite_armory',
          name: 'Sub-Zero Prototype Ordnance Vault',
          icon: '⚡',
          questType: 'ammo',
          hasAccessPanel: true,
          accessPanelName: 'Black-Site Orbital Command Blast Door',
          dc: 13,
          ambushChance: 50,
          accessoryChance: 65,
          grenadeChance: 22,
          sensoryClue: 'Heavy magnetic blast doors hum behind an automated laser trip-grid.',
          homeStateTag: 'PROTOTYPE VAULT',
          delta: { ammo: 12, scrap: 5, grenades: 1, defense: 10, morale: 14 },
          enemy: {
            id: 'foe_blacksite_juggernaut',
            name: 'Black-Site Exosuit Enforcer',
            category: 'HOSTILE SURVIVOR',
            tier: 'BLACK-OPS ELITE',
            hp: 84,
            maxHp: 84,
            dmg: 18,
            infRisk: 4,
            speedDC: 13,
            loot: { ammo: 12, scrap: 5, grenades: 1, morale: 22 }
          }
        },
        {
          id: 'loc_blacksite_quarters',
          name: 'Sector Commander’s Crisis Bunker',
          icon: '🏠',
          isResidential: true,
          questType: 'scrap',
          dc: 12,
          ambushChance: 38,
          vaccineChance: 35,
          rooms: ['War-Room Anteroom', 'Commander’s Quarters', 'Armored Supply Closet'],
          sensoryClue: 'Backup lithium generators power a bank of flickering Sector 9 satellite monitors.',
          homeStateTag: 'COMMAND BUNKER',
          delta: { food: 3, water: 3, meds: 2, scrap: 4, morale: 12 },
          enemy: {
            id: 'foe_blacksite_stalker',
            name: 'Apex Shadow Stalker',
            category: 'SPECIAL INFECTED',
            tier: 'APEX MUTANT',
            hp: 76,
            maxHp: 76,
            dmg: 17,
            infRisk: 18,
            speedDC: 13,
            loot: { meds: 2, scrap: 4, morale: 20 }
          }
        }
      ]
    },
    {
      id: 'helipad_charlie_pad',
      name: 'Extraction Helipad Charlie',
      shortName: 'HELIPAD CHARLIE',
      icon: 'EVAC',
      x: 91,
      y: 84,
      isExtractionZone: true,
      isHiddenUntilDay: 90,
      isUnlockable: true,
      unlockRuleText: 'Reveals & unlocks on Day 90+ for Day 100 Final Evacuation',
      specialty: 'DAY 100 EXTRACTION ZONE',
      neighbors: ['pier4_checkpoint', 'black_site_bunker'],
      desc: 'Reinforced coastal landing pad & emergency flare beacon where Extraction Chopper Charlie touches down at dawn on Day 100.',
      sweepLocations: [
        {
          id: 'loc_helipad_tower',
          name: 'Helipad Charlie Flight-Control Tower',
          icon: '🚁',
          questType: 'ammo',
          hasAccessPanel: true,
          accessPanelName: 'Helipad Charlie Flight-Control Override',
          dc: 12,
          ambushChance: 44,
          sensoryClue: 'Landing strobe beacons pulse amber across the tarmac; heavy rotor wash echoes from the offshore carrier.',
          homeStateTag: 'EVACUATION TOWER',
          delta: { ammo: 8, scrap: 3, meds: 1, morale: 14 },
          enemy: {
            id: 'foe_helipad_tyrant',
            name: 'Tarmac Siege Juggernaut',
            category: 'SPECIAL INFECTED',
            tier: 'EXTRACTION THREAT',
            hp: 78,
            maxHp: 78,
            dmg: 17,
            infRisk: 18,
            speedDC: 12,
            loot: { ammo: 8, meds: 1, scrap: 4, morale: 20 }
          }
        },
        {
          id: 'loc_helipad_bunker',
          name: 'Evacuation Manifest & Fuel Bunker',
          icon: '🏠',
          isResidential: true,
          questType: 'med',
          dc: 11,
          ambushChance: 34,
          vaccineChance: 30,
          rooms: ['Security Airlock', 'Flight Crew Ready-Room', 'Emergency Medical Locker'],
          sensoryClue: 'Green chemical glowsticks mark the evac boarding manifest beside stacked aviation fuel drums.',
          homeStateTag: 'CREW BUNKER',
          delta: { food: 2, water: 2, meds: 2, morale: 12 },
          enemy: {
            id: 'foe_helipad_deserter',
            name: 'Rogue Evacuation Hijacker',
            category: 'HOSTILE SURVIVOR',
            tier: 'DESPERATE RAIDERS',
            hp: 66,
            maxHp: 66,
            dmg: 16,
            infRisk: 4,
            speedDC: 12,
            loot: { ammo: 8, meds: 1, scrap: 3, morale: 18 }
          }
        }
      ]
    }
  ];

  const MAP_ZONE_BY_ID = new Map(SECTOR_9_MAP_ZONES.map((z) => [z.id, z]));

  function isZoneVisibleOnMap(zoneOrId, s) {
    const z = typeof zoneOrId === 'string' ? MAP_ZONE_BY_ID.get(zoneOrId) : zoneOrId;
    if (!z) return false;
    if (typeof z.isHiddenUntilDay === 'number') {
      const day = (s && typeof s.day === 'number') ? s.day : 1;
      const alreadyVisited = s && Array.isArray(s.visitedZones) && s.visitedZones.includes(z.id);
      if (day < z.isHiddenUntilDay && !alreadyVisited) return false;
    }
    return true;
  }

  function getZoneUnlockStatus(zoneOrId, s) {
    const z = typeof zoneOrId === 'string' ? MAP_ZONE_BY_ID.get(zoneOrId) : zoneOrId;
    if (!z || !z.isUnlockable) {
      return { unlocked: true, progressPct: 100, statusText: 'OPEN' };
    }
    if (!s) {
      return { unlocked: false, progressPct: 0, statusText: z.unlockRuleText || 'LOCKED' };
    }

    const explicitlyUnlocked = Array.isArray(s.unlockedZones) && s.unlockedZones.includes(z.id);
    const day = Math.max(1, s.day || 1);
    const visitedCount = Array.isArray(s.visitedZones) ? s.visitedZones.length : 1;
    const bossesSlain = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds.length : 0;
    const hqLevel = (s.basecamp && s.basecamp.basecampLevel) || 1;
    const rep = (s.overseer && s.overseer.rep) || 0;

    if (z.id === 'helipad_charlie_pad') {
      const condMet = explicitlyUnlocked || day >= 90;
      const progressPct = condMet ? 100 : Math.min(95, Math.round((day / 90) * 100));
      return {
        unlocked: condMet,
        progressPct,
        statusText: condMet
          ? `EXTRACTION IN ${Math.max(0, 100 - day)} DAY(S)`
          : `Classified until Day 90 (Day ${day}/90)`
      };
    }

    if (z.id === 'bio_research_lab') {
      const reconRate = Math.min(100, Math.round((visitedCount / 7) * 100));
      const dayPct = Math.min(100, Math.round((day / 20) * 100));
      const condMet = explicitlyUnlocked || (day >= 20 && (visitedCount >= 4 || bossesSlain >= 1));
      const progressPct = condMet ? 100 : Math.min(95, Math.round((dayPct * 0.5) + (Math.min(100, Math.round((reconRate / 57) * 100)) * 0.5)));
      return {
        unlocked: condMet,
        progressPct,
        statusText: condMet
          ? 'UNLOCKED'
          : `Day ${day}/20 • Recon ${reconRate}% (Need 55%+ / 4 Sectors or 1 Boss)`
      };
    }

    if (z.id === 'black_site_bunker') {
      const dayPct = Math.min(100, Math.round((day / 45) * 100));
      const hqPct = Math.min(100, Math.round((hqLevel / 4) * 100));
      const explorePct = Math.min(100, Math.round(((visitedCount + bossesSlain + Math.floor(rep / 15)) / 8) * 100));
      const ratePct = Math.min(100, Math.round((dayPct + hqPct + explorePct) / 3));
      const condMet = explicitlyUnlocked || (day >= 45 && hqLevel >= 4 && ratePct >= 75);
      return {
        unlocked: condMet,
        progressPct: condMet ? 100 : Math.min(95, ratePct),
        statusText: condMet
          ? 'UNLOCKED'
          : `Day ${day}/45 • HQ Lv.${hqLevel}/4 • Progress Rate ${ratePct}%/75%`
      };
    }

    return { unlocked: true, progressPct: 100, statusText: 'OPEN' };
  }

  /* ==================== BFS SHORTEST-PATH ROUTE & AP CALCULATOR ==================== */
  function findShortestZonePath(fromZoneId, toZoneId, s = (typeof window !== 'undefined' ? window.state : null)) {
    const start = MAP_ZONE_BY_ID.get(fromZoneId) || SECTOR_9_MAP_ZONES[0];
    const goal = MAP_ZONE_BY_ID.get(toZoneId) || start;
    if (!start || !goal || start.id === goal.id) {
      return {
        path: start ? [start] : [],
        intermediateZones: [],
        hops: 0,
        apCost: 0,
        distanceKm: 0
      };
    }

    const queue = [[start]];
    const visited = new Set([start.id]);

    while (queue.length > 0) {
      const currentPath = queue.shift();
      const tail = currentPath[currentPath.length - 1];
      const neighbors = Array.isArray(tail.neighbors) ? tail.neighbors : [];

      for (let i = 0; i < neighbors.length; i++) {
        const nextId = neighbors[i];
        if (visited.has(nextId)) continue;
        const nextZone = MAP_ZONE_BY_ID.get(nextId);
        if (!nextZone) continue;
        if (nextZone.id !== goal.id && s && !getZoneUnlockStatus(nextZone, s).unlocked) continue;
        visited.add(nextId);

        const nextPath = [...currentPath, nextZone];
        if (nextZone.id === goal.id) {
          const hops = nextPath.length - 1;
          let totalDist = 0;
          for (let j = 1; j < nextPath.length; j++) {
            const dx = (nextPath[j].x || 0) - (nextPath[j - 1].x || 0);
            const dy = (nextPath[j].y || 0) - (nextPath[j - 1].y || 0);
            totalDist += Math.max(1.2, Math.round(Math.hypot(dx, dy) * 0.12 * 10) / 10);
          }
          return {
            path: nextPath,
            intermediateZones: nextPath.slice(1, -1),
            hops,
            apCost: Math.max(1, hops),
            distanceKm: Math.round(totalDist * 10) / 10
          };
        }
        queue.push(nextPath);
      }
    }

    return {
      path: [start, goal],
      intermediateZones: [],
      hops: 2,
      apCost: 2,
      distanceKm: 4.8
    };
  }

  function getSweepLocationsForZone(zoneId) {
    const z = MAP_ZONE_BY_ID.get(zoneId) || SECTOR_9_MAP_ZONES[0];
    return (z && Array.isArray(z.sweepLocations)) ? z.sweepLocations : [];
  }

  function renderSweepNodeIconHtml(loc, sizeClass = 'w-4 h-4') {
    if (!loc) return '🏚️';
    const type = String(loc.iconType || '').toLowerCase();
    if (type === 'med') {
      return `<svg viewBox="0 0 24 24" class="${sizeClass} inline-block shrink-0 text-[#4ade80]" fill="currentColor" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z"/></svg>`;
    }
    if (type === 'water') {
      return `<svg viewBox="0 0 24 24" class="${sizeClass} inline-block shrink-0 text-[#38bdf8]" fill="currentColor" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    }
    if (type === 'diner') {
      return `<svg viewBox="0 0 24 24" class="${sizeClass} inline-block shrink-0 text-[#fbbf24]" fill="currentColor" aria-hidden="true"><path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/></svg>`;
    }
    return `<span>${loc.icon || (loc.isResidential ? '🏠' : '🏚️')}</span>`;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SECTOR_9_MAP_ZONES = SECTOR_9_MAP_ZONES;
  root.MAP_ZONE_BY_ID = MAP_ZONE_BY_ID;
  root.isZoneVisibleOnMap = isZoneVisibleOnMap;
  root.getZoneUnlockStatus = getZoneUnlockStatus;
  root.findShortestZonePath = findShortestZonePath;
  root.getSweepLocationsForZone = getSweepLocationsForZone;
  root.renderSweepNodeIconHtml = renderSweepNodeIconHtml;
})();