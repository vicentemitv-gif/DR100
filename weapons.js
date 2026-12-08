/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — WEAPONS & ARMORY MODULE (v2.6.2)
 * ============================================================================
 */
(function () {
  const WEAPON_ACCESSORIES_CATALOG = [
    { id: 'att_holo_optic', slot: 'attachment', railType: 'OPTIC', tier: 'uncommon', name: 'Holographic Reflex Sight', rangedBonus: 5, accBonus: 8, critBonus: 1, perkText: '+5 Ranged DMG, +8% Acc, +1 Crit' },
    { id: 'att_suppressor', slot: 'attachment', railType: 'MUZZLE', tier: 'rare', name: 'Monolithic Tactical Suppressor', rangedBonus: 4, threatReduce: 4, stealthBonus: 2, perkText: '+4 Ranged DMG, -4% Fire Threat, +2 Stealth' },
    { id: 'att_angled_grip', slot: 'attachment', railType: 'UNDERBARREL', tier: 'uncommon', name: 'Carbon Angled Foregrip', rangedBonus: 4, meleeBonus: 3, accBonus: 5, perkText: '+4 Ranged, +3 Melee, +5% Acc' },
    { id: 'att_ext_mag', slot: 'attachment', railType: 'MAGAZINE', tier: 'rare', name: '40-Round Extended Polymer Mag', magBonus: 8, ammoSaveBonus: 0.08, perkText: '+8 Mag Capacity, +8% Ammo Save' },
    { id: 'att_laser_module', slot: 'attachment', railType: 'SIDE RAIL', tier: 'rare', name: 'IR Tactical Laser Module', rangedBonus: 6, accBonus: 10, critBonus: 2, perkText: '+6 Ranged DMG, +10% Acc, +2 Crit' }
  ];

  const BASE_GEAR_CATALOG = [
    { id: 'wpn_medic_baton', slot: 'weapon', tier: 'common', name: 'St. Mercy Trauma Baton', rangedDmg: 20, meleeDmg: 24, ammoSaveChance: 0.05, magSize: 12, maxDurability: 100, perkText: '+20 Ranged / +24 Melee DMG' },
    { id: 'wpn_scav_crowbar', slot: 'weapon', tier: 'common', name: 'Hardened Sector Crowbar', rangedDmg: 19, meleeDmg: 25, ammoSaveChance: 0.05, magSize: 12, maxDurability: 100, perkText: '+19 Ranged / +25 Melee DMG' },
    { id: 'wpn_vet_carbine', slot: 'weapon', tier: 'uncommon', name: '3rd Recon M4A1 Carbine', caliber: '5.56', rangedDmg: 34, meleeDmg: 20, ammoSaveChance: 0.16, magSize: 16, maxDurability: 100, perkText: '+34 Ranged / +20 Melee, 16% Ammo Save' },
    { id: 'wpn_eng_wrench', slot: 'weapon', tier: 'common', name: 'Ironworks Pipe Wrench', rangedDmg: 18, meleeDmg: 26, ammoSaveChance: 0.05, magSize: 12, maxDurability: 100, perkText: '+18 Ranged / +26 Melee DMG' },
    { id: 'wpn_tactical_shotgun', slot: 'weapon', tier: 'rare', name: 'M870 Tactical Entry Shotgun', caliber: '12g', rangedDmg: 45, meleeDmg: 26, ammoSaveChance: 0.15, magSize: 8, maxDurability: 100, perkText: '+45 Ranged / +26 Melee, 15% Ammo Save' },
    { id: 'wpn_recon_dmr', slot: 'weapon', tier: 'legendary', name: 'Overmatch .308 Marksman DMR', caliber: '308', rangedDmg: 58, meleeDmg: 30, ammoSaveChance: 0.28, magSize: 12, maxDurability: 100, perkText: '+58 Ranged / +30 Melee, 28% Ammo Save' },
    { id: 'wpn_mythic_railgun', slot: 'weapon', tier: 'mythic', name: '“Valkyrie” Prototype Gauss Rifle', caliber: '5.56', rangedDmg: 76, meleeDmg: 40, ammoSaveChance: 0.42, magSize: 20, maxDurability: 100, perkText: '+76 Ranged / +40 Melee, 42% Ammo Save' },

    { id: 'arm_medic_vest', slot: 'armor', tier: 'common', name: 'Trauma Response Bio-Vest', dmgReduce: 3, infResist: 14, maxDurability: 100, perkText: '-3 Incoming DMG, -14% Bite Risk' },
    { id: 'arm_scav_jacket', slot: 'armor', tier: 'common', name: 'Reinforced Courier Jacket', dmgReduce: 3, infResist: 10, maxDurability: 100, perkText: '-3 Incoming DMG, -10% Bite Risk' },
    { id: 'arm_vet_rig', slot: 'armor', tier: 'uncommon', name: '3rd Recon Plate Carrier', dmgReduce: 5, infResist: 12, maxDurability: 100, perkText: '-5 Incoming DMG, -12% Bite Risk' },
    { id: 'arm_eng_apron', slot: 'armor', tier: 'common', name: 'Arc-Welder Steel Rig', dmgReduce: 4, infResist: 10, maxDurability: 100, perkText: '-4 Incoming DMG, -10% Bite Risk' },
    { id: 'arm_swat_carrier', slot: 'armor', tier: 'rare', name: 'Level-IV Ceramic Plate Rig', dmgReduce: 8, infResist: 22, maxDurability: 100, perkText: '-8 Incoming DMG, -22% Bite Risk' },
    { id: 'arm_hazmat_exosuit', slot: 'armor', tier: 'legendary', name: 'St. Mercy Level-5 Hazmat Rig', dmgReduce: 10, infResist: 42, maxDurability: 100, perkText: '-10 Incoming DMG, -42% Bite Risk' },

    ...WEAPON_ACCESSORIES_CATALOG
  ];

  /* ==================== ICONIC ZOMBIE GAMES & MOVIES EASTER EGG GEAR ==================== */
  const EASTER_EGG_GEAR_CATALOG = [
    {
      id: 'ee_wpn_samurai_edge',
      slot: 'weapon',
      tier: 'legendary',
      isEasterEgg: true,
      franchise: 'Resident Evil',
      name: 'S.T.A.R.S. "Samurai Edge" 9mm',
      caliber: '9mm',
      baseRangedDmg: 28,
      baseMeleeDmg: 18,
      rangedDmg: 28,
      meleeDmg: 18,
      ammoSaveChance: 0.22,
      magSize: 15,
      maxDurability: 100,
      uniqueBuff: { crit: 3, accuracy: 10 },
      uniqueBuffLabel: 'HEADSHOT SPECIALIST (+3 Crit D20, +10% Acc)',
      perkText: '[EASTER EGG • RE] Scales w/ Day • +3 Crit D20 & +10% Acc'
    },
    {
      id: 'ee_wpn_winchester_rifle',
      slot: 'weapon',
      tier: 'rare',
      isEasterEgg: true,
      franchise: 'Shaun of the Dead',
      name: 'The Winchester’s Lever-Action Rifle',
      caliber: '308',
      baseRangedDmg: 30,
      baseMeleeDmg: 20,
      rangedDmg: 30,
      meleeDmg: 20,
      ammoSaveChance: 0.25,
      magSize: 10,
      maxDurability: 100,
      uniqueBuff: { accuracy: 12, healBonus: 10 },
      uniqueBuffLabel: 'COLD PINT COMPOSURE (+12% Acc, +10 Heal Bonus)',
      perkText: '[EASTER EGG • SOTD] Scales w/ Day • +12% Acc & +10 Heal'
    },
    {
      id: 'ee_wpn_brick_bottle',
      slot: 'weapon',
      tier: 'rare',
      isEasterEgg: true,
      franchise: 'The Last of Us',
      name: 'Firefly Brick & Glass Bottle Rig',
      baseRangedDmg: 24,
      baseMeleeDmg: 29,
      rangedDmg: 24,
      meleeDmg: 29,
      ammoSaveChance: 0.55,
      magSize: 6,
      maxDurability: 100,
      uniqueBuff: { stealth: 4, evade: 3 },
      uniqueBuffLabel: 'DISTRACTION LURE (+4 Stealth, +3 Evade D20)',
      perkText: '[EASTER EGG • TLOU] Scales w/ Day • +4 Stealth & +3 Evade'
    },
    {
      id: 'ee_wpn_gordon_crowbar',
      slot: 'weapon',
      tier: 'legendary',
      isEasterEgg: true,
      franchise: 'Half-Life 2',
      name: 'Black Mesa Red Anodized Crowbar',
      baseRangedDmg: 22,
      baseMeleeDmg: 34,
      rangedDmg: 22,
      meleeDmg: 34,
      ammoSaveChance: 0.35,
      magSize: 12,
      maxDurability: 100,
      uniqueBuff: { repairBonus: 25, fortifyBonus: 10 },
      uniqueBuffLabel: 'HAZARD ENGINEER (+25% Repair, +10 Fortify DEF)',
      perkText: '[EASTER EGG • HL2] Scales w/ Day • +25% Repair & +10 Fortify'
    },
    {
      id: 'ee_wpn_double_tap_coach',
      slot: 'weapon',
      tier: 'legendary',
      isEasterEgg: true,
      franchise: 'Zombieland',
      name: 'Tallahassee’s "Double-Tap" Coach Gun',
      caliber: '12g',
      baseRangedDmg: 34,
      baseMeleeDmg: 22,
      rangedDmg: 34,
      meleeDmg: 22,
      ammoSaveChance: 0.28,
      magSize: 8,
      maxDurability: 100,
      uniqueBuff: { crit: 4, ammoSaveBonus: 0.12 },
      uniqueBuffLabel: 'RULE #2: DOUBLE TAP (+4 Crit D20, +12% Ammo Save)',
      perkText: '[EASTER EGG • ZOMBIELAND] Scales w/ Day • +4 Crit & +12% Save'
    },
    {
      id: 'ee_wpn_lucille_bat',
      slot: 'weapon',
      tier: 'rare',
      isEasterEgg: true,
      franchise: 'The Walking Dead',
      name: 'Barbed-Wire "Lucille" Ash Bat',
      baseRangedDmg: 20,
      baseMeleeDmg: 33,
      rangedDmg: 20,
      meleeDmg: 33,
      ammoSaveChance: 0.30,
      magSize: 12,
      maxDurability: 100,
      uniqueBuff: { meleeDmg: 6, threatReduce: 2 },
      uniqueBuffLabel: 'GRIM DETERRENCE (+6 Melee DMG, -2% Fire Threat)',
      perkText: '[EASTER EGG • TWD] Scales w/ Day • +6 Melee & -2% Threat'
    },
    {
      id: 'ee_arm_rpd_vest',
      slot: 'armor',
      tier: 'rare',
      isEasterEgg: true,
      franchise: 'Resident Evil 2',
      name: 'R.P.D. "Rookie" Kevlar Vest',
      baseDmgReduce: 4,
      baseInfResist: 18,
      dmgReduce: 4,
      infResist: 18,
      maxDurability: 100,
      uniqueBuff: { healBonus: 12, infCureBonus: 8 },
      uniqueBuffLabel: 'GREEN HERB SYNERGY (+12 Heal, +8% Inf Cure)',
      perkText: '[EASTER EGG • RE2] Scales w/ Day • +12 Heal & +8% Inf Cure'
    },
    {
      id: 'ee_arm_harran_runner',
      slot: 'armor',
      tier: 'legendary',
      isEasterEgg: true,
      franchise: 'Dying Light',
      name: 'Harran Night-Runner Parkour Rig',
      baseDmgReduce: 4,
      baseInfResist: 20,
      dmgReduce: 4,
      infResist: 20,
      maxDurability: 100,
      uniqueBuff: { evade: 4, stealth: 3 },
      uniqueBuffLabel: 'GOOD NIGHT, GOOD LUCK (+4 Evade, +3 Stealth D20)',
      perkText: '[EASTER EGG • DYING LIGHT] Scales w/ Day • +4 Evade & +3 Stealth'
    },
    {
      id: 'ee_arm_ceda_hazmat',
      slot: 'armor',
      tier: 'legendary',
      isEasterEgg: true,
      franchise: 'Left 4 Dead 2',
      name: 'CEDA Quarantine Bio-Hazard Suit',
      baseDmgReduce: 5,
      baseInfResist: 32,
      dmgReduce: 5,
      infResist: 32,
      maxDurability: 100,
      uniqueBuff: { infCureBonus: 12, healBonus: 8 },
      uniqueBuffLabel: 'BILE-SEALED MEMBRANE (+12% Inf Cure, +8 Heal)',
      perkText: '[EASTER EGG • L4D2] Scales w/ Day • +12% Inf Cure & +8 Heal'
    },
    {
      id: 'ee_arm_willamette_jacket',
      slot: 'armor',
      tier: 'rare',
      isEasterEgg: true,
      franchise: 'Dead Rising',
      name: 'Willamette Press-Pass Leather Jacket',
      baseDmgReduce: 4,
      baseInfResist: 16,
      dmgReduce: 4,
      infResist: 16,
      maxDurability: 100,
      uniqueBuff: { fortifyBonus: 12, crit: 2 },
      uniqueBuffLabel: 'COVERED WARS, YOU KNOW (+12 Fortify DEF, +2 Crit)',
      perkText: '[EASTER EGG • DEAD RISING] Scales w/ Day • +12 Fortify & +2 Crit'
    }
  ];

  function computeEasterEggBalancedStats(item, s) {
    if (!item || !item.isEasterEgg) return item;
    const day = Math.max(1, Math.min(100, (s && s.day) || 1));
    const visitedCount = (s && Array.isArray(s.visitedZones)) ? s.visitedZones.length : 1;
    const progressFactor = Math.min(1, ((day - 1) / 99) * 0.78 + ((visitedCount - 1) / 6) * 0.22);

    if (item.slot === 'weapon') {
      const baseR = item.baseRangedDmg || item.rangedDmg || 24;
      const baseM = item.baseMeleeDmg || item.meleeDmg || 20;
      const scaledRanged = Math.round(baseR + progressFactor * 34);
      const scaledMelee = Math.round(baseM + progressFactor * 26);
      return {
        ...item,
        rangedDmg: scaledRanged,
        meleeDmg: scaledMelee,
        perkText: `[${item.franchise}] +${scaledRanged} Rng / +${scaledMelee} Mel (Day ${day} Scaled) • ${item.uniqueBuffLabel}`
      };
    }

    if (item.slot === 'armor') {
      const baseDef = item.baseDmgReduce || item.dmgReduce || 4;
      const baseInf = item.baseInfResist || item.infResist || 18;
      const scaledDef = Math.round(baseDef + progressFactor * 8);
      const scaledInf = Math.min(72, Math.round(baseInf + progressFactor * 28));
      return {
        ...item,
        dmgReduce: scaledDef,
        infResist: scaledInf,
        perkText: `[${item.franchise}] -${scaledDef} DMG, -${scaledInf}% Bite (Day ${day} Scaled) • ${item.uniqueBuffLabel}`
      };
    }
    return item;
  }

  const GEAR_CATALOG = [...BASE_GEAR_CATALOG, ...EASTER_EGG_GEAR_CATALOG];
  const GEAR_BY_ID = new Map(GEAR_CATALOG.map((g) => [g.id, g]));

  function registerExpansionGear(items) {
    if (!Array.isArray(items)) return;
    items.forEach((item) => {
      if (item && item.id && !GEAR_BY_ID.has(item.id)) {
        GEAR_CATALOG.push(item);
        GEAR_BY_ID.set(item.id, item);
      }
    });
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.WEAPON_ACCESSORIES_CATALOG = WEAPON_ACCESSORIES_CATALOG;
  root.EASTER_EGG_GEAR_CATALOG = EASTER_EGG_GEAR_CATALOG;
  root.computeEasterEggBalancedStats = computeEasterEggBalancedStats;
  root.BASE_GEAR_CATALOG = BASE_GEAR_CATALOG;
  root.GEAR_CATALOG = GEAR_CATALOG;
  root.GEAR_BY_ID = GEAR_BY_ID;
  root.registerExpansionGear = registerExpansionGear;
})();