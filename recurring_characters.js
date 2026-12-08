/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — RECURRING CHARACTERS SYSTEM
 * ============================================================================
 */

(function () {
  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const MAX_ACTIVE_ALLIANCES = 2;

  /* ==================== UNIQUE 100-TRUST SIGNATURE ITEMS ==================== */
  const SIGNATURE_ALLY_GEAR = [
    {
      id: 'sig_ally_mara_smg',
      slot: 'weapon',
      tier: 'mythic',
      name: 'Mara’s “Night-Tide” Suppressed SMG',
      icon: 'SMG',
      caliber: '9mm',
      rangedDmg: 64,
      meleeDmg: 30,
      ammoSaveChance: 0.42,
      magSize: 24,
      maxDurability: 100,
      perkText: '+64 Ranged / +30 Melee, 42% Ammo Save • 100-Trust Signature'
    },
    {
      id: 'sig_ally_hale_dmr',
      slot: 'weapon',
      tier: 'mythic',
      name: 'Hale’s 3rd Recon “Deadeye” .308 DMR',
      icon: 'DMR',
      caliber: '308',
      rangedDmg: 76,
      meleeDmg: 32,
      ammoSaveChance: 0.38,
      magSize: 16,
      maxDurability: 100,
      perkText: '+76 Ranged / +32 Melee, 38% Ammo Save • 100-Trust Signature'
    },
    {
      id: 'sig_ally_vex_rig',
      slot: 'armor',
      tier: 'mythic',
      name: 'Vex’s Arc-Capacitor Tesla Rig',
      icon: 'RIG',
      dmgReduce: 14,
      infResist: 48,
      maxDurability: 100,
      perkText: '-14 Incoming DMG, -48% Bite Risk • 100-Trust Signature'
    },
    {
      id: 'sig_ally_thorne_suit',
      slot: 'armor',
      tier: 'mythic',
      name: 'Thorne’s Prometheus Level-5 Bio-Suit',
      icon: 'BIO',
      dmgReduce: 12,
      infResist: 68,
      maxDurability: 100,
      perkText: '-12 Incoming DMG, -68% Bite Risk • 100-Trust Signature'
    },
    {
      id: 'sig_ally_kira_glaive',
      slot: 'weapon',
      tier: 'mythic',
      name: 'Kira’s Reaver-Forged Thermal Glaive',
      icon: 'BLADE',
      rangedDmg: 58,
      meleeDmg: 74,
      ammoSaveChance: 0.45,
      maxDurability: 100,
      perkText: '+58 Ranged / +74 Melee • 100-Trust Signature'
    },
    {
      id: 'sig_ally_thomas_vestment',
      slot: 'armor',
      tier: 'mythic',
      name: 'St. Jude’s Sanctified Ballistic Mantle',
      icon: 'PLATE',
      dmgReduce: 15,
      infResist: 54,
      maxDurability: 100,
      perkText: '-15 Incoming DMG, -54% Bite Risk • 100-Trust Signature'
    },
    {
      id: 'sig_ally_leon_silver_ghost',
      slot: 'weapon',
      tier: 'mythic',
      isEasterEgg: true,
      franchise: 'Resident Evil 4',
      name: 'Leon’s Custom “Silver Ghost” 9mm',
      icon: 'PISTOL',
      caliber: '9mm',
      rangedDmg: 68,
      meleeDmg: 32,
      ammoSaveChance: 0.40,
      magSize: 20,
      maxDurability: 100,
      perkText: '[EASTER EGG • RE4] +68 Ranged / +32 Melee, 40% Ammo Save • 100-Trust Signature'
    },
    {
      id: 'sig_ally_jill_stars_m3',
      slot: 'weapon',
      tier: 'mythic',
      isEasterEgg: true,
      franchise: 'Resident Evil 3',
      name: 'Jill’s S.T.A.R.S. “Master of Unlocking” M3',
      icon: 'SHOTGUN',
      caliber: '12g',
      rangedDmg: 72,
      meleeDmg: 34,
      ammoSaveChance: 0.36,
      magSize: 10,
      maxDurability: 100,
      perkText: '[EASTER EGG • RE3] +72 Ranged / +34 Melee, 36% Ammo Save • 100-Trust Signature'
    }
  ];

  const RECURRING_ROSTER = [
    {
      id: 'mara',
      name: 'Mara Chen',
      role: 'Black-Market Smuggler',
      icon: 'SMG',
      homeZoneId: 'subway_concourse',
      greedBias: -5,
      moralityAffinity: 'ruthless',
      backstory: 'Before the quarantine walls went up, Mara ran contraband microchips and black-market insulin through Sector 9’s flood tunnels to keep her younger brother’s clinic stocked.',
      progressionRule: 'PROGRESSION: Scrap/Barter deals grant +50% Trust; Extortion triggers -1.5x Trust loss.',
      allianceRipples: { hale: -14, vex: -10, thorne: -8, kira: +8 },
      trustGainMult: 1.0,
      trustLossMult: 1.5,
      allyPerkLabel: '+2 Stealth/Evade & +1 Daily Scrap Cache',
      betrayalPenaltyLabel: '-2 Stealth/Evade & Stolen Night Supplies',
      allyBonuses: { stealth: 2, dailyScrap: 1 },
      betrayalPenalties: { stealth: -2, dailyScrap: -1 },
      signatureGearId: 'sig_ally_mara_smg',
      expedition: {
        mode: 'GATHERING',
        title: 'Flood-Tunnel Contraband Gathering',
        dc: 11,
        trustGain: 16,
        materialRewardId: 'mat_smuggled_crates',
        successNarrative: 'Mara leads you through hidden drainage sluices to an unlooted smugglers’ cache of rations and alloy scrap.',
        partialNarrative: 'Rising tidewater cuts the tunnel sweep short, though Mara still guides you out with salvaged scrap.',
        successDelta: { food: +2, scrap: +3, morale: +8 },
        partialDelta: { scrap: +1, stamina: -6 }
      }
    },
    {
      id: 'hale',
      name: 'Sgt. Marcus Hale',
      role: 'AWOL Recon Scout',
      icon: 'RCN',
      homeZoneId: 'overpass_9',
      greedBias: 5,
      moralityAffinity: 'altruist',
      backstory: 'A decorated 3rd Recon sniper who refused evacuation firebomb orders and went AWOL—carrying the dog tags of seventeen civilians he couldn’t save.',
      progressionRule: 'PROGRESSION: Gains +6 bonus Trust if Morality >= +15; loses extra Trust if Morality <= -20.',
      allianceRipples: { kira: -18, mara: -12, thomas: +10, vex: +6 },
      trustGainMult: 1.15,
      trustLossMult: 1.25,
      allyPerkLabel: '+6 Ranged DMG & +2 Headshot Roll',
      betrayalPenaltyLabel: '-5 Ranged DMG & +8% Ambush Threat',
      allyBonuses: { rangedDmg: 6, crit: 2 },
      betrayalPenalties: { rangedDmg: -5, threatFloor: 8 },
      signatureGearId: 'sig_ally_hale_dmr',
      expedition: {
        mode: 'HUNTING',
        title: 'Overpass Feral Stalker Hunt',
        dc: 12,
        trustGain: 16,
        materialRewardId: 'mat_wild_game_pack',
        successNarrative: 'Working in sniper-spotter tandem with Sgt. Hale, you drop a pack of mutated hunters and recover military ammo cans.',
        partialNarrative: 'The targets scatter into the highway wreckage after a tense firefight, leaving behind a few brass magazines.',
        successDelta: { ammo: +8, food: +2, morale: +10, threat: -6 },
        partialDelta: { ammo: +3, stamina: -8 }
      }
    },
    {
      id: 'vex',
      name: 'Vex',
      role: 'Neon-Alley Tinkerer',
      icon: 'ENG',
      homeZoneId: 'neon_arcade',
      greedBias: -8,
      moralityAffinity: 'pragmatic',
      backstory: 'An underground robotics prodigy who built autonomous perimeter turrets out of arcade boards and arc-welders.',
      progressionRule: 'PROGRESSION: Gains +1.3x Trust from Scrap/Engineering choices.',
      allianceRipples: { mara: -12, thomas: -8, thorne: +8, hale: +5 },
      trustGainMult: 1.3,
      trustLossMult: 1.1,
      allyPerkLabel: '+5 Fortify Defense & +2 Melee DMG',
      betrayalPenaltyLabel: 'Sabotaged Traps (-3 Daily Defense)',
      allyBonuses: { fortifyBonus: 5, meleeDmg: 2 },
      betrayalPenalties: { dailyDefense: -3 },
      signatureGearId: 'sig_ally_vex_rig',
      expedition: {
        mode: 'GATHERING',
        title: 'Substation High-Voltage Salvage Run',
        dc: 11,
        trustGain: 15,
        materialRewardId: 'mat_copper_coils',
        successNarrative: 'Vex bypasses live transformer relays while you strip heavy copper busbars and reinforced steel plates.',
        partialNarrative: 'A tripped breaker forces a quick retreat, though you haul out a decent bundle of scrap.',
        successDelta: { scrap: +4, defense: +10, morale: +8 },
        partialDelta: { scrap: +2, stamina: -6 }
      }
    },
    {
      id: 'thorne',
      name: 'Dr. Aris Thorne',
      role: 'Rogue Virologist',
      icon: 'BIO',
      homeZoneId: 'st_mercy_clinic',
      greedBias: 0,
      moralityAffinity: 'pragmatic',
      backstory: 'Lead pathogen researcher at BioGenix Sector 9 obsessed with synthesizing an antigen from mutated blood samples.',
      progressionRule: 'PROGRESSION: Medkit/Bio-research actions grant +1.4x Trust.',
      allianceRipples: { thomas: -16, kira: -10, mara: -8, vex: +8 },
      trustGainMult: 1.4,
      trustLossMult: 1.2,
      allyPerkLabel: '+8 Med Heal & -2% Daily Infection',
      betrayalPenaltyLabel: 'Bio-Spore Leaks (+2% Daily Infection)',
      allyBonuses: { healBonus: 8, dailyInfection: -2 },
      betrayalPenalties: { dailyInfection: 2 },
      signatureGearId: 'sig_ally_thorne_suit',
      expedition: {
        mode: 'GATHERING',
        title: 'Bio-Lab Reagent & Herb Harvest',
        dc: 11,
        trustGain: 15,
        materialRewardId: 'mat_antiviral_spores',
        successNarrative: 'Dr. Thorne extracts pure antiviral compounds from sealed lab fridges while you pack sterile trauma kits.',
        partialNarrative: 'Spore contamination limits your sweep, yielding one clean medkit and field notes.',
        successDelta: { meds: +2, infection: -12, health: +8, morale: +8 },
        partialDelta: { meds: +1, stamina: -6 }
      }
    },
    {
      id: 'kira',
      name: 'Kira',
      role: 'Ex-Reaver Outrider',
      icon: 'OUT',
      homeZoneId: 'iron_fab_bay',
      greedBias: -10,
      moralityAffinity: 'ruthless',
      backstory: 'Once the Iron Reavers’ fastest highway outrider, Kira torched their fuel depot and fled on a stripped dirt-bike.',
      progressionRule: 'PROGRESSION: Combat/courageous choices accelerate her arc (+1.35x Trust).',
      allianceRipples: { hale: -18, thomas: -14, thorne: -8, mara: +8 },
      trustGainMult: 1.35,
      trustLossMult: 1.3,
      allyPerkLabel: '+4 Melee DMG & -6% Sector Threat',
      betrayalPenaltyLabel: 'Raider Tips (+10% Ambush Threat)',
      allyBonuses: { meleeDmg: 4, threatFloor: -6 },
      betrayalPenalties: { threatFloor: 10 },
      signatureGearId: 'sig_ally_kira_glaive',
      expedition: {
        mode: 'HUNTING',
        title: 'Highway Raider Outrider Hunt',
        dc: 12,
        trustGain: 16,
        materialRewardId: 'mat_wild_game_pack',
        successNarrative: 'Flanking on Kira’s dirt-bike trail, you ambush a Reaver supply runner and seize rations, shells, and alloy.',
        partialNarrative: 'The outrider escapes down an off-ramp, dropping a saddlebag of rations and scrap.',
        successDelta: { food: +3, ammo: +6, scrap: +2, morale: +10 },
        partialDelta: { food: +1, scrap: +1, stamina: -7 }
      }
    },
    {
      id: 'thomas',
      name: 'Father Thomas',
      role: 'St. Jude’s Archivist',
      icon: 'ARC',
      homeZoneId: 'rooftop_skyline',
      greedBias: 10,
      moralityAffinity: 'altruist',
      backstory: 'A former trauma chaplain who turned St. Jude’s crypt into an archive of survivor names and wills.',
      progressionRule: 'PROGRESSION: Mercy/Morale actions grant +1.4x Trust.',
      allianceRipples: { thorne: -16, kira: -14, vex: -8, hale: +10 },
      trustGainMult: 1.4,
      trustLossMult: 1.15,
      allyPerkLabel: '+3 Daily Morale & -2 Daily Trauma',
      betrayalPenaltyLabel: 'Guilt Sermon (-3 Daily Morale & +2 Trauma)',
      allyBonuses: { dailyMorale: 3, dailyTrauma: -2 },
      betrayalPenalties: { dailyMorale: -3, dailyTrauma: 2 },
      signatureGearId: 'sig_ally_thomas_vestment',
      expedition: {
        mode: 'GATHERING',
        title: 'Sanctuary Orchard & Relief Gathering',
        dc: 10,
        trustGain: 15,
        materialRewardId: 'mat_sanctuary_herbs',
        successNarrative: 'Father Thomas guides you to a walled parish garden, gathering fresh fruit, clean water, and peace of mind.',
        partialNarrative: 'Fog cuts the harvest short, though you return with preserved jars and renewed resolve.',
        successDelta: { food: +3, health: +6, morale: +14, trauma: -8 },
        partialDelta: { food: +1, morale: +6, stamina: -5 }
      }
    },
    {
      id: 'leon',
      name: 'Leon S. Kennedy',
      role: 'R.P.D. Veteran & Federal Agent',
      icon: 'RPD',
      isEasterEgg: true,
      franchise: 'Resident Evil',
      homeZoneId: 'pier4_checkpoint',
      greedBias: 5,
      moralityAffinity: 'altruist',
      backstory: 'After surviving his rookie night in Raccoon City and leading federal anti-B.O.W. operations, Leon dropped into Sector 9 with a silver-slide 9mm, a dry sense of humor, and orders to secure Pier 4 extraction.',
      progressionRule: 'PROGRESSION: Gains +1.35x Trust from heroic/altruistic choices; loses heavy Trust on extortion.',
      allianceRipples: { kira: -12, mara: -8, jill: +14, hale: +10 },
      trustGainMult: 1.35,
      trustLossMult: 1.35,
      allyPerkLabel: '+5 Ranged DMG & +2 Stealth/Evade D20',
      betrayalPenaltyLabel: '-4 Ranged DMG & Federal Warrant (+8% Threat)',
      allyBonuses: { rangedDmg: 5, stealth: 2 },
      betrayalPenalties: { rangedDmg: -4, threatFloor: 8 },
      signatureGearId: 'sig_ally_leon_silver_ghost',
      expedition: {
        mode: 'HUNTING',
        title: 'Pier 4 B.O.W. Perimeter Sweep',
        dc: 12,
        trustGain: 16,
        materialRewardId: 'mat_wild_game_pack',
        successNarrative: 'Covering each other back-to-back with laser-sighted precision, you and Leon clear a pack of mutated hunters and recover federal ammo crates.',
        partialNarrative: 'Heavy fog forces a tactical retreat from the drydock, though Leon tosses you a box of 9mm rounds.',
        successDelta: { ammo: +8, food: +2, morale: +12, threat: -6 },
        partialDelta: { ammo: +3, stamina: -6 }
      }
    },
    {
      id: 'jill',
      name: 'Jill Valentine',
      role: 'S.T.A.R.S. Alpha Lockpick & B.O.W. Vet',
      icon: 'STR',
      isEasterEgg: true,
      franchise: 'Resident Evil',
      homeZoneId: 'st_mercy_clinic',
      greedBias: 0,
      moralityAffinity: 'altruist',
      backstory: 'Former S.T.A.R.S. Alpha Team operative and self-proclaimed "Master of Unlocking" who outran Nemesis through ruined city streets before infiltrating Sector 9 to hunt down rogue Umbrella-linked bioweapons.',
      progressionRule: 'PROGRESSION: Stealth, lockpicking & anti-infected actions grant +1.35x Trust.',
      allianceRipples: { thorne: -12, kira: -10, leon: +14, hale: +8 },
      trustGainMult: 1.35,
      trustLossMult: 1.3,
      allyPerkLabel: '+3 Stealth/Evade D20 & +6 Fortify Defense',
      betrayalPenaltyLabel: '-3 Stealth/Evade & Bypassed Locks (-3 Daily Def)',
      allyBonuses: { stealth: 3, fortifyBonus: 6 },
      betrayalPenalties: { stealth: -3, dailyDefense: -3 },
      signatureGearId: 'sig_ally_jill_stars_m3',
      expedition: {
        mode: 'GATHERING',
        title: 'Master of Unlocking: Sealed Clinic Vaults',
        dc: 11,
        trustGain: 16,
        materialRewardId: 'mat_antiviral_spores',
        successNarrative: 'With two clicks of her tension wrench, Jill pops a reinforced quarantine vault—revealing green-and-red herb packs, medkits, and alloy plates.',
        partialNarrative: 'A rusted tumbler jams mid-pick, though Jill still slips a medkit and spare scrap out of the side drawer.',
        successDelta: { meds: +2, scrap: +3, infection: -10, morale: +12 },
        partialDelta: { meds: +1, scrap: +1, stamina: -5 }
      }
    }
  ];

  const RECURRING_BY_ID = new Map(RECURRING_ROSTER.map((npc) => [npc.id, npc]));

  function computeRecurringEncounterChance(s, npcId, baseChance = 100) {
    const def = RECURRING_BY_ID.get(npcId);
    const morality = (s && s.stats && typeof s.stats.morality === 'number') ? s.stats.morality : 0;
    const trauma = (s && s.stats && typeof s.stats.trauma === 'number') ? s.stats.trauma : 0;
    const affinity = (def && def.moralityAffinity) || 'pragmatic';

    let mult = 1.0;

    // Trauma isolates the survivor: high trauma makes them avoid human contact
    if (trauma >= 60) {
      mult -= 0.40;
    } else if (trauma >= 35) {
      mult -= 0.20;
    }

    // Morality shapes which Sector 9 survivors cross paths with you
    if (affinity === 'altruist') {
      if (morality >= 20) mult += 0.35;
      else if (morality >= 10) mult += 0.20;
      else if (morality <= -20) mult -= 0.40;
      else if (morality <= -10) mult -= 0.20;
    } else if (affinity === 'ruthless') {
      if (morality <= -20) mult += 0.35;
      else if (morality <= -10) mult += 0.20;
      else if (morality >= 20) mult -= 0.25;
    } else {
      // Pragmatic contacts remain approachable unless trauma is extreme
      if (Math.abs(morality) <= 15) mult += 0.10;
    }

    const rawChance = Math.round(baseChance * Math.max(0.25, mult));
    if (def && def.isEasterEgg) {
      return Math.max(2, Math.min(15, rawChance));
    }
    return Math.max(15, Math.min(100, rawChance));
  }

  function createRecurringCastState() {
    const dispositions = ['LOYAL', 'PRAGMATIC', 'OPPORTUNISTIC'];
    const cast = {};
    for (let i = 0; i < RECURRING_ROSTER.length; i++) {
      const npc = RECURRING_ROSTER[i];
      const disp = dispositions[rInt(0, dispositions.length - 1)];
      const baseTrust = disp === 'LOYAL' ? rInt(15, 30) : disp === 'PRAGMATIC' ? rInt(-5, 10) : rInt(-25, -5);
      cast[npc.id] = {
        id: npc.id,
        name: npc.name,
        role: npc.role,
        icon: npc.icon,
        homeZoneId: npc.homeZoneId,
        backstory: npc.backstory,
        progressionRule: npc.progressionRule,
        disposition: disp,
        trust: baseTrust + npc.greedBias,
        met: false,
        stage: 0,
        personalQuestDone: false,
        signatureRewardClaimed: false,
        alliedOrder: 0,
        arcChosen: 'NONE',
        status: 'UNCONTACTED',
        allyPerkLabel: npc.allyPerkLabel,
        betrayalPenaltyLabel: npc.betrayalPenaltyLabel
      };
    }
    return cast;
  }

  function ensureCast(s) {
    if (!s.recurringCast || Object.keys(s.recurringCast).length === 0) {
      s.recurringCast = createRecurringCastState();
    }
    return s.recurringCast;
  }

  function getActiveAllies(s) {
    if (!s) return [];
    const cast = ensureCast(s);
    return Object.values(cast)
      .filter((c) => c && (c.status === 'ALLIED' || c.arcChosen === 'ALLY_PACT'))
      .sort((a, b) => (a.alliedOrder || 0) - (b.alliedOrder || 0));
  }

  function getRecurringArcModifiers(s) {
    const mods = {
      rangedDmg: 0,
      meleeDmg: 0,
      stealth: 0,
      crit: 0,
      healBonus: 0,
      fortifyBonus: 0,
      dailyMorale: 0,
      dailyTrauma: 0,
      dailyScrap: 0,
      dailyDefense: 0,
      dailyInfection: 0,
      threatFloor: 0,
      activeSummary: []
    };
    if (!s) return mods;
    const cast = ensureCast(s);
    for (let i = 0; i < RECURRING_ROSTER.length; i++) {
      const def = RECURRING_ROSTER[i];
      const npc = cast[def.id];
      if (!npc || !npc.met) continue;
      const isAlliedArc = npc.arcChosen === 'ALLY_PACT' || npc.status === 'ALLIED';
      const isBetrayalArc = npc.arcChosen === 'BETRAYAL_VENDETTA' || npc.status === 'HOSTILE_TRAITOR';

      if (isAlliedArc && def.allyBonuses) {
        for (const [k, v] of Object.entries(def.allyBonuses)) {
          mods[k] = (mods[k] || 0) + v;
        }
        mods.activeSummary.push({
          npcId: def.id,
          name: def.name,
          icon: def.icon,
          type: 'REWARD',
          label: def.allyPerkLabel
        });
      } else if (isBetrayalArc && def.betrayalPenalties) {
        for (const [k, v] of Object.entries(def.betrayalPenalties)) {
          mods[k] = (mods[k] || 0) + v;
        }
        mods.activeSummary.push({
          npcId: def.id,
          name: def.name,
          icon: def.icon,
          type: 'PENALTY',
          label: def.betrayalPenaltyLabel
        });
      }
    }
    return mods;
  }

  function applyAllianceRipplesAndCap(s, newlyAlliedNpc) {
    const cast = ensureCast(s);
    const def = RECURRING_BY_ID.get(newlyAlliedNpc.id);

    const existingAllies = getActiveAllies(s).filter((a) => a.id !== newlyAlliedNpc.id);
    const maxOrder = existingAllies.reduce((m, a) => Math.max(m, a.alliedOrder || 0), 0);
    if (!newlyAlliedNpc.alliedOrder) {
      newlyAlliedNpc.alliedOrder = maxOrder + 1;
    }

    const currentAllies = getActiveAllies(s);
    if (currentAllies.length > MAX_ACTIVE_ALLIANCES) {
      const ousted = currentAllies.find((a) => a.id !== newlyAlliedNpc.id) || currentAllies[0];
      if (ousted) {
        ousted.alliedOrder = 0;
        ousted.trust = Math.max(-100, Math.min(-40, (ousted.trust || 0) - 55));
        ousted.status = 'HOSTILE_TRAITOR';
        ousted.arcChosen = 'BETRAYAL_VENDETTA';
        if (typeof showToast === 'function') {
          showToast(`💔 ALLIANCE CAP (${MAX_ACTIVE_ALLIANCES}/${MAX_ACTIVE_ALLIANCES}): ${ousted.icon} ${ousted.name} felt abandoned and turned HOSTILE_TRAITOR!`, false);
        }
      }
    }

    if (def && def.allianceRipples) {
      const rippleNotes = [];
      for (const [otherId, delta] of Object.entries(def.allianceRipples)) {
        const other = cast[otherId];
        if (!other || other.id === newlyAlliedNpc.id) continue;
        const wasAlliedWithOther = other.status === 'ALLIED' || other.arcChosen === 'ALLY_PACT';
        const effectiveDelta = (wasAlliedWithOther && delta < 0) ? Math.round(delta * 1.5) : delta;
        other.trust = Math.max(-100, Math.min(100, (other.trust || 0) + effectiveDelta));

        if (other.trust <= -35 && other.status !== 'HOSTILE_TRAITOR') {
          other.alliedOrder = 0;
          other.status = 'HOSTILE_TRAITOR';
          other.arcChosen = 'BETRAYAL_VENDETTA';
          rippleNotes.push(`${other.name} (${effectiveDelta} → BETRAYAL!)`);
        } else if (wasAlliedWithOther && other.trust < 15) {
          other.alliedOrder = 0;
          other.status = 'WARY';
          other.arcChosen = 'PRAGMATIC_DEAL';
          rippleNotes.push(`${other.name} (${effectiveDelta} → BROKE PACT)`);
        } else if (other.met) {
          rippleNotes.push(`${other.name} ${effectiveDelta >= 0 ? '+' : ''}${effectiveDelta}`);
        }
      }
      if (rippleNotes.length > 0 && typeof showToast === 'function') {
        showToast(`⚖️ FACTION RIPPLE (${newlyAlliedNpc.name}): ${rippleNotes.join(' • ')}`, false);
      }
    }

    if (s.flags) {
      s.flags.hasAllies = getActiveAllies(s).length > 0;
    }
  }

  function grantAllyMaxTrustReward(s, npcId) {
    const cast = ensureCast(s);
    const npc = cast[npcId];
    const def = RECURRING_BY_ID.get(npcId);
    if (!npc || !def || npc.signatureRewardClaimed || (npc.trust || 0) < 100) return false;

    npc.signatureRewardClaimed = true;
    const sigGearId = def.signatureGearId;
    if (sigGearId && typeof awardOrPromptGear === 'function') {
      awardOrPromptGear(s, sigGearId, `100% MAX TRUST SIGNATURE GIFT FROM ${def.name.toUpperCase()}!`);
    }
    if (typeof showToast === 'function') {
      showToast(`🏆 100% TRUST UNLOCKED: ${def.icon} ${def.name} gifted you their unique signature gear!`, true);
    }
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Reached 100% Trust with ${def.name} and received their signature gear.`);
    }
    return true;
  }

  function shiftNpcTrust(s, npcId, deltaTrust, statusOverride = null, arcOverride = null) {
    const cast = ensureCast(s);
    const npc = cast[npcId];
    const def = RECURRING_BY_ID.get(npcId);
    if (!npc) return;
    npc.met = true;

    const wasAllied = npc.status === 'ALLIED' || npc.arcChosen === 'ALLY_PACT';

    let scaledDelta = deltaTrust;
    if (def) {
      if (deltaTrust > 0) {
        scaledDelta = Math.round(deltaTrust * (def.trustGainMult || 1));
        if (npcId === 'hale' && s.stats && s.stats.morality >= 15) scaledDelta += 6;
        if (npcId === 'thomas' && s.stats && s.stats.morality >= 20) scaledDelta += 6;
      } else if (deltaTrust < 0) {
        scaledDelta = Math.round(deltaTrust * (def.trustLossMult || 1));
        if (npcId === 'hale' && s.stats && s.stats.morality <= -20) scaledDelta -= 8;
      }
    }

    npc.trust = Math.max(-100, Math.min(100, (npc.trust || 0) + scaledDelta));
    if (statusOverride) {
      npc.status = statusOverride;
    } else if (npc.trust <= -35) {
      npc.status = 'HOSTILE_TRAITOR';
    } else if (npc.trust >= 25) {
      npc.status = 'ALLIED';
    } else {
      npc.status = 'WARY';
    }

    if (arcOverride) {
      npc.arcChosen = arcOverride;
    } else if (npc.status === 'ALLIED') {
      npc.arcChosen = 'ALLY_PACT';
    } else if (npc.status === 'HOSTILE_TRAITOR') {
      npc.arcChosen = 'BETRAYAL_VENDETTA';
    } else if (npc.arcChosen === 'NONE') {
      npc.arcChosen = 'PRAGMATIC_DEAL';
    }

    const isNowAllied = npc.status === 'ALLIED' || npc.arcChosen === 'ALLY_PACT';
    if (!isNowAllied) {
      npc.alliedOrder = 0;
    }

    if (isNowAllied && !wasAllied) {
      applyAllianceRipplesAndCap(s, npc);
    } else if (s.flags) {
      s.flags.hasAllies = getActiveAllies(s).length > 0;
    }

    if (typeof invalidateModifierCache === 'function') invalidateModifierCache();

    if (typeof showToast === 'function') {
      const arcTag = npc.arcChosen === 'ALLY_PACT'
        ? ` • ALLIANCE (${getActiveAllies(s).length}/${MAX_ACTIVE_ALLIANCES}): ${npc.allyPerkLabel}`
        : npc.arcChosen === 'BETRAYAL_VENDETTA'
          ? ` • PENALTY ACTIVE: ${npc.betrayalPenaltyLabel}`
          : '';
      showToast(`${npc.icon} ${npc.name}: ${scaledDelta >= 0 ? '+' : ''}${scaledDelta} Trust (${npc.trust}/100 • ${npc.status})${arcTag}`, scaledDelta >= 0);
    }

    if (npc.trust >= 100 && !npc.signatureRewardClaimed) {
      grantAllyMaxTrustReward(s, npcId);
    }
  }

  function hailRecurringSurvivor(npcId, s = (typeof state !== 'undefined' ? state : null)) {
    if (!s || s.isGameOver) return false;
    const cast = ensureCast(s);
    const npc = cast[npcId];
    const def = RECURRING_BY_ID.get(npcId);
    if (!npc || !def) return false;

    if ((s.dailyActionsRemaining || 0) < 1) {
      if (typeof showToast === 'function') {
        showToast('⚠️ Requires 1 Action Point (AP) to hail and rendezvous with a survivor.', false);
      }
      return false;
    }

    s.dailyActionsRemaining -= 1;
    npc.met = true;
    if (npc.status === 'UNCONTACTED') npc.status = 'WARY';

    const ev = RECURRING_EVENTS.find((e) => e.id === `rc_${npcId}_stage1_intro`) || {
      id: `rc_${npcId}_direct_hail`,
      category: `RECURRING ROSTER // ${def.role.toUpperCase()}`,
      involvedNpcId: npcId,
      title: `Rendezvous: ${def.name}`,
      desc: `You hail ${def.name} (${def.role}) on the encrypted Sector 9 channel.\n\n[DOSSIER]: ${def.backstory}\n\n[ALLIANCE PERK]: ${def.allyPerkLabel}`,
      choices: [
        {
          text: `Share 1 Ration & forge an Alliance Pact (+28 Trust • Unlocks ${def.expedition.mode})`,
          tag: 'BUILD ALLIANCE',
          req: (st) => st.inv.food >= 1,
          reqText: 'Requires 1 Food',
          resolve: (st) => {
            shiftNpcTrust(st, npcId, +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: `${def.name} seals an Alliance Pact with you! (${def.allyPerkLabel})`,
              delta: { food: -1, morale: +10, morality: +6 }
            };
          }
        },
        {
          text: 'Trade 1 Scrap for tactical field intel (+12 Trust, -4% Threat)',
          tag: 'BARTER',
          req: (st) => st.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: (st) => {
            shiftNpcTrust(st, npcId, +12, 'WARY', 'PRAGMATIC_DEAL');
            return {
              status: 'SUCCESS',
              narrative: `${def.name} marks safe routes on your Sector 9 map in exchange for salvage.`,
              delta: { scrap: -1, threat: -4, morale: +6 }
            };
          }
        }
      ]
    };

    s.roamState = null;
    s.dungeonState = null;
    s.currentEvent = ev;
    s.phase = 'EVENT';
    if (typeof renderUI === 'function') renderUI();
    return true;
  }

  function triggerAlliedExpedition(npcId, s = (typeof state !== 'undefined' ? state : null)) {
    if (!s || s.isGameOver) return false;
    const cast = ensureCast(s);
    const npc = cast[npcId];
    const def = RECURRING_BY_ID.get(npcId);
    if (!npc || !def || !def.expedition) return false;

    const isAlly = npc.status === 'ALLIED' || npc.arcChosen === 'ALLY_PACT';
    if (!isAlly) {
      if (typeof showToast === 'function') {
        showToast(`⚠️ Form an alliance with ${def.name} first to unlock ${def.expedition.mode} runs.`, false);
      }
      return false;
    }
    if ((s.dailyActionsRemaining || 0) < 1) {
      if (typeof showToast === 'function') {
        showToast('⚠️ Requires 1 Action Point (AP) to launch an Allied Expedition.', false);
      }
      return false;
    }
    if ((s.stats.stamina || 0) < 4) {
      if (typeof showToast === 'function') {
        showToast('⚠️ Need at least 4 Stamina to run an expedition.', false);
      }
      return false;
    }

    s.dailyActionsRemaining -= 1;
    s.stats.stamina = Math.max(0, s.stats.stamina - 4);
    const exp = def.expedition;
    const check = typeof performStealthDiceCheck === 'function'
      ? performStealthDiceCheck(s, exp.dc || 11)
      : { label: `${exp.mode} D20`, roll: 14, bonus: 2, total: 16, dc: exp.dc || 11, success: true };

    if (typeof showD20RollOverlay === 'function') {
      showD20RollOverlay(check);
    }

    const delta = check.success ? { ...exp.successDelta } : { ...exp.partialDelta };
    if (typeof applyDeltaToState === 'function') {
      applyDeltaToState(s, delta, true);
    }
    const trustDelta = check.success ? exp.trustGain : Math.max(6, Math.floor(exp.trustGain * 0.6));
    shiftNpcTrust(s, npcId, trustDelta, 'ALLIED', 'ALLY_PACT');

    s.roamState = null;
    s.phase = 'OUTCOME';
    s.lastOutcome = {
      status: check.success ? 'SUCCESS' : 'PARTIAL',
      diceCheck: check,
      narrative: `${def.icon} [${exp.mode} WITH ${def.name.toUpperCase()}] ${check.success ? exp.successNarrative : exp.partialNarrative}`,
      delta
    };
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: ${exp.title} with ${def.name}.`);
    }
    if (typeof renderUI === 'function') {
      renderUI();
    }
    return true;
  }

  /* ==================== UNIQUE BACKSTORY-DRIVEN PERSONAL SCENARIOS ==================== */
  const RECURRING_EVENTS = [
    {
      id: 'rc_mara_backstory_floodgate',
      category: 'PERSONAL QUEST // MARA CHEN',
      involvedNpcId: 'mara',
      title: 'Floodgate 7: The Sealed Insulin Vault',
      desc: 'Mara Chen meets you beside a rusted storm-drain bulkhead, holding a waterproof manifest: "My brother’s clinic cache is behind this gate—insulin, antibiotics, and my old smuggling lockbox. Help me crack it before the tide rises."',
      condition: (s) => {
        const c = ensureCast(s).mara;
        return c && c.met && !c.personalQuestDone && (s.inv.scrap >= 2 || c.trust >= 15);
      },
      choices: [
        {
          text: 'Spend 1 Scrap to pry the floodgate and split the cache fairly (+2 Meds, +2 Scrap, +Allied Trust)',
          tag: 'ALLY ASSIST',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: (s) => {
            const c = ensureCast(s).mara;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'mara', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'Together you haul the steel gate open. Mara secures her brother’s insulin vials and splits the remaining medical crates and scrap evenly with you.',
              delta: { scrap: +1, meds: +2, morale: +14, morality: +8 }
            };
          }
        },
        {
          text: 'Double-cross Mara once the vault opens and seize the entire stockpile (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).mara;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'mara', -65, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'You slam the bulkhead behind you with the vault’s contents as Mara pounds on the steel swearing vengeance.',
              delta: { meds: +3, scrap: +4, morality: -20, trauma: +10 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_hale_backstory_overpass',
      category: 'PERSONAL QUEST // SGT. HALE',
      involvedNpcId: 'hale',
      title: 'Seventeen Dog Tags on Overpass 9',
      desc: 'Sgt. Marcus Hale kneels beside a charred civilian bus on Overpass 9, pinning seventeen tarnished dog tags to a steel girder while a Reaver sniper squad sweeps the avenue below.',
      condition: (s) => {
        const c = ensureCast(s).hale;
        return c && c.met && !c.personalQuestDone && (s.stats.morality >= 10 || c.trust >= 15);
      },
      choices: [
        {
          text: 'Provide overwatch cover while Hale completes his memorial and ambush the Reavers (+Ammo, +Allied Trust)',
          tag: 'TEAM UP',
          req: (s) => typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(s) : true,
          reqText: 'Requires Loaded Firearm',
          resolve: (s) => {
            const c = ensureCast(s).hale;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'hale', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'Crossfire from your perch routes the Reaver patrol. Hale salutes the girder and hands you his reserve sniper ammunition.',
              delta: { ammo: +6, morale: +16, morality: +10, threat: -8 }
            };
          }
        },
        {
          text: 'Leave Hale pinned down and loot the Reavers’ unguarded supply truck (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).hale;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'hale', -65, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'You strip the Reaver truck while Hale fights his way out alone—turning an honorable soldier into a relentless enemy.',
              delta: { food: +3, scrap: +3, morality: -18, trauma: +10 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_vex_backstory_turret',
      category: 'PERSONAL QUEST // VEX',
      involvedNpcId: 'vex',
      title: 'Neon-Alley’s Ghost Turret',
      desc: 'Vex waves you into a sparking arcade basement where an automated twin-barrel turret sits half-assembled on a hydraulic bench: "Two more scrap plates and a clean power relay, and this beauty guards your perimeter!"',
      condition: (s) => {
        const c = ensureCast(s).vex;
        return c && c.met && !c.personalQuestDone && (s.inv.scrap >= 2 || c.trust >= 15);
      },
      choices: [
        {
          text: 'Supply 2 Scrap and help Vex calibrate the targeting grid (+18 Defense, +Allied Trust)',
          tag: 'ALLY ASSIST',
          req: (s) => s.inv.scrap >= 2,
          reqText: 'Requires 2 Scrap',
          resolve: (s) => {
            const c = ensureCast(s).vex;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'vex', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'Arc-welders flare as Vex bolts the automated sentry rig onto your shelter parapet!',
              delta: { scrap: -2, defense: +18, morale: +14 }
            };
          }
        },
        {
          text: 'Steal Vex’s lithium power core and run (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).vex;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'vex', -65, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'You yank the live power core from the bench and bolt into the alley as Vex vows to dismantle your defenses.',
              delta: { scrap: +4, morality: -16, trauma: +8 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_thorne_backstory_antigen',
      category: 'PERSONAL QUEST // DR. THORNE',
      involvedNpcId: 'thorne',
      title: 'BioGenix Sub-Level 3: The Prototype Antigen',
      desc: 'Dr. Aris Thorne stands beside a humming centrifuge inside BioGenix Sector 9: "One sterile medkit to stabilize the reagent, and I can synthesize a broad-spectrum pathogen suppressor for both of us."',
      condition: (s) => {
        const c = ensureCast(s).thorne;
        return c && c.met && !c.personalQuestDone && (s.inv.meds >= 1 || c.trust >= 15);
      },
      choices: [
        {
          text: 'Provide 1 Medkit to complete the antigen synthesis (-22% Infection, +Allied Trust)',
          tag: 'ALLY ASSIST',
          req: (s) => s.inv.meds >= 1,
          reqText: 'Requires 1 Meds',
          resolve: (s) => {
            const c = ensureCast(s).thorne;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'thorne', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'The centrifuge chimes green. Dr. Thorne injects a stabilized dose that flushes latent spores from your bloodstream.',
              delta: { meds: -1, infection: -22, health: +12, morale: +12 }
            };
          }
        },
        {
          text: 'Smash the centrifuge and confiscate Thorne’s remaining medical stock (-Trust)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).thorne;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'thorne', -65, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'Glass shatters across the lab as you seize two intact trauma packs and leave Dr. Thorne fuming in the dark.',
              delta: { meds: +2, morality: -16, trauma: +9 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_kira_backstory_killsquad',
      category: 'PERSONAL QUEST // KIRA',
      involvedNpcId: 'kira',
      title: 'Thunder on Highway 9: Reaver Kill-Squad',
      desc: 'Twin dirt-bikes roar down the sunken expressway—Iron Reaver trackers hunting Kira for torching their fuel depot. Kira revs her stripped bike beside you: "Help me spring an ambush at the underpass!"',
      condition: (s) => {
        const c = ensureCast(s).kira;
        return c && c.met && !c.personalQuestDone;
      },
      choices: [
        {
          text: 'Spring the underpass ambush alongside Kira (+2 Food, +2 Scrap, +Allied Trust)',
          tag: 'COMBAT',
          resolve: (s) => {
            const c = ensureCast(s).kira;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'kira', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'Steel wire and crossfire topple the Reaver bikes! Kira tosses you their saddlebags with a fierce grin.',
              delta: { food: +2, scrap: +2, morale: +16, threat: -8 }
            };
          }
        },
        {
          text: 'Signal Kira’s position to the Reavers in exchange for safe passage (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).kira;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'kira', -75, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'Kira blasts through the blockade on one wheel, glaring back at you with pure hatred as the Reavers toss you a bribe.',
              delta: { ammo: +6, morality: -24, trauma: +14 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_thomas_backstory_ledger',
      category: 'PERSONAL QUEST // FATHER THOMAS',
      involvedNpcId: 'thomas',
      title: 'The Ledger of the Unforgotten',
      desc: 'By candlelight in St. Jude’s crypt, Father Thomas guards leather-bound ledgers recording the names of every Sector 9 resident while looters batter the courtyard gate for firewood.',
      condition: (s) => {
        const c = ensureCast(s).thomas;
        return c && c.met && !c.personalQuestDone && (s.stats.morality >= 10 || c.trust >= 15);
      },
      choices: [
        {
          text: 'Help fortify the crypt doors and donate 1 Ration to his sanctuary (+Morality, -Trauma, +Allied Trust)',
          tag: 'ALLY ASSIST',
          req: (s) => s.inv.food >= 1,
          reqText: 'Requires 1 Food',
          resolve: (s) => {
            const c = ensureCast(s).thomas;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'thomas', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'The oak doors hold firm. Father Thomas blesses your journey and shares quiet wisdom that lifts a heavy weight from your shoulders.',
              delta: { food: -1, morale: +20, morality: +14, trauma: -12 }
            };
          }
        },
        {
          text: 'Seize the crypt’s preserved sacramental stores and leave the gate unbarred (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).thomas;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'thomas', -65, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'You walk out with canned stores as Father Thomas quietly writes your name in the ledger of the damned.',
              delta: { food: +3, meds: +1, morality: -22, trauma: +14 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_leon_backstory_kennedy_report',
      category: 'EASTER EGG QUEST // LEON S. KENNEDY',
      involvedNpcId: 'leon',
      title: 'R.P.D. Locker #0915 & The Kennedy Report',
      desc: 'In a flooded Pier 4 customs office, Leon S. Kennedy pries open an old blue steel locker stamped "R.P.D. // LEON": "First day on the job all over again. Help me clear the mutated dockworkers outside so I can transmit the pathogen sample data."',
      condition: (s) => {
        const c = ensureCast(s).leon;
        return c && c.met && !c.personalQuestDone;
      },
      choices: [
        {
          text: 'Hold the doorway alongside Leon with suppressed fire (+8 Ammo, +14 Morale, +Allied Trust)',
          tag: 'ALLY ASSIST',
          resolve: (s) => {
            const c = ensureCast(s).leon;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'leon', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: '"Not bad—guess neither of us is ending up as a sandwich today." Leon transmits the Kennedy Report and splits the R.P.D. ammo crate with you.',
              delta: { ammo: +8, morale: +14, morality: +10, threat: -6 }
            };
          }
        },
        {
          text: 'Grab the encrypted sample drive and leave Leon to hold off the horde alone (-Trust, -Morality)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).leon;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'leon', -70, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'Leon dives through a shattered office window as you bolt with the federal supply case—earning a dangerous enemy.',
              delta: { scrap: +4, ammo: +4, morality: -20, trauma: +12 }
            };
          }
        }
      ]
    },
    {
      id: 'rc_jill_backstory_master_of_unlocking',
      category: 'EASTER EGG QUEST // JILL VALENTINE',
      involvedNpcId: 'jill',
      title: 'The Master of Unlocking & St. Mercy Armory',
      desc: 'Jill Valentine kneels before a heavy biometric safe inside St. Mercy’s sub-basement, spinning a custom lockpick set: "Barry always said I was the master of unlocking—watch my back for thirty seconds while I bypass this tumbler."',
      condition: (s) => {
        const c = ensureCast(s).jill;
        return c && c.met && !c.personalQuestDone;
      },
      choices: [
        {
          text: 'Guard the corridor while Jill picks the vault (+2 Meds, +10 Defense, +Allied Trust)',
          tag: 'ALLY ASSIST',
          resolve: (s) => {
            const c = ensureCast(s).jill;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'jill', +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: 'Click! The vault door swings wide, revealing S.T.A.R.S. first-aid sprays, green herbs, and ceramic armor plates.',
              delta: { meds: +2, defense: +10, infection: -10, morale: +14 }
            };
          }
        },
        {
          text: 'Trip the corridor alarm to trap Jill inside while you loot the outer dispensary (-Trust)',
          tag: 'BETRAYAL',
          resolve: (s) => {
            const c = ensureCast(s).jill;
            c.personalQuestDone = true;
            c.stage = 2;
            shiftNpcTrust(s, 'jill', -70, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: 'Jill blasts the emergency hatch open with a grenade round, glaring after you as you flee with stolen medical crates.',
              delta: { meds: +3, morality: -20, trauma: +12 }
            };
          }
        }
      ]
    }
  ];

  RECURRING_ROSTER.forEach((npc) => {
    RECURRING_EVENTS.push({
      id: `rc_${npc.id}_stage1_intro`,
      category: `RECURRING CONTACT // ${npc.role.toUpperCase()}`,
      involvedNpcId: npc.id,
      isEasterEggRosterEvent: Boolean(npc.isEasterEgg),
      encounterWeightChance: npc.isEasterEgg ? 8 : 100,
      title: `Paths Cross: ${npc.name}`,
      desc: `In the shadows of a ruined concourse, you cross paths with ${npc.name} (${npc.role}).\n\n[DOSSIER]: ${npc.backstory}\n\n[FACTION TENSION]: Forming an alliance (Max ${MAX_ACTIVE_ALLIANCES} active) unlocks ${npc.expedition.mode} runs & a unique Signature Item at 100% Trust.\n\nThey lower their weapon slightly, sizing you up.`,
      condition: (s) => {
        const c = ensureCast(s)[npc.id];
        return c && c.stage === 0;
      },
      choices: [
        {
          text: `Share 1 Ration & forge an Alliance Pact (Max ${MAX_ACTIVE_ALLIANCES} Allies • Unlocks ${npc.expedition.mode})`,
          tag: 'BUILD ALLIANCE',
          req: (s) => s.inv.food >= 1,
          reqText: 'Requires 1 Ration',
          resolve: (s) => {
            const c = ensureCast(s)[npc.id];
            c.stage = 1;
            shiftNpcTrust(s, npc.id, +28, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: `${npc.name} accepts the ration with a sharp nod and seals an alliance (${getActiveAllies(s).length}/${MAX_ACTIVE_ALLIANCES} active slots). [ALLY REWARD UNLOCKED: ${npc.allyPerkLabel}]`,
              delta: { food: -1, morale: +10, morality: +8 }
            };
          }
        },
        {
          text: `Strike a strictly business barter (-1 Scrap for +6 Ammo) without lowering your guard`,
          tag: 'PRAGMATIC DEAL',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: (s) => {
            const c = ensureCast(s)[npc.id];
            c.stage = 1;
            shiftNpcTrust(s, npc.id, +10, 'WARY', 'PRAGMATIC_DEAL');
            return {
              status: 'PARTIAL',
              narrative: `${npc.name} inspects your scrap, tosses over loose cartridges, and melts back into the fog. Neither friend nor enemy—yet.`,
              delta: { scrap: -1, ammo: +6, morale: +4 }
            };
          }
        },
        {
          text: `Draw your weapon and demand they hand over their pack (-Trust, -Morality)`,
          tag: 'EXTORT',
          resolve: (s) => {
            const c = ensureCast(s)[npc.id];
            c.stage = 1;
            shiftNpcTrust(s, npc.id, -45, 'HOSTILE_TRAITOR', 'BETRAYAL_VENDETTA');
            return {
              status: 'PARTIAL',
              narrative: `Faced down the barrel of your weapon, ${npc.name} drops a pouch of supplies and backs away with cold, murderous eyes. "We’ll meet again." [BETRAYAL PENALTY ACTIVE: ${npc.betrayalPenaltyLabel}]`,
              delta: { food: +2, scrap: +2, morality: -14, trauma: +6 }
            };
          }
        }
      ]
    });

    RECURRING_EVENTS.push({
      id: `rc_${npc.id}_ally_${npc.expedition.mode.toLowerCase()}`,
      category: `ALLIED ${npc.expedition.mode} // ${npc.name.toUpperCase()}`,
      involvedNpcId: npc.id,
      title: `${npc.icon} ${npc.expedition.title}`,
      desc: `${npc.name} signals you from cover: "I scouted a prime ${npc.expedition.mode.toLowerCase()} route nearby. Let’s run it together—we split the haul and build our bond."`,
      condition: (s) => {
        const c = ensureCast(s)[npc.id];
        return c && c.met && (c.status === 'ALLIED' || c.arcChosen === 'ALLY_PACT');
      },
      choices: [
        {
          text: `Join ${npc.name} on the ${npc.expedition.mode.toLowerCase()} run (D20 vs DC ${npc.expedition.dc} • +${npc.expedition.trustGain} Trust)`,
          tag: 'ALLY ASSIST',
          resolve: (s) => {
            const exp = npc.expedition;
            const check = typeof performStealthDiceCheck === 'function'
              ? performStealthDiceCheck(s, exp.dc)
              : { label: `${exp.mode} D20`, roll: 15, bonus: 2, total: 17, dc: exp.dc, success: true };
            const delta = check.success ? { ...exp.successDelta } : { ...exp.partialDelta };
            const tGain = check.success ? exp.trustGain : Math.max(6, Math.floor(exp.trustGain * 0.6));
            shiftNpcTrust(s, npc.id, tGain, 'ALLIED', 'ALLY_PACT');
            return {
              status: check.success ? 'SUCCESS' : 'PARTIAL',
              diceCheck: check,
              narrative: check.success ? exp.successNarrative : exp.partialNarrative,
              delta
            };
          }
        },
        {
          text: 'Hold position and save your stamina for later',
          tag: 'CAUTIOUS',
          resolve: () => ({
            status: 'PARTIAL',
            narrative: `You nod to ${npc.name} and hold the perimeter while keeping your energy reserves intact.`,
            delta: { morale: +3 }
          })
        }
      ]
    });

    RECURRING_EVENTS.push({
      id: `rc_${npc.id}_stage2_vendetta`,
      category: `BETRAYAL RECKONING // ${npc.name.toUpperCase()}`,
      involvedNpcId: npc.id,
      title: `Knife in the Dark: ${npc.name}’s Ambush`,
      desc: `${npc.name} steps out from behind a rusted barricade with leveled steel: "You thought I’d forget what you pulled in Sector 9? Time to settle the ledger!"`,
      condition: (s) => {
        const c = ensureCast(s)[npc.id];
        return c && c.met && c.status === 'HOSTILE_TRAITOR' && c.stage < 3;
      },
      choices: [
        {
          text: `Fight off ${npc.name}’s ambush and reclaim stolen supplies`,
          tag: 'COMBAT',
          resolve: (s) => {
            const c = ensureCast(s)[npc.id];
            c.stage = 3;
            return {
              status: 'SUCCESS',
              narrative: `After a brutal firefight, ${npc.name} retreats into the smoke, leaving behind dropped ammunition and scrap.`,
              delta: { ammo: +6, scrap: +2, morale: +10 }
            };
          }
        },
        {
          text: `Offer 2 Medkits & 1 Ration as blood-reparation to bury the hatchet (Reset to WARY)`,
          tag: 'REDEMPTION',
          req: (s) => s.inv.meds >= 2 && s.inv.food >= 1,
          reqText: 'Requires 2 Meds & 1 Food',
          resolve: (s) => {
            const c = ensureCast(s)[npc.id];
            c.stage = 3;
            shiftNpcTrust(s, npc.id, +45, 'WARY', 'PRAGMATIC_DEAL');
            return {
              status: 'SUCCESS',
              narrative: `${npc.name} lowers their barrel slowly, accepts the reparations, and calls off the vendetta.`,
              delta: { meds: -2, food: -1, morality: +12, trauma: -6 }
            };
          }
        }
      ]
    });
  });

  function attachRecurringCharacterToEvent(s, ev) {
    if (!s || !ev || ev.involvedNpcId || !Array.isArray(ev.choices)) return ev;
    const cast = ensureCast(s);
    const metNpcs = Object.values(cast).filter((c) => c && c.met);
    if (metNpcs.length === 0) return ev;

    const ally = metNpcs.find((c) => c.status === 'ALLIED' || c.arcChosen === 'ALLY_PACT');
    if (!ally) return ev;

    const alreadyHasAssist = ev.choices.some((ch) => ch.tag === 'ALLY ASSIST');
    if (alreadyHasAssist) return ev;

    const def = RECURRING_BY_ID.get(ally.id);
    const modeLabel = def && def.expedition ? def.expedition.mode : 'GATHERING';

    return {
      ...ev,
      involvedNpcId: ally.id,
      desc: `${ev.desc}\n\n[${ally.icon} ALLY ON OVERWATCH — ${ally.name} (${ally.trust}/100 TRUST)]: "I’ve got your six on this block. Say the word and we’ll run a quick ${modeLabel.toLowerCase()} sweep."`,
      choices: [
        ...ev.choices,
        {
          text: `${ally.icon} ${modeLabel} Sweep with ${ally.name} (+1 Food, +1 Scrap, +10 Trust)`,
          tag: 'ALLY ASSIST',
          resolve: (st) => {
            shiftNpcTrust(st, ally.id, +10, 'ALLIED', 'ALLY_PACT');
            return {
              status: 'SUCCESS',
              narrative: `${ally.name} sweeps the side entrance cleanly, tossing you extra rations and salvage while deepening your bond.`,
              delta: { food: +1, scrap: +1, morale: +8 }
            };
          }
        }
      ]
    };
  }

  window.MAX_ACTIVE_ALLIANCES = MAX_ACTIVE_ALLIANCES;
  window.SIGNATURE_ALLY_GEAR = SIGNATURE_ALLY_GEAR;
  window.RECURRING_ROSTER = RECURRING_ROSTER;
  window.RECURRING_BY_ID = RECURRING_BY_ID;
  window.RECURRING_EVENTS = RECURRING_EVENTS;
  window.computeRecurringEncounterChance = computeRecurringEncounterChance;
  window.createRecurringCastState = createRecurringCastState;
  window.getActiveAllies = getActiveAllies;
  window.getRecurringArcModifiers = getRecurringArcModifiers;
  window.shiftNpcTrust = shiftNpcTrust;
  window.grantAllyMaxTrustReward = grantAllyMaxTrustReward;
  window.hailRecurringSurvivor = hailRecurringSurvivor;
  window.triggerAlliedExpedition = triggerAlliedExpedition;
  window.attachRecurringCharacterToEvent = attachRecurringCharacterToEvent;

  if (typeof registerExpansionGear === 'function') {
    registerExpansionGear(SIGNATURE_ALLY_GEAR);
  } else if (typeof GEAR_CATALOG !== 'undefined' && Array.isArray(GEAR_CATALOG)) {
    const existingGear = new Set(GEAR_CATALOG.map((g) => g.id));
    SIGNATURE_ALLY_GEAR.forEach((item) => {
      if (!existingGear.has(item.id)) {
        GEAR_CATALOG.push(item);
        existingGear.add(item.id);
      }
    });
  }

  if (typeof registerExpansionEvents === 'function') {
    registerExpansionEvents(RECURRING_EVENTS);
  } else if (typeof RANDOM_EVENTS !== 'undefined' && Array.isArray(RANDOM_EVENTS)) {
    const existing = new Set(RANDOM_EVENTS.map((e) => e.id));
    RECURRING_EVENTS.forEach((e) => {
      if (!existing.has(e.id)) {
        RANDOM_EVENTS.push(e);
        existing.add(e.id);
      }
    });
  }
})();