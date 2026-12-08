/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — 250-ITEM TIERED LOOT EXPANSION
 * ============================================================================
 */

(function () {
  const WEAPON_TEMPLATES = {
    common: [
      ['Rusty Crowbar', 'ARMORY', 18, 21, 0],
      ['Splintered Baseball Bat', 'ARMORY', 16, 20, 0],
      ['Duct-Taped Claw Hammer', 'ARMORY', 17, 19, 0],
      ['Jagged Rebar Club', 'ARMORY', 19, 22, 0],
      ['Snub-Nose .38 Revolver', 'ARMORY', 24, 14, 0.05],
      ['Broken Pool Cue Spear', 'ARMORY', 16, 18, 0],
      ['Heavy Pipe Wrench', 'ARMORY', 18, 22, 0],
      ['Hardware Store Hatchet', 'ARMORY', 20, 23, 0],
      ['Makeshift Slingshot', 'ARMORY', 19, 12, 0.35],
      ['Rusted Tire Iron', 'ARMORY', 17, 20, 0],
      ['Sawed-Off Air Rifle', 'ARMORY', 21, 13, 0.25],
      ['Butcher Cleaver', 'ARMORY', 18, 22, 0],
      ['Shovel Blade', 'ARMORY', 17, 21, 0],
      ['Barbed Fence Post', 'ARMORY', 16, 20, 0],
      ['Old Break-Action .22', 'ARMORY', 23, 14, 0.15],
      ['Scavenged Ice Pick', 'ARMORY', 16, 19, 0],
      ['Weighted Golf Driver', 'ARMORY', 17, 20, 0],
      ['Welded Chain Whip', 'ARMORY', 18, 21, 0],
      ['Pocket .25 Derringer', 'ARMORY', 22, 12, 0.10],
      ['Serrated Bread Knife', 'ARMORY', 15, 18, 0],
      ['Bent Fireplace Poker', 'ARMORY', 17, 19, 0],
      ['Wooden Mallet', 'ARMORY', 16, 19, 0],
      ['Scrap Metal Shiv', 'ARMORY', 15, 18, 0],
      ['Cracked Cricket Bat', 'ARMORY', 17, 21, 0],
      ['Single-Shot Flare Pistol', 'ARMORY', 25, 13, 0]
    ],
    uncommon: [
      ['Police Nightstick', 'ARMORY', 22, 26, 0.05],
      ['Survival Hunting Knife', 'ARMORY', 23, 27, 0.08],
      ['9mm Service Pistol', 'ARMORY', 29, 17, 0.12],
      ['Aluminum Softball Bat', 'ARMORY', 22, 26, 0.05],
      ['Forestry Felling Axe', 'ARMORY', 24, 29, 0.05],
      ['Scoped .22 LR Carbine', 'ARMORY', 31, 18, 0.22],
      ['Nail-Studded Louisville Bat', 'ARMORY', 23, 28, 0.05],
      ['Sawed-Off Double Barrel', 'ARMORY', 34, 19, 0.08],
      ['Steel Pry-Bar Halberd', 'ARMORY', 24, 28, 0.05],
      ['Recurve Target Bow', 'ARMORY', 29, 18, 0.30],
      ['Tactical Tomahawk', 'ARMORY', 25, 29, 0.10],
      ['.357 Magnum Revolver', 'ARMORY', 33, 18, 0.10],
      ['Reinforced Sledgehammer', 'ARMORY', 23, 30, 0.05],
      ['Gurkha Kukri Blade', 'ARMORY', 24, 28, 0.10],
      ['Lever-Action Ranch Rifle', 'ARMORY', 32, 19, 0.15],
      ['Pneumatic Nail Gun', 'ARMORY', 28, 17, 0.25],
      ['Welded Rebar Spear', 'ARMORY', 23, 27, 0.08],
      ['Heavy Machete', 'ARMORY', 24, 28, 0.10],
      ['Compact 9mm Submachine Gun', 'ARMORY', 31, 18, 0.12],
      ['Steel-Tipped Crossbow', 'ARMORY', 32, 19, 0.32],
      ['Firefighter Halligan Bar', 'ARMORY', 24, 29, 0.05],
      ['Trench Shovel', 'ARMORY', 22, 26, 0.08],
      ['.45 ACP Heavy Pistol', 'ARMORY', 32, 18, 0.10],
      ['Spiked Knuckle Trench Knife', 'ARMORY', 22, 27, 0.08],
      ['Harpoon Spear Gun', 'ARMORY', 30, 21, 0.25]
    ],
    rare: [
      ['Combat Pump Shotgun', 'ARMORY', 44, 25, 0.15],
      ['Military Ka-Bar Bayonet', 'ARMORY', 33, 37, 0.18],
      ['Semi-Auto Hunting Rifle', 'ARMORY', 45, 24, 0.20],
      ['Titanium Fire Axe', 'ARMORY', 35, 40, 0.15],
      ['Suppressed 9mm SMG', 'ARMORY', 41, 24, 0.22],
      ['Heavy Hunting Crossbow', 'ARMORY', 43, 25, 0.35],
      ['Carbon-Fiber Broadsword', 'ARMORY', 35, 41, 0.20],
      ['SWAT Entry Breacher', 'ARMORY', 46, 26, 0.15],
      ['Electrified Stun Baton', 'ARMORY', 34, 39, 0.20],
      ['Scoped .308 Bolt Rifle', 'ARMORY', 48, 24, 0.22],
      ['Forged Wakizashi', 'ARMORY', 34, 40, 0.20],
      ['Drum-Fed Street Sweeper', 'ARMORY', 47, 25, 0.14],
      ['Reinforced Demolition Hammer', 'ARMORY', 34, 42, 0.15],
      ['Tactical Burst Rifle', 'ARMORY', 44, 25, 0.20],
      ['Tungsten Throwing Glaive', 'ARMORY', 38, 36, 0.30],
      ['Armor-Piercing Revolver', 'ARMORY', 43, 23, 0.18],
      ['Motorized Chainsaw Blade', 'ARMORY', 36, 44, 0.12],
      ['Compound Hunter Pro', 'ARMORY', 42, 25, 0.38],
      ['Commando Kukri Machete', 'ARMORY', 34, 39, 0.20],
      ['Bullpup 5.56 Rifle', 'ARMORY', 45, 25, 0.22],
      ['Hydraulic Rebar Cutter', 'ARMORY', 34, 41, 0.15],
      ['Dual-Barrel Slug Gun', 'ARMORY', 47, 25, 0.15],
      ['Damascus Steel Saber', 'ARMORY', 35, 41, 0.22],
      ['Flechette Trench Gun', 'ARMORY', 45, 26, 0.18],
      ['Night-Vision Marksman Carbine', 'ARMORY', 46, 25, 0.24]
    ],
    legendary: [
      ['Spec-Ops Marksman DMR', 'ARMORY', 58, 32, 0.32],
      ['Dragonfire Incendiary Shotgun', 'ARMORY', 62, 33, 0.25],
      ['High-Frequency Vibro-Katana', 'ARMORY', 48, 56, 0.30],
      ['Heavy .50 Cal Anti-Materiel Rifle', 'ARMORY', 66, 30, 0.28],
      ['Custom Quad-Barrel Riot Gun', 'ARMORY', 61, 34, 0.25],
      ['Arc-Welded Plasma Cutter', 'ARMORY', 56, 48, 0.35],
      ['Masterwork Samurai Nodachi', 'ARMORY', 46, 58, 0.32],
      ['Silenced Black-Ops Honey Badger', 'ARMORY', 57, 33, 0.38],
      ['Cryo-Liquid Harpoon Launcher', 'ARMORY', 59, 34, 0.35],
      ['Kinetic Rammer Sledge', 'ARMORY', 46, 57, 0.28],
      ['Thermal-Scoped Sniper System', 'ARMORY', 64, 31, 0.32],
      ['Rotary Belt-Fed Light MG', 'ARMORY', 63, 35, 0.22],
      ['Carbon-Nanotube Halberd', 'ARMORY', 48, 55, 0.34],
      ['Explosive-Tip Compound Bow', 'ARMORY', 60, 32, 0.42],
      ['Prototype Coil-Assisted Pistol', 'ARMORY', 56, 32, 0.40],
      ['Twin-Linked Auto Shotgun', 'ARMORY', 62, 34, 0.26],
      ['Obsidian Executioner Greatsword', 'ARMORY', 47, 59, 0.30],
      ['Smart-Targeting Assault Rifle', 'ARMORY', 59, 34, 0.36],
      ['Pneumatic Pile-Driver Gauntlet', 'ARMORY', 45, 58, 0.30],
      ['Depleted-Uranium Slug Rifle', 'ARMORY', 65, 32, 0.30],
      ['Superheated Thermite Lance', 'ARMORY', 54, 52, 0.32],
      ['Ghillie-Wrapped Recon Rifle', 'ARMORY', 58, 32, 0.40],
      ['Micro-Missile Salvo Pod', 'ARMORY', 66, 30, 0.20],
      ['Titanium War Scythe', 'ARMORY', 47, 56, 0.34],
      ['Valkyrie Custom Battle Rifle', 'ARMORY', 60, 34, 0.35]
    ],
    mythic: [
      ['“Helios” Solar Rail-Cannon', 'ARMORY', 86, 46, 0.50],
      ['“Omega” Singularity Pulse Rifle', 'ARMORY', 88, 45, 0.52],
      ['“Aegis-Breaker” Plasma Greatsword', 'ARMORY', 68, 84, 0.48],
      ['“Leviathan” Gauss Gatling', 'ARMORY', 90, 48, 0.45],
      ['“Valkyrie” Hyper-Velocity Lance', 'ARMORY', 76, 80, 0.50],
      ['“Chronos” Zero-Recoil Smart Rifle', 'ARMORY', 84, 46, 0.55],
      ['“Inferno” Fusion Beam Projector', 'ARMORY', 87, 47, 0.48],
      ['“Mjolnir” Arc-Lightning Warhammer', 'ARMORY', 66, 86, 0.50],
      ['“Spectre” Phase-Shift Sniper', 'ARMORY', 89, 44, 0.52],
      ['“Fenrir” Autonomous Swarm Launcher', 'ARMORY', 85, 46, 0.50],
      ['“Excalibur” Monomolecular Blade', 'ARMORY', 68, 85, 0.52],
      ['“Titan” Antimatter Slug Shotgun', 'ARMORY', 88, 48, 0.46],
      ['“Tempest” Chain-Lightning Carbine', 'ARMORY', 84, 46, 0.54],
      ['“Oblivion” Particle Beam Rifle', 'ARMORY', 91, 45, 0.48],
      ['“Nemesis” Tri-Beam Laser Cutter', 'ARMORY', 83, 52, 0.52],
      ['“Behemoth” Kinetic Rail-Crossbow', 'ARMORY', 85, 47, 0.58],
      ['“Seraphim” Thermal Edge Katana', 'ARMORY', 67, 84, 0.50],
      ['“Hyperion” Tactical Rail-SMG', 'ARMORY', 82, 46, 0.56],
      ['“Atlas” Gravity Hammer', 'ARMORY', 65, 87, 0.48],
      ['“Reaper” Bio-Disruptor Cannon', 'ARMORY', 86, 46, 0.50],
      ['“Odin” Satellite-Linked Marksman Rifle', 'ARMORY', 90, 45, 0.52],
      ['“Phoenix” Self-Charging Arc Rifle', 'ARMORY', 84, 46, 0.60],
      ['“Juggernaut” Quad-Gauss Breacher', 'ARMORY', 89, 49, 0.46],
      ['“Eclipse” Dark-Matter Glaive', 'ARMORY', 70, 83, 0.52],
      ['“Genesis” Experimental Tesla Gun', 'ARMORY', 87, 47, 0.54]
    ]
  };

  const ARMOR_TEMPLATES = {
    common: [
      ['Layered Flannel & Hoodie', 'ARMOR', 2, 4],
      ['Canvas Workman Apron', 'ARMOR', 2, 5],
      ['Duct-Taped Cardboard Vest', 'ARMOR', 2, 3],
      ['Heavy Rain Slicker', 'ARMOR', 1, 7],
      ['Quilted Winter Parka', 'ARMOR', 3, 4],
      ['Faded Corduroy Blazer', 'ARMOR', 2, 4],
      ['Mechanic Coveralls', 'ARMOR', 2, 6],
      ['Padded Moving Blanket Poncho', 'ARMOR', 3, 3],
      ['Vinyl Butcher Smock', 'ARMOR', 1, 8],
      ['Thick Wool Peacoat', 'ARMOR', 3, 4],
      ['Scavenged Chef Jacket', 'ARMOR', 2, 5],
      ['Reinforced Windbreaker', 'ARMOR', 2, 5],
      ['Denim Overalls & Sweater', 'ARMOR', 2, 4],
      ['Plastic Trash-Bin Cuirass', 'ARMOR', 3, 3],
      ['Torn Lab Coat & Scrubs', 'ARMOR', 1, 7],
      ['Patchwork Canvas Jacket', 'ARMOR', 2, 5],
      ['Skateboarder Pad Set', 'ARMOR', 3, 4],
      ['Old Varsity Letterman Jacket', 'ARMOR', 2, 4],
      ['Rubberized Fishing Waders', 'ARMOR', 2, 7],
      ['Duct-Taped Magazine Sleeves', 'ARMOR', 3, 5],
      ['Heavy Suede Vest', 'ARMOR', 2, 5],
      ['Quilted Security Windshirt', 'ARMOR', 2, 4],
      ['Canvas Mail-Carrier Coat', 'ARMOR', 2, 5],
      ['Padded Snowmobile Suit', 'ARMOR', 3, 5],
      ['Burlap & Leather Jerkin', 'ARMOR', 2, 4]
    ],
    uncommon: [
      ['Reinforced Moto Jacket', 'ARMOR', 5, 11],
      ['Construction High-Vis Rig', 'ARMOR', 4, 12],
      ['Stitched Boar-Hide Vest', 'ARMOR', 5, 11],
      ['Paramedic Trauma Vest', 'ARMOR', 4, 14],
      ['Hockey Goalie Chest Guard', 'ARMOR', 6, 10],
      ['Steel-Toed Welder Apron', 'ARMOR', 5, 12],
      ['Surplus M65 Field Jacket', 'ARMOR', 5, 12],
      ['Kevlar-Lined Courier Vest', 'ARMOR', 6, 11],
      ['Padded Catcher’s Chest Protector', 'ARMOR', 6, 10],
      ['Heavy-Duty Chainsaw Chaps & Vest', 'ARMOR', 5, 13],
      ['Tactical Hunting Harness', 'ARMOR', 5, 12],
      ['Sheet-Metal Street Cuirass', 'ARMOR', 6, 10],
      ['Reinforced Park Ranger Coat', 'ARMOR', 5, 12],
      ['Neoprene Diver Exposure Suit', 'ARMOR', 4, 15],
      ['Biker Club Armored Cut', 'ARMOR', 6, 11],
      ['Fire-Resistant Foundry Jacket', 'ARMOR', 5, 13],
      ['Padded K9 Trainer Suit', 'ARMOR', 6, 14],
      ['Scrap-Plated Denim Rig', 'ARMOR', 6, 11],
      ['Sheriff Deputy Soft Vest', 'ARMOR', 6, 12],
      ['Reinforced Hazmat Over-Suit', 'ARMOR', 4, 16],
      ['Mountaineer Gore-Tex Shell', 'ARMOR', 5, 13],
      ['Riveted Leather Brigandine', 'ARMOR', 6, 11],
      ['Coast Guard Flotation Vest', 'ARMOR', 5, 12],
      ['Padded Fencing Plastron', 'ARMOR', 5, 12],
      ['Urban Runner Kevlar Hoodie', 'ARMOR', 5, 13]
    ],
    rare: [
      ['Firefighter Turnout Gear', 'ARMOR', 8, 22],
      ['Police Patrol Ballistic Vest', 'ARMOR', 9, 20],
      ['Titanium-Plated Biker Armor', 'ARMOR', 9, 21],
      ['Bio-Filtered Quarantine Suit', 'ARMOR', 7, 28],
      ['SWAT Breacher Plate Carrier', 'ARMOR', 10, 20],
      ['Ceramic-Insert Tactical Rig', 'ARMOR', 9, 22],
      ['Heavy Riot-Control Body Armor', 'ARMOR', 10, 23],
      ['Reinforced Chainmail & Kevlar', 'ARMOR', 9, 24],
      ['National Guard Flak Jacket', 'ARMOR', 9, 21],
      ['Sealed NBC Chemical Ensemble', 'ARMOR', 7, 30],
      ['Carbon-Fiber Motocross Armor', 'ARMOR', 8, 22],
      ['Steel-Lamellar Wasteland Coat', 'ARMOR', 9, 22],
      ['Armored Convoy Guard Rig', 'ARMOR', 10, 21],
      ['Tactical Medic Bio-Vest', 'ARMOR', 8, 26],
      ['Kevlar-Weave Trench Coat', 'ARMOR', 9, 23],
      ['Ballistic Nylon Assault Vest', 'ARMOR', 9, 22],
      ['Welded Excavator Plate Rig', 'ARMOR', 10, 20],
      ['Hazmat Level-B Sealed Rig', 'ARMOR', 8, 29],
      ['Mercenary Composite Vest', 'ARMOR', 9, 23],
      ['Reinforced Arctic Survival Suit', 'ARMOR', 8, 24],
      ['Hardened Polymer Riot Shell', 'ARMOR', 10, 22],
      ['Ghillie-Draped Sniper Vest', 'ARMOR', 8, 23],
      ['Forged Steel Breastplate', 'ARMOR', 10, 21],
      ['Tactical Recon Plate Rig', 'ARMOR', 9, 24],
      ['Armored Paramedic Exoshell', 'ARMOR', 9, 25]
    ],
    legendary: [
      ['Spec-Ops Crye Plate Carrier', 'ARMOR', 12, 38],
      ['EOD Bomb-Disposal Blast Suit', 'ARMOR', 14, 36],
      ['CDC Level-4 Bio-Containment Rig', 'ARMOR', 11, 46],
      ['Titanium-Alloy Combat Cuirass', 'ARMOR', 13, 38],
      ['Nanoweave Shadow Infiltrator Suit', 'ARMOR', 12, 40],
      ['Heavy Juggernaut Ceramic Rig', 'ARMOR', 14, 37],
      ['Hazmat-Sealed Recon Armor', 'ARMOR', 11, 45],
      ['Composite Dragon-Scale Vest', 'ARMOR', 13, 39],
      ['Black-Ops Stealth Exosuit', 'ARMOR', 12, 41],
      ['Reinforced Marine Assault Rig', 'ARMOR', 13, 38],
      ['Bio-Scrubber Field Surgeon Rig', 'ARMOR', 11, 44],
      ['Reactive-Plated Breacher Armor', 'ARMOR', 14, 38],
      ['Carbon-Titanium Ranger Suit', 'ARMOR', 12, 40],
      ['Thermal-Regulated Arctic Armor', 'ARMOR', 12, 42],
      ['Prototype Liquid-Armor Vest', 'ARMOR', 13, 40],
      ['Aegis Riot-Suppression Rig', 'ARMOR', 14, 39],
      ['Vanguard Heavy Bastion Plate', 'ARMOR', 14, 37],
      ['Sealed Pathogen-Proof Suit', 'ARMOR', 11, 48],
      ['Custom Forged Samurai Armor', 'ARMOR', 13, 39],
      ['Tactical Air-Drop Commando Rig', 'ARMOR', 12, 41],
      ['Tungsten-Mesh Survivor Coat', 'ARMOR', 13, 40],
      ['Sentinel Perimeter Guard Suit', 'ARMOR', 13, 41],
      ['Hazmat-Hardened Engineer Rig', 'ARMOR', 12, 43],
      ['Apex Predator Kevlar Mantle', 'ARMOR', 13, 40],
      ['Dreadnought Steel Carapace', 'ARMOR', 14, 38]
    ],
    mythic: [
      ['“Aegis-IX” Powered Titan Armor', 'ARMOR', 18, 58],
      ['“Seraph” Bio-Regenerative Exosuit', 'ARMOR', 16, 68],
      ['“Valkyrie” Carbon-Plasma Carapace', 'ARMOR', 17, 62],
      ['“Leviathan” Heavy Siege Exo-Frame', 'ARMOR', 19, 56],
      ['“Spectre” Active-Camo Stealth Suit', 'ARMOR', 16, 64],
      ['“Helios” Radiation & Bio-Shield Rig', 'ARMOR', 16, 66],
      ['“Juggernaut” Kinetic-Deflector Plate', 'ARMOR', 19, 58],
      ['“Prometheus” Self-Sealing Hazmat Rig', 'ARMOR', 16, 70],
      ['“Odin” Command-Link Exo-Armor', 'ARMOR', 17, 62],
      ['“Phoenix” Thermal-Shielded Exosuit', 'ARMOR', 17, 63],
      ['“Colossus” Reactive-Alloy Battledress', 'ARMOR', 18, 59],
      ['“Archangel” Nano-Weave Combat Suit', 'ARMOR', 17, 65],
      ['“Hyperion” Zero-G Titanium Shell', 'ARMOR', 18, 60],
      ['“Chronos” Phase-Dampening Armor', 'ARMOR', 17, 64],
      ['“Behemoth” Fortified Mech-Harness', 'ARMOR', 19, 57],
      ['“Eden” Total-Immunity Bio-Rig', 'ARMOR', 16, 72],
      ['“Nemesis” Hardened Obsidian Plate', 'ARMOR', 18, 61],
      ['“Atlas” Hydraulic Load-Bearing Rig', 'ARMOR', 18, 60],
      ['“Tempest” Faraday-Cage Exo-Armor', 'ARMOR', 17, 63],
      ['“Eclipse” Dark-Alloy Recon Frame', 'ARMOR', 17, 64],
      ['“Paladin” Sanctified Bastion Armor', 'ARMOR', 18, 62],
      ['“Genesis” Symbiotic Nanite Suit', 'ARMOR', 16, 69],
      ['“Goliath” Dreadnought Exo-Carapace', 'ARMOR', 19, 58],
      ['“Vanguard” Orbital Drop Armor', 'ARMOR', 18, 61],
      ['“Omega” Singularity-Plated Rig', 'ARMOR', 18, 65]
    ]
  };

  const EXPANSION_ITEMS = [
    {
      id: 'exp_pack_001',
      slot: 'pack',
      tier: 'rare',
      name: 'Tactical Expandable Rucksack',
      icon: 'PACK',
      capacityBonus: 2,
      perkText: 'Expands Backpack Capacity from 6 to 8 Total Items'
    }
  ];
  let counter = 1;

  const TIER_WEAPON_SCALE = {
    common: { rMult: 0.85, mMult: 0.85, saveCap: 0.15 },
    uncommon: { rMult: 0.82, mMult: 0.82, saveCap: 0.22 },
    rare: { rMult: 0.78, mMult: 0.78, saveCap: 0.28 },
    legendary: { rMult: 0.74, mMult: 0.74, saveCap: 0.35 },
    mythic: { rMult: 0.68, mMult: 0.68, saveCap: 0.42 }
  };

  const TIER_ARMOR_SCALE = {
    common: { dmgCap: 2, infMult: 1.0 },
    uncommon: { dmgCap: 4, infMult: 1.0 },
    rare: { dmgCap: 7, infMult: 0.95 },
    legendary: { dmgCap: 9, infMult: 0.88 },
    mythic: { dmgCap: 12, infMult: 0.80 }
  };

  Object.entries(WEAPON_TEMPLATES).forEach(([tier, list]) => {
    const scale = TIER_WEAPON_SCALE[tier] || TIER_WEAPON_SCALE.common;
    list.forEach(([name, , rawRangedDmg, rawMeleeDmg, rawAmmoSaveChance]) => {
      const id = `exp_wpn_${String(counter++).padStart(3, '0')}`;
      const rangedDmg = Math.max(12, Math.round(rawRangedDmg * scale.rMult));
      const meleeDmg = Math.max(12, Math.round(rawMeleeDmg * scale.mMult));
      const ammoSaveChance = Math.min(scale.saveCap, Number((rawAmmoSaveChance * 0.85).toFixed(2)));
      const savePct = Math.round(ammoSaveChance * 100);
      const perkText = savePct > 0
        ? `+${rangedDmg} Ranged / +${meleeDmg} Melee, ${savePct}% Ammo Save`
        : `+${rangedDmg} Ranged / +${meleeDmg} Melee DMG`;
      EXPANSION_ITEMS.push({
        id,
        slot: 'weapon',
        tier,
        name,
        icon: 'ARMORY',
        rangedDmg,
        meleeDmg,
        ammoSaveChance,
        maxDurability: 100,
        perkText
      });
    });
  });

  Object.entries(ARMOR_TEMPLATES).forEach(([tier, list]) => {
    const scale = TIER_ARMOR_SCALE[tier] || TIER_ARMOR_SCALE.common;
    list.forEach(([name, , rawDmgReduce, rawInfResist]) => {
      const id = `exp_arm_${String(counter++).padStart(3, '0')}`;
      const dmgReduce = Math.max(1, Math.min(scale.dmgCap, Math.round(rawDmgReduce * 0.72)));
      const infResist = Math.max(5, Math.round(rawInfResist * scale.infMult));
      EXPANSION_ITEMS.push({
        id,
        slot: 'armor',
        tier,
        name,
        icon: 'ARMOR',
        dmgReduce,
        infResist,
        maxDurability: 100,
        perkText: `-${dmgReduce} Incoming DMG, -${infResist}% Bite Risk`
      });
    });
  });

  window.EXPANSION_GEAR = EXPANSION_ITEMS;

  if (typeof registerExpansionGear === 'function') {
    registerExpansionGear(EXPANSION_ITEMS);
  } else if (typeof GEAR_CATALOG !== 'undefined' && Array.isArray(GEAR_CATALOG)) {
    const existingIds = new Set(GEAR_CATALOG.map((g) => g.id));
    EXPANSION_ITEMS.forEach((item) => {
      if (!existingIds.has(item.id)) {
        GEAR_CATALOG.push(item);
        existingIds.add(item.id);
      }
    });
  }
})();