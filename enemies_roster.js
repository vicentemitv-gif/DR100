/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — BOSS ROSTER & PROGRESSION SCALING
 *   - 5 Distinct Boss Encounters spread across the 100-Day Expedition
 *   - 1 Iconic Zombie-Theme Easter Egg Boss replaces 1 of the 5 bosses per run
 *   - Spawn timing & combat stats dynamically scale with how fairly/strongly
 *     the player is progressing (Day, Visited Sectors, Defense, Gear & Morality)
 * ============================================================================
 */
(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ==================== 5 PROGRESSION-PACED SECTOR 9 BOSSES ==================== */
  const SECTOR_9_BOSS_ROSTER = [
    {
      id: 'boss_01_iron_warden',
      order: 1,
      name: 'The Iron Warden (Pneumatic Juggernaut)',
      category: 'BOSS // NEMESIS',
      tier: 'TIER I APEX BOSS',
      minDay: 12,
      targetProgressScore: 22,
      baseHp: 95,
      baseDmg: 15,
      infRisk: 12,
      speedDC: 12,
      introText: '🚨 SEISMIC TREMORS! Reinforced steel bulkheads buckle as THE IRON WARDEN—a bio-armored pneumatic juggernaut—marches into your path!',
      loot: { scrap: 5, ammo: 10, meds: 1, morale: 18, threat: -10 },
      guaranteeGearId: 'arm_swat_carrier'
    },
    {
      id: 'boss_02_crimson_matriarch',
      order: 2,
      name: 'The Crimson Matriarch (Spore Broodmother)',
      category: 'BOSS // APEX MUTANT',
      tier: 'TIER II APEX BOSS',
      minDay: 28,
      targetProgressScore: 42,
      baseHp: 120,
      baseDmg: 17,
      infRisk: 24,
      speedDC: 13,
      introText: '☣️ CHOKING SPORE CLOUD! Pulsing crimson tendrils erupt from the asphalt as THE CRIMSON MATRIARCH descends from the rafters!',
      loot: { vaccines: 1, meds: 2, scrap: 4, morale: 20, threat: -12 },
      guaranteeGearId: 'arm_hazmat_exosuit'
    },
    {
      id: 'boss_03_valkyrie_captain',
      order: 3,
      name: 'Warlord Kaelen (Rogue Black-Ops Commander)',
      category: 'BOSS // HOSTILE SURVIVORS',
      tier: 'TIER III APEX BOSS',
      minDay: 48,
      targetProgressScore: 62,
      baseHp: 140,
      baseDmg: 19,
      infRisk: 0,
      speedDC: 13,
      introText: '🎯 LASER SIGHTS LOCK ON! Rogue Black-Ops Commander Kaelen steps out behind ballistic riot shields: "Sector 9 belongs to the strong—hand over your pack!"',
      loot: { ammo: 16, food: 3, scrap: 5, morale: 22, threat: -12 },
      guaranteeGearId: 'wpn_recon_dmr'
    },
    {
      id: 'boss_04_chimera_alpha',
      order: 4,
      name: 'Project Chimera-09 (BioGenix Tyrant)',
      category: 'BOSS // APEX MUTANT',
      tier: 'TIER IV APEX BOSS',
      minDay: 68,
      targetProgressScore: 80,
      baseHp: 165,
      baseDmg: 21,
      infRisk: 22,
      speedDC: 14,
      introText: '🧬 CONTAINMENT BREACH! Sirens wail as PROJECT CHIMERA-09—BioGenix’s towering multi-limbed apex weapon—shatters the concrete barricade!',
      loot: { vaccines: 2, meds: 2, ammo: 14, scrap: 6, morale: 24, threat: -14 },
      guaranteeGearId: 'att_laser_module'
    },
    {
      id: 'boss_05_nemesis_omega',
      order: 5,
      name: 'NEMESIS-OMEGA // Sector 9 Extinction Engine',
      category: 'BOSS // FINAL APEX',
      tier: 'TIER V FINAL BOSS',
      minDay: 86,
      targetProgressScore: 95,
      baseHp: 195,
      baseDmg: 24,
      infRisk: 18,
      speedDC: 14,
      introText: '☠️ FINAL EXTRACTION BLOCKADE! Ground-shaking footsteps herald NEMESIS-OMEGA—the ultimate bio-mechanical tyrant guarding the road to Day 100!',
      loot: { vaccines: 2, meds: 3, ammo: 20, food: 4, scrap: 8, morale: 30, threat: -20 },
      guaranteeGearId: 'wpn_mythic_railgun'
    }
  ];

  /* ==================== ICONIC ZOMBIE-THEME EASTER EGG BOSSES ==================== */
  const EASTER_EGG_BOSS_ROSTER = [
    {
      id: 'ee_boss_stars_pursuer',
      isEasterEgg: true,
      franchise: 'Resident Evil 3',
      name: 'Nemesis-T Pursuer ("S.T.A.R.S.!")',
      category: 'BOSS // EASTER EGG APEX',
      tier: 'EASTER EGG BOSS [RE3]',
      baseHp: 135,
      baseDmg: 18,
      infRisk: 18,
      speedDC: 13,
      introText: '🚨 "S.T.A.R.S.!" Heavy trench-coated footsteps shatter the asphalt as a towering bio-weapon with a shoulder-mounted launcher locks onto your callsign!',
      loot: { ammo: 14, meds: 2, scrap: 5, morale: 24, threat: -14 },
      guaranteeGearId: 'ee_wpn_samurai_edge'
    },
    {
      id: 'ee_boss_l4d_tank',
      isEasterEgg: true,
      franchise: 'Left 4 Dead',
      name: 'The Concrete-Hurling Tank',
      category: 'BOSS // EASTER EGG APEX',
      tier: 'EASTER EGG BOSS [L4D]',
      baseHp: 145,
      baseDmg: 20,
      infRisk: 14,
      speedDC: 12,
      introText: '🎸 OMINOUS PIANO RIFF! Earth-shaking roars echo down the block as a massive, hyper-muscular Tank rips a chunk of concrete from the street!',
      loot: { meds: 2, food: 3, scrap: 5, morale: 24, threat: -14 },
      guaranteeGearId: 'ee_arm_ceda_hazmat'
    },
    {
      id: 'ee_boss_dying_light_volatile',
      isEasterEgg: true,
      franchise: 'Dying Light',
      name: 'Harran Alpha Volatile Hunter',
      category: 'BOSS // EASTER EGG APEX',
      tier: 'EASTER EGG BOSS [DYING LIGHT]',
      baseHp: 130,
      baseDmg: 19,
      infRisk: 20,
      speedDC: 14,
      introText: '🔦 UV FLARES FLICKER! A split-jawed Alpha Volatile screeches from the rooftops and lunges into the street—good night, and good luck!',
      loot: { scrap: 6, ammo: 12, meds: 1, morale: 24, threat: -14 },
      guaranteeGearId: 'ee_arm_harran_runner'
    },
    {
      id: 'ee_boss_tlou_bloater',
      isEasterEgg: true,
      franchise: 'The Last of Us',
      name: 'Cordyceps Armored Bloater',
      category: 'BOSS // EASTER EGG APEX',
      tier: 'EASTER EGG BOSS [TLOU]',
      baseHp: 150,
      baseDmg: 18,
      infRisk: 24,
      speedDC: 12,
      introText: '🍄 CHOKING MYCOTOXIN SPORES! Fungal armor plates rattle violently as a hulking Cordyceps Bloater charges out of the spore haze!',
      loot: { vaccines: 1, meds: 2, scrap: 5, morale: 24, threat: -14 },
      guaranteeGearId: 'ee_wpn_brick_bottle'
    }
  ];

  function ensureRunEasterEggBossAssignment(s) {
    if (!s) return null;
    if (!s.runEasterEggBossReplacement || !s.runEasterEggBossReplacement.eeBossId) {
      const targetOrder = rInt(2, 4);
      const picked = EASTER_EGG_BOSS_ROSTER[rInt(0, EASTER_EGG_BOSS_ROSTER.length - 1)];
      s.runEasterEggBossReplacement = {
        targetOrder,
        eeBossId: picked.id
      };
    }
    return s.runEasterEggBossReplacement;
  }

  function getEffectiveRunBossRoster(s) {
    const assignment = ensureRunEasterEggBossAssignment(s);
    return SECTOR_9_BOSS_ROSTER.map((baseBoss) => {
      if (assignment && baseBoss.order === assignment.targetOrder) {
        const eeTpl = EASTER_EGG_BOSS_ROSTER.find((e) => e.id === assignment.eeBossId);
        if (eeTpl) {
          return {
            ...baseBoss,
            ...eeTpl,
            order: baseBoss.order,
            minDay: baseBoss.minDay,
            targetProgressScore: baseBoss.targetProgressScore
          };
        }
      }
      return baseBoss;
    });
  }

  function computePlayerProgressionIndex(s) {
    if (!s) return 0;
    const dayScore = clamp(Math.round(((s.day || 1) / 100) * 55), 0, 55);
    const zonesCount = Array.isArray(s.visitedZones) ? s.visitedZones.length : 1;
    const zoneScore = clamp((zonesCount - 1) * 4, 0, 24);
    const defScore = clamp(Math.floor(((s.inv && s.inv.defense) || 20) / 5), 0, 16);
    const repScore = clamp(Math.floor(((s.overseer && s.overseer.rep) || 0) / 5), 0, 12);

    const wpn = typeof getGearById === 'function' ? getGearById(s.equipped && s.equipped.weaponId) : null;
    const tierWeight = { common: 0, uncommon: 3, rare: 6, legendary: 10, mythic: 14 };
    const gearScore = (wpn && tierWeight[wpn.tier]) || 0;

    const mor = (s.stats && typeof s.stats.morality === 'number') ? s.stats.morality : 0;
    const fairnessOffset = mor >= 15 ? 4 : mor <= -25 ? 6 : 0;

    return dayScore + zoneScore + defScore + repScore + gearScore + fairnessOffset;
  }

  function getNextEligibleProgressionBoss(s) {
    if (!s || s.isGameOver) return null;
    s.defeatedBossIds = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds : [];
    const progScore = computePlayerProgressionIndex(s);
    const day = s.day || 1;
    const activeRoster = getEffectiveRunBossRoster(s);

    for (let i = 0; i < activeRoster.length; i++) {
      const boss = activeRoster[i];
      if (s.defeatedBossIds.includes(boss.id)) continue;

      const earlyProgressReady = day >= Math.max(6, boss.minDay - 4) && progScore >= boss.targetProgressScore;
      const dayWindowReached = day >= boss.minDay && progScore >= Math.max(10, boss.targetProgressScore - 12);

      if (earlyProgressReady || dayWindowReached) {
        const hpRatio = clamp((s.stats && s.stats.health ? s.stats.health : 100) / 100, 0.65, 1.0);
        const powerFactor = clamp(0.88 + (progScore - boss.targetProgressScore) * 0.008, 0.85, 1.25);
        const fairFactor = powerFactor * (0.85 + hpRatio * 0.15);

        return {
          ...boss,
          isBoss: true,
          hp: Math.round(boss.baseHp * fairFactor),
          maxHp: Math.round(boss.baseHp * fairFactor),
          dmg: Math.max(10, Math.round(boss.baseDmg * fairFactor)),
          progressionScoreAtSpawn: progScore
        };
      }
      break;
    }
    return null;
  }

  function tryTriggerProgressionBossEncounter(s, triggerSource = 'FIELD') {
    if (!s || s.isGameOver || s.phase === 'COMBAT' || s.phase === 'INVASION') return false;
    const boss = getNextEligibleProgressionBoss(s);
    if (!boss) return false;

    const baseChance = triggerSource === 'HUNT' ? 55 : triggerSource === 'EXPLORE' ? 35 : 28;
    const overdueDays = Math.max(0, (s.day || 1) - boss.minDay);
    const spawnChance = clamp(baseChance + overdueDays * 8, 25, 95);

    if (rInt(1, 100) > spawnChance) return false;

    if (typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble(boss.isEasterEgg ? 'ZOMBIE_EASTER_EGG' : 'NEMESIS_NEARBY', s);
    }
    if (typeof addChronicleEntry === 'function') {
      const eeTag = boss.isEasterEgg ? ` [EASTER EGG • ${boss.franchise}]` : '';
      addChronicleEntry(`Day ${s.day}: BOSS ENCOUNTER (${boss.order}/5)${eeTag} — ${boss.name} emerged (Progression Index ${boss.progressionScoreAtSpawn})!`, s);
    }
    if (typeof startTacticalCombat === 'function') {
      startTacticalCombat(s, boss, boss.introText, false);
      return true;
    }
    return false;
  }

  function recordBossDefeat(s, bossEnemy) {
    if (!s || !bossEnemy || !bossEnemy.isBoss) return;
    s.defeatedBossIds = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds : [];
    if (bossEnemy.id && !s.defeatedBossIds.includes(bossEnemy.id)) {
      s.defeatedBossIds.push(bossEnemy.id);
    }
    if (bossEnemy.guaranteeGearId && typeof awardOrPromptGear === 'function') {
      awardOrPromptGear(s, bossEnemy.guaranteeGearId, `🏆 BOSS TROPHY RECOVERED FROM ${bossEnemy.name.toUpperCase()}:`);
    }
    if (typeof showToast === 'function') {
      showToast(`🏆 BOSS DEFEATED (${s.defeatedBossIds.length}/5): ${bossEnemy.name}!`, true);
    }
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SECTOR_9_BOSS_ROSTER = SECTOR_9_BOSS_ROSTER;
  root.EASTER_EGG_BOSS_ROSTER = EASTER_EGG_BOSS_ROSTER;
  root.ensureRunEasterEggBossAssignment = ensureRunEasterEggBossAssignment;
  root.getEffectiveRunBossRoster = getEffectiveRunBossRoster;
  root.computePlayerProgressionIndex = computePlayerProgressionIndex;
  root.getNextEligibleProgressionBoss = getNextEligibleProgressionBoss;
  root.tryTriggerProgressionBossEncounter = tryTriggerProgressionBossEncounter;
  root.recordBossDefeat = recordBossDefeat;
})();