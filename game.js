/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — CORE GAME ENGINE (v4.5.0)
 *   - Living Sector 9 Campaign Cartography & Progression-Reactive Map
 *   - 2 Progress-Gated Unlockable Sectors + Day 90 Hidden Extraction Helipad
 *   - Day 100 Final Extraction Situation Trigger (Bring Allies vs Leave Behind)
 *   - Zone-Specific Electronic Access Panels & Collectible 4-Digit PIN Codes
 *   - 4-Era Progression-Adaptive OPS Command Deck & Morning Night-Watch Report
 *   - Animated Progress Integration (Upgrades, Gear Repairs, Field Maintenance,
 *     Consumables, Magazine/Clip Reloading & Footsteps Zone Transit)
 *   - Save Slot 1 Persistence & Full State Hydration (resumeSavedRun)
 *   - iOS & Android Horizontal Touch Swipe Tab Navigation
 *   - Progressive Pathogen Illness System (Fever, Vertigo, Hallucinations, Delirium)
 *   - Fog-of-War Multi-Room & Residential Home Exploration (12% Lock/Vault Odds)
 *   - Disposable Lockpicks (Archetype Breakage Protection) & Rotary Vault Dial
 *   - Break Lock / Force Open Vault with Physical Injury Risk Consequences
 *   - Progression-Scaled Carried Food Ambush & Storage Hoarding Raid Risks
 *   - Custom Quantity Basecamp Storage Stash / Withdraw Delegation
 *   - Procedural Web Audio Sound Triggers (playSfx)
 *   - Zero-Database Vanguard Ladder & Passport Code Integration
 * ============================================================================
 */
(function () {
  const BUILD_VERSION = 'v4.5.0 (2026.12.06)';
  const MAX_DAILY_AP = 5;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function escapeHtml(str) {
    const amp = String.fromCharCode(38);
    const lt = String.fromCharCode(60);
    const gt = String.fromCharCode(62);
    const dq = String.fromCharCode(34);
    const sq = String.fromCharCode(39);
    return String(str == null ? '' : str)
      .split(amp).join(amp + 'amp;')
      .split(lt).join(amp + 'lt;')
      .split(gt).join(amp + 'gt;')
      .split(dq).join(amp + 'quot;')
      .split(sq).join(amp + '#39;');
  }

  function getGearRarityMeta(tierRaw = 'common') {
    const t = String(tierRaw || 'common').toLowerCase();
    const map = {
      common: { tier: 'common', label: 'COMMON', textClass: 'rarity-common', badgeClass: 'rarity-badge-common', cardClass: 'rarity-card-common' },
      uncommon: { tier: 'uncommon', label: 'UNCOMMON', textClass: 'rarity-uncommon', badgeClass: 'rarity-badge-uncommon', cardClass: 'rarity-card-uncommon' },
      rare: { tier: 'rare', label: 'RARE', textClass: 'rarity-rare', badgeClass: 'rarity-badge-rare', cardClass: 'rarity-card-rare' },
      legendary: { tier: 'legendary', label: 'LEGENDARY', textClass: 'rarity-legendary', badgeClass: 'rarity-badge-legendary', cardClass: 'rarity-card-legendary' },
      mythic: { tier: 'mythic', label: 'MYTHIC', textClass: 'rarity-mythic', badgeClass: 'rarity-badge-mythic', cardClass: 'rarity-card-mythic' }
    };
    return map[t] || map.common;
  }

  function getEnemyCategoryStyle(foe) {
    if (!foe) {
      return { cardClass: 'enemy-card-infected', textClass: 'enemy-text-infected', hpClass: 'enemy-hp-infected', isBoss: false };
    }
    const hay = `${foe.category || ''} ${foe.tier || ''} ${foe.name || ''}`.toUpperCase();
    if (foe.isBoss || hay.includes('BOSS') || hay.includes('NEMESIS') || hay.includes('TYRANT') || hay.includes('APEX')) {
      return { cardClass: 'enemy-card-boss', textClass: 'enemy-text-boss', hpClass: 'enemy-hp-boss', isBoss: true };
    }
    if (hay.includes('HOSTILE SURVIVOR') || hay.includes('RAIDER') || hay.includes('SNIPER') || hay.includes('BANDIT') || hay.includes('CORSAIR') || hay.includes('SPEC-OPS') || hay.includes('MERCENARY')) {
      return { cardClass: 'enemy-card-raider', textClass: 'enemy-text-raider', hpClass: 'enemy-hp-raider', isBoss: false };
    }
    if (hay.includes('SPECIAL') || hay.includes('MUTANT') || hay.includes('CLICKER') || hay.includes('BRUTE') || hay.includes('BIO')) {
      return { cardClass: 'enemy-card-special', textClass: 'enemy-text-special', hpClass: 'enemy-hp-special', isBoss: false };
    }
    return { cardClass: 'enemy-card-infected', textClass: 'enemy-text-infected', hpClass: 'enemy-hp-infected', isBoss: false };
  }

  function getZones() {
    return (typeof window !== 'undefined' && Array.isArray(window.SECTOR_9_MAP_ZONES) && window.SECTOR_9_MAP_ZONES.length > 0)
      ? window.SECTOR_9_MAP_ZONES
      : [];
  }

  function getZoneById(zoneId) {
    const map = typeof window !== 'undefined' ? window.MAP_ZONE_BY_ID : null;
    if (map && map.has(zoneId)) return map.get(zoneId);
    const list = getZones();
    return list.find((z) => z.id === zoneId) || list[0] || {
      id: 'st_mercy_clinic',
      name: 'St. Mercy Triage Clinic',
      shortName: 'ST. MERCY CLINIC',
      icon: 'MED',
      x: 22,
      y: 28,
      specialty: 'MEDICAL +MEDS',
      neighbors: [],
      desc: 'Quarantine hospital wing.',
      sweepLocations: []
    };
  }

  function getGearById(gearId) {
    const map = typeof window !== 'undefined' ? window.GEAR_BY_ID : null;
    const raw = (map && map.get(gearId)) || null;
    if (raw && raw.isEasterEgg && typeof computeEasterEggBalancedStats === 'function' && state) {
      return computeEasterEggBalancedStats(raw, state);
    }
    return raw;
  }

  function getWeatherForTemp(forcedTempC = null) {
    if (typeof window !== 'undefined' && typeof window.generateWeatherForTemp === 'function') {
      return window.generateWeatherForTemp(forcedTempC);
    }
    const tempC = typeof forcedTempC === 'number' ? forcedTempC : 21;
    return {
      profileId: 'temperate',
      code: 'CLR',
      badgeClass: 'temp-temperate',
      label: 'Temperate Clear',
      tempC,
      tempF: Math.round((tempC * 9) / 5 + 32),
      satDelta: 4,
      hydDelta: 0,
      morDelta: 3,
      speech: 'TEMP_TEMPERATE',
      effectText: 'TEMPERATE CLEAR (+4 SAT, +3 MOR OVERNIGHT)'
    };
  }

  function selectNextEncounter(s, contextMode = 'ANY') {
    if (typeof window !== 'undefined' && typeof window.pickNextEncounter === 'function') {
      return window.pickNextEncounter(s, contextMode);
    }
    const pool = (typeof window !== 'undefined' && Array.isArray(window.RANDOM_EVENTS)) ? window.RANDOM_EVENTS : [];
    return pool[rInt(0, Math.max(0, pool.length - 1))] || {
      id: 'fallback_recon',
      category: 'SECTOR 9 RECON',
      title: 'Perimeter Sweep',
      desc: 'You scan the fog-shrouded ruins of Sector 9.',
      choices: [
        {
          text: 'Gather loose salvage and rations',
          tag: 'SCAVENGE',
          resolve: () => ({ status: 'SUCCESS', narrative: 'Recovered rations and alloy scrap.', delta: { food: 1, scrap: 2, morale: 6 } })
        }
      ]
    };
  }

  function getCurrentTimeStage(s = state) {
    const ap = s ? s.dailyActionsRemaining : MAX_DAILY_AP;
    if (typeof getTimeOfDayInfo === 'function') {
      return getTimeOfDayInfo(ap);
    }
    return { ap, id: 'DAWN', icon: '🌅', label: 'DAWN', clock: '06:00', isNight: false, ambushBonus: 0, desc: 'Dawn in Sector 9.' };
  }

  function spendDailyActionPoint(s = state, count = 1) {
    if (!s) return;
    const prevStage = getCurrentTimeStage(s);
    s.dailyActionsRemaining = clamp((s.dailyActionsRemaining || 0) - count, 0, MAX_DAILY_AP);
    const nextStage = getCurrentTimeStage(s);
    const fatigueGain = count * (nextStage.isNight ? 8 : 5);
    s.stats.fatigue = clamp((s.stats.fatigue || 0) + fatigueGain, 0, 100);
    invalidateModifierCache();
    if (!prevStage.isNight && nextStage.isNight) {
      showToast('🌙 NIGHTFALL IN SECTOR 9: Darkness increases ambush danger, fatigue & basecamp invasion risk!', false);
    }
  }

  /* ==================== PROGRESSIVE PATHOGEN ILLNESS SYSTEM ==================== */
  function getPathogenIllnessState(s = state) {
    const inf = (s && s.stats && typeof s.stats.infection === 'number') ? s.stats.infection : 0;
    if (inf >= 85) {
      return {
        stage: 4,
        icon: '🧠',
        label: 'DELIRIUM & ORGAN FAILURE',
        summary: '-30% Acc, -9 Melee, -4 D20, 38% Combat Delirium',
        accPenalty: 30,
        meleePenalty: 9,
        d20Penalty: 4,
        tremorChance: 22,
        hallucinationChance: 38,
        nightHpDrain: 12,
        nightHydDrain: 15,
        nightTraumaGain: 10
      };
    }
    if (inf >= 65) {
      return {
        stage: 3,
        icon: '👁️',
        label: 'AUDITORY & VISUAL HALLUCINATIONS',
        summary: '-20% Acc, -6 Melee, -3 D20, 25% Hallucinations',
        accPenalty: 20,
        meleePenalty: 6,
        d20Penalty: 3,
        tremorChance: 16,
        hallucinationChance: 25,
        nightHpDrain: 7,
        nightHydDrain: 12,
        nightTraumaGain: 6
      };
    }
    if (inf >= 40) {
      return {
        stage: 2,
        icon: '🤢',
        label: 'VERTIGO & MUSCLE RIGIDITY',
        summary: '-12% Acc, -4 Melee, -2 D20, 14% Tremor Misfire',
        accPenalty: 12,
        meleePenalty: 4,
        d20Penalty: 2,
        tremorChance: 14,
        hallucinationChance: 0,
        nightHpDrain: 4,
        nightHydDrain: 8,
        nightTraumaGain: 2
      };
    }
    if (inf >= 20) {
      return {
        stage: 1,
        icon: '🤒',
        label: 'PATHOGEN FEVER & CHILLS',
        summary: '-6% Acc, -2 Melee, -1 D20, +5% Night Dehydration',
        accPenalty: 6,
        meleePenalty: 2,
        d20Penalty: 1,
        tremorChance: 0,
        hallucinationChance: 0,
        nightHpDrain: 0,
        nightHydDrain: 5,
        nightTraumaGain: 0
      };
    }
    return {
      stage: 0,
      icon: '✔',
      label: 'NONE',
      summary: '',
      accPenalty: 0,
      meleePenalty: 0,
      d20Penalty: 0,
      tremorChance: 0,
      hallucinationChance: 0,
      nightHpDrain: 0,
      nightHydDrain: 0,
      nightTraumaGain: 0
    };
  }

  /* ==================== GLOBAL RUNTIME STATE & CACHED MODIFIERS ==================== */
  let state = null;
  let cachedMods = null;
  let cachedModsSig = '';
  let ecgIntervalId = null;
  let supplyDropTimerId = null;

  function invalidateModifierCache() {
    cachedMods = null;
    cachedModsSig = '';
  }

  function getEffectiveModifiers(s = state) {
    if (!s) {
      return { rangedDmg: 0, meleeDmg: 0, stealth: 0, evade: 0, crit: 0, accuracy: 0, healBonus: 0, infCureBonus: 0, fortifyBonus: 0, repairBonus: 0, threatReduce: 0, ammoSaveBonus: 0 };
    }

    const exp = (s.basecamp && s.basecamp.expansions) || {};
    const sig = [
      s.archetype,
      s.dailyActionsRemaining,
      s.stats.hunger,
      s.stats.hydration,
      s.stats.infection,
      s.stats.trauma,
      s.stats.pressure,
      s.stats.fatigue,
      s.flags && s.flags.bleeding ? 1 : 0,
      s.equipped && s.equipped.weaponId,
      s.equipped && s.equipped.armorId,
      (s.weaponAttachments || []).join(','),
      (s.perks || []).map((p) => p.id).join(','),
      exp.exp_munitions || 0,
      exp.exp_infirmary || 0
    ].join('|');

    if (cachedMods && cachedModsSig === sig) {
      return cachedMods;
    }

    const mods = {
      rangedDmg: 0,
      meleeDmg: 0,
      stealth: 0,
      evade: 0,
      crit: 0,
      accuracy: 0,
      healBonus: 0,
      infCureBonus: 0,
      fortifyBonus: 0,
      repairBonus: 0,
      threatReduce: 0,
      ammoSaveBonus: 0
    };

    if (s.archetype === 'medic') {
      mods.healBonus += 15;
      mods.infCureBonus += 10;
    } else if (s.archetype === 'scavenger') {
      mods.stealth += 4;
      mods.evade += 4;
    } else if (s.archetype === 'veteran') {
      mods.rangedDmg += 8;
      mods.crit += 3;
      mods.accuracy += 6;
    } else if (s.archetype === 'engineer') {
      mods.fortifyBonus += 10;
      mods.repairBonus += 15;
      mods.meleeDmg += 5;
    }

    (s.perks || []).forEach((p) => {
      if (p && p.mods) {
        Object.entries(p.mods).forEach(([k, v]) => {
          mods[k] = (mods[k] || 0) + v;
        });
      }
    });

    const hunger = s.stats.hunger ?? 85;
    const hydration = s.stats.hydration ?? 85;
    if (hunger >= 70) {
      mods.meleeDmg += 4;
      mods.accuracy += 5;
    } else if (hunger < 30) {
      mods.meleeDmg -= 4;
      mods.accuracy -= 8;
    }
    if (hydration >= 70) {
      mods.accuracy += 8;
      mods.meleeDmg += 2;
    } else if (hydration < 30) {
      mods.accuracy -= 10;
      mods.evade -= 2;
    }

    if ((s.stats.trauma || 0) >= 60) {
      mods.accuracy -= 8;
      mods.stealth -= 1;
    }

    if (s.flags && s.flags.bleeding) {
      mods.accuracy -= 10;
    }

    const illness = getPathogenIllnessState(s);
    if (illness.stage > 0) {
      mods.accuracy -= illness.accPenalty;
      mods.meleeDmg -= illness.meleePenalty;
      mods.stealth -= illness.d20Penalty;
      mods.evade -= illness.d20Penalty;
    }

    const pressure = s.stats.pressure || 0;
    if (pressure >= 80) {
      mods.accuracy -= 18;
      mods.stealth -= 2;
      mods.evade -= 2;
      mods.meleeDmg -= 2;
    } else if (pressure >= 55) {
      mods.accuracy -= 11;
      mods.stealth -= 1;
      mods.evade -= 1;
    } else if (pressure >= 30) {
      mods.accuracy -= 5;
    }

    const fatigue = s.stats.fatigue || 0;
    if (fatigue >= 80) {
      mods.accuracy -= 16;
      mods.meleeDmg -= 4;
      mods.stealth -= 2;
      mods.evade -= 2;
    } else if (fatigue >= 55) {
      mods.accuracy -= 10;
      mods.meleeDmg -= 2;
      mods.stealth -= 1;
      mods.evade -= 1;
    } else if (fatigue >= 30) {
      mods.accuracy -= 4;
      mods.evade -= 1;
    }

    const timeStage = getCurrentTimeStage(s);
    if (timeStage && timeStage.isNight) {
      mods.accuracy -= 5;
      mods.stealth += 1;
    }

    const wpn = getGearById(s.equipped.weaponId);
    if (wpn) {
      if (wpn.uniqueBuff) {
        Object.entries(wpn.uniqueBuff).forEach(([k, v]) => {
          mods[k] = (mods[k] || 0) + v;
        });
      }
      (s.weaponAttachments || []).forEach((attId) => {
        const att = getGearById(attId);
        if (!att) return;
        mods.rangedDmg += att.rangedBonus || 0;
        mods.meleeDmg += att.meleeBonus || 0;
        mods.accuracy += att.accBonus || 0;
        mods.crit += att.critBonus || 0;
        mods.stealth += att.stealthBonus || 0;
        mods.threatReduce += att.threatReduce || 0;
        mods.ammoSaveBonus += att.ammoSaveBonus || 0;
      });
    }

    const arm = getGearById(s.equipped.armorId);
    if (arm && arm.uniqueBuff) {
      Object.entries(arm.uniqueBuff).forEach(([k, v]) => {
        mods[k] = (mods[k] || 0) + v;
      });
    }

    if (typeof getBasecampExpansionModifiers === 'function') {
      const expMods = getBasecampExpansionModifiers(s);
      mods.rangedDmg += expMods.rangedDmg || 0;
      mods.meleeDmg += expMods.meleeDmg || 0;
      mods.healBonus += expMods.healBonus || 0;
      mods.infCureBonus += expMods.infCureBonus || 0;
    }

    if (typeof getRecurringArcModifiers === 'function') {
      const arcMods = getRecurringArcModifiers(s);
      mods.rangedDmg += arcMods.rangedDmg || 0;
      mods.meleeDmg += arcMods.meleeDmg || 0;
      mods.stealth += arcMods.stealth || 0;
      mods.evade += arcMods.stealth || 0;
      mods.crit += arcMods.crit || 0;
      mods.healBonus += arcMods.healBonus || 0;
      mods.fortifyBonus += arcMods.fortifyBonus || 0;
    }

    cachedMods = mods;
    cachedModsSig = sig;
    return mods;
  }

  /* ==================== MILESTONE RETENTION PERKS ==================== */
  function checkMilestoneRetentionPerks(s = state) {
    if (!s) return;
    s.perks = s.perks || [];
    if (s.perks.length >= 4) return;
    const hasPerk = (id) => s.perks.some((p) => p.id === id);

    const candidates = [
      { id: 'perk_bastion_architect', name: 'Bastion Architect', desc: '+8 Fortify DEF, +4% Accuracy', check: () => (s.inv.defense || 0) >= 50, mods: { fortifyBonus: 8, accuracy: 4 } },
      { id: 'perk_sector_pathfinder', name: 'Sector 9 Pathfinder', desc: '+2 Stealth/Evade D20', check: () => Array.isArray(s.visitedZones) && s.visitedZones.length >= 4, mods: { stealth: 2, evade: 2 } },
      { id: 'perk_hardened_survivor', name: 'Hardened Survivor', desc: '+5 Ranged & +5 Melee DMG', check: () => s.day >= 15, mods: { rangedDmg: 5, meleeDmg: 5 } },
      { id: 'perk_field_surgeon', name: 'Field Surgeon Mastery', desc: '+10 Med Heal, +8% Inf Cure', check: () => s.day >= 25 && s.stats.health >= 85, mods: { healBonus: 10, infCureBonus: 8 } }
    ];

    candidates.forEach((cand) => {
      if (s.perks.length < 4 && !hasPerk(cand.id) && cand.check()) {
        s.perks.push({ id: cand.id, name: cand.name, desc: cand.desc, mods: cand.mods });
        invalidateModifierCache();
        showToast(`🏅 MILESTONE PERK UNLOCKED: ${cand.name} (${cand.desc})!`, true);
        addChronicleEntry(`Day ${s.day}: Unlocked Milestone Perk — ${cand.name}.`, s);
      }
    });
  }

  /* ==================== D20 DICE CHECK & TOAST HELPERS ==================== */
  function showToast(msg, isPositive = true) {
    if (typeof playSfx === 'function') {
      playSfx(isPositive ? 'toast_good' : 'toast_warn');
    }
    if (typeof document === 'undefined') return;
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `px-3 py-2 font-mono text-xs border shadow-lg transition-opacity duration-300 ${
      isPositive
        ? 'bg-[#1f2229] border-[#828f78] text-[#f3f4f6]'
        : 'bg-[#221618] border-[#ef4444] text-[#fca5a5]'
    }`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 3000);
  }

  function showD20RollOverlay(check) {
    if (typeof playSfx === 'function') playSfx('dice');
    if (typeof document === 'undefined' || !check) return;
    const overlay = document.getElementById('d20-roll-overlay');
    if (!overlay) return;
    const typeEl = document.getElementById('d20-roll-type');
    const dcEl = document.getElementById('d20-roll-dc');
    const numEl = document.getElementById('d20-die-number');
    const formEl = document.getElementById('d20-roll-formula');
    const verdEl = document.getElementById('d20-roll-verdict');
    const svgEl = document.getElementById('d20-die-svg');

    if (typeEl) typeEl.textContent = check.label || 'D20 SKILL CHECK';
    if (dcEl) dcEl.textContent = `TARGET DC ${check.dc}`;
    if (numEl) numEl.textContent = String(check.roll);
    if (formEl) {
      const sign = check.bonus >= 0 ? `+${check.bonus}` : `${check.bonus}`;
      formEl.textContent = `Rolled ${check.roll} (${sign}) = ${check.total} vs DC ${check.dc}`;
    }
    if (verdEl) {
      verdEl.textContent = check.isCrit ? 'CRITICAL 20!' : check.isFumble ? 'FUMBLE 1!' : check.success ? 'PASSED' : 'FAILED';
    }
    if (svgEl) {
      svgEl.classList.remove('d20-rolling');
      void svgEl.offsetWidth;
      svgEl.classList.add('d20-rolling');
    }
    overlay.classList.remove('hidden');
    setTimeout(() => {
      overlay.classList.add('hidden');
    }, 1150);
  }

  function performStealthDiceCheck(s, dc = 11, label = 'STEALTH / RECON D20') {
    const mods = getEffectiveModifiers(s);
    const timeStage = getCurrentTimeStage(s);
    const effectiveDc = dc + (timeStage.ambushBonus || 0);
    const roll = rInt(1, 20);
    const bonus = mods.stealth || 0;
    const total = roll + bonus;
    const isCrit = roll === 20;
    const isFumble = roll === 1;
    const success = isCrit || (!isFumble && total >= effectiveDc);
    const result = { label, roll, bonus, total, dc: effectiveDc, success, isCrit, isFumble };
    showD20RollOverlay(result);
    return result;
  }

  function addChronicleEntry(text, s = state) {
    if (!s) return;
    s.chronicle = s.chronicle || [];
    s.chronicle.unshift(text);
    if (s.chronicle.length > 60) s.chronicle.length = 60;
  }

  function addLootLogEntry(text, s = state, tier = null) {
    if (!s) return;
    s.lootLog = s.lootLog || [];
    s.lootLog.unshift({ text, tier });
    if (s.lootLog.length > 60) s.lootLog.length = 60;
  }

  /* ==================== STATE APPLICATION & DELTAS ==================== */
  function applyDeltaToState(s, delta, logLoot = true) {
    if (!s || !delta) return;
    const lootNotes = [];

    if (typeof delta.health === 'number' && delta.health !== 0) {
      s.stats.health = clamp(s.stats.health + delta.health, 0, 100);
      if (delta.health < -12 && Math.random() < 0.35) {
        s.flags.bleeding = true;
      }
    }
    if (typeof delta.stamina === 'number' && delta.stamina !== 0) {
      s.stats.stamina = clamp(s.stats.stamina + delta.stamina, 0, 100);
    }
    if (typeof delta.hunger === 'number' && delta.hunger !== 0) {
      s.stats.hunger = clamp((s.stats.hunger ?? 85) + delta.hunger, 0, 100);
    }
    if (typeof delta.hydration === 'number' && delta.hydration !== 0) {
      s.stats.hydration = clamp((s.stats.hydration ?? 85) + delta.hydration, 0, 100);
    }
    if (typeof delta.morale === 'number' && delta.morale !== 0) {
      s.stats.morale = clamp(s.stats.morale + delta.morale, 0, 100);
    }
    if (typeof delta.infection === 'number' && delta.infection !== 0) {
      const infDelta = (delta.infection > 0 && s.flags && s.flags.bitten)
        ? delta.infection * 2
        : delta.infection;
      s.stats.infection = clamp(s.stats.infection + infDelta, 0, 100);
    }
    if (typeof delta.morality === 'number' && delta.morality !== 0) {
      s.stats.morality = clamp((s.stats.morality || 0) + delta.morality, -100, 100);
    }
    if (typeof delta.trauma === 'number' && delta.trauma !== 0) {
      s.stats.trauma = clamp((s.stats.trauma || 0) + delta.trauma, 0, 100);
    }
    if (typeof delta.pressure === 'number' && delta.pressure !== 0) {
      s.stats.pressure = clamp((s.stats.pressure || 0) + delta.pressure, 0, 100);
    }
    if (typeof delta.fatigue === 'number' && delta.fatigue !== 0) {
      s.stats.fatigue = clamp((s.stats.fatigue || 0) + delta.fatigue, 0, 100);
    }
    if (typeof delta.threat === 'number' && delta.threat !== 0) {
      s.threat = clamp((s.threat || 15) + delta.threat, 5, 100);
    }

    const scavBonus = (s.archetype === 'scavenger' && logLoot) ? 1 : 0;

    if (typeof delta.food === 'number' && delta.food !== 0) {
      const amt = delta.food > 0 ? delta.food + scavBonus : delta.food;
      s.inv.food = Math.max(0, (s.inv.food || 0) + amt);
      if (amt > 0) lootNotes.push(`+${amt} Food`);
    }
    if (typeof delta.water === 'number' && delta.water !== 0) {
      s.inv.water = Math.max(0, (s.inv.water || 0) + delta.water);
      if (delta.water > 0) lootNotes.push(`+${delta.water} H2O`);
    }
    if (typeof delta.meds === 'number' && delta.meds !== 0) {
      const cap = s.inv.medsCap || 5;
      s.inv.meds = clamp((s.inv.meds || 0) + delta.meds, 0, cap);
      if (delta.meds > 0) lootNotes.push(`+${delta.meds} Meds`);
    }
    if (typeof delta.vaccines === 'number' && delta.vaccines !== 0) {
      s.inv.vaccines = Math.max(0, (s.inv.vaccines || 0) + delta.vaccines);
      if (delta.vaccines > 0) lootNotes.push(`+${delta.vaccines} Vaccine`);
    }
    if (typeof delta.grenades === 'number' && delta.grenades !== 0) {
      s.inv.grenades = Math.max(0, (s.inv.grenades || 0) + delta.grenades);
      if (delta.grenades > 0) lootNotes.push(`+${delta.grenades} Frag/Pipe Bomb`);
    }
    if (typeof delta.lockpicks === 'number' && delta.lockpicks !== 0) {
      s.inv.lockpicks = Math.max(0, (s.inv.lockpicks || 0) + delta.lockpicks);
      if (delta.lockpicks > 0) lootNotes.push(`+${delta.lockpicks} Lockpick(s)`);
    }
    if (typeof delta.scrap === 'number' && delta.scrap !== 0) {
      const amt = delta.scrap > 0 ? delta.scrap + scavBonus : delta.scrap;
      s.inv.scrap = Math.max(0, (s.inv.scrap || 0) + amt);
      if (amt > 0) lootNotes.push(`+${amt} Scrap`);
    }
    if (typeof delta.defense === 'number' && delta.defense !== 0) {
      s.inv.defense = Math.max(0, (s.inv.defense || 0) + delta.defense);
      if (delta.defense > 0) lootNotes.push(`+${delta.defense} DEF`);
    }
    if (typeof delta.ammo === 'number' && delta.ammo !== 0) {
      if (delta.ammo > 0) {
        if (typeof addAmmoRounds === 'function') addAmmoRounds(s, delta.ammo);
        lootNotes.push(`+${delta.ammo} Ammo`);
      } else if (typeof consumeAmmoRounds === 'function') {
        consumeAmmoRounds(s, Math.abs(delta.ammo));
      }
    }

    if (Array.isArray(window.BASECAMP_MATERIAL_DEFS)) {
      window.BASECAMP_MATERIAL_DEFS.forEach((m) => {
        const val = delta[m.id];
        if (typeof val === 'number' && val !== 0) {
          s.inv[m.id] = Math.max(0, (s.inv[m.id] || 0) + val);
          if (val > 0) lootNotes.push(`+${val} ${m.name}`);
        }
      });
    }

    if (logLoot && lootNotes.length > 0) {
      addLootLogEntry(`Day ${s.day}: ${lootNotes.join(', ')}`, s);
    }

    invalidateModifierCache();
    checkMilestoneRetentionPerks(s);
    checkUnlockableMapZones(s);
    checkVitalsSpeechTriggers(s);
    checkEndgameConditions(s);
  }

  function checkVitalsSpeechTriggers(s) {
    if (!s || typeof triggerRosterSpeechBubble !== 'function') return;
    if (s.flags && s.flags.bitten) {
      triggerRosterSpeechBubble('INFECTED_BITTEN', s);
    } else if (s.flags && s.flags.bleeding) {
      triggerRosterSpeechBubble('INJURED_BLEEDING', s);
    } else if (s.stats.health <= 25) {
      triggerRosterSpeechBubble('LOW_HEALTH', s);
    } else if ((s.stats.hunger ?? 85) <= 25) {
      triggerRosterSpeechBubble('HUNGRY', s);
    } else if ((s.stats.hydration ?? 85) <= 25) {
      triggerRosterSpeechBubble('THIRSTY', s);
    }
  }

  function checkEndgameConditions(s) {
    if (!s || s.isGameOver) return;
    if (s.stats.health <= 0) {
      if (typeof tryAlliedRescueRevival === 'function' && tryAlliedRescueRevival(s, 'health')) {
        return;
      }
      concludeRun(s, false, 'Your injuries proved fatal in the ruins of Sector 9.');
    } else if (s.stats.infection >= 100) {
      if (typeof tryAlliedRescueRevival === 'function' && tryAlliedRescueRevival(s, 'infection')) {
        return;
      }
      concludeRun(s, false, 'The quarantine pathogen overwhelmed your immune system before an antiviral could be administered.');
    }
  }

  /* ==================== GEAR EQUIP, ATTACHMENT & LOOT MODAL ==================== */
  function getBackpackCapacity(s = state) {
    let cap = 6;
    (s.backpack || []).forEach((item) => {
      const def = getGearById(item.id);
      if (def && def.capacityBonus) cap += def.capacityBonus;
    });
    return cap;
  }

  function awardOrPromptGear(s, gearId, reasonText = 'Discovered new tactical gear:') {
    if (!s) return;
    const def = getGearById(gearId);
    if (!def) return;
    const rarity = getGearRarityMeta(def.tier);

    addLootLogEntry(`Day ${s.day}: Found [${rarity.label}] ${def.name}`, s, rarity.tier);
    if ((def.tier === 'rare' || def.tier === 'legendary' || def.tier === 'mythic') && typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble('HIGH_QUALITY_GEAR', s);
    }

    if (def.slot === 'attachment') {
      s.weaponAttachments = s.weaponAttachments || [];
      if (!s.weaponAttachments.includes(gearId)) {
        s.weaponAttachments.push(gearId);
        invalidateModifierCache();
        showToast(`🔧 Fitted Weapon Mod [${rarity.label}]: ${def.name} (${def.perkText})`, true);
      } else {
        s.inv.scrap += 2;
        showToast(`Duplicate mod ${def.name} dismantled for +2 Scrap.`, true);
      }
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    const cap = getBackpackCapacity(s);
    if ((s.backpack || []).length < cap) {
      s.backpack.push({ id: gearId, durability: 100 });
      showToast(`🎒 Stowed [${rarity.label}] ${def.name} in Tactical Pack!`, true);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-loot-choice');
      if (modal) {
        document.getElementById('loot-modal-reason').textContent = reasonText;
        document.getElementById('loot-modal-new-item').innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="font-pixel text-xs font-bold ${rarity.textClass}">${escapeHtml(def.name)}</div>
            <span class="px-1.5 py-0.5 font-pixel text-[9px] font-bold ${rarity.badgeClass}">${rarity.label}</span>
          </div>
          <div class="font-mono text-xs text-[#cbd2d9] mt-1">${escapeHtml(def.perkText)}</div>
        `;
        const optsEl = document.getElementById('loot-modal-options');
        optsEl.innerHTML = (s.backpack || []).map((entry, idx) => {
          const bDef = getGearById(entry.id) || { name: entry.id, tier: 'common', perkText: '' };
          const bRar = getGearRarityMeta(bDef.tier);
          return `<button type="button" data-action="swap-pack" data-idx="${idx}" data-gear-id="${escapeHtml(gearId)}" class="w-full pixel-btn ${bRar.cardClass} p-2.5 text-left"><div class="flex items-center justify-between gap-2"><span class="font-pixel text-xs ${bRar.textClass}">SWAP OUT: ${escapeHtml(bDef.name)}</span><span class="px-1 py-0.5 font-pixel text-[8px] ${bRar.badgeClass}">${bRar.label}</span></div><div class="font-mono text-[10px] text-[#9ca3af] mt-0.5">${escapeHtml(bDef.perkText)}</div></button>`;
        }).join('');
        const salvBtn = document.getElementById('btn-loot-salvage-new');
        if (salvBtn) {
          salvBtn.onclick = () => {
            s.inv.scrap += 1;
            modal.classList.add('hidden');
            showToast(`Dismantled ${def.name} for +1 Scrap.`, true);
            if (typeof renderUI === 'function') renderUI();
          };
        }
        modal.classList.remove('hidden');
      }
    }
  }

  function equipBackpackItem(index) {
    if (!state || !state.backpack || !state.backpack[index]) return;
    const entry = state.backpack[index];
    const def = getGearById(entry.id);
    if (!def || def.slot === 'pack') return;

    if (def.slot === 'weapon') {
      const oldId = state.equipped.weaponId;
      const oldDur = state.equipped.weaponDurability ?? 100;
      state.equipped.weaponId = entry.id;
      state.equipped.weaponDurability = entry.durability ?? 100;
      state.backpack[index] = { id: oldId, durability: oldDur };
      if (typeof ensureAmmoPouchState === 'function') ensureAmmoPouchState(state);
      showToast(`Equipped ${def.name}.`, true);
    } else if (def.slot === 'armor') {
      const oldId = state.equipped.armorId;
      const oldDur = state.equipped.armorDurability ?? 100;
      state.equipped.armorId = entry.id;
      state.equipped.armorDurability = entry.durability ?? 100;
      state.backpack[index] = { id: oldId, durability: oldDur };
      showToast(`Equipped ${def.name}.`, true);
    }
    invalidateModifierCache();
    if (typeof renderUI === 'function') renderUI();
  }

  function salvageBackpackItem(index) {
    if (!state || !state.backpack || !state.backpack[index]) return;
    const [removed] = state.backpack.splice(index, 1);
    const def = getGearById(removed.id);
    state.inv.scrap += 2;
    showToast(`Salvaged ${def ? def.name : 'gear'} for +2 Scrap.`, true);
    if (typeof renderUI === 'function') renderUI();
  }

  /* ==================== CAMP & SURVIVAL ACTIONS (0 AP ITEM CONSUMPTION & MAINTENANCE) ==================== */
  function performCampAction(action) {
    if (!state || state.isGameOver) return;
    const s = state;
    const mods = getEffectiveModifiers(s);

    if (action === 'eat') {
      if ((s.inv.food || 0) < 1) return showToast('No rations remaining!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('consume-food', 'EATING...', 480, () => {
          if ((s.inv.food || 0) < 1) return;
          s.inv.food -= 1;
          s.stats.hunger = clamp((s.stats.hunger ?? 85) + 35, 0, 100);
          s.stats.stamina = clamp(s.stats.stamina + 28, 0, 100);
          s.stats.health = clamp(s.stats.health + 5, 0, 100);
          s.stats.pressure = clamp((s.stats.pressure || 0) - 8, 0, 100);
          s.stats.fatigue = clamp((s.stats.fatigue || 0) - 12, 0, 100);
          if (typeof playSfx === 'function') playSfx('heal');
          if (s.stats.hunger >= 100 && typeof triggerRosterSpeechBubble === 'function') {
            triggerRosterSpeechBubble('SATIETY_FULL', s);
          }
          showToast('Ate ration (+35% Satiety, +28 Stamina, -12% Fatigue, -8% Pressure).', true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.food -= 1;
      s.stats.hunger = clamp((s.stats.hunger ?? 85) + 35, 0, 100);
      s.stats.stamina = clamp(s.stats.stamina + 28, 0, 100);
      s.stats.health = clamp(s.stats.health + 5, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 8, 0, 100);
      s.stats.fatigue = clamp((s.stats.fatigue || 0) - 12, 0, 100);
      showToast('Ate ration (+35% Satiety, +28 Stamina, -12% Fatigue, -8% Pressure).', true);
    } else if (action === 'drink') {
      if ((s.inv.water || 0) < 1) return showToast('No clean water remaining!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('consume-water', 'DRINKING...', 460, () => {
          if ((s.inv.water || 0) < 1) return;
          s.inv.water -= 1;
          s.stats.hydration = clamp((s.stats.hydration ?? 85) + 35, 0, 100);
          s.stats.stamina = clamp(s.stats.stamina + 14, 0, 100);
          s.stats.pressure = clamp((s.stats.pressure || 0) - 10, 0, 100);
          s.stats.fatigue = clamp((s.stats.fatigue || 0) - 10, 0, 100);
          if (typeof playSfx === 'function') playSfx('heal');
          showToast('Drank clean water (+35% Hydration, +14 Stamina, -10% Fatigue).', true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.water -= 1;
      s.stats.hydration = clamp((s.stats.hydration ?? 85) + 35, 0, 100);
      s.stats.stamina = clamp(s.stats.stamina + 14, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 10, 0, 100);
      s.stats.fatigue = clamp((s.stats.fatigue || 0) - 10, 0, 100);
      showToast('Drank clean water (+35% Hydration, +14 Stamina, -10% Fatigue).', true);
    } else if (action === 'bandage') {
      if ((s.inv.scrap || 0) < 1) return showToast('Need 1 Scrap to craft a pressure dressing!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('trauma-care', 'BANDAGING WOUND...', 520, () => {
          if ((s.inv.scrap || 0) < 1) return;
          s.inv.scrap -= 1;
          s.flags.bleeding = false;
          s.stats.health = clamp(s.stats.health + 6, 0, 100);
          s.stats.pressure = clamp((s.stats.pressure || 0) - 8, 0, 100);
          if (typeof playSfx === 'function') playSfx('heal');
          const biteWarn = s.flags.bitten ? ' (⚠️ Bite wound still requires Antiviral Vaccine!)' : '';
          showToast(`Applied pressure bandage — active bleeding stopped (+6 HP, -8% Pressure).${biteWarn}`, true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.scrap -= 1;
      s.flags.bleeding = false;
      s.stats.health = clamp(s.stats.health + 6, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 8, 0, 100);
      if (typeof playSfx === 'function') playSfx('heal');
      const biteWarn = s.flags.bitten ? ' (⚠️ Bite wound still requires Antiviral Vaccine!)' : '';
      showToast(`Applied pressure bandage — active bleeding stopped (+6 HP, -8% Pressure).${biteWarn}`, true);
    } else if (action === 'heal') {
      if ((s.inv.meds || 0) < 1) return showToast('No medkits available!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('consume-meds', 'TREATING...', 550, () => {
          if ((s.inv.meds || 0) < 1) return;
          s.inv.meds -= 1;
          const healAmt = 30 + (mods.healBonus || 0);
          const infCure = 15 + (mods.infCureBonus || 0);
          s.stats.health = clamp(s.stats.health + healAmt, 0, 100);
          s.stats.infection = clamp(s.stats.infection - infCure, 0, 100);
          s.stats.pressure = clamp((s.stats.pressure || 0) - 14, 0, 100);
          s.flags.bleeding = false;
          if (typeof playSfx === 'function') playSfx('heal');
          if (typeof triggerRosterSpeechBubble === 'function') triggerRosterSpeechBubble('USE_MEDKIT', s);
          const biteWarn = s.flags.bitten ? ' (⚠️ BITTEN status persists — use Antiviral Vaccine to cure!)' : '';
          showToast(`Used Medkit (+${healAmt} HP, -${infCure}% Infection, -14% Pressure).${biteWarn}`, true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.meds -= 1;
      const healAmt = 30 + (mods.healBonus || 0);
      const infCure = 15 + (mods.infCureBonus || 0);
      s.stats.health = clamp(s.stats.health + healAmt, 0, 100);
      s.stats.infection = clamp(s.stats.infection - infCure, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 14, 0, 100);
      s.flags.bleeding = false;
      if (typeof playSfx === 'function') playSfx('heal');
      const biteWarn = s.flags.bitten ? ' (⚠️ BITTEN status persists — use Antiviral Vaccine to cure!)' : '';
      showToast(`Used Medkit (+${healAmt} HP, -${infCure}% Infection, -14% Pressure).${biteWarn}`, true);
    } else if (action === 'vaccine') {
      if ((s.inv.vaccines || 0) < 1) return showToast('No antiviral vaccines available!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('consume-meds', 'INJECTING...', 580, () => {
          if ((s.inv.vaccines || 0) < 1) return;
          s.inv.vaccines -= 1;
          const wasBitten = Boolean(s.flags && s.flags.bitten);
          if (s.flags) s.flags.bitten = false;
          s.stats.infection = 0;
          s.stats.health = clamp(s.stats.health + 15, 0, 100);
          if (typeof playSfx === 'function') playSfx('heal');
          if (typeof triggerRosterSpeechBubble === 'function') triggerRosterSpeechBubble('USE_VACCINE', s);
          showToast(
            wasBitten
              ? '💉 Administered Antiviral Vaccine — BITE WOUND CURED & Infection purged to 0%!'
              : 'Administered Antiviral Vaccine — Infection purged to 0%!',
            true
          );
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.vaccines -= 1;
      const wasBitten = Boolean(s.flags && s.flags.bitten);
      if (s.flags) s.flags.bitten = false;
      s.stats.infection = 0;
      s.stats.health = clamp(s.stats.health + 15, 0, 100);
      if (typeof playSfx === 'function') playSfx('heal');
      showToast(
        wasBitten
          ? '💉 Administered Antiviral Vaccine — BITE WOUND CURED & Infection purged to 0%!'
          : 'Administered Antiviral Vaccine — Infection purged to 0%!',
        true
      );
    } else if (action === 'fortify') {
      if ((s.inv.scrap || 0) < 2) return showToast('Need 2 Scrap to fortify camp!', false);
      if (s.stats.stamina < 10) return showToast('Need at least 10 Stamina to fortify!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('fortify-perimeter', 'FORTIFYING...', 580, () => {
          if ((s.inv.scrap || 0) < 2 || s.stats.stamina < 10) return;
          s.inv.scrap -= 2;
          s.stats.stamina -= 10;
          const defGain = 15 + (mods.fortifyBonus || 0);
          s.inv.defense += defGain;
          if (typeof playSfx === 'function') playSfx('upgrade');
          checkMilestoneRetentionPerks(s);
          showToast(`Fortified shelter (+${defGain} Camp Defense).`, true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.scrap -= 2;
      s.stats.stamina -= 10;
      const defGain = 15 + (mods.fortifyBonus || 0);
      s.inv.defense += defGain;
      if (typeof playSfx === 'function') playSfx('upgrade');
      checkMilestoneRetentionPerks(s);
      showToast(`Fortified shelter (+${defGain} Camp Defense).`, true);
    } else if (action === 'rest') {
      if ((s.inv.food || 0) < 1) return showToast('Need 1 Ration to rest & recover!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('field-rest', 'CATCHING BREATH...', 620, () => {
          if ((s.inv.food || 0) < 1) return;
          s.inv.food -= 1;
          s.stats.morale = clamp(s.stats.morale + 18, 0, 100);
          s.stats.stamina = clamp(s.stats.stamina + 22, 0, 100);
          s.stats.pressure = clamp((s.stats.pressure || 0) - 25, 0, 100);
          s.stats.fatigue = clamp((s.stats.fatigue || 0) - 35, 0, 100);
          s.threat = clamp(s.threat - 6, 5, 100);
          if (typeof playSfx === 'function') playSfx('heal');
          showToast('Rested & recovered (+18 Morale, +22 Stamina, -35% Fatigue, -25% Pressure).', true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.food -= 1;
      s.stats.morale = clamp(s.stats.morale + 18, 0, 100);
      s.stats.stamina = clamp(s.stats.stamina + 22, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 25, 0, 100);
      s.stats.fatigue = clamp((s.stats.fatigue || 0) - 35, 0, 100);
      s.threat = clamp(s.threat - 6, 5, 100);
      showToast('Rested & recovered (+18 Morale, +22 Stamina, -35% Fatigue, -25% Pressure).', true);
    } else if (action === 'reload') {
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('ammo-reload', 'RELOADING...', 460, () => {
          if (typeof swapToFullestMagazine === 'function') swapToFullestMagazine(s);
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      if (typeof swapToFullestMagazine === 'function') swapToFullestMagazine(s);
      return;
    } else if (action === 'repair') {
      if ((s.inv.scrap || 0) < 1) return showToast('Need 1 Scrap to repair gear!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('gear-repair', 'REPAIRING GEAR...', 550, () => {
          if ((s.inv.scrap || 0) < 1) return;
          s.inv.scrap -= 1;
          const repAmt = 30 + (mods.repairBonus || 0);
          s.equipped.weaponDurability = clamp((s.equipped.weaponDurability ?? 100) + repAmt, 0, 100);
          s.equipped.armorDurability = clamp((s.equipped.armorDurability ?? 100) + repAmt, 0, 100);
          if (typeof playSfx === 'function') playSfx('upgrade');
          showToast(`Repaired weapon & armor (+${repAmt}% Durability).`, true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.scrap -= 1;
      const repAmt = 30 + (mods.repairBonus || 0);
      s.equipped.weaponDurability = clamp((s.equipped.weaponDurability ?? 100) + repAmt, 0, 100);
      s.equipped.armorDurability = clamp((s.equipped.armorDurability ?? 100) + repAmt, 0, 100);
      if (typeof playSfx === 'function') playSfx('upgrade');
      showToast(`Repaired weapon & armor (+${repAmt}% Durability).`, true);
    } else if (action === 'craft-lockpicks') {
      if ((s.inv.scrap || 0) < 1) return showToast('Need 1 Scrap to file disposable lockpicks!', false);
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('craft-lockpicks', 'FILING LOCKPICKS...', 520, () => {
          if ((s.inv.scrap || 0) < 1) return;
          s.inv.scrap -= 1;
          s.inv.lockpicks = (s.inv.lockpicks || 0) + 2;
          if (typeof playSfx === 'function') playSfx('upgrade');
          showToast(`🔑 Crafted +2 Disposable Lockpicks (-1 Scrap • ${s.inv.lockpicks} held).`, true);
          invalidateModifierCache();
          if (typeof renderUI === 'function') renderUI();
        });
        return;
      }
      s.inv.scrap -= 1;
      s.inv.lockpicks = (s.inv.lockpicks || 0) + 2;
      if (typeof playSfx === 'function') playSfx('upgrade');
      showToast(`🔑 Crafted +2 Disposable Lockpicks (-1 Scrap • ${s.inv.lockpicks} held).`, true);
    }

    invalidateModifierCache();
    if (typeof renderUI === 'function') renderUI();
  }

  /* ==================== PERSISTENT EXPLORATION MEMORY & DELAYED CONSEQUENCES ==================== */
  function ensureExplorationMemory(s = state) {
    if (!s) return { buildingStates: {}, diaryCaches: {}, pendingConsequences: [], boltedZones: {}, discoveredPins: {}, unlockedPanels: {} };
    if (!s.explorationMemory) {
      s.explorationMemory = {
        buildingStates: {},
        diaryCaches: {},
        pendingConsequences: [],
        boltedZones: {},
        discoveredPins: {},
        unlockedPanels: {}
      };
    }
    if (!s.explorationMemory.buildingStates) s.explorationMemory.buildingStates = {};
    if (!s.explorationMemory.diaryCaches) s.explorationMemory.diaryCaches = {};
    if (!Array.isArray(s.explorationMemory.pendingConsequences)) s.explorationMemory.pendingConsequences = [];
    if (!s.explorationMemory.boltedZones) s.explorationMemory.boltedZones = {};
    if (!s.explorationMemory.discoveredPins) s.explorationMemory.discoveredPins = {};
    if (!s.explorationMemory.unlockedPanels) s.explorationMemory.unlockedPanels = {};
    return s.explorationMemory;
  }

  function processDailyExplorationConsequences(s) {
    if (!s || s.isGameOver) return;
    const mem = ensureExplorationMemory(s);
    if (mem.pendingConsequences.length === 0) return;

    const due = mem.pendingConsequences.filter((c) => (c.triggerDay || 999) <= (s.day || 1));
    mem.pendingConsequences = mem.pendingConsequences.filter((c) => (c.triggerDay || 999) > (s.day || 1));

    due.forEach((item) => {
      if (item.type === 'SURVIVOR_GRATITUDE') {
        const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(s) : null;
        if (bc && bc.storage) {
          bc.storage.meds = (bc.storage.meds || 0) + 1;
          bc.storage.food = (bc.storage.food || 0) + 2;
        } else {
          s.inv.meds = clamp((s.inv.meds || 0) + 1, 0, s.inv.medsCap || 5);
          s.inv.food = (s.inv.food || 0) + 2;
        }
        s.stats.morale = clamp((s.stats.morale || 50) + 10, 0, 100);
        const msg = `🤝 DELAYED CONSEQUENCE: The family you spared at ${item.locName} left a thank-you cache at your Basecamp (+2 Food, +1 Medkit, +10 Morale)!`;
        addChronicleEntry(`Day ${s.day}: ${msg}`, s);
        showToast(msg, true);
      } else if (item.type === 'SURVIVOR_RETALIATION') {
        const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(s) : null;
        let lossMsg = '-2 Food & -2 Scrap';
        if (bc && bc.storage && (bc.storage.food || 0) >= 2) {
          bc.storage.food = Math.max(0, bc.storage.food - 2);
          bc.storage.scrap = Math.max(0, (bc.storage.scrap || 0) - 2);
        } else {
          s.inv.food = Math.max(0, (s.inv.food || 0) - 2);
          s.inv.scrap = Math.max(0, (s.inv.scrap || 0) - 2);
        }
        s.threat = clamp((s.threat || 15) + 8, 5, 100);
        const msg = `⚠️ DELAYED RETALIATION: Desperate survivors from ${item.locName} tracked your trail overnight (${lossMsg}, +8% Threat)!`;
        addChronicleEntry(`Day ${s.day}: ${msg}`, s);
        showToast(msg, false);
      }
    });
  }

  /* ==================== 4-ERA PROGRESSION-ADAPTIVE OPS BRIEFING CONTEXT ==================== */
  function getOpsProgressionContext(s = state) {
    if (!s) {
      return {
        eraId: 'ERA_1',
        eraBadge: 'ERA I // SURVIVAL & FOOTHOLD',
        eraColorClass: 'text-[#4ade80] border-[#828f78]',
        eraObjective: 'Forage clean water/rations, breach local homes, and establish Basecamp defenses.',
        isAtBase: true,
        eligibleBoss: null,
        hasDiaryCacheHere: false,
        unexploredCount: 3,
        boltedCount: 0,
        slot4Mode: 'REINFORCE',
        slot5Mode: 'SCENARIO',
        slot5Payload: null,
        urgentAlerts: []
      };
    }

    const day = s.day || 1;
    const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(s) : { basecampLevel: 1, droneUnlocked: false, droneCooldownDays: 0 };
    const isAtBase = typeof isPlayerAtBasecamp === 'function' ? isPlayerAtBasecamp(s) : true;
    const mem = ensureExplorationMemory(s);
    const zone = getZoneById(s.currentZone);
    const locs = (typeof getSweepLocationsForZone === 'function' ? getSweepLocationsForZone(zone.id) : zone.sweepLocations) || [];

    let unexploredCount = 0;
    let boltedCount = 0;
    locs.forEach((loc) => {
      const st = mem.buildingStates[loc.id];
      if (!st) unexploredCount += 1;
      else if (st === 'BOLTED SHELTER' || st === 'SPARED STASH') boltedCount += 1;
    });

    const hasDiaryCacheHere = Boolean(mem.diaryCaches && mem.diaryCaches[zone.id] && !mem.diaryCaches[zone.id].claimed);

    let eligibleBoss = null;
    if (typeof window !== 'undefined' && Array.isArray(window.PROGRESSION_BOSSES)) {
      const defeated = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds : [];
      eligibleBoss = window.PROGRESSION_BOSSES.find((b) =>
        !defeated.includes(b.id) && day >= (b.minDay || 1) && day <= (b.maxDay || 100)
      ) || null;
    }

    let eraId = 'ERA_1';
    let eraBadge = 'ERA I // SURVIVAL & FOOTHOLD';
    let eraColorClass = 'text-[#4ade80] border-[#828f78]';
    let eraObjective = 'Establish your foothold: forage clean water/rations, explore local homes, and build Basecamp defenses.';

    if (day >= 76) {
      eraId = 'ERA_4';
      eraBadge = 'ERA IV // EXTRACTION COUNTDOWN';
      eraColorClass = 'text-[#fbbf24] border-[#f59e0b]';
      eraObjective = `Final Extraction Window (${100 - day} days left): Fortify reserves, clear Nemesis-Omega, and hold Extraction Helipad Charlie for Day 100.`;
    } else if (day >= 41 || (s.threat || 15) >= 65) {
      eraId = 'ERA_3';
      eraBadge = 'ERA III // BIO-CRISIS & WARLORDS';
      eraColorClass = 'text-[#f87171] border-[#ef4444]';
      eraObjective = 'Heavy horde surges & warlord patrols active: intercept Apex threats, upgrade Basecamp HQ, and protect supply lines.';
    } else if (day >= 16 || (bc.basecampLevel || 1) >= 2 || (s.visitedZones && s.visitedZones.length >= 3)) {
      eraId = 'ERA_2';
      eraBadge = 'ERA II // SECTOR EXPANSION';
      eraColorClass = 'text-[#38bdf8] border-[#0ea5e9]';
      eraObjective = 'Expand across Sector 9: recruit Allied survivors, raid Sublevel Dungeons for upgrade parts, and unlock Basecamp Expansions.';
    }

    const slot4Mode = isAtBase ? 'REINFORCE' : 'FIELD_CAMP';

    let slot5Mode = 'SCENARIO';
    let slot5Payload = (s.quests && s.quests.active && s.quests.active[0]) || null;
    const completedQuest = (s.quests && Array.isArray(s.quests.active))
      ? s.quests.active.find((q) => q && q.completed)
      : null;

    if (completedQuest) {
      slot5Mode = 'CLAIM_QUEST';
      slot5Payload = completedQuest;
    } else if (isAtBase && bc.droneUnlocked && (bc.droneCooldownDays || 0) === 0) {
      slot5Mode = 'LAUNCH_DRONE';
      slot5Payload = null;
    } else {
      const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];
      if (allies.length > 0 && day % 2 === 0) {
        slot5Mode = 'ALLY_EXPEDITION';
        slot5Payload = allies[0];
      }
    }

    const urgentAlerts = [];
    if ((s.dailyActionsRemaining || 0) === 0 && !isAtBase) {
      urgentAlerts.push('0 AP away from Basecamp — Pitch Field Camp (⛺) before sleeping!');
    }
    if (s.flags && s.flags.bitten) urgentAlerts.push('🦷 BITTEN (2X Infection — Use Antiviral Vaccine)');
    if (s.flags && s.flags.bleeding) urgentAlerts.push('🩸 Active Bleeding');
    if ((s.stats.health || 100) <= 35) urgentAlerts.push(`❤️ Critical HP (${s.stats.health}%)`);
    if (hasDiaryCacheHere) urgentAlerts.push(`📜 Diary Stash Coordinates located in ${zone.shortName}!`);
    if (eligibleBoss) urgentAlerts.push(`☠️ Apex Threat Sighted: ${eligibleBoss.name}`);

    return {
      eraId,
      eraBadge,
      eraColorClass,
      eraObjective,
      isAtBase,
      eligibleBoss,
      hasDiaryCacheHere,
      unexploredCount,
      boltedCount,
      slot4Mode,
      slot5Mode,
      slot5Payload,
      urgentAlerts
    };
  }

  function triggerOpsSlot4Action() {
    if (!state || state.isGameOver) return;
    const ctx = getOpsProgressionContext(state);
    if (ctx.slot4Mode === 'FIELD_CAMP') {
      if (typeof pitchFieldCamp === 'function') pitchFieldCamp();
      return;
    }
    triggerReinforceBaseCamp();
  }

  function triggerOpsSlot5Action() {
    if (!state || state.isGameOver) return;
    const ctx = getOpsProgressionContext(state);
    if (ctx.slot5Mode === 'CLAIM_QUEST' && ctx.slot5Payload && typeof claimQuestReward === 'function') {
      claimQuestReward(ctx.slot5Payload.id);
      return;
    }
    if (ctx.slot5Mode === 'LAUNCH_DRONE' && typeof deployBasecampReconDrone === 'function') {
      deployBasecampReconDrone();
      return;
    }
    if (ctx.slot5Mode === 'ALLY_EXPEDITION' && ctx.slot5Payload && typeof triggerAlliedExpedition === 'function') {
      triggerAlliedExpedition(ctx.slot5Payload.id);
      return;
    }
    triggerQuestOrScenarioOp();
  }

  /* ==================== LIVING SECTOR 9 CAMPAIGN MAP INTELLIGENCE ==================== */
  function getMapWorldState(s = state) {
    const allZones = getZones();
    const zones = allZones.filter((z) => (typeof isZoneVisibleOnMap === 'function' ? isZoneVisibleOnMap(z, s) : true));
    if (!s || zones.length === 0) {
      return { zoneIntel: {}, scoutedCount: 1, securedCount: 1, hordeZones: [], eligibleBoss: null };
    }

    const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(s) : { homeZoneId: 'st_mercy_clinic' };
    const homeZoneId = bc.homeZoneId || 'st_mercy_clinic';
    const mem = ensureExplorationMemory(s);
    const visited = new Set(Array.isArray(s.visitedZones) ? s.visitedZones : [s.currentZone]);
    const scanned = new Set(Array.isArray(s.scannedZones) ? s.scannedZones : []);
    const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];
    const activeQuests = (s.quests && Array.isArray(s.quests.active)) ? s.quests.active : [];

    let eligibleBoss = null;
    if (typeof window !== 'undefined' && Array.isArray(window.PROGRESSION_BOSSES)) {
      const defeated = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds : [];
      eligibleBoss = window.PROGRESSION_BOSSES.find((b) =>
        !defeated.includes(b.id) && (s.day || 1) >= (b.minDay || 1) && (s.day || 1) <= (b.maxDay || 100)
      ) || null;
    }

    const bossZoneId = eligibleBoss
      ? (eligibleBoss.zoneId || zones[((s.day || 1) + eligibleBoss.id.length) % zones.length].id)
      : null;

    const hordeZones = [];
    if ((s.day || 1) >= 12 || (s.threat || 15) >= 40) {
      const candidates = zones.filter((z) => z.id !== homeZoneId && !z.isHiddenUntilDay);
      if (candidates.length > 0) {
        const primaryHorde = candidates[((s.day || 1) * 3) % candidates.length];
        hordeZones.push(primaryHorde.id);
        if ((s.threat || 15) >= 65 && candidates.length > 2) {
          const secondHorde = candidates[((s.day || 1) * 5 + 1) % candidates.length];
          if (secondHorde.id !== primaryHorde.id) hordeZones.push(secondHorde.id);
        }
      }
    }

    const zoneIntel = {};
    let scoutedCount = 0;
    let securedCount = 0;

    zones.forEach((z) => {
      const isBase = z.id === homeZoneId;
      const isVisited = visited.has(z.id) || z.id === s.currentZone;
      const isScanned = scanned.has(z.id);
      const alliesHere = allies.filter((a) => (a.occupiedZoneId || a.homeZoneId) === z.id);
      const hasDiaryCache = Boolean(mem.diaryCaches && mem.diaryCaches[z.id] && !mem.diaryCaches[z.id].claimed);
      const hasDrop = Boolean(s.supplyDrop && !s.supplyDrop.claimed && s.supplyDrop.zoneId === z.id);
      const hasBoss = bossZoneId === z.id;
      const hasHordeSurge = hordeZones.includes(z.id);
      const hasExtractionBeacon = z.id === 'helipad_charlie_pad' && (s.day || 1) >= 90;

      const locs = (typeof getSweepLocationsForZone === 'function' ? getSweepLocationsForZone(z.id) : z.sweepLocations) || [];
      let unexploredCount = 0;
      let boltedCount = 0;
      let overrunCount = 0;
      const questTypesInZone = new Set();

      locs.forEach((loc) => {
        if (loc.questType) questTypesInZone.add(loc.questType);
        const bState = mem.buildingStates[loc.id];
        if (!bState) unexploredCount += 1;
        else if (bState === 'BOLTED SHELTER' || bState === 'SPARED STASH') boltedCount += 1;
        else if (bState === 'OVERRUN NEST' || bState === 'RANSACKED') overrunCount += 1;
      });

      const hasActiveQuest = activeQuests.some((q) => q && !q.completed && (q.zoneId === z.id || (q.questType && questTypesInZone.has(q.questType))));

      let reconTier = 'FOGGED';
      if (isBase || alliesHere.length > 0 || boltedCount >= 2) {
        reconTier = 'SECURED';
      } else if (isVisited || isScanned || hasDiaryCache || hasDrop) {
        reconTier = 'RECONNED';
      }

      if (reconTier !== 'FOGGED') scoutedCount += 1;
      if (reconTier === 'SECURED') securedCount += 1;

      const pins = [];
      if (isBase) pins.push('🏕️');
      if (alliesHere.length > 0) pins.push('🤝');
      if (hasDrop) pins.push(s.supplyDrop.isMilitaryPriority ? '🎖️' : '🪂');
      if (hasDiaryCache) pins.push('📜');
      if (hasBoss) pins.push('☠️');
      if (hasActiveQuest) pins.push('📋');
      if (hasExtractionBeacon) pins.push('🚁');
      if (hasHordeSurge && !hasBoss) pins.push('☣️');

      zoneIntel[z.id] = {
        zoneId: z.id,
        reconTier,
        isBase,
        isVisited,
        isScanned,
        alliesHere,
        hasDiaryCache,
        hasActiveQuest,
        hasDrop,
        hasBoss,
        eligibleBoss: hasBoss ? eligibleBoss : null,
        hasHordeSurge,
        hasExtractionBeacon,
        unexploredCount,
        boltedCount,
        overrunCount,
        pins
      };
    });

    return {
      zoneIntel,
      scoutedCount,
      securedCount,
      hordeZones,
      eligibleBoss
    };
  }

  function checkUnlockableMapZones(s = state) {
    if (!s) return;
    s.unlockedZones = Array.isArray(s.unlockedZones) ? s.unlockedZones : [];
    const zones = getZones();
    zones.forEach((z) => {
      if (!z.isUnlockable || s.unlockedZones.includes(z.id)) return;
      const st = typeof getZoneUnlockStatus === 'function' ? getZoneUnlockStatus(z, s) : { unlocked: false };
      if (st.unlocked) {
        s.unlockedZones.push(z.id);
        if (typeof playSfx === 'function') playSfx('unlock');
        if (z.id === 'helipad_charlie_pad') {
          const daysLeft = Math.max(0, 100 - (s.day || 90));
          addChronicleEntry(`Day ${s.day}: EXTRACTION COORDINATES DECRYPTED — ${z.name} revealed on Sector 9 Map (${daysLeft} days until Extraction Chopper Charlie)!`, s);
          showToast(`🚁 DAY 90 EXTRACTION ZONE REVEALED: ${z.name}! (${daysLeft} days until Extraction)`, true);
        } else {
          addChronicleEntry(`Day ${s.day}: Unlocked hidden Sector 9 district — ${z.name}!`, s);
          showToast(`🗺️ NEW SECTOR UNLOCKED: ${z.name}! Check the Sector 9 Map.`, true);
        }
      }
    });
  }

  function getCarriedFoodAmbushPenalty(s = state) {
    if (!s || !s.inv) return { penalty: 0, foodHeld: 0, safeLimit: 6, excess: 0 };
    const day = clamp(s.day || 1, 1, 100);
    const foodHeld = s.inv.food || 0;
    const safeLimit = day <= 15 ? 4 : day <= 40 ? 5 : day <= 75 ? 6 : 7;
    const excess = Math.max(0, foodHeld - safeLimit);
    if (excess <= 0) return { penalty: 0, foodHeld, safeLimit, excess: 0 };

    const eraStep = day <= 15 ? 3 : day <= 40 ? 4 : day <= 75 ? 5 : 6;
    const penalty = clamp(excess * eraStep, 0, 35);
    return { penalty, foodHeld, safeLimit, excess };
  }

  function computeRouteAmbushRisk(s, route, travelMode = 'RAPID') {
    if (!s || !route) return 15;
    const world = getMapWorldState(s);
    const path = Array.isArray(route.path) ? route.path : [];
    const hops = Math.max(1, route.hops || 1);

    let risk = 10 + hops * 7 + Math.round((s.threat || 15) * 0.22);
    const timeStage = getCurrentTimeStage(s);
    if (timeStage && timeStage.isNight) risk += 14;

    const mods = getEffectiveModifiers(s);
    risk -= (mods.stealth || 0) * 2;

    path.slice(1).forEach((z) => {
      const info = world.zoneIntel[z.id];
      if (!info) return;
      if (info.reconTier === 'SECURED') risk -= 12;
      if (info.alliesHere && info.alliesHere.length > 0) risk -= 10;
      if (info.hasHordeSurge) risk += 18;
      if (info.hasBoss) risk += 15;
    });

    const foodHoardInfo = getCarriedFoodAmbushPenalty(s);
    risk += foodHoardInfo.penalty;

    if (travelMode === 'COVERT') {
      risk = Math.round(risk * 0.5);
    }
    return clamp(risk, 4, 90);
  }

  function droneScanMapZone(zoneId) {
    if (!state || state.isGameOver) return;
    const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(state) : null;
    if (!bc || !bc.droneUnlocked || (bc.droneCooldownDays || 0) > 0) {
      return showToast('Recon Drone is unavailable or recharging!', false);
    }
    const zone = getZoneById(zoneId);
    if (!zone) return;

    state.scannedZones = Array.isArray(state.scannedZones) ? state.scannedZones : [];
    if (!state.scannedZones.includes(zone.id)) {
      state.scannedZones.push(zone.id);
    }
    const expMods = typeof getBasecampExpansionModifiers === 'function' ? getBasecampExpansionModifiers(state) : {};
    bc.droneCooldownDays = Math.max(2, 5 - (expMods.droneCooldownReduce || 0));
    state.threat = clamp((state.threat || 15) - 6, 5, 100);

    addChronicleEntry(`Day ${state.day}: Launched Remote Recon Drone sweep over ${zone.name}.`, state);
    showToast(`🚁 Drone Recon mapped ${zone.shortName} (-6% Threat • ${bc.droneCooldownDays}d recharge).`, true);
    if (typeof renderUI === 'function') renderUI();
  }

  function huntMapBoss() {
    if (!state || state.isGameOver) return;
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Requires 1 Action Point (AP) to track & intercept an Apex Boss!', false);
    }
    const world = getMapWorldState(state);
    const curIntel = world.zoneIntel[state.currentZone];
    if (!curIntel || !curIntel.hasBoss || !curIntel.eligibleBoss) {
      return showToast('No Apex Boss sighted in your current sector!', false);
    }
    spendDailyActionPoint(state, 1);
    const boss = { ...curIntel.eligibleBoss };
    if (typeof startTacticalCombat === 'function') {
      startTacticalCombat(state, boss, `☠️ APEX INTERCEPT! You tracked ${boss.name} to its lair in ${getZoneById(state.currentZone).name}!`, false, false);
    }
  }

  /* ==================== PLAYER-CONTROLLED DAILY AP OPERATIONS ==================== */
  function openDailyBriefingHub() {
    if (!state || state.isGameOver) return;
    if ((state.dailyActionsRemaining || 0) <= 0) {
      advanceToNextDay();
      return;
    }
    state.roamState = null;
    state.dungeonState = null;
    state.combatState = null;
    state.phase = 'BRIEFING';
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
  }

  function triggerQuickExplore() {
    if (!state || state.isGameOver) return;
    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return showToast('Resolve active combat/defense first!', false);
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Out of Action Points (AP) for today! Conclude the day.', false);
    }
    spendDailyActionPoint(state, 1);

    if (typeof tryTriggerProgressionBossEncounter === 'function' && tryTriggerProgressionBossEncounter(state, 'EXPLORE')) {
      return;
    }

    const zone = getZoneById(state.currentZone);
    const mem = ensureExplorationMemory(state);
    const hasDiaryHere = Boolean(mem.diaryCaches && mem.diaryCaches[zone.id] && !mem.diaryCaches[zone.id].claimed);

    state.roamState = {
      mode: 'SELECT_BUILDING',
      zoneId: zone.id,
      zoneName: zone.name,
      movesLeft: 1,
      sweptIds: [],
      logText: hasDiaryHere
        ? `📜 DIARY CACHE COORDINATES ACTIVE IN ${zone.shortName}! Select an unknown structure or residential home to breach and claim the hidden stash:`
        : `Entering ${zone.name} (${getCurrentTimeStage(state).label}). Listen to sensory clues and choose an unknown structure or residential home to breach:`
    };
    state.phase = 'ROAMING';
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
  }

  function buildRoomScenarioForStep(loc, roomIdx, totalRooms, existingStatus) {
    const rooms = Array.isArray(loc.rooms) && loc.rooms.length > 0
      ? loc.rooms
      : ['Entryway & Hall', 'Main Living Quarters', 'Back Storage / Cellar'];
    const roomName = rooms[clamp(roomIdx, 0, rooms.length - 1)];
    const isFinalRoom = roomIdx >= totalRooms - 1;
    const isRes = Boolean(loc.isResidential);

    if (existingStatus === 'BOLTED SHELTER') {
      return {
        roomName,
        isFinalRoom,
        hasSealedCache: false,
        hasLockedDoor: false,
        hasMoralChoice: false,
        desc: `Inside your previously bolted shelter (${roomName}), the barricade holds firm. Dust motes drift through boarded slats—you can scavenge any overlooked scraps or rest briefly in safety.`
      };
    }

    if (isRes && roomIdx === 1 && rInt(1, 100) <= 34) {
      return {
        roomName,
        isFinalRoom,
        hasSealedCache: false,
        hasLockedDoor: false,
        hasMoralChoice: true,
        desc: `Behind a false bookcase in ${roomName}, you discover a hidden pantry stocked with canned rations, bottled water, and a child's crayon drawing—clearly belonging to a surviving family out foraging.`
      };
    }

    const foundLockedVault = rInt(1, 100) <= 12;
    const foundLockedRoom = !foundLockedVault && rInt(1, 100) <= 12;
    const foundAccessPanel = Boolean(loc.hasAccessPanel) && isFinalRoom && !foundLockedVault && !foundLockedRoom;

    if (foundAccessPanel) {
      return {
        roomName,
        isFinalRoom,
        hasAccessPanel: true,
        hasSealedCache: false,
        hasLockedDoor: false,
        hasMoralChoice: false,
        desc: `Blocking the inner security partition of ${roomName} is a backlit 4-digit Electronic Access Panel (${loc.accessPanelName || 'Security Keypad'}).`
      };
    }

    if (foundLockedVault) {
      return {
        roomName,
        isFinalRoom,
        hasAccessPanel: false,
        hasSealedCache: true,
        hasLockedDoor: false,
        hasMoralChoice: false,
        desc: `Inside ${roomName} of ${loc.name}, you spot a rare, concealed steel combination vault bolted into the concrete floor beside scattered supply crates!`
      };
    }

    if (foundLockedRoom) {
      return {
        roomName,
        isFinalRoom,
        hasAccessPanel: false,
        hasSealedCache: false,
        hasLockedDoor: true,
        hasMoralChoice: false,
        desc: `A reinforced interior room in ${roomName} is secured with a heavy brass pin-tumbler deadbolt—you can simulate lockpicking it quietly or break the lock by force.`
      };
    }

    const cues = isRes
      ? [
          `Overturned family chairs and muddy bootprints cross ${roomName}. A half-open pantry cabinet and coat closet remain unsearched.`,
          `Faded photographs hang crooked on the wallpaper of ${roomName}. Loose floorboards creak near a tipped-over nightstand.`
        ]
      : [
          `Flickering emergency signage illuminates ${roomName}. Overturned metal shelving and medical/supply lockers line the corridor.`,
          `Rusted ductwork drips condensation onto the floor of ${roomName}. Heavy footsteps echo faintly from an adjoining wing.`
        ];

    return {
      roomName,
      isFinalRoom,
      hasSealedCache: false,
      hasLockedDoor: false,
      hasMoralChoice: false,
      desc: cues[rInt(0, cues.length - 1)]
    };
  }

  function finishBuildingExploration(s, rs, loc, statusBadge, summaryText) {
    const zone = getZoneById(rs.zoneId || s.currentZone);
    const mem = ensureExplorationMemory(s);

    if (rs.diaryCacheClaimed && mem.diaryCaches && mem.diaryCaches[zone.id]) {
      mem.diaryCaches[zone.id].claimed = true;
    }

    if (typeof incrementQuestProgress === 'function' && loc && loc.questType) {
      incrementQuestProgress(s, loc.questType, 1);
    }

    const totalDelta = rs.accumulatedDelta || { scrap: 1 };
    if (rs.foundMatSummary) {
      summaryText += ` Salvaged ${rs.foundMatSummary} for Basecamp upgrades.`;
    }
    if (rs.foundCarrierSummary) {
      summaryText += ` Recovered ${rs.foundCarrierSummary}.`;
    }

    addChronicleEntry(`Day ${s.day}: Explored ${rs.locName} (${statusBadge}).`, s);
    s.roamState = null;
    s.phase = 'OUTCOME';
    s.lastOutcome = {
      status: statusBadge,
      diceCheck: rs.lastDiceCheck || null,
      narrative: summaryText,
      delta: totalDelta
    };
    if (typeof renderUI === 'function') renderUI();
  }

  function handleRoamChoice(locId) {
    if (!state) return;
    if (!state.roamState) {
      if ((state.dailyActionsRemaining || 0) < 1) {
        return showToast('Requires 1 Action Point (AP) to breach a building!', false);
      }
      spendDailyActionPoint(state, 1);
    }

    const zoneId = (state.roamState && state.roamState.zoneId) || state.currentZone;
    const zone = getZoneById(zoneId);
    const locations = (typeof getSweepLocationsForZone === 'function')
      ? getSweepLocationsForZone(zone.id)
      : (zone.sweepLocations || []);
    const loc = locations.find((l) => l.id === locId) || locations[0];
    if (!loc) return;

    if (typeof switchCenterView === 'function') switchCenterView('ops');
    const mem = ensureExplorationMemory(state);
    const existingStatus = mem.buildingStates[loc.id] || null;

    if (!existingStatus && rInt(1, 100) <= 26) {
      applyDeltaToState(state, { scrap: 1 }, true);
      if (typeof rollBasecampUpgradeMaterial === 'function') rollBasecampUpgradeMaterial(state, 'EXPLORE');
      if (typeof rollZoneAmmoCarrierLoot === 'function') rollZoneAmmoCarrierLoot(state, 'EXPLORE');
      state.roamState = null;
      const triggeredEv = selectNextEncounter(state, 'EXPLORE');
      applyEventSituationPressure(state, triggeredEv);
      state.currentEvent = {
        ...triggeredEv,
        category: `EXPLORATION DISCOVERY // ${zone.shortName}`,
        desc: `Approaching ${loc.name}, you stumble into an unfolding situation:\n\n${triggeredEv.desc}`
      };
      state.phase = 'EVENT';
      addChronicleEntry(`Day ${state.day}: Uncovered "${triggeredEv.title}" near ${loc.name}.`, state);
      showToast(`🧭 Exploration Discovery at ${loc.name}!`, true);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    const totalRooms = 3;
    const firstStep = buildRoomScenarioForStep(loc, 0, totalRooms, existingStatus);
    const initialDelta = {};
    let diaryBonusNote = '';
    let diaryCacheClaimed = false;

    if (mem.diaryCaches && mem.diaryCaches[zone.id] && !mem.diaryCaches[zone.id].claimed) {
      diaryCacheClaimed = true;
      const cacheLoot = { ammo: 6, meds: 1, food: 2, scrap: 2 };
      applyDeltaToState(state, cacheLoot, true);
      Object.assign(initialDelta, cacheLoot);
      diaryBonusNote = `\n📜 DIARY STASH UNCOVERED! Using the handwritten coordinates from ${mem.diaryCaches[zone.id].fromZone}, you pry open a hidden floorboard cache (+6 Ammo, +1 Med, +2 Food, +2 Scrap)!`;
      showToast(`📜 Diary Stash Uncovered inside ${loc.name}!`, true);
    }

    state.roamState = {
      mode: 'INSIDE_BUILDING',
      zoneId: zone.id,
      zoneName: zone.name,
      locId: loc.id,
      locName: loc.name,
      locIcon: loc.icon || (loc.isResidential ? '🏠' : '🏚️'),
      isResidential: Boolean(loc.isResidential),
      buildingStatus: existingStatus,
      roomIdx: 0,
      totalRooms,
      noise: existingStatus === 'OVERRUN NEST' ? 35 : 5,
      roomStep: firstStep,
      accumulatedDelta: initialDelta,
      diaryCacheClaimed,
      lastDiceCheck: null,
      logText: `You slip inside ${loc.name}.${diaryBonusNote}\n\n${firstStep.desc}`
    };
    state.phase = 'ROAMING';
    if (typeof renderUI === 'function') renderUI();
  }

  function handleRoamRoomAction(actionType) {
    if (!state || !state.roamState || state.roamState.mode !== 'INSIDE_BUILDING') return;
    const rs = state.roamState;
    const zone = getZoneById(rs.zoneId || state.currentZone);
    const locations = (typeof getSweepLocationsForZone === 'function')
      ? getSweepLocationsForZone(zone.id)
      : (zone.sweepLocations || []);
    const loc = locations.find((l) => l.id === rs.locId) || locations[0];
    const mem = ensureExplorationMemory(state);
    const step = rs.roomStep || {};
    const isFinalRoom = rs.roomIdx >= rs.totalRooms - 1;

    const mergeRoomLoot = (delta) => {
      if (!delta) return;
      applyDeltaToState(state, delta, true);
      rs.accumulatedDelta = rs.accumulatedDelta || {};
      Object.entries(delta).forEach(([k, v]) => {
        if (typeof v === 'number') {
          rs.accumulatedDelta[k] = (rs.accumulatedDelta[k] || 0) + v;
        }
      });
    };

    if (actionType === 'bolt_exit') {
      if ((state.inv.scrap || 0) < 1) {
        return showToast('Requires 1 Scrap to bolt and barricade the entry door!', false);
      }
      state.inv.scrap -= 1;
      rs.accumulatedDelta.scrap = (rs.accumulatedDelta.scrap || 0) - 1;
      mem.buildingStates[rs.locId] = 'BOLTED SHELTER';
      mem.boltedZones[zone.id] = (mem.boltedZones[zone.id] || 0) + 1;
      const safeBonus = { threat: -6, defense: 4, morale: 6 };
      mergeRoomLoot(safeBonus);
      finishBuildingExploration(
        state,
        rs,
        loc,
        'BOLTED SHELTER',
        `🔒 You wedged steel scrap into the deadbolt and barred the windows of ${rs.locName}, converting it into a [BOLTED SHELTER] (-6% Threat, +4 DEF) and slipping out with your haul!`
      );
      return;
    }

    if (actionType === 'leave_early') {
      if (!mem.buildingStates[rs.locId]) {
        mem.buildingStates[rs.locId] = 'SEARCHED';
      }
      finishBuildingExploration(
        state,
        rs,
        loc,
        'EXTRACTED',
        `🚪 You slipped quietly out of ${rs.locName} before drawing further attention, keeping everything you gathered inside.`
      );
      return;
    }

    if (actionType === 'moral_share') {
      if ((state.inv.scrap || 0) < 1) {
        return showToast('Requires 1 Scrap to patch their hidden door!', false);
      }
      state.inv.scrap -= 1;
      rs.accumulatedDelta.scrap = (rs.accumulatedDelta.scrap || 0) - 1;
      const shareDelta = { food: 1, water: 1, morality: 10, morale: 8 };
      mergeRoomLoot(shareDelta);
      mem.buildingStates[rs.locId] = 'SPARED STASH';
      mem.pendingConsequences.push({
        type: 'SURVIVOR_GRATITUDE',
        triggerDay: (state.day || 1) + rInt(3, 5),
        locName: rs.locName
      });
      finishBuildingExploration(
        state,
        rs,
        loc,
        'MERCY // SPARED',
        `🤝 You took only 1 ration, left the rest for the family, and reinforced their hidden pantry door (-1 Scrap, +10 Morality). They will remember your mercy in the days ahead.`
      );
      return;
    }

    if (actionType === 'moral_steal') {
      const stealDelta = { food: 3, meds: 2, water: 1, morality: -12, pressure: 10 };
      mergeRoomLoot(stealDelta);
      rs.noise = clamp((rs.noise || 0) + 20, 0, 100);
      mem.buildingStates[rs.locId] = 'RANSACKED';
      mem.pendingConsequences.push({
        type: 'SURVIVOR_RETALIATION',
        triggerDay: (state.day || 1) + rInt(3, 5),
        locName: rs.locName
      });
      finishBuildingExploration(
        state,
        rs,
        loc,
        'RANSACKED',
        `⚠️ You pried open the false bookcase and stripped every last ration and medkit (+3 Food, +2 Meds, +1 H2O, -12 Morality). Those survivors will come looking for payback.`
      );
      return;
    }

    if (actionType === 'manual_access_panel') {
      if (typeof createAccessPanelPuzzle === 'function' && typeof openPuzzleModal === 'function') {
        const puz = createAccessPanelPuzzle({
          zoneId: zone.id,
          title: `${loc.accessPanelName || rs.locName} — Access Panel`,
          onSuccessCallback: (st) => {
            mem.buildingStates[rs.locId] = 'PANEL UNLOCKED';
            finishBuildingExploration(st, rs, loc, 'ACCESS GRANTED', `🔢 ACCESS GRANTED! Entered the 4-digit PIN code into ${loc.accessPanelName || rs.locName} and secured the restricted cache!`);
          }
        });
        openPuzzleModal(puz);
        return;
      }
    }

    if (actionType === 'manual_vault_puzzle') {
      if (typeof createVaultDialPuzzle === 'function' && typeof openPuzzleModal === 'function') {
        const preClues = (mem.diaryCaches && mem.diaryCaches[zone.id]) ? [0, 1] : [];
        const puz = createVaultDialPuzzle({
          title: `${rs.locName} — Reinforced Combination Safe`,
          subtitle: 'Grab & rotate the 00–39 knurled dial to feel heavy tumbler clicks, or search drawers for combination clues.',
          preRevealedIndices: preClues,
          rewardDelta: { scrap: 3, ammo: 8, meds: 1, food: 1, morale: 14 },
          rewardGearChance: 65,
          onSuccessCallback: (st) => {
            mem.buildingStates[rs.locId] = 'SEARCHED';
            finishBuildingExploration(st, rs, loc, 'VAULT CRACKED', `🔐 CRACKED THE COMBINATION SAFE! You dialed the exact 3-number combination inside ${rs.locName} without making a sound!`);
          }
        });
        openPuzzleModal(puz);
        return;
      }
    }

    if (actionType === 'manual_lockpick_puzzle') {
      if (typeof createLockpickPuzzle === 'function' && typeof openPuzzleModal === 'function') {
        const picksHeld = typeof state.inv.lockpicks === 'number' ? state.inv.lockpicks : 2;
        if (picksHeld <= 0 && (state.inv.scrap || 0) < 1) {
          return showToast('No Disposable Lockpicks or Scrap left to pick this lock!', false);
        }
        const puz = createLockpickPuzzle({
          title: `${rs.locName} — Tumbler Door & Closet Lock`,
          subtitle: 'Simulate pin-tumbler lockpicking with a disposable lockpick. Lift each pin to the shear line without snapping your pick.',
          rewardDelta: { food: 2, meds: 1, ammo: 4, morale: 10 },
          rewardGearChance: 50,
          onSuccessCallback: (st) => {
            rs.logText = `🔑 SILENTLY PICKED! You slipped the tumbler lock in ${step.roomName} using your disposable lockpick with zero noise!`;
            if (!isFinalRoom) {
              rs.roomIdx += 1;
              rs.roomStep = buildRoomScenarioForStep(loc, rs.roomIdx, rs.totalRooms, rs.buildingStatus);
            } else {
              finishBuildingExploration(st, rs, loc, 'SILENT BREACH', `🔑 Picked the final security lock in ${rs.locName} silently!`);
              return;
            }
            if (typeof renderUI === 'function') renderUI();
          }
        });
        openPuzzleModal(puz);
        return;
      }
    }

    if (actionType === 'break_lock_force') {
      if ((state.stats.stamina || 0) < 4) {
        return showToast('Requires at least 4 Stamina to smash/break the lock!', false);
      }
      state.stats.stamina = Math.max(0, (state.stats.stamina || 85) - 4);
      rs.accumulatedDelta.stamina = (rs.accumulatedDelta.stamina || 0) - 4;
      rs.noise = clamp((rs.noise || 0) + 25, 0, 100);

      const lockLoot = { food: 1, meds: 1, ammo: 4, scrap: 1 };
      mergeRoomLoot(lockLoot);

      const injChance = state.archetype === 'engineer' ? 24 : 42;
      let injNote = '';
      if (rInt(1, 100) <= injChance) {
        const injDmg = rInt(7, 13);
        const bleed = rInt(1, 100) <= 50;
        if (bleed && state.flags) state.flags.bleeding = true;
        if (state.equipped) {
          state.equipped.weaponDurability = Math.max(0, (state.equipped.weaponDurability ?? 100) - 4);
        }
        mergeRoomLoot({ health: -injDmg, pressure: 9 });
        injNote = ` 💥 INJURED BREAKING LOCK (${injChance}% Risk): Jagged latch sheared your hand (-${injDmg} HP${bleed ? ', Active Bleeding' : ''}, -4% WPN Dur)!`;
        showToast(`🩸 Injured breaking lock (-${injDmg} HP)!`, false);
      }

      rs.logText = `💥 BROKE LOCK BY FORCE! Smashed the tumbler latch open (-4 SAT, +25% Noise) and grabbed the stashed supplies.${injNote}`;
      if (!isFinalRoom) {
        rs.roomIdx += 1;
        rs.roomStep = buildRoomScenarioForStep(loc, rs.roomIdx, rs.totalRooms, rs.buildingStatus);
      } else {
        finishBuildingExploration(state, rs, loc, 'FORCED BREACH', rs.logText);
        return;
      }
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (actionType === 'pry_safe') {
      if ((state.inv.scrap || 0) < 1) {
        return showToast('Requires 1 Scrap to force-pry the sealed safe!', false);
      }
      state.inv.scrap -= 1;
      rs.accumulatedDelta.scrap = (rs.accumulatedDelta.scrap || 0) - 1;
      state.stats.stamina = Math.max(0, (state.stats.stamina || 85) - 6);
      rs.accumulatedDelta.stamina = (rs.accumulatedDelta.stamina || 0) - 6;
      rs.noise = clamp((rs.noise || 0) + 30, 0, 100);

      const safeDelta = { ...(loc.delta || { scrap: 2, ammo: 6 }), scrap: ((loc.delta && loc.delta.scrap) || 1) + 2 };
      mergeRoomLoot(safeDelta);
      if (loc.accessoryChance && typeof rollCacheWeaponAccessory === 'function') {
        const mod = rollCacheWeaponAccessory(100);
        if (mod) awardOrPromptGear(state, mod.id, `Prized from sealed safe inside ${rs.locName}:`);
      }

      const injChance = state.archetype === 'engineer' ? 28 : 48;
      let injNote = '';
      if (rInt(1, 100) <= injChance) {
        const injDmg = rInt(9, 16);
        const bleed = rInt(1, 100) <= 55;
        if (bleed && state.flags) state.flags.bleeding = true;
        if (state.equipped) {
          state.equipped.weaponDurability = Math.max(0, (state.equipped.weaponDurability ?? 100) - 5);
        }
        mergeRoomLoot({ health: -injDmg, pressure: 12 });
        injNote = `\n💥 INJURED PRYING VAULT (${injChance}% Risk): Snapped crowbar & razor steel tore your forearm (-${injDmg} HP${bleed ? ', Active Bleeding' : ''}, +12% Pressure)!`;
        showToast(`💥 Injured forcing open safe (-${injDmg} HP)!`, false);
      }

      mem.buildingStates[rs.locId] = 'SEARCHED';
      finishBuildingExploration(
        state,
        rs,
        loc,
        'VAULT FORCED',
        `💥 You wedged and forced open the sealed vault in ${step.roomName} (-1 Scrap, -6 SAT, +30% Noise) and emptied the high-value stash!${injNote}`
      );
      return;
    }

    let roomNarrative = '';
    if (actionType === 'creep_search') {
      rs.noise = clamp((rs.noise || 0) + 10, 0, 100);
      const check = performStealthDiceCheck(state, loc.dc || 10, `SEARCH // ${(step.roomName || 'ROOM').toUpperCase()}`);
      rs.lastDiceCheck = check;

      if (check.success) {
        const baseLoot = loc.delta || { scrap: 1, food: 1 };
        const roomLoot = {};
        Object.entries(baseLoot).forEach(([k, v]) => {
          if (typeof v === 'number' && v > 0) roomLoot[k] = Math.max(1, Math.ceil(v * 0.6));
        });
        mergeRoomLoot(roomLoot);
        roomNarrative = `🤫 Quietly swept ${step.roomName} (+10% Noise) and gathered concealed supplies.`;

        if (rs.isResidential && rInt(1, 100) <= 45) {
          const allZones = getZones().filter((z) => z.id !== zone.id && !z.isHiddenUntilDay);
          const targetZ = allZones[rInt(0, Math.max(0, allZones.length - 1))];
          if (targetZ && (!mem.diaryCaches[targetZ.id] || mem.diaryCaches[targetZ.id].claimed)) {
            mem.diaryCaches[targetZ.id] = { claimed: false, fromZone: zone.shortName };
            roomNarrative += `\n📜 RESIDENTIAL DIARY FOUND: A handwritten note reveals a hidden survivor stash in ${targetZ.name}! (Marked on Sector 9 Map)`;
            showToast(`📜 Diary Note: Hidden stash coordinates unlocked in ${targetZ.shortName}!`, true);
          }
        }
        if (rs.isResidential && typeof grantDiscoveredPinForZone === 'function' && (!mem.discoveredPins || !mem.discoveredPins[zone.id]) && rInt(1, 100) <= 60) {
          const pinInfo = grantDiscoveredPinForZone(state, zone.id, rs.locName);
          if (pinInfo) {
            roomNarrative += `\n🔢 KEYPAD PIN NOTE FOUND: "${pinInfo.panelName} — PIN [${pinInfo.pinCode}]" scribbled inside a desk drawer!`;
          }
        }
      } else {
        roomNarrative = `⚠️ Loose floorboards creaked loudly in ${step.roomName} (+10% Noise) — you froze in the shadows and found only scraps.`;
        mergeRoomLoot({ scrap: 1 });
      }
    } else if (actionType === 'breach_fast') {
      rs.noise = clamp((rs.noise || 0) + 35, 0, 100);
      state.stats.stamina = Math.max(0, (state.stats.stamina || 85) - 3);
      rs.accumulatedDelta.stamina = (rs.accumulatedDelta.stamina || 0) - 3;

      const baseLoot = loc.delta || { scrap: 2, food: 1 };
      const fastLoot = {};
      Object.entries(baseLoot).forEach(([k, v]) => {
        if (typeof v === 'number' && v > 0) fastLoot[k] = Math.max(1, Math.round(v * 0.85));
      });
      mergeRoomLoot(fastLoot);
      roomNarrative = `⚡ Breached ${step.roomName} aggressively (+35% Noise, -3 SAT), sweeping everything off the shelves!`;

      const isFragile = (loc.ambushChance || 35) >= 45 || (loc.dc || 10) >= 11;
      if (isFragile && rInt(1, 100) <= 32) {
        const injDmg = rInt(7, 12);
        mergeRoomLoot({ health: -injDmg, pressure: 10 });
        if (rInt(1, 100) <= 50) state.flags.bleeding = true;
        roomNarrative += `\n💥 STRUCTURAL COLLAPSE! Rotting floorboards gave way (-${injDmg} HP, +10% Pressure)!`;
      }
    }

    const foundMat = typeof rollBasecampUpgradeMaterial === 'function' ? rollBasecampUpgradeMaterial(state, 'SWEEP') : null;
    if (foundMat) rs.foundMatSummary = foundMat.combinedLabel || `+${foundMat.qty} ${foundMat.name}`;
    const foundCarrier = typeof rollZoneAmmoCarrierLoot === 'function' ? rollZoneAmmoCarrierLoot(state, 'SWEEP') : null;
    if (foundCarrier) rs.foundCarrierSummary = foundCarrier.label;

    if (loc && loc.grenadeChance && rInt(1, 100) <= loc.grenadeChance) {
      state.inv.grenades = (state.inv.grenades || 0) + 1;
      rs.accumulatedDelta.grenades = (rs.accumulatedDelta.grenades || 0) + 1;
      showToast(`💣 RARE FIND: Found 1 Frag Grenade / Pipe Bomb inside ${loc.name}!`, true);
    }
    if (loc && loc.vaccineChance && rInt(1, 100) <= loc.vaccineChance) {
      state.inv.vaccines = (state.inv.vaccines || 0) + 1;
      rs.accumulatedDelta.vaccines = (rs.accumulatedDelta.vaccines || 0) + 1;
      showToast(`💉 Found 1 Antiviral Vaccine inside ${loc.name}!`, true);
    }
    if (rInt(1, 100) <= 55) {
      const picksFound = rInt(1, 2);
      state.inv.lockpicks = (state.inv.lockpicks || 0) + picksFound;
      rs.accumulatedDelta.lockpicks = (rs.accumulatedDelta.lockpicks || 0) + picksFound;
      showToast(`🔑 Scavenged +${picksFound} Disposable Lockpick(s) inside ${loc.name}!`, true);
    }

    if ((rs.noise || 0) >= 65) {
      const nightBoost = getCurrentTimeStage(state).isNight ? 15 : 0;
      const foodHoardBoost = getCarriedFoodAmbushPenalty(state).penalty;
      const triggerOdds = clamp((rs.noise - 30) + nightBoost + foodHoardBoost, 35, 95);
      if (loc && loc.enemy && rInt(1, 100) <= triggerOdds) {
        mem.buildingStates[rs.locId] = 'OVERRUN NEST';
        state.roamState = null;
        state.stats.pressure = clamp((state.stats.pressure || 0) + 16, 0, 100);
        if (typeof startTacticalCombat === 'function') {
          const scentNote = foodHoardBoost > 0 ? ` (+${foodHoardBoost}% Food Scent/Scavenger Heat)` : '';
          startTacticalCombat(
            state,
            { ...loc.enemy },
            `🔊 NOISE SWARM (${rs.noise}%${scentNote})! The commotion inside ${rs.locName} drew ${loc.enemy.name} straight into ${step.roomName}!`,
            false,
            true
          );
        }
        return;
      }
    }

    if (!isFinalRoom) {
      rs.roomIdx += 1;
      const nextStep = buildRoomScenarioForStep(loc, rs.roomIdx, rs.totalRooms, rs.buildingStatus);
      rs.roomStep = nextStep;
      rs.logText = `${roomNarrative}\n\n${nextStep.desc}`;
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (!mem.buildingStates[rs.locId]) {
      mem.buildingStates[rs.locId] = 'SEARCHED';
    }
    finishBuildingExploration(
      state,
      rs,
      loc,
      'FULL CLEAR',
      `${roomNarrative}\n\n✔ Completed full room-by-room sweep of ${rs.locName}!`
    );
  }

  function triggerQuickHunt() {
    if (!state || state.isGameOver) return;
    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return showToast('Resolve active combat/defense first!', false);
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Out of Action Points (AP) for today!', false);
    }
    spendDailyActionPoint(state, 1);
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    const zone = getZoneById(state.currentZone);

    if (typeof tryTriggerProgressionBossEncounter === 'function' && tryTriggerProgressionBossEncounter(state, 'HUNT')) {
      return;
    }

    if (rInt(1, 100) <= 38) {
      const huntEv = selectNextEncounter(state, 'HUNT');
      applyEventSituationPressure(state, huntEv);
      state.currentEvent = {
        ...huntEv,
        category: `HUNT & PATROL // ${zone.shortName}`,
        desc: `Tracking hostile trails across ${zone.name}, your patrol crosses paths with an active situation:\n\n${huntEv.desc}`
      };
      state.phase = 'EVENT';
      addChronicleEntry(`Day ${state.day}: Encountered "${huntEv.title}" while hunting in ${zone.shortName}.`, state);
      showToast(`🎯 Patrol Contact in ${zone.shortName}!`, true);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (rInt(1, 100) <= 45) {
      const waveCount = rInt(3, 6);
      const hordeFoe = {
        id: 'hunt_sector_horde',
        name: `${zone.shortName} Roaming Shambler Horde`,
        category: 'INFECTED HORDE',
        tier: 'MULTI-WAVE HORDE',
        isMultiWave: true,
        waveCount,
        hp: 36,
        maxHp: 36,
        dmg: 12,
        infRisk: 15,
        speedDC: 11,
        loot: { ammo: 8, food: 2, scrap: 4, morale: 18 }
      };
      if (typeof startTacticalCombat === 'function') {
        startTacticalCombat(state, hordeFoe, `🚨 HORDE ENCOUNTER! A ${waveCount}-wave shambler swarm surges down the avenue in ${zone.shortName}!`);
      }
      return;
    }

    const locs = zone.sweepLocations || [];
    const sampleEnemy = (locs[rInt(0, Math.max(0, locs.length - 1))] || {}).enemy || {
      id: 'hunt_sector_stalker',
      name: `${zone.shortName} Roaming Stalker`,
      category: 'INFECTED',
      tier: 'SECTOR HOSTILE',
      hp: 48,
      maxHp: 48,
      dmg: 13,
      infRisk: 14,
      speedDC: 11,
      loot: { ammo: 6, food: 2, scrap: 2, morale: 12 }
    };
    if (typeof startTacticalCombat === 'function') {
      startTacticalCombat(state, { ...sampleEnemy }, `Hunting sweep in ${zone.shortName} draws out ${sampleEnemy.name}!`);
    }
  }

  function triggerQuickGatherEssentials() {
    if (!state || state.isGameOver) return;
    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return showToast('Resolve active combat/defense first!', false);
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Out of Action Points (AP) for today!', false);
    }
    spendDailyActionPoint(state, 1);
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    const zone = getZoneById(state.currentZone);

    if (rInt(1, 100) <= 32) {
      const essEv = selectNextEncounter(state, 'ESSENTIALS');
      applyEventSituationPressure(state, essEv);
      state.currentEvent = {
        ...essEv,
        category: `ESSENTIALS RUN // ${zone.shortName}`
      };
      state.phase = 'EVENT';
      addChronicleEntry(`Day ${state.day}: Triggered "${essEv.title}" while foraging essentials.`, state);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    const check = performStealthDiceCheck(state, 10, 'ESSENTIALS FORAGING D20');
    const delta = check.success
      ? { food: 2, water: 2, scrap: 1, meds: rInt(1, 100) <= 35 ? 1 : 0, stamina: -4, morale: 6 }
      : { food: 1, water: 1, stamina: -6, morale: 2 };

    applyDeltaToState(state, delta, true);
    const foundMat = (check.success && typeof rollBasecampUpgradeMaterial === 'function')
      ? rollBasecampUpgradeMaterial(state, 'EXPLORE')
      : null;
    if (foundMat) {
      delta[foundMat.id] = (delta[foundMat.id] || 0) + foundMat.qty;
    }
    if (typeof ensureRadioState === 'function') {
      const rState = ensureRadioState(state);
      if (rState.isBroken && (rState.radioParts || 0) < 2 && rInt(1, 100) <= 55) {
        rState.radioParts = (rState.radioParts || 0) + 1;
        showToast(`📻 Salvaged Radio Relay Part (${rState.radioParts}/2) during supply run!`, true);
      }
    }
    if (typeof incrementQuestProgress === 'function') {
      incrementQuestProgress(state, 'water', 1);
      incrementQuestProgress(state, 'diner', 1);
    }
    addChronicleEntry(`Day ${state.day}: Gathered survival essentials in ${zone.shortName}.`, state);
    state.phase = 'OUTCOME';
    const matNote = foundMat ? ` Salvaged ${foundMat.combinedLabel || `+${foundMat.qty} ${foundMat.name}`} for Basecamp upgrades.` : '';
    state.lastOutcome = {
      status: check.success ? 'SUCCESS' : 'PARTIAL',
      diceCheck: check,
      narrative: check.success
        ? `Methodical supply run in ${zone.name}: you purified clean water, packed sealed rations, and salvaged hardware.${matNote}`
        : `Tight patrol windows forced an early extraction from ${zone.name}, yielding basic food and clean water.`,
      delta
    };
    if (typeof renderUI === 'function') renderUI();
  }

  function triggerReinforceBaseCamp() {
    if (!state || state.isGameOver) return;
    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return showToast('Resolve active combat/defense first!', false);
    if (typeof isPlayerAtBasecamp === 'function' && !isPlayerAtBasecamp(state)) {
      if (typeof pitchFieldCamp === 'function') {
        pitchFieldCamp();
      }
      return;
    }
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Out of Action Points (AP) for today!', false);
    }
    spendDailyActionPoint(state, 1);
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    const mods = getEffectiveModifiers(state);
    const hasScrap = (state.inv.scrap || 0) >= 1;
    if (hasScrap) state.inv.scrap -= 1;

    if (typeof ensureBasecampState === 'function') {
      const bc = ensureBasecampState(state);
      bc.wallIntegrity = clamp(bc.wallIntegrity + 25, 0, bc.maxWallIntegrity);
    }

    const defGain = (hasScrap ? 20 : 12) + (mods.fortifyBonus || 0);
    const delta = {
      defense: defGain,
      threat: -8,
      morale: 8,
      stamina: -5
    };
    applyDeltaToState(state, delta, true);
    if (typeof incrementQuestProgress === 'function') {
      incrementQuestProgress(state, 'scrap', 1);
    }
    addChronicleEntry(`Day ${state.day}: Reinforced base camp perimeter (+${defGain} DEF, +25 Wall Integrity, -8% Threat).`, state);
    state.phase = 'OUTCOME';
    state.lastOutcome = {
      status: 'SUCCESS',
      narrative: hasScrap
        ? `Using alloy scrap, steel brackets, and sandbags, you reinforced your base camp perimeter (+${defGain} Defense, +25 Wall Integrity) and masked your shelter signature (-8% Threat).`
        : `Without spare scrap, you still cleared rubble choke-points and barred shutters (+${defGain} Defense, +25 Wall Integrity, -8% Threat).`,
      delta
    };
    if (typeof renderUI === 'function') renderUI();
  }

  function triggerQuestOrScenarioOp() {
    if (!state || state.isGameOver) return;
    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return showToast('Resolve active combat/defense first!', false);
    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Out of Action Points (AP) for today!', false);
    }
    spendDailyActionPoint(state, 1);
    if (typeof switchCenterView === 'function') switchCenterView('ops');

    if (typeof tryTriggerProgressionBossEncounter === 'function' && tryTriggerProgressionBossEncounter(state, 'QUEST')) {
      return;
    }

    const ev = selectNextEncounter(state, 'QUEST');
    applyEventSituationPressure(state, ev);
    state.currentEvent = ev;
    state.phase = 'EVENT';
    addChronicleEntry(`Day ${state.day}: Dispatched on field operation — ${ev.title}.`, state);
    if (typeof renderUI === 'function') renderUI();
  }

  function applyEventSituationPressure(s, ev) {
    if (!s || !ev) return;
    const cat = String(ev.category || '').toUpperCase();
    let deltaP = 4;
    if (cat.includes('RESPITE') || cat.includes('WILDERNESS')) {
      deltaP = -15;
    } else if (cat.includes('THREAT') || cat.includes('HOSTILE') || cat.includes('QUARANTINE') || cat.includes('BOSS') || cat.includes('EASTER EGG')) {
      deltaP = 14;
    } else if (cat.includes('MORAL') || cat.includes('HARDSHIP') || cat.includes('HAZARD') || cat.includes('SUBTERRANEAN')) {
      deltaP = 12;
    } else if (cat.includes('MILITARY') || cat.includes('COMBAT')) {
      deltaP = 12;
    }
    s.stats.pressure = clamp((s.stats.pressure || 0) + deltaP, 0, 100);
    invalidateModifierCache();
    checkMilestoneRetentionPerks(s);
    checkUnlockableMapZones(s);
    checkVitalsSpeechTriggers(s);
    checkEndgameConditions(s);
  }

  /* ==================== MULTI-FLOOR DUNGEON RAID (WITH KEYS & MINI-BOSSES) ==================== */
  function startDungeonRaid(dungeonId) {
    if (!state || state.isGameOver) return;
    const dng = (typeof window !== 'undefined' && window.DUNGEON_BY_ID && window.DUNGEON_BY_ID.get(dungeonId)) ||
      (typeof getDungeonForZone === 'function' ? getDungeonForZone(state.currentZone) : null);
    if (!dng) return;

    if (dng.zoneId && state.currentZone !== dng.zoneId) {
      const targetZone = getZoneById(dng.zoneId);
      return showToast(`🔒 You must travel to ${targetZone ? targetZone.shortName : dng.zoneId} to raid ${dng.name}!`, false);
    }

    if ((state.dailyActionsRemaining || 0) < 1) {
      return showToast('Requires 1 Action Point (AP) to breach a Sublevel Dungeon!', false);
    }
    spendDailyActionPoint(state, 1);

    const maxFloors = dng.maxFloors || 3;
    const floorPlan = typeof buildDungeonFloorPlan === 'function'
      ? buildDungeonFloorPlan(dng, maxFloors)
      : { 1: { lockedWings: [2], keyWing: 0, unlockedWings: [] } };

    state.dungeonState = {
      dungeonId: dng.id,
      name: dng.name,
      structureType: dng.structureType || 'SUBLEVEL FACILITY',
      floor: 1,
      maxFloors,
      hazard: dng.hazard || 'BIO-HAZARD',
      keys: 0,
      floorPlan,
      miniBossSpawnedFloors: [],
      clearedWings: [],
      logText: `${dng.desc}`
    };
    state.phase = 'DUNGEON';
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
  }

  function handleDungeonWingAction(wingIndex) {
    if (!state || !state.dungeonState) return;
    const dngState = state.dungeonState;
    const dng = (typeof window !== 'undefined' && window.DUNGEON_BY_ID && window.DUNGEON_BY_ID.get(dngState.dungeonId)) || getDungeonForZone(state.currentZone);
    const floor = dngState.floor || 1;
    const wingKey = `${floor}-${wingIndex}`;
    if (dngState.clearedWings.includes(wingKey)) {
      return showToast('This sublevel wing has already been cleared.', false);
    }

    const plan = (dngState.floorPlan && dngState.floorPlan[floor]) || { lockedWings: [], keyWing: 0, unlockedWings: [] };
    const isLocked = Array.isArray(plan.lockedWings) && plan.lockedWings.includes(wingIndex) && !(plan.unlockedWings || []).includes(wingIndex);

    if (isLocked) {
      if ((dngState.keys || 0) <= 0) {
        if (typeof createAccessPanelPuzzle === 'function' && typeof openPuzzleModal === 'function') {
          const puz = createAccessPanelPuzzle({
            zoneId: state.currentZone,
            sourceContext: 'DUNGEON',
            returnPhase: 'DUNGEON',
            title: `${dng.name} — Sublevel ${floor} Security Access Panel`,
            subtitle: 'No Security Keycard in hand. Enter the 4-digit sector PIN code or wire a diagnostic jumper splice!',
            rewardDelta: { scrap: 2, ammo: 4, morale: 8 },
            rewardGearChance: 40,
            onSuccessCallback: (st) => {
              plan.unlockedWings = plan.unlockedWings || [];
              plan.unlockedWings.push(wingIndex);
              if (st.dungeonState) {
                st.dungeonState.logText = `🔢 ACCESS PANEL UNLOCKED! Bypassed the Sublevel ${floor} Security Panel—select the wing again to breach!`;
              }
              if (typeof renderUI === 'function') renderUI();
            }
          });
          openPuzzleModal(puz);
          return;
        }
        if (typeof createCircuitBypassPuzzle === 'function' && typeof openPuzzleModal === 'function') {
          const puz = createCircuitBypassPuzzle({
            title: `${dng.name} — Sublevel ${floor} Mag-Lock Override`,
            subtitle: 'No Security Keycard in hand. Align all 4 power relays to 0° CLOSED to manually bypass the vault door!',
            rewardDelta: { scrap: 2, ammo: 4, morale: 8 },
            rewardGearChance: 40,
            onSuccessCallback: (st) => {
              plan.unlockedWings = plan.unlockedWings || [];
              plan.unlockedWings.push(wingIndex);
              if (st.dungeonState) {
                st.dungeonState.logText = `⚡ CIRCUIT OVERRIDDEN! Bypassed the Sublevel ${floor} Mag-Lock without a keycard—select the wing again to breach!`;
              }
              if (typeof renderUI === 'function') renderUI();
            }
          });
          openPuzzleModal(puz);
          return;
        }
        return showToast(`🔐 LOCKED ROOM! Search unlocked corridors on Sublevel ${floor} to find a Security Keycard first!`, false);
      }
      dngState.keys -= 1;
      plan.unlockedWings = plan.unlockedWings || [];
      plan.unlockedWings.push(wingIndex);
      showToast(`🔓 Unlocked Sublevel ${floor} Security Door (-1 Keycard)!`, true);
    }

    dngState.clearedWings.push(wingKey);
    if (typeof incrementQuestProgress === 'function') {
      incrementQuestProgress(state, 'dungeon', 1);
    }

    const spawnedFloors = Array.isArray(dngState.miniBossSpawnedFloors) ? dngState.miniBossSpawnedFloors : [];
    const canSpawnMiniBoss = floor >= 2 && !spawnedFloors.includes(floor);
    const miniBossOdds = floor >= (dngState.maxFloors || 3) ? 85 : 42;

    if (canSpawnMiniBoss && (wingIndex === 2 || rInt(1, 100) <= miniBossOdds)) {
      dngState.miniBossSpawnedFloors.push(floor);
      const miniBoss = typeof buildDungeonMiniBoss === 'function'
        ? buildDungeonMiniBoss(dng, floor)
        : { id: 'mboss_guard', name: 'Sublevel Vault Warden (Mini-Boss)', category: 'MINI-BOSS // APEX', isMiniBoss: true, hp: 96, maxHp: 96, dmg: 17, infRisk: 15, speedDC: 12, loot: { scrap: 5, ammo: 8, meds: 1, morale: 22 } };
      if (typeof startTacticalCombat === 'function') {
        startTacticalCombat(
          state,
          miniBoss,
          `☠️ DUNGEON MINI-BOSS ENCOUNTER! On Sublevel ${floor}, ${miniBoss.name} steps out of the shadows guarding the vault!`,
          true,
          false
        );
      }
      return;
    }

    const encChance = typeof getDungeonEncounterChance === 'function'
      ? getDungeonEncounterChance(dng, floor, wingIndex)
      : 50;

    if (wingIndex === 2 || rInt(1, 100) <= encChance) {
      const foe = typeof rollDungeonEnemy === 'function'
        ? rollDungeonEnemy(dng, floor)
        : { id: 'dng_guard', name: 'Sublevel Guardian', category: 'SPECIAL INFECTED', hp: 56, maxHp: 56, dmg: 14, infRisk: 15, speedDC: 12, loot: { scrap: 3, meds: 1, morale: 14 } };
      if (typeof startTacticalCombat === 'function') {
        startTacticalCombat(state, foe, `Sublevel ${floor} ambush! ${foe.name} blocks the vault corridor!`, true, true);
      }
      return;
    }

    let keyNote = '';
    if (plan.keyWing === wingIndex || (!isLocked && rInt(1, 100) <= 45)) {
      dngState.keys = (dngState.keys || 0) + 1;
      keyNote = ' • 🔑 Found +1 Sublevel Security Keycard!';
      showToast(`🔑 Recovered +1 Sublevel Security Keycard (${dngState.keys} held)!`, true);
    }

    const tiers = (dng.lootTiersByFloor && dng.lootTiersByFloor[floor]) || ['uncommon', 'rare'];
    if (typeof rollTieredGearFromCatalog === 'function' && Math.random() < (isLocked ? 0.85 : 0.55)) {
      const gear = rollTieredGearFromCatalog(tiers);
      if (gear) awardOrPromptGear(state, gear.id, `Recovered from ${dng.name} (Sublevel ${floor}):`);
    }
    const delta = { scrap: 2 + floor + (isLocked ? 2 : 0), meds: wingIndex === 1 ? 1 : 0, ammo: isLocked ? 8 : 4, morale: 8 };
    applyDeltaToState(state, delta, true);
    const foundMat = typeof rollBasecampUpgradeMaterial === 'function'
      ? rollBasecampUpgradeMaterial(state, 'DUNGEON')
      : null;
    const foundCarrier = typeof rollZoneAmmoCarrierLoot === 'function'
      ? rollZoneAmmoCarrierLoot(state, 'DUNGEON')
      : null;
    const extras = [];
    if (foundMat) extras.push(foundMat.combinedLabel || `+${foundMat.qty} ${foundMat.name}`);
    if (foundCarrier) extras.push(foundCarrier.label);
    const matNote = extras.length > 0 ? ` (${extras.join(' • ')})` : '';
    dngState.logText = `Cleared Wing ${wingIndex + 1} on Sublevel ${floor} — secured salvage and supplies${matNote}${keyNote}.`;
    if (typeof renderUI === 'function') renderUI();
  }

  function descendDungeonFloor() {
    if (!state || !state.dungeonState) return;
    const dngState = state.dungeonState;
    if (dngState.floor >= dngState.maxFloors) {
      return showToast('Already at the deepest sublevel!', false);
    }
    dngState.floor += 1;
    dngState.logText = `Descended to Sublevel ${dngState.floor} / ${dngState.maxFloors}. Threat, locked security rooms, and loot quality increased.`;
    if (typeof renderUI === 'function') renderUI();
  }

  function extractDungeonRaid() {
    if (!state || !state.dungeonState) return;
    const dngName = state.dungeonState.name;
    const floorReached = state.dungeonState.floor;
    state.dungeonState = null;
    state.phase = 'OUTCOME';
    state.lastOutcome = {
      status: 'SUCCESS',
      narrative: `Extracted cleanly from ${dngName} after reaching Sublevel ${floorReached}.`,
      delta: { morale: 10, threat: -4 }
    };
    applyDeltaToState(state, { morale: 10, threat: -4 }, false);
    if (typeof renderUI === 'function') renderUI();
  }

  /* ==================== CLANDESTINE ARMS BROKER ==================== */
  function openArmsBroker(s = state) {
    if (!s) return;
    s.phase = 'MERCHANT';
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
  }

  function buyMerchantOffer(offerId) {
    if (!state) return;
    if (offerId === 'ammo_box') {
      if (state.inv.scrap < 2) return showToast('Requires 2 Scrap!', false);
      state.inv.scrap -= 2;
      if (typeof addAmmoRounds === 'function') addAmmoRounds(state, 12);
      showToast('Purchased +12 Rounds from Silas (-2 Scrap).', true);
    } else if (offerId === 'med_pack') {
      if (state.inv.scrap < 2) return showToast('Requires 2 Scrap!', false);
      state.inv.scrap -= 2;
      state.inv.meds = clamp((state.inv.meds || 0) + 1, 0, state.inv.medsCap || 5);
      showToast('Purchased +1 Trauma Medkit (-2 Scrap).', true);
    } else if (offerId === 'weapon_mod') {
      if (state.inv.scrap < 3) return showToast('Requires 3 Scrap!', false);
      state.inv.scrap -= 3;
      const mod = typeof rollCacheWeaponAccessory === 'function' ? rollCacheWeaponAccessory(100) : null;
      if (mod) awardOrPromptGear(state, mod.id, 'Purchased Weapon Accessory from Silas:');
    }
    if (typeof renderUI === 'function') renderUI();
  }

  /* ==================== ENCOUNTER RESOLUTION & DAY/NIGHT PROGRESSION ==================== */
  function resolveEventChoice(choiceIndex) {
    if (!state || !state.currentEvent) return;
    const choices = state.currentEvent.choices || [];
    const ch = choices[choiceIndex];
    if (!ch) return;
    if (typeof ch.req === 'function' && !ch.req(state)) {
      return showToast(ch.reqText || 'Requirements not met.', false);
    }

    if (state.currentEvent.id && state.currentEvent.id.startsWith('ee_') && typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble('EASTER_EGG_SCENARIO', state);
    }

    const res = ch.resolve(state);
    if (!res) return;

    if (res.diceCheck) {
      showD20RollOverlay(res.diceCheck);
    }
    if (res.delta) {
      applyDeltaToState(state, res.delta, true);
    }
    const relief = res.status === 'SUCCESS' ? -12 : -5;
    state.stats.pressure = clamp((state.stats.pressure || 0) + relief, 0, 100);
    invalidateModifierCache();
    addChronicleEntry(`Day ${state.day}: ${state.currentEvent.title} — ${res.status}`, state);
    state.phase = 'OUTCOME';
    state.lastOutcome = res;
    if (typeof renderUI === 'function') renderUI();
  }

  function continueSameDayEncounter() {
    if (!state || state.isGameOver) return;
    if ((state.dailyActionsRemaining || 0) < 1) {
      return advanceToNextDay();
    }
    openDailyBriefingHub();
    if (typeof cycleRandomDistressSignal === 'function') {
      cycleRandomDistressSignal(14);
    }
  }

  function advanceToNextDay(forcedTempC = null) {
    if (!state || state.isGameOver) return;
    if (state.day >= 100) {
      triggerDay100ExtractionSituation(state);
      return;
    }

    if (typeof processOvernightBasecampAndInvasion === 'function') {
      const triggeredInvasion = processOvernightBasecampAndInvasion(state);
      if (triggeredInvasion) {
        if (typeof switchCenterView === 'function') switchCenterView('ops');
        return;
      }
    }

    state.day += 1;
    state.dailyActionsRemaining = MAX_DAILY_AP;
    state.weather = getWeatherForTemp(forcedTempC);

    if (typeof processDailySupplyDrops === 'function') {
      processDailySupplyDrops(state);
    }
    if (typeof processDailyRadioCondition === 'function') {
      processDailyRadioCondition(state);
    }
    if (typeof processDailyQuestBoardCooldowns === 'function') {
      processDailyQuestBoardCooldowns(state);
    }
    if (typeof cycleRandomDistressSignal === 'function') {
      cycleRandomDistressSignal(22);
    }
    processDailyExplorationConsequences(state);

    if ((state.inv.food || 0) > 0) {
      state.inv.food -= 1;
      state.stats.hunger = clamp((state.stats.hunger ?? 85) + 12, 0, 100);
    } else {
      state.stats.hunger = clamp((state.stats.hunger ?? 85) - 22, 0, 100);
      if (state.stats.hunger <= 15) state.stats.health = Math.max(0, state.stats.health - 8);
    }

    if (typeof processFieldFoodSpoilage === 'function') {
      processFieldFoodSpoilage(state);
    }

    if ((state.inv.water || 0) > 0) {
      state.inv.water -= 1;
      state.stats.hydration = clamp((state.stats.hydration ?? 85) + 14, 0, 100);
    } else {
      state.stats.hydration = clamp((state.stats.hydration ?? 85) - 25, 0, 100);
      if (state.stats.hydration <= 15) state.stats.health = Math.max(0, state.stats.health - 10);
    }

    state.stats.hunger = clamp((state.stats.hunger ?? 85) + (state.weather.satDelta || 0), 0, 100);
    state.stats.hydration = clamp((state.stats.hydration ?? 85) + (state.weather.hydDelta || 0), 0, 100);
    state.stats.morale = clamp(state.stats.morale + (state.weather.morDelta || 0), 0, 100);
    state.stats.stamina = clamp(state.stats.stamina + 25, 0, 100);
    state.stats.pressure = clamp((state.stats.pressure || 0) - 25, 0, 100);
    if ((state.stats.fatigue || 0) >= 85) {
      state.stats.health = Math.max(0, state.stats.health - 5);
    }
    state.stats.fatigue = clamp((state.stats.fatigue || 0) - 40, 0, 100);

    if (state.flags && state.flags.bleeding) {
      state.stats.health = Math.max(0, state.stats.health - 6);
    }
    if (state.stats.infection > 0 || (state.flags && state.flags.bitten)) {
      const baseDailyInf = 3;
      const dailyInfGain = (state.flags && state.flags.bitten) ? baseDailyInf * 2 : baseDailyInf;
      state.stats.infection = clamp(state.stats.infection + dailyInfGain, 0, 100);
      if (state.flags && state.flags.bitten && typeof showToast === 'function') {
        showToast(`🦷 BITE WOUND: Infection surged +${dailyInfGain}% overnight (2X Rate)! Administer an Antiviral Vaccine!`, false);
      }
    }

    const nightIllness = getPathogenIllnessState(state);
    if (nightIllness.stage > 0) {
      if (nightIllness.nightHpDrain > 0) {
        state.stats.health = Math.max(0, state.stats.health - nightIllness.nightHpDrain);
      }
      if (nightIllness.nightHydDrain > 0) {
        state.stats.hydration = clamp((state.stats.hydration ?? 85) - nightIllness.nightHydDrain, 0, 100);
      }
      if (nightIllness.nightTraumaGain > 0) {
        state.stats.trauma = clamp((state.stats.trauma || 0) + nightIllness.nightTraumaGain, 0, 100);
      }
      showToast(`${nightIllness.icon} ${nightIllness.label}: Overnight fever & symptoms sapped vitals!`, false);
    }

    if (typeof getRecurringArcModifiers === 'function') {
      const arcMods = getRecurringArcModifiers(state);
      if (arcMods.dailyScrap) state.inv.scrap = Math.max(0, state.inv.scrap + arcMods.dailyScrap);
      if (arcMods.dailyDefense) state.inv.defense = Math.max(0, state.inv.defense + arcMods.dailyDefense);
      if (arcMods.dailyMorale) state.stats.morale = clamp(state.stats.morale + arcMods.dailyMorale, 0, 100);
      if (arcMods.dailyTrauma) state.stats.trauma = clamp((state.stats.trauma || 0) + arcMods.dailyTrauma, 0, 100);
      if (arcMods.dailyInfection) state.stats.infection = clamp((state.stats.infection + arcMods.dailyInfection), 0, 100);
    }

    if (typeof triggerRosterSpeechBubble === 'function' && state.weather.speech) {
      triggerRosterSpeechBubble(state.weather.speech, state);
    }

    invalidateModifierCache();
    checkMilestoneRetentionPerks(state);
    checkUnlockableMapZones(state);
    const nwSummary = typeof getBasecampNightlySummary === 'function' ? getBasecampNightlySummary(state) : null;
    const nwParts = [];
    if (nwSummary) {
      if (nwSummary.food > 0) nwParts.push(`+${nwSummary.food} Food`);
      if (nwSummary.water > 0) nwParts.push(`+${nwSummary.water} H2O`);
      if (nwSummary.ammo > 0) nwParts.push(`+${nwSummary.ammo} Ammo`);
      if (nwSummary.scrap > 0) nwParts.push(`+${nwSummary.scrap} Scrap`);
      if (nwSummary.infPurge > 0) nwParts.push(`-${nwSummary.infPurge}% INF`);
      if (nwSummary.threatReduce > 0) nwParts.push(`-${nwSummary.threatReduce}% Threat`);
    }
    state.lastNightWatchReport = nwParts.length > 0
      ? `Basecamp auto-stored ${nwParts.join(', ')} • Daily upkeep resolved.`
      : 'Survived night watch • Daily ration & water upkeep resolved.';
    checkEndgameConditions(state);
    if (state.isGameOver) return;

    state.roamState = null;
    state.dungeonState = null;
    state.combatState = null;
    state.phase = 'BRIEFING';
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    addChronicleEntry(`Day ${state.day} (Dawn): ${state.weather.label} (${state.weather.tempC}°C) — 5 AP available.`, state);
    if (typeof autoSaveCurrentRun === 'function') autoSaveCurrentRun(true);
    if (typeof renderUI === 'function') renderUI();
  }

  function travelToMapZone(zoneId, travelMode = 'RAPID') {
    if (!state || state.isGameOver) return;
    const zone = getZoneById(zoneId);
    if (!zone || zone.id === state.currentZone) return;

    if (typeof getZoneUnlockStatus === 'function') {
      const lockStatus = getZoneUnlockStatus(zone, state);
      if (!lockStatus.unlocked) {
        return showToast(`🔒 ${zone.name} is locked! (${lockStatus.statusText})`, false);
      }
    }

    const route = typeof findShortestZonePath === 'function'
      ? findShortestZonePath(state.currentZone, zone.id, state)
      : { hops: 1, apCost: 1, intermediateZones: [], distanceKm: 2.5 };
    const apRequired = Math.max(1, route.apCost || 1);

    if ((state.dailyActionsRemaining || 0) < apRequired) {
      const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(state) : null;
      const isHeadingHome = bc && zone.id === bc.homeZoneId;
      if (isHeadingHome && typeof triggerRosterSpeechBubble === 'function') {
        triggerRosterSpeechBubble('STRANDED_NO_AP', state);
      }
      return showToast(
        isHeadingHome
          ? `Requires ${apRequired} AP to reach Basecamp! Pitch a Field Camp (⛺) in BASE to replenish AP.`
          : `Requires ${apRequired} Action Point(s) (${route.hops} map hop${route.hops > 1 ? 's' : ''}) to reach ${zone.shortName}!`,
        false
      );
    }

    const mode = travelMode === 'COVERT' ? 'COVERT' : 'RAPID';
    if (mode === 'COVERT') {
      if ((state.stats.stamina || 0) < 4) {
        return showToast('Requires at least 4 Stamina for Covert Alley Bypass!', false);
      }
      state.stats.stamina = Math.max(0, state.stats.stamina - 4);
    }

    const ambushRisk = computeRouteAmbushRisk(state, route, mode);
    const worldBefore = getMapWorldState(state);

    const completeZoneArrival = () => {
      spendDailyActionPoint(state, apRequired);
      state.currentZone = zone.id;
      if (typeof window.__selectMapZone === 'function') window.__selectMapZone(zone.id);
      if (!state.visitedZones.includes(zone.id)) {
        state.visitedZones.push(zone.id);
      }
      checkMilestoneRetentionPerks(state);
      checkUnlockableMapZones(state);

      const viaLabel = route.intermediateZones && route.intermediateZones.length > 0
        ? ` via ${route.intermediateZones.map((z) => z.shortName).join(' → ')}`
        : '';
      const modeTag = mode === 'COVERT' ? ' [COVERT BYPASS]' : '';
      addChronicleEntry(`Day ${state.day}: Traveled${modeTag} to ${zone.name}${viaLabel} (-${apRequired} AP).`, state);

      const destIntel = worldBefore.zoneIntel[zone.id];
      if (destIntel && destIntel.alliesHere && destIntel.alliesHere.length > 0) {
        const ally = destIntel.alliesHere[0];
        state.stats.morale = clamp((state.stats.morale || 50) + 5, 0, 100);
        showToast(`🤝 ${ally.name} welcomed you to ${zone.shortName} (+5 Morale, Safe Corridor)!`, true);
      }

      if (rInt(1, 100) <= ambushRisk && typeof startTacticalCombat === 'function') {
        const locs = zone.sweepLocations || [];
        const roadFoe = (locs[rInt(0, Math.max(0, locs.length - 1))] || {}).enemy || {
          id: 'transit_road_ambusher',
          name: `${zone.shortName} Corridor Ambusher`,
          category: 'HOSTILE SURVIVORS',
          tier: 'TRANSIT AMBUSH',
          hp: 48,
          maxHp: 48,
          dmg: 13,
          infRisk: 10,
          speedDC: 11,
          loot: { ammo: 5, scrap: 2, morale: 12 }
        };
        showToast(`🚨 TRANSIT AMBUSH (${ambushRisk}% Risk)${viaLabel}!`, false);
        startTacticalCombat(
          state,
          { ...roadFoe },
          `🚨 TRANSIT AMBUSH (${ambushRisk}% Risk)! While marching to ${zone.name}${viaLabel}, ${roadFoe.name} blocks the avenue!`,
          false,
          true
        );
        return;
      }

      if (typeof isPlayerAtBasecamp === 'function' && isPlayerAtBasecamp(state) && typeof triggerRosterSpeechBubble === 'function') {
        triggerRosterSpeechBubble('RETURN_TO_BASECAMP', state);
      }
      showToast(`Relocated${modeTag} to ${zone.name}${viaLabel} (-${apRequired} AP).`, true);
      if (typeof renderUI === 'function') renderUI();
    };

    if (typeof startAnimatedUpgradeTask === 'function') {
      const transitLabel = mode === 'COVERT'
        ? `SNEAKING → ${zone.shortName}`
        : `MARCHING → ${zone.shortName}`;
      const durationMs = clamp(560 + (route.hops || 1) * 160, 620, 1050);
      startAnimatedUpgradeTask('zone-transit', transitLabel, durationMs, completeZoneArrival);
      return;
    }

    completeZoneArrival();
  }

  /* ==================== SETUP SCREEN, ACCORDION DOSSIER & EVENT DELEGATION ==================== */
  let selectedSetupArch = 'medic';
  let setupStepMode = 'GATE';

  function setSetupStepMode(mode) {
    setupStepMode = mode === 'ROSTER' ? 'ROSTER' : 'GATE';
    if (typeof document === 'undefined') return;
    const isRoster = setupStepMode === 'ROSTER';

    const gateEl = document.getElementById('setup-start-gate');
    const bodyGrid = document.getElementById('setup-body-grid');
    const backBtn = document.getElementById('btn-back-to-start-gate');
    const randAllBtn = document.getElementById('btn-randomize-operative');
    const stageLabel = document.getElementById('setup-stage-label');
    const mobDeployBar = document.getElementById('setup-mobile-deploy-bar');

    if (gateEl) gateEl.classList.toggle('hidden', isRoster);
    if (bodyGrid) {
      bodyGrid.classList.toggle('hidden', !isRoster);
      bodyGrid.classList.toggle('grid', isRoster);
    }
    if (backBtn) backBtn.classList.toggle('hidden', !isRoster);
    if (randAllBtn) {
      randAllBtn.classList.toggle('hidden', !isRoster);
      randAllBtn.classList.toggle('inline-flex', isRoster);
    }
    if (stageLabel) {
      stageLabel.textContent = isRoster
        ? 'SECTOR 9 // SURVIVOR ROSTER & STARTING LOCATION'
        : 'SECTOR 9 // EXPEDITION START GATE';
    }
    if (mobDeployBar) {
      mobDeployBar.classList.toggle('hidden', !isRoster);
    }

    if (isRoster) {
      renderSetupStartLocationCards(getSelectedSetupStartZone());
      renderSetupMiniMapSvg(getSelectedSetupStartZone());
      refreshSetupLoadoutAndCta();
    }
  }

  function getSelectedSetupStartZone() {
    if (typeof document === 'undefined') return 'st_mercy_clinic';
    const zoneSel = document.getElementById('select-start-location');
    return (zoneSel && zoneSel.value) || 'st_mercy_clinic';
  }

  function renderSetupMiniMapSvg(activeZoneId) {
    if (typeof document === 'undefined') return;
    const svg = document.getElementById('setup-mini-map-svg');
    if (!svg) return;
    const zones = getZones().filter((z) => !z.isHiddenUntilDay);
    if (zones.length === 0) return;

    const selZ = getZoneById(activeZoneId);
    const neighborSet = new Set((selZ && selZ.neighbors) || []);
    const drawn = new Set();
    const lines = [];

    zones.forEach((z) => {
      (z.neighbors || []).forEach((nId) => {
        const key = [z.id, nId].sort().join('--');
        if (drawn.has(key)) return;
        drawn.add(key);
        const nz = getZoneById(nId);
        if (!nz || nz.isHiddenUntilDay) return;
        const isAdjRoute = (z.id === activeZoneId && neighborSet.has(nz.id)) || (nz.id === activeZoneId && neighborSet.has(z.id));
        lines.push(`<line x1="${z.x}" y1="${z.y}" x2="${nz.x}" y2="${nz.y}" stroke="${isAdjRoute ? '#4ade80' : '#383d47'}" stroke-width="${isAdjRoute ? '2.2' : '1.1'}" />`);
      });
    });

    const nodes = zones.map((z) => {
      const isSelected = z.id === activeZoneId;
      const isNeighbor = neighborSet.has(z.id);
      if (isSelected) {
        return `<circle cx="${z.x}" cy="${z.y}" r="5.5" fill="#4ade80" stroke="#ffffff" stroke-width="1.5" />`;
      }
      if (isNeighbor) {
        return `<circle cx="${z.x}" cy="${z.y}" r="3.6" fill="#38bdf8" stroke="#121316" stroke-width="1" />`;
      }
      return `<circle cx="${z.x}" cy="${z.y}" r="2.6" fill="#6b7280" />`;
    });

    svg.innerHTML = lines.join('') + nodes.join('');

    const miniLabel = document.getElementById('setup-mini-map-label');
    if (miniLabel && selZ) {
      miniLabel.textContent = `${selZ.shortName} (${neighborSet.size} ROUTES)`;
    }
  }

  function renderSetupStartLocationCards(activeZoneId) {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('start-location-cards');
    if (!container) return;

    const startIds = ['st_mercy_clinic', 'rooftop_skyline', 'pier4_checkpoint', 'iron_fab_bay', 'subway_concourse'];
    container.innerHTML = startIds.map((zId) => {
      const z = getZoneById(zId);
      const isSelected = z.id === activeZoneId;
      const bonusParts = [];
      if (z.startBonus) {
        Object.entries(z.startBonus).forEach(([k, v]) => {
          if (typeof v === 'number' && v !== 0) {
            const labelMap = { meds: 'Meds', health: 'HP', food: 'Food', threat: 'Threat', ammo: 'Ammo', defense: 'DEF', scrap: 'Scrap' };
            bonusParts.push(`${v > 0 ? '+' : ''}${v} ${labelMap[k] || k.toUpperCase()}`);
          }
        });
      }
      const routeCount = Array.isArray(z.neighbors) ? z.neighbors.length : 2;
      return `
        <button type="button" data-setup-zone="${escapeHtml(z.id)}" aria-pressed="${isSelected ? 'true' : 'false'}"
          class="w-full min-h-[40px] px-2.5 py-1.5 text-left border transition flex items-center justify-between gap-2 ${
            isSelected
              ? 'bg-[#262a33] border-[#4ade80] text-white'
              : 'bg-[#121316] border-[#2e323b] text-[#cbd2d9] hover:border-[#6b7280]'
          }">
          <div class="min-w-0 flex items-center gap-2">
            <span class="px-1.5 py-0.5 bg-[#181a1f] border border-[#383d47] font-mono text-[9px] text-white shrink-0">${escapeHtml(z.icon)}</span>
            <span class="font-pixel text-[11px] font-bold truncate">${escapeHtml(z.name)}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0 font-mono text-[9px]">
            <span class="text-[#4ade80]">${escapeHtml(bonusParts.join(', '))}</span>
            <span class="text-[#9ca3af] hidden sm:inline">• ${routeCount}R</span>
          </div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('[data-setup-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectSetupStartLocation(btn.getAttribute('data-setup-zone'));
      });
    });
  }

  function refreshSetupLoadoutAndCta() {
    if (typeof document === 'undefined') return;
    const archetypes = window.ARCHETYPES || {};
    const arch = archetypes[selectedSetupArch] || archetypes.medic;
    const zoneId = getSelectedSetupStartZone();
    const zone = getZoneById(zoneId);
    const bonus = (zone && zone.startBonus) || {};

    if (!arch) return;

    ['medic', 'scavenger', 'veteran', 'engineer'].forEach((id) => {
      const slot = document.querySelector(`[data-arch-inline-dossier="${id}"]`);
      if (!slot) return;
      const isMatch = id === selectedSetupArch;
      slot.classList.toggle('hidden', !isMatch);
      if (isMatch) {
        const wpn = getGearById(arch.startWeaponId);
        const arm = getGearById(arch.startArmorId);
        const gearSummary = `${wpn ? wpn.name : 'Standard Sidearm'} & ${arm ? arm.name : 'Tactical Vest'}`;
        const foodTotal = (arch.startInv.food ?? 4) + (bonus.food || 0);
        const medsTotal = Math.min(arch.medsCap || 5, (arch.startInv.meds ?? 3) + (bonus.meds || 0));
        const ammoTotal = (arch.startInv.ammo ?? 12) + (bonus.ammo || 0);
        const scrapTotal = (arch.startInv.scrap ?? 3) + (bonus.scrap || 0);
        const hpTotal = (arch.startStats.health ?? 100) + (bonus.health || 0);
        const defTotal = (arch.startInv.defense ?? 20) + (bonus.defense || 0);
        const carrierDesc = arch.id === 'veteran'
          ? '2 Rifle Mags (32 rds)'
          : arch.id === 'scavenger'
            ? `${ammoTotal} rds + 1 Quiver (12 Arrows)`
            : `${ammoTotal} rds (2 Pistol Clips)`;

        slot.innerHTML = `
          <div class="font-sans text-xs text-[#e4e7ec] leading-relaxed">${escapeHtml(arch.backstory)}</div>
          <div class="font-mono text-[10px] text-[#4ade80] leading-snug">${escapeHtml(arch.progressionRule)}</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 font-mono text-[10px]">
            <div class="bg-[#121316] border border-[#2e323b] px-2 py-1 text-white">🥫 FOOD: <strong>${foodTotal}</strong></div>
            <div class="bg-[#121316] border border-[#2e323b] px-2 py-1 text-white">💊 MEDS: <strong>${medsTotal}/${arch.medsCap}</strong></div>
            <div class="bg-[#121316] border border-[#2e323b] px-2 py-1 text-white">🔫 AMMO: <strong>${ammoTotal}</strong></div>
            <div class="bg-[#121316] border border-[#2e323b] px-2 py-1 text-white">🔩 SCRP: <strong>${scrapTotal}</strong></div>
          </div>
          <div class="bg-[#121316] border border-[#2e323b] px-2.5 py-1.5 font-mono text-[10px] text-[#cbd2d9] space-y-0.5">
            <div><span class="text-[#9ca3af]">GEAR:</span> <span class="text-white font-semibold">${escapeHtml(gearSummary)}</span></div>
            <div><span class="text-[#9ca3af]">VITALS &amp; POUCH:</span> <span class="text-white">HP ${hpTotal} • SAT ${arch.startStats.stamina} • DEF ${defTotal} • ${escapeHtml(carrierDesc)}</span></div>
          </div>
        `;
      }
    });

    const zoneHintEl = document.getElementById('setup-zone-hint');
    if (zoneHintEl && zone) {
      zoneHintEl.textContent = zone.hintText || `Deploys onto the Sector 9 Map at ${zone.name} & anchors your Home Basecamp here.`;
    }

    const nameInp = document.getElementById('input-survivor-name');
    const callsign = ((nameInp && nameInp.value) || 'Mercer').trim().toUpperCase() || 'MERCER';
    const mobCta = document.getElementById('btn-mobile-start-run');
    if (mobCta && zone) {
      mobCta.textContent = `▶ DEPLOY ${callsign} • ${arch.name.toUpperCase()} (${zone.shortName})`;
    }
  }

  function selectSetupStartLocation(zoneId) {
    if (typeof document === 'undefined') return;
    const zoneSel = document.getElementById('select-start-location');
    if (zoneSel) zoneSel.value = zoneId;
    renderSetupStartLocationCards(zoneId);
    renderSetupMiniMapSvg(zoneId);
    refreshSetupLoadoutAndCta();
  }

  function selectSetupArchetype(archId) {
    selectedSetupArch = archId;
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.arch-card-btn').forEach((btn) => {
      const isMatch = btn.getAttribute('data-arch') === archId;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.classList.toggle('bg-[#262a33]', isMatch);
      btn.classList.toggle('border-[#e4e7ec]', isMatch);
      btn.classList.toggle('bg-[#1f2229]', !isMatch);
      btn.classList.toggle('border-[#2e323b]', !isMatch);
    });
    refreshSetupLoadoutAndCta();
  }

  function initImageFallbacks() {
    if (typeof document === 'undefined') return;
    const emblem = document.getElementById('header-emblem-img');
    if (emblem) {
      emblem.addEventListener('error', () => {
        emblem.src = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23121316'/%3E%3Cpolygon points='50,10 85,30 85,70 50,90 15,70 15,30' fill='none' stroke='%23ef4444' stroke-width='6'/%3E%3Ccircle cx='50' cy='50' r='14' fill='%23f59e0b'/%3E%3C/svg%3E";
      }, { once: true });
    }
    const mapImg = document.getElementById('sector9-map-img');
    if (mapImg) {
      mapImg.addEventListener('error', () => {
        mapImg.src = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23121316'/%3E%3Cg stroke='%23262a33' stroke-width='1'%3E%3Cpath d='M0 60H400M0 120H400M0 180H400M0 240H400M80 0V300M160 0V300M240 0V300M320 0V300'/%3E%3C/g%3E%3Cpath d='M20 250 Q140 190 220 150 T380 55' fill='none' stroke='%232e323b' stroke-width='18'/%3E%3Cpath d='M40 75 L355 225 M120 35 L290 265' stroke='%234b5563' stroke-width='4' stroke-dasharray='8 6'/%3E%3Ctext x='200' y='18' text-anchor='middle' fill='%23e4e7ec' font-family='Play,Inter,sans-serif' font-size='11' font-weight='bold'%3ESECTOR 9 // TACTICAL GRID%3C/text%3E%3C/svg%3E";
      }, { once: true });
    }
    document.querySelectorAll('img[data-arch-thumb]').forEach((imgEl) => {
      const archId = imgEl.getAttribute('data-arch-thumb');
      imgEl.addEventListener('error', () => {
        const archetypes = window.ARCHETYPES || {};
        if (archetypes[archId] && archetypes[archId].fallbackThumbUrl) {
          imgEl.src = archetypes[archId].fallbackThumbUrl;
        }
      }, { once: true });
    });
  }

  function initDelegatedDynamicActions() {
    if (typeof document === 'undefined' || document.__drDelegatedBound) return;
    document.__drDelegatedBound = true;

    document.addEventListener('click', (e) => {
      const target = e.target && e.target.closest('[data-action]');
      if (!target) return;
      const action = target.getAttribute('data-action');
      if (!action) return;

      if (action === 'map-filter') {
        if (typeof window.__setMapLayerFilter === 'function') window.__setMapLayerFilter(target.getAttribute('data-filter'));
      } else if (action === 'select-zone') {
        if (typeof window.__selectMapZone === 'function') window.__selectMapZone(target.getAttribute('data-zone-id'));
      } else if (action === 'deploy-drop') {
        if (typeof deployToSupplyDrop === 'function') deployToSupplyDrop();
      } else if (action === 'travel-zone') {
        travelToMapZone(target.getAttribute('data-zone-id'), target.getAttribute('data-travel-mode') || 'RAPID');
      } else if (action === 'drone-scan-zone') {
        droneScanMapZone(target.getAttribute('data-zone-id'));
      } else if (action === 'hunt-map-boss') {
        huntMapBoss();
      } else if (action === 'return-to-basecamp') {
        if (state && typeof ensureBasecampState === 'function') {
          const bc = ensureBasecampState(state);
          travelToMapZone(bc.homeZoneId || 'st_mercy_clinic', 'RAPID');
        }
      } else if (action === 'goto-basecamp') {
        if (typeof switchCenterView === 'function') switchCenterView('basecamp');
      } else if (action === 'pitch-field-camp') {
        if (typeof pitchFieldCamp === 'function') pitchFieldCamp();
      } else if (action === 'roam-loc') {
        handleRoamChoice(target.getAttribute('data-loc-id'));
      } else if (action === 'roam-room-act') {
        handleRoamRoomAction(target.getAttribute('data-room-act'));
      } else if (action === 'raid-dungeon') {
        startDungeonRaid(target.getAttribute('data-dungeon-id'));
      } else if (action === 'dungeon-wing') {
        handleDungeonWingAction(Number(target.getAttribute('data-idx')));
      } else if (action === 'select-rifle-mag') {
        if (state && typeof ensureAmmoPouchState === 'function') {
          const idx = Number(target.getAttribute('data-idx')) || 0;
          if (typeof startAnimatedUpgradeTask === 'function') {
            startAnimatedUpgradeTask('ammo-reload', 'SWAPPING MAG...', 400, () => {
              const p = ensureAmmoPouchState(state);
              p.activeRifleMagIdx = clamp(idx, 0, p.rifleMags.length - 1);
              if (typeof renderUI === 'function') renderUI();
            });
          } else {
            const p = ensureAmmoPouchState(state);
            p.activeRifleMagIdx = clamp(idx, 0, p.rifleMags.length - 1);
            if (typeof renderUI === 'function') renderUI();
          }
        }
      } else if (action === 'select-pistol-clip') {
        if (state && typeof ensureAmmoPouchState === 'function') {
          const idx = Number(target.getAttribute('data-idx')) || 0;
          if (typeof startAnimatedUpgradeTask === 'function') {
            startAnimatedUpgradeTask('ammo-reload', 'SWAPPING CLIP...', 400, () => {
              const p = ensureAmmoPouchState(state);
              p.activePistolClipIdx = clamp(idx, 0, p.pistolClips.length - 1);
              if (typeof renderUI === 'function') renderUI();
            });
          } else {
            const p = ensureAmmoPouchState(state);
            p.activePistolClipIdx = clamp(idx, 0, p.pistolClips.length - 1);
            if (typeof renderUI === 'function') renderUI();
          }
        }
      } else if (action === 'select-mag') {
        if (state && typeof ensureAmmoPouchState === 'function' && typeof getActiveWeaponAmmoSummary === 'function') {
          const idx = Number(target.getAttribute('data-idx')) || 0;
          if (typeof startAnimatedUpgradeTask === 'function') {
            startAnimatedUpgradeTask('ammo-reload', 'SWAPPING MAG...', 400, () => {
              const p = ensureAmmoPouchState(state);
              const sum = getActiveWeaponAmmoSummary(state);
              if (sum.category === 'rifle') p.activeRifleMagIdx = clamp(idx, 0, p.rifleMags.length - 1);
              else p.activePistolClipIdx = clamp(idx, 0, p.pistolClips.length - 1);
              if (typeof renderUI === 'function') renderUI();
            });
          } else {
            const p = ensureAmmoPouchState(state);
            const sum = getActiveWeaponAmmoSummary(state);
            if (sum.category === 'rifle') p.activeRifleMagIdx = clamp(idx, 0, p.rifleMags.length - 1);
            else p.activePistolClipIdx = clamp(idx, 0, p.pistolClips.length - 1);
            if (typeof renderUI === 'function') renderUI();
          }
        }
      } else if (action === 'refill-ammo-pouch') {
        if (typeof startAnimatedUpgradeTask === 'function') {
          startAnimatedUpgradeTask('ammo-reload', 'LOADING ROUNDS...', 500, () => {
            if (typeof refillActiveCarriersFromLoose === 'function') refillActiveCarriersFromLoose(state);
            if (typeof renderUI === 'function') renderUI();
          });
        } else if (typeof refillActiveCarriersFromLoose === 'function') {
          refillActiveCarriersFromLoose(state);
        }
      } else if (action === 'equip-pack') {
        equipBackpackItem(Number(target.getAttribute('data-idx')));
      } else if (action === 'salvage-pack') {
        salvageBackpackItem(Number(target.getAttribute('data-idx')));
      } else if (action === 'swap-pack') {
        const idx = Number(target.getAttribute('data-idx'));
        const newGearId = target.getAttribute('data-gear-id');
        if (state && state.backpack && newGearId) {
          state.backpack[idx] = { id: newGearId, durability: 100 };
          const modal = document.getElementById('modal-loot-choice');
          if (modal) modal.classList.add('hidden');
          showToast('Swapped item into Tactical Pack.', true);
          if (typeof renderUI === 'function') renderUI();
        }
      } else if (action === 'storage-xfer') {
        if (typeof transferBasecampStorage === 'function') {
          const qtyAttr = target.getAttribute('data-qty');
          const customQty = qtyAttr != null ? Number(qtyAttr) : null;
          transferBasecampStorage(target.getAttribute('data-res-key'), target.getAttribute('data-dir'), customQty);
        }
      } else if (action === 'storage-xfer-custom') {
        if (typeof transferBasecampStorage === 'function') {
          const resKey = target.getAttribute('data-res-key');
          const dir = target.getAttribute('data-dir');
          const inp = document.getElementById(`storage-qty-${resKey}`);
          const qtyVal = inp ? Number(inp.value) : 1;
          transferBasecampStorage(resKey, dir, qtyVal);
        }
      } else if (action === 'upgrade-main-basecamp') {
        if (typeof upgradeMainBasecamp === 'function') upgradeMainBasecamp();
      } else if (action === 'upgrade-expansion') {
        if (typeof upgradeBasecampExpansion === 'function') {
          upgradeBasecampExpansion(target.getAttribute('data-expansion-id'));
        }
      } else if (action === 'upgrade-base') {
        if (typeof upgradeBasecampFacility === 'function') {
          upgradeBasecampFacility(target.getAttribute('data-upgrade-id'));
        }
      } else if (action === 'unlock-drone') {
        if (typeof unlockBasecampReconDrone === 'function') unlockBasecampReconDrone();
      } else if (action === 'deploy-drone') {
        if (typeof deployBasecampReconDrone === 'function') deployBasecampReconDrone();
      } else if (action === 'mob-quick-eat') {
        if (typeof triggerMobileHaptic === 'function') triggerMobileHaptic(14);
        performCampAction('eat');
      } else if (action === 'mob-quick-drink') {
        if (typeof triggerMobileHaptic === 'function') triggerMobileHaptic(14);
        performCampAction('drink');
      } else if (action === 'mob-quick-heal') {
        if (typeof triggerMobileHaptic === 'function') triggerMobileHaptic(18);
        performCampAction('heal');
      } else if (action === 'mob-quick-reload') {
        if (typeof triggerMobileHaptic === 'function') triggerMobileHaptic(14);
        performCampAction('reload');
      } else if (action === 'claim-quest') {
        if (typeof claimQuestReward === 'function') {
          claimQuestReward(target.getAttribute('data-quest-id'));
        }
      } else if (action === 'accept-quest') {
        if (typeof acceptSectorQuest === 'function') {
          acceptSectorQuest(target.getAttribute('data-quest-id'));
        }
      } else if (action === 'ally-expedition') {
        if (typeof triggerAlliedExpedition === 'function') {
          triggerAlliedExpedition(target.getAttribute('data-npc-id'));
        }
      } else if (action === 'hail-npc') {
        if (typeof hailRecurringSurvivor === 'function') {
          hailRecurringSurvivor(target.getAttribute('data-npc-id'));
        }
      } else if (action === 'choose-event') {
        resolveEventChoice(Number(target.getAttribute('data-idx')));
      } else if (action === 'buy-offer') {
        buyMerchantOffer(target.getAttribute('data-offer-id'));
      }
    });
  }

  function initSetupScreen() {
    if (typeof document === 'undefined') return;
    initImageFallbacks();
    initDelegatedDynamicActions();
    if (typeof initPuzzleDelegation === 'function') initPuzzleDelegation();
    if (typeof initVanguardLadderBindings === 'function') initVanguardLadderBindings();

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el && !el.__drBound) {
        el.__drBound = true;
        el.addEventListener('click', fn);
      }
    };

    document.querySelectorAll('.arch-card-btn').forEach((btn) => {
      if (!btn.__drBound) {
        btn.__drBound = true;
        btn.addEventListener('click', () => selectSetupArchetype(btn.getAttribute('data-arch')));
      }
    });

    bind('btn-gate-new-game', () => setSetupStepMode('ROSTER'));
    bind('btn-back-to-start-gate', () => setSetupStepMode('GATE'));
    setSetupStepMode('GATE');

    if (typeof refreshResumeBannerUI === 'function') refreshResumeBannerUI();

    const nameInp = document.getElementById('input-survivor-name');
    if (nameInp && !nameInp.__drInputBound) {
      nameInp.__drInputBound = true;
      nameInp.addEventListener('input', refreshSetupLoadoutAndCta);
    }

    const callsigns = ['Mercer', 'Vance', 'Reyes', 'Kowalski', 'Chen', 'Bishop', 'Holloway', 'Cross'];
    bind('btn-random-callsign', () => {
      const inp = document.getElementById('input-survivor-name');
      if (inp) {
        inp.value = callsigns[rInt(0, callsigns.length - 1)];
        refreshSetupLoadoutAndCta();
      }
    });

    bind('btn-randomize-operative', () => {
      const archKeys = ['medic', 'scavenger', 'veteran', 'engineer'];
      const zoneKeys = ['st_mercy_clinic', 'rooftop_skyline', 'pier4_checkpoint', 'iron_fab_bay', 'subway_concourse'];
      const inp = document.getElementById('input-survivor-name');
      if (inp) inp.value = callsigns[rInt(0, callsigns.length - 1)];
      selectSetupArchetype(archKeys[rInt(0, archKeys.length - 1)]);
      selectSetupStartLocation(zoneKeys[rInt(0, zoneKeys.length - 1)]);
      showToast('🎲 Randomized Operative Callsign, Archetype & Insertion Sector!', true);
    });

    const proceedToPrologueOrStart = () => {
      const nInp = document.getElementById('input-survivor-name');
      const zoneSel = document.getElementById('select-start-location');
      const skipChk = document.getElementById('chk-skip-prologue');
      const callsign = nInp ? nInp.value : 'Mercer';
      const startZone = zoneSel ? zoneSel.value : 'st_mercy_clinic';
      const skipPrologue = Boolean(skipChk && skipChk.checked);
      const prologueModal = document.getElementById('modal-prologue-story');
      if (!skipPrologue && prologueModal && typeof buildSurvivorPrologueStory === 'function') {
        const pro = buildSurvivorPrologueStory(selectedSetupArch, callsign, startZone);
        document.getElementById('prologue-modal-title').textContent = pro.title;
        document.getElementById('prologue-modal-subtitle').textContent = pro.subtitle;
        document.getElementById('prologue-modal-text').textContent = pro.storyText;
        const pBanner = document.getElementById('prologue-zone-banner');
        const pImg = document.getElementById('prologue-zone-img');
        const pCap = document.getElementById('prologue-zone-caption');
        const zObj = getZoneById(startZone);
        if (pBanner && pImg) {
          const zSrc = `./images/zones/insertion_${startZone}.png`;
          pImg.onerror = () => pBanner.classList.add('hidden');
          pImg.onload = () => pBanner.classList.remove('hidden');
          pImg.src = zSrc;
          if (pCap && zObj) pCap.textContent = `INSERTION SECTOR // ${zObj.name}`;
        }
        prologueModal.classList.remove('hidden');
        return;
      }
      startNewRun(selectedSetupArch, callsign, startZone);
    };

    const triggerDeployFlow = () => {
      const existing = typeof getSavedSlotData === 'function' ? getSavedSlotData() : null;
      const overwriteModal = document.getElementById('modal-overwrite-save');
      if (existing && !existing.isGameOver && overwriteModal) {
        const descEl = document.getElementById('overwrite-save-desc');
        if (descEl) {
          descEl.textContent = `Save Slot 1 currently holds ${existing.survivorName || 'Mercer'} (${existing.archetypeName || 'Survivor'} • Day ${existing.day || 1}/100). Starting a new expedition will overwrite it.`;
        }
        overwriteModal.classList.remove('hidden');
        return;
      }
      proceedToPrologueOrStart();
    };

    if (typeof bindSaveSystemHooks === 'function') {
      bindSaveSystemHooks(proceedToPrologueOrStart);
    }
    bind('btn-start-run', triggerDeployFlow);
    bind('btn-mobile-start-run', triggerDeployFlow);
    bind('btn-resume-save', () => resumeSavedRun());
    bind('btn-overwrite-resume', () => {
      const m = document.getElementById('modal-overwrite-save');
      if (m) m.classList.add('hidden');
      resumeSavedRun();
    });

    bind('btn-prologue-back', () => {
      const prologueModal = document.getElementById('modal-prologue-story');
      if (prologueModal) prologueModal.classList.add('hidden');
    });

    bind('btn-prologue-deploy', () => {
      const prologueModal = document.getElementById('modal-prologue-story');
      if (prologueModal) prologueModal.classList.add('hidden');
      const nInp = document.getElementById('input-survivor-name');
      const zoneSel = document.getElementById('select-start-location');
      startNewRun(
        selectedSetupArch,
        nInp ? nInp.value : 'Mercer',
        zoneSel ? zoneSel.value : 'st_mercy_clinic'
      );
    });

    bind('btn-abort-run', () => document.getElementById('modal-confirm').classList.remove('hidden'));
    bind('btn-cancel-modal', () => document.getElementById('modal-confirm').classList.add('hidden'));
    bind('btn-confirm-restart', () => {
      document.getElementById('modal-confirm').classList.add('hidden');
      if (typeof clearSavedSlot === 'function') clearSavedSlot();
      state = null;
      invalidateModifierCache();
      if (ecgIntervalId) {
        clearInterval(ecgIntervalId);
        ecgIntervalId = null;
      }
      if (supplyDropTimerId) {
        clearInterval(supplyDropTimerId);
        supplyDropTimerId = null;
      }
      document.getElementById('screen-game').classList.add('hidden');
      document.getElementById('mobile-quick-dock').classList.add('hidden');
      document.getElementById('btn-abort-run').classList.add('hidden');
      document.getElementById('btn-save-run').classList.add('hidden');
      const navGuide = document.getElementById('nav-link-guide');
      const navFaq = document.getElementById('nav-link-faq');
      if (navGuide) navGuide.classList.remove('hidden');
      if (navFaq) navFaq.classList.remove('hidden');
      const floatWin = document.getElementById('desktop-floating-loot-window');
      if (floatWin) floatWin.classList.add('hidden');
      setSetupStepMode('GATE');
      if (typeof refreshResumeBannerUI === 'function') refreshResumeBannerUI();
      document.getElementById('screen-setup').classList.remove('hidden');
    });

    bind('btn-play-again', () => {
      state = null;
      invalidateModifierCache();
      setSetupStepMode('GATE');
      if (typeof refreshResumeBannerUI === 'function') refreshResumeBannerUI();
      const navGuide = document.getElementById('nav-link-guide');
      const navFaq = document.getElementById('nav-link-faq');
      if (navGuide) navGuide.classList.remove('hidden');
      if (navFaq) navFaq.classList.remove('hidden');
      document.getElementById('screen-gameover').classList.add('hidden');
      document.getElementById('screen-setup').classList.remove('hidden');
    });

    bind('center-tab-btn-ops', () => { if (typeof switchCenterView === 'function') switchCenterView('ops'); });
    bind('center-tab-btn-map', () => { if (typeof switchCenterView === 'function') switchCenterView('map'); });
    bind('center-tab-btn-gear', () => { if (typeof switchCenterView === 'function') switchCenterView('gear'); });
    bind('center-tab-btn-basecamp', () => { if (typeof switchCenterView === 'function') switchCenterView('basecamp'); });
    bind('center-tab-btn-radio', () => { if (typeof switchCenterView === 'function') switchCenterView('radio'); });
    bind('center-tab-btn-contacts', () => { if (typeof switchCenterView === 'function') switchCenterView('contacts'); });
    bind('btn-back-to-ops', () => { if (typeof switchCenterView === 'function') switchCenterView('ops'); });

    bind('btn-radio-scan', () => { if (typeof scanAlliedFrequency === 'function') scanAlliedFrequency(); });
    bind('btn-radio-dial-knob', () => { if (typeof tuneRadioStep === 'function') tuneRadioStep(1); });
    bind('btn-radio-prev', () => { if (typeof tuneRadioStep === 'function') tuneRadioStep(-1); });
    bind('btn-radio-next', () => { if (typeof tuneRadioStep === 'function') tuneRadioStep(1); });

    bind('quick-res-food', () => performCampAction('eat'));
    bind('quick-res-water', () => performCampAction('drink'));
    bind('quick-res-meds', () => performCampAction('heal'));
    bind('quick-res-mags', () => performCampAction('reload'));

    bind('act-eat', () => performCampAction('eat'));
    bind('act-drink', () => performCampAction('drink'));
    bind('act-bandage', () => performCampAction('bandage'));
    bind('act-heal', () => performCampAction('heal'));
    bind('act-trauma-care', () => {
      if (!state) return;
      if ((state.inv.vaccines || 0) > 0 && ((state.flags && state.flags.bitten) || (state.stats.infection || 0) > 0)) {
        performCampAction('vaccine');
      } else if (state.flags && state.flags.bleeding) {
        performCampAction('bandage');
      }
    });
    bind('act-fortify', () => performCampAction('fortify'));
    bind('act-rest', () => performCampAction('rest'));
    bind('act-reload', () => performCampAction('reload'));
    bind('act-repair', () => performCampAction('repair'));
    bind('act-craft-lockpicks', () => performCampAction('craft-lockpicks'));

    bind('roster-injury-badge', () => {
      if (state && state.flags && state.flags.bitten && (state.inv.vaccines || 0) > 0) {
        performCampAction('vaccine');
      } else {
        performCampAction('bandage');
      }
    });
    bind('btn-quick-bandage', () => performCampAction('bandage'));
    bind('btn-quick-eat', () => performCampAction('eat'));
    bind('btn-quick-drink', () => performCampAction('drink'));
    bind('btn-quick-heal', () => performCampAction('heal'));
    bind('btn-quick-vaccine', () => performCampAction('vaccine'));

    bind('btn-supply-drop-action', () => {
      if (typeof deployToSupplyDrop === 'function') deployToSupplyDrop();
    });
    bind('btn-scene-explore', triggerQuickExplore);
    bind('btn-scene-hunt', triggerQuickHunt);
    bind('btn-scene-water', triggerQuickGatherEssentials);

    bind('brief-op-explore', triggerQuickExplore);
    bind('brief-op-hunt', triggerQuickHunt);
    bind('brief-op-essentials', triggerQuickGatherEssentials);
    bind('brief-op-reinforce', triggerOpsSlot4Action);
    bind('brief-op-quest', triggerOpsSlot5Action);
    bind('btn-briefing-end-day', () => advanceToNextDay());

    bind('btn-dungeon-descend', descendDungeonFloor);
    bind('btn-dungeon-extract', extractDungeonRaid);

    bind('btn-overseer-briefing', () => { if (typeof requestOverseerBriefing === 'function') requestOverseerBriefing(); });
    bind('btn-overseer-requisition', () => { if (typeof requestOverseerRequisition === 'function') requestOverseerRequisition(); });

    bind('cmb-stance-snap', () => { if (typeof setCombatStance === 'function') setCombatStance('SNAP'); });
    bind('cmb-stance-focus', () => { if (typeof setCombatStance === 'function') setCombatStance('FOCUS'); });
    bind('cmb-stance-guard', () => { if (typeof setCombatStance === 'function') setCombatStance('GUARD'); });
    bind('cmb-quick-meds', () => { if (typeof handleCombatAction === 'function') handleCombatAction('meds'); });

    bind('cmb-fire', () => { if (typeof handleCombatAction === 'function') handleCombatAction('fire'); });
    bind('cmb-melee', () => { if (typeof handleCombatAction === 'function') handleCombatAction('melee'); });
    bind('cmb-decoy', () => { if (typeof handleCombatAction === 'function') handleCombatAction('decoy'); });
    bind('cmb-evade', () => { if (typeof handleCombatAction === 'function') handleCombatAction('evade'); });
    bind('cmb-grenade', () => { if (typeof handleCombatAction === 'function') handleCombatAction('grenade'); });
    bind('cmb-reload', () => { if (typeof handleCombatAction === 'function') handleCombatAction('reload'); });

    bind('drop-act-volley', () => { if (typeof handleSupplyDropDefenseAction === 'function') handleSupplyDropDefenseAction('volley'); });
    bind('drop-act-flare', () => { if (typeof handleSupplyDropDefenseAction === 'function') handleSupplyDropDefenseAction('flare_trap'); });
    bind('drop-act-overwatch', () => { if (typeof handleSupplyDropDefenseAction === 'function') handleSupplyDropDefenseAction('overwatch_d20'); });
    bind('drop-act-bail', () => { if (typeof handleSupplyDropDefenseAction === 'function') handleSupplyDropDefenseAction('grab_bail'); });
    bind('drop-act-grenade', () => { if (typeof handleSupplyDropDefenseAction === 'function') handleSupplyDropDefenseAction('grenade'); });

    bind('inv-act-volley', () => { if (typeof handleInvasionAction === 'function') handleInvasionAction('volley'); });
    bind('inv-act-trap', () => { if (typeof handleInvasionAction === 'function') handleInvasionAction('trap'); });
    bind('inv-act-grenade', () => { if (typeof handleInvasionAction === 'function') handleInvasionAction('grenade'); });
    bind('inv-act-flank', () => { if (typeof handleInvasionAction === 'function') handleInvasionAction('flank_or_parley'); });
    bind('inv-act-fallback', () => { if (typeof handleInvasionAction === 'function') handleInvasionAction('fallback'); });

    bind('btn-repair-basecamp-walls', () => { if (typeof repairBasecampWalls === 'function') repairBasecampWalls(); });

    bind('btn-leave-merchant', () => {
      if (!state) return;
      state.phase = 'OUTCOME';
      state.lastOutcome = { status: 'SUCCESS', narrative: 'Concluded barter with Silas and returned to Sector 9.', delta: {} };
      if (typeof renderUI === 'function') renderUI();
    });

    bind('btn-next-event-sameday', continueSameDayEncounter);
    bind('btn-next-day', () => advanceToNextDay());

    bind('btn-toggle-floating-loot', () => { if (typeof toggleFloatingLootWindow === 'function') toggleFloatingLootWindow(); });
    bind('btn-close-floating-loot', () => { if (typeof toggleFloatingLootWindow === 'function') toggleFloatingLootWindow(false); });
    bind('btn-reset-floating-loot', () => { if (typeof resetFloatingLootWindowPosition === 'function') resetFloatingLootWindowPosition(); });
    if (typeof initDraggableFloatingLootWindow === 'function') initDraggableFloatingLootWindow();

    bind('btn-share-copy', () => {
      const pre = document.getElementById('end-share-preview');
      if (!pre) return;
      const ta = document.createElement('textarea');
      ta.value = pre.textContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('📋 Survival record copied to clipboard!', true);
    });

    document.querySelectorAll('.mob-dock-btn').forEach((btn) => {
      if (!btn.__drBound) {
        btn.__drBound = true;
        btn.addEventListener('click', () => {
          if (typeof setMobileView === 'function') setMobileView(btn.getAttribute('data-mob-tab'));
        });
      }
    });

    if (!window.__drMobileSwipeBound) {
      window.__drMobileSwipeBound = true;
      let touchStartX = 0;
      let touchStartY = 0;
      let touchIgnore = false;
      const mobileTabOrder = ['ops', 'vitals', 'map', 'gear', 'basecamp', 'radio', 'contacts'];

      document.addEventListener('touchstart', (e) => {
        if (window.innerWidth >= 1024 || !state || state.isGameOver) {
          touchIgnore = true;
          return;
        }
        const t = e.target;
        if (t && (t.closest('#sector9-map-overlays') || t.closest('#vault-rotary-knob-ring') || t.closest('input') || t.closest('select'))) {
          touchIgnore = true;
          return;
        }
        touchIgnore = false;
        const touch = e.changedTouches && e.changedTouches[0];
        if (touch) {
          touchStartX = touch.clientX;
          touchStartY = touch.clientY;
        }
      }, { passive: true });

      document.addEventListener('touchend', (e) => {
        if (touchIgnore || window.innerWidth >= 1024 || !state || state.isGameOver) return;
        if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') return;
        const touch = e.changedTouches && e.changedTouches[0];
        if (!touch) return;
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        if (Math.abs(dx) < 68 || Math.abs(dx) < Math.abs(dy) * 1.45) return;

        const curTab = typeof getActiveMobileTab === 'function' ? getActiveMobileTab() : 'ops';
        const curIdx = Math.max(0, mobileTabOrder.indexOf(curTab));
        const nextIdx = dx < 0
          ? Math.min(mobileTabOrder.length - 1, curIdx + 1)
          : Math.max(0, curIdx - 1);
        if (nextIdx !== curIdx && typeof setMobileView === 'function') {
          setMobileView(mobileTabOrder[nextIdx]);
        }
      }, { passive: true });
    }

    const openLog = () => {
      const list = document.getElementById('changelog-entries-list');
      if (list) {
        list.innerHTML = `
          <div class="border-b border-[#2e323b] pb-2">
            <div class="font-pixel text-xs text-white font-bold">v4.5.0 (2026.12.06) — Electronic Access Panels, Footstep Transit &amp; Day 100 Extraction</div>
            <ul class="list-disc pl-4 mt-1 text-xs space-y-1 text-[#cbd2d9]">
              <li><strong>Zone-Specific Electronic Access Panels &amp; 4-Digit PINs:</strong> Each Sector 9 district features a dedicated Security Access Panel in its landmark &amp; Sublevel Dungeon. Defeat local enemies or search residential homes to recover the 4-digit PIN code!</li>
              <li><strong>Animated Progress Bars &amp; Footsteps Everywhere:</strong> Basecamp HQ, Expansions, Facilities, Recon Drone Bay, Wall Repairs, Perimeter Fortifications, Field Maintenance &amp; Recovery actions, Food/Water/Medkit/Vaccine consumption, Magazine/Clip Reloading, and Footsteps Zone Transit all animate live progress.</li>
              <li><strong>Unlockable Sectors &amp; Hidden Extraction Helipad Charlie:</strong> Unlock Vanguard Bio-Research Lab and Black-Site Command Bunker via campaign milestones, then watch Extraction Helipad Charlie decrypt on Day 90 with a live countdown timer and Day 100 ally extraction choice.</li>
            </ul>
          </div>
          <div>
            <div class="font-pixel text-xs text-white font-bold">v4.1.0 (2026.12.05) — Disposable Lockpicks, Rotary Vault Knob &amp; Forced Breach Injuries</div>
            <ul class="list-disc pl-4 mt-1 text-xs space-y-1 text-[#cbd2d9]">
              <li><strong>12% Rare Locked Rooms &amp; Vaults:</strong> Interior rooms feature a 12% chance of spawning a rare locked room or combination vault.</li>
              <li><strong>Disposable Lockpicks &amp; Rotary Vault Dial:</strong> Urban Scavengers (15% break) &amp; Combat Engineers (20% break) resist lockpick breakage; rotate the 00–39 vault dial or force locks open with physical injury risk.</li>
            </ul>
          </div>
        `;
      }
      document.getElementById('modal-changelog').classList.remove('hidden');
    };
    bind('btn-open-changelog', openLog);
    bind('btn-setup-changelog', openLog);
    bind('btn-close-changelog', () => document.getElementById('modal-changelog').classList.add('hidden'));

    if (!window.__drKeysBound) {
      window.__drKeysBound = true;
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
        const key = (e.key || '').toLowerCase();
        const curView = typeof getActiveCenterView === 'function' ? getActiveCenterView() : 'ops';
        if (!state || state.isGameOver) {
          const archKeys = ['medic', 'scavenger', 'veteran', 'engineer'];
          if (key === '1') selectSetupArchetype('medic');
          else if (key === '2') selectSetupArchetype('scavenger');
          else if (key === '3') selectSetupArchetype('veteran');
          else if (key === '4') selectSetupArchetype('engineer');
          else if (key === 'arrowdown') {
            e.preventDefault();
            const nextIdx = (archKeys.indexOf(selectedSetupArch) + 1) % archKeys.length;
            selectSetupArchetype(archKeys[nextIdx]);
          } else if (key === 'arrowup') {
            e.preventDefault();
            const prevIdx = (archKeys.indexOf(selectedSetupArch) - 1 + archKeys.length) % archKeys.length;
            selectSetupArchetype(archKeys[prevIdx]);
          } else if (key === 'enter') {
            triggerDeployFlow();
          }
          return;
        }
        if (key === 'o' && typeof switchCenterView === 'function') switchCenterView('ops');
        else if (key === 'm' && typeof switchCenterView === 'function') switchCenterView('map');
        else if (key === 'g' && typeof switchCenterView === 'function') switchCenterView('gear');
        else if (key === 'k' && typeof switchCenterView === 'function') switchCenterView('basecamp');
        else if (key === 't' && typeof switchCenterView === 'function') switchCenterView('radio');
        else if (key === 'a' && typeof switchCenterView === 'function') switchCenterView('contacts');
        else if (key === 'l' && typeof toggleFloatingLootWindow === 'function') toggleFloatingLootWindow();
        else if (key === 'e') triggerQuickExplore();
        else if (key === 'x') triggerQuickHunt();
        else if (key === 'c') triggerQuickGatherEssentials();
        else if (key === 'f') performCampAction('eat');
        else if (key === 'u') performCampAction('drink');
        else if (key === 'h') performCampAction('heal');
        else if (key === 'b') performCampAction('fortify');
        else if (key === 'r') performCampAction('rest');
        else if (key === 'w') performCampAction('repair');
        else if (key === 'q' && curView === 'ops' && state.phase === 'COMBAT' && typeof cycleCombatStance === 'function') {
          cycleCombatStance();
        } else if (key === 'z' && curView === 'ops' && state.phase === 'COMBAT' && typeof handleCombatAction === 'function') {
          handleCombatAction('meds');
        } else if (key === ' ' && curView === 'ops' && state.phase === 'OUTCOME') {
          e.preventDefault();
          if ((state.dailyActionsRemaining || 0) > 0) continueSameDayEncounter();
          else advanceToNextDay();
        } else if (['1', '2', '3', '4', '5'].includes(key) && curView === 'ops') {
          const idx = Number(key) - 1;
          if (state.phase === 'BRIEFING') {
            const ops = [triggerQuickExplore, triggerQuickHunt, triggerQuickGatherEssentials, triggerOpsSlot4Action, triggerOpsSlot5Action];
            if (ops[idx]) ops[idx]();
          } else if (state.phase === 'DROP_DEFENSE' && idx < 4 && typeof handleSupplyDropDefenseAction === 'function') {
            const dropMap = ['volley', 'flare_trap', 'overwatch_d20', 'grab_bail'];
            handleSupplyDropDefenseAction(dropMap[idx]);
          } else if (state.phase === 'INVASION' && idx < 4 && typeof handleInvasionAction === 'function') {
            const invMap = ['volley', 'trap', 'flank_or_parley', 'fallback'];
            handleInvasionAction(invMap[idx]);
          } else if (state.phase === 'EVENT' && idx < 4) {
            resolveEventChoice(idx);
          } else if (state.phase === 'COMBAT' && idx < 4 && typeof handleCombatAction === 'function') {
            const map = ['fire', 'melee', 'decoy', 'evade'];
            handleCombatAction(map[idx]);
          }
        }
      });
    }

    selectSetupArchetype(selectedSetupArch);
    selectSetupStartLocation(getSelectedSetupStartZone());
  }

  /* ==================== NEW RUN, SAVE/LOAD & ENDGAME ==================== */
  function startNewRun(archetypeId = 'medic', survivorName = 'Mercer', startZoneId = 'st_mercy_clinic') {
    const archetypes = (typeof window !== 'undefined' && window.ARCHETYPES) || {};
    const arch = archetypes[archetypeId] || archetypes.medic || {
      id: 'medic',
      name: 'Field Medic',
      medsCap: 5,
      ammoCap: 25,
      startStats: { health: 100, stamina: 85, hydration: 85, morale: 85, infection: 0, morality: 10, trauma: 0 },
      startInv: { food: 4, water: 2, meds: 5, ammo: 12, scrap: 3, defense: 20 },
      startWeaponId: 'wpn_medic_baton',
      startArmorId: 'arm_medic_vest'
    };

    const zone = getZoneById(startZoneId);
    const startAmmo = arch.startInv.ammo || 12;
    const isVetStart = arch.id === 'veteran';
    const initialPouch = {
      rifleMags: isVetStart
        ? [{ cap: 16, rounds: 16 }, { cap: 16, rounds: 16 }]
        : [{ cap: 16, rounds: 12 }],
      activeRifleMagIdx: 0,
      pistolClips: [
        { cap: 12, rounds: Math.min(12, startAmmo) },
        { cap: 12, rounds: Math.max(0, Math.min(12, startAmmo - 12)) }
      ],
      activePistolClipIdx: 0,
      shotgunShells: 8,
      railgunCells: 0,
      quiversOwned: arch.id === 'scavenger' ? 1 : 0,
      quiverArrows: arch.id === 'scavenger' ? 12 : 0
    };
    const milDirective = typeof generateMilitaryDropCondition === 'function'
      ? generateMilitaryDropCondition()
      : { id: 'mil_cond_explorer', title: 'Sector Recon Scout', desc: 'Explore at least 3 distinct Sector 9 zones' };

    const initialInv = {
      food: arch.startInv.food ?? 4,
      water: arch.startInv.water ?? 2,
      meds: arch.startInv.meds ?? 3,
      medsCap: arch.medsCap || 5,
      vaccines: 0,
      grenades: 0,
      lockpicks: arch.id === 'scavenger' ? 4 : arch.id === 'engineer' ? 3 : 2,
      ammo: startAmmo,
      looseAmmo: 6,
      scrap: arch.startInv.scrap ?? 3,
      defense: arch.startInv.defense ?? 20
    };
    if (Array.isArray(window.BASECAMP_MATERIAL_DEFS)) {
      window.BASECAMP_MATERIAL_DEFS.forEach((m) => {
        initialInv[m.id] = 0;
      });
    }

    state = {
      version: BUILD_VERSION,
      day: 1,
      dailyActionsRemaining: MAX_DAILY_AP,
      survivorName: (survivorName || 'Mercer').trim() || 'Mercer',
      archetype: arch.id,
      archetypeName: arch.name,
      currentZone: zone.id,
      visitedZones: [zone.id],
      scannedZones: [zone.id],
      unlockedZones: [],
      threat: 15,
      weather: getWeatherForTemp(21),
      supplyDrop: null,
      militaryDropSpawned: false,
      militaryDropQuest: milDirective,
      basecamp: typeof createInitialBasecampState === 'function'
        ? createInitialBasecampState(zone.id)
        : {
            homeZoneId: zone.id,
            basecampLevel: 1,
            wallIntegrity: 100,
            maxWallIntegrity: 100,
            upgrades: { barricades: 0, storageVault: 0, watchtower: 0, workshop: 0 },
            expansions: { exp_hydroponics: 0, exp_munitions: 0, exp_infirmary: 0, exp_solar_grid: 0 },
            storage: { food: 2, water: 2, meds: 1, ammo: 8, scrap: 2 },
            invasionsSurvived: 0,
            lastInvasionDay: 0
          },
      stats: {
        health: arch.startStats.health ?? 100,
        stamina: arch.startStats.stamina ?? 85,
        hunger: 85,
        hydration: 85,
        morale: arch.startStats.morale ?? 85,
        infection: arch.startStats.infection ?? 0,
        morality: arch.startStats.morality ?? 0,
        trauma: arch.startStats.trauma ?? 0,
        pressure: 0,
        fatigue: 0
      },
      inv: initialInv,
      ammoPouch: initialPouch,
      magazines: isVetStart ? initialPouch.rifleMags : initialPouch.pistolClips,
      activeMagIndex: 0,
      equipped: {
        weaponId: arch.startWeaponId,
        weaponDurability: 100,
        armorId: arch.startArmorId,
        armorDurability: 100
      },
      weaponAttachments: [],
      backpack: [
        { id: 'pack_sling', durability: 100 },
        { id: 'wpn_rusty_pipe', durability: 100 }
      ],
      flags: { bleeding: false, bitten: false },
      perks: [],
      explorationMemory: {
        buildingStates: {},
        diaryCaches: {},
        pendingConsequences: [],
        boltedZones: {},
        discoveredPins: {},
        unlockedPanels: {}
      },
      chronicle: [],
      lootLog: [],
      lastNightWatchReport: '',
      phase: 'BRIEFING',
      currentEvent: null,
      roamState: null,
      dungeonState: null,
      combatState: null,
      invasionState: null,
      dropDefenseState: null,
      lastOutcome: null,
      isGameOver: false
    };

    if (zone.startBonus) {
      applyDeltaToState(state, zone.startBonus, false);
    }
    if (typeof ensureAmmoPouchState === 'function') ensureAmmoPouchState(state);
    if (typeof ensureBasecampState === 'function') ensureBasecampState(state);
    if (typeof ensureRadioState === 'function') ensureRadioState(state);
    if (typeof ensureRecurringCast === 'function') ensureRecurringCast(state);
    if (typeof ensureQuestAndOverseerState === 'function') ensureQuestAndOverseerState(state);
    if (typeof window.__selectMapZone === 'function') window.__selectMapZone(zone.id);

    window.state = state;
    invalidateModifierCache();
    checkMilestoneRetentionPerks(state);

    if (typeof document !== 'undefined') {
      document.getElementById('screen-setup').classList.add('hidden');
      document.getElementById('screen-gameover').classList.add('hidden');
      document.getElementById('screen-game').classList.remove('hidden');
      document.getElementById('btn-abort-run').classList.remove('hidden');
      document.getElementById('btn-save-run').classList.remove('hidden');
      const navGuide = document.getElementById('nav-link-guide');
      const navFaq = document.getElementById('nav-link-faq');
      if (navGuide) navGuide.classList.add('hidden');
      if (navFaq) navFaq.classList.add('hidden');
      document.getElementById('mobile-quick-dock').classList.remove('hidden');
    }

    if (ecgIntervalId) clearInterval(ecgIntervalId);
    ecgIntervalId = setInterval(() => {
      if (typeof renderEcgFrame === 'function') renderEcgFrame();
    }, 90);

    if (supplyDropTimerId) clearInterval(supplyDropTimerId);
    supplyDropTimerId = setInterval(() => {
      if (typeof renderSupplyDropBanner === 'function') renderSupplyDropBanner();
    }, 1000);

    addChronicleEntry(`Day 1 (Dawn): Deployed to ${zone.name} (Home Basecamp anchored here).`, state);
    if (typeof triggerRosterSpeechBubble === 'function') triggerRosterSpeechBubble('GAME_START', state);
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
    return state;
  }

  function resumeSavedRun() {
    let loaded = null;
    if (typeof loadSavedSlotToState === 'function') {
      loaded = loadSavedSlotToState();
    } else if (typeof getSavedSlotData === 'function') {
      loaded = getSavedSlotData();
    }
    if (!loaded) {
      showToast('No saved expedition found in Slot 1.', false);
      return null;
    }
    state = loaded;
    state.isGameOver = false;
    state.activePuzzle = null;
    state.unlockedZones = Array.isArray(state.unlockedZones) ? state.unlockedZones : [];
    state.visitedZones = Array.isArray(state.visitedZones) && state.visitedZones.length > 0 ? state.visitedZones : [state.currentZone || 'st_mercy_clinic'];
    state.scannedZones = Array.isArray(state.scannedZones) ? state.scannedZones : [...state.visitedZones];
    if (typeof ensureAmmoPouchState === 'function') ensureAmmoPouchState(state);
    if (typeof ensureBasecampState === 'function') ensureBasecampState(state);
    if (typeof ensureRadioState === 'function') ensureRadioState(state);
    if (typeof ensureRecurringCast === 'function') ensureRecurringCast(state);
    if (typeof ensureQuestAndOverseerState === 'function') ensureQuestAndOverseerState(state);
    if (typeof ensureExplorationMemory === 'function') ensureExplorationMemory(state);
    window.state = state;
    invalidateModifierCache();
    checkUnlockableMapZones(state);
    if (typeof window.__selectMapZone === 'function') window.__selectMapZone(state.currentZone);

    if (typeof document !== 'undefined') {
      document.getElementById('screen-setup').classList.add('hidden');
      document.getElementById('screen-gameover').classList.add('hidden');
      document.getElementById('screen-game').classList.remove('hidden');
      document.getElementById('btn-abort-run').classList.remove('hidden');
      document.getElementById('btn-save-run').classList.remove('hidden');
      const navGuide = document.getElementById('nav-link-guide');
      const navFaq = document.getElementById('nav-link-faq');
      if (navGuide) navGuide.classList.add('hidden');
      if (navFaq) navFaq.classList.add('hidden');
      document.getElementById('mobile-quick-dock').classList.remove('hidden');
    }

    if (ecgIntervalId) clearInterval(ecgIntervalId);
    ecgIntervalId = setInterval(() => {
      if (typeof renderEcgFrame === 'function') renderEcgFrame();
    }, 90);

    if (supplyDropTimerId) clearInterval(supplyDropTimerId);
    supplyDropTimerId = setInterval(() => {
      if (typeof renderSupplyDropBanner === 'function') renderSupplyDropBanner();
    }, 1000);

    if (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') {
      if (typeof startRealTimeBattleLoop === 'function') startRealTimeBattleLoop();
    }

    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
    showToast(`💾 Resumed ${state.survivorName} — Day ${state.day}/100!`, true);
    return state;
  }

  function triggerDay100ExtractionSituation(s = state) {
    if (!s || s.isGameOver) return;
    const evacZone = getZoneById('helipad_charlie_pad');
    s.currentZone = evacZone.id;
    if (Array.isArray(s.visitedZones) && !s.visitedZones.includes(evacZone.id)) {
      s.visitedZones.push(evacZone.id);
    }

    const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];
    const allyNames = allies.map((a) => `${a.name} (${a.trust}/100 Trust)`).join(', ');
    const hasAllies = allies.length > 0;

    if (typeof playSfx === 'function') playSfx('drop_beacon');
    if (typeof switchCenterView === 'function') switchCenterView('ops');

    s.roamState = null;
    s.dungeonState = null;
    s.combatState = null;
    s.phase = 'EVENT';

    const choices = [];
    if (hasAllies) {
      choices.push({
        text: `🚁 BRING ALLIES ABOARD CHOPPER CHARLIE (${allies.map((a) => a.name.split(' ')[0]).join(' & ')})`,
        tag: 'LOYAL EXTRACTION',
        resolve: (st) => {
          st.extractionDecision = 'BROUGHT_ALLIES';
          st.extractionAllies = allies.map((a) => a.name);
          st.stats.morality = clamp((st.stats.morality || 0) + 25, -100, 100);
          st.stats.morale = 100;
          const namesStr = allies.map((a) => a.name).join(' and ');
          concludeRun(
            st,
            true,
            `Extraction Chopper Charlie lifted off from Helipad Charlie at dawn on Day 100! Refusing to leave anyone behind, you held the boarding ramp under heavy rotor wash until ${namesStr} climbed aboard with you. Together, you escaped quarantined Sector 9 with your humanity—and your unit—intact.`
          );
          return null;
        }
      });
      choices.push({
        text: `⚠️ BOARD ALONE & LEAVE ALLIES BEHIND ON THE TARMAC`,
        tag: 'SOLO EXTRACTION',
        resolve: (st) => {
          st.extractionDecision = 'LEFT_ALLIES_BEHIND';
          st.extractionAllies = allies.map((a) => a.name);
          st.stats.morality = clamp((st.stats.morality || 0) - 35, -100, 100);
          st.stats.trauma = clamp((st.stats.trauma || 0) + 30, 0, 100);
          st.stats.morale = Math.max(10, (st.stats.morale || 50) - 30);
          const namesStr = allies.map((a) => a.name).join(' and ');
          concludeRun(
            st,
            true,
            `Extraction Chopper Charlie lifted off from Helipad Charlie on Day 100—with you alone in the cargo bay. As the skids cleared the concrete, you ordered the crew chief to seal the hatch, leaving ${namesStr} stranded behind the perimeter wire. You survived all 100 days in Sector 9, but the guilt of abandoning your allies will haunt you forever.`
          );
          return null;
        }
      });
    } else {
      choices.push({
        text: '🚁 BOARD EXTRACTION CHOPPER CHARLIE & DEPART SECTOR 9',
        tag: 'SOLO SURVIVOR',
        resolve: (st) => {
          st.extractionDecision = 'SOLO_NO_ALLIES';
          st.extractionAllies = [];
          concludeRun(
            st,
            true,
            'Extraction Chopper Charlie touched down through the coastal fog at Helipad Charlie! Having survived 100 brutal days alone inside quarantined Sector 9, you climbed aboard as the rotor blades thundered into the dawn sky.'
          );
          return null;
        }
      });
    }

    s.currentEvent = {
      id: 'day_100_final_extraction',
      category: 'DAY 100 // FINAL EXTRACTION AT HELIPAD CHARLIE',
      title: 'Extraction Chopper Charlie — Final Boarding Decision',
      desc: hasAllies
        ? `At 06:00 on Day 100, twin-rotor Extraction Chopper Charlie descends onto Helipad Charlie through amber signal smoke while infected swarms close in on the perimeter fence.\n\nYour chosen allies—${allyNames}—are pinned near the boarding stairs. The flight crew chief shouts over the rotor roar: "We're overloaded and taking fire—make the call right now!"`
        : 'At 06:00 on Day 100, twin-rotor Extraction Chopper Charlie descends onto Helipad Charlie through amber signal smoke. Having weathered 100 days in Sector 9 without active allies at your side, the boarding ramp drops directly in front of you.',
      choices
    };

    if (typeof renderUI === 'function') renderUI();
  }

  function concludeRun(s, victory, narrative) {
    s.isGameOver = true;
    if (typeof clearSavedSlot === 'function') clearSavedSlot();
    if (typeof document === 'undefined') return;
    document.getElementById('screen-game').classList.add('hidden');
    document.getElementById('mobile-quick-dock').classList.add('hidden');
    document.getElementById('btn-abort-run').classList.add('hidden');
    document.getElementById('btn-save-run').classList.add('hidden');
    const navGuide = document.getElementById('nav-link-guide');
    const navFaq = document.getElementById('nav-link-faq');
    if (navGuide) navGuide.classList.remove('hidden');
    if (navFaq) navFaq.classList.remove('hidden');
    const floatWin = document.getElementById('desktop-floating-loot-window');
    if (floatWin) floatWin.classList.add('hidden');
    document.getElementById('screen-gameover').classList.remove('hidden');

    const baseNarrative = typeof buildSurvivorEndgameEpilogue === 'function'
      ? buildSurvivorEndgameEpilogue(s, victory, narrative)
      : narrative;

    let decisionAppendix = '';
    if (victory && s.extractionDecision === 'BROUGHT_ALLIES' && Array.isArray(s.extractionAllies) && s.extractionAllies.length > 0) {
      decisionAppendix = `\n\n🤝 ALLIED EXTRACTION OUTCOME (+600 RR Bonus): You evacuated ${s.extractionAllies.join(' & ')} aboard Chopper Charlie. Sector 9 Command commended your leadership and granted full medical & resettlement clearance to your entire squad.`;
    } else if (victory && s.extractionDecision === 'LEFT_ALLIES_BEHIND' && Array.isArray(s.extractionAllies) && s.extractionAllies.length > 0) {
      decisionAppendix = `\n\n⚠️ BETRAYAL OUTCOME (-450 RR Penalty, +30% Trauma): You abandoned ${s.extractionAllies.join(' & ')} on Helipad Charlie to secure your own seat. Overseer Vance stripped your commendation ribbon upon landing.`;
    }

    const finalNarrative = `${baseNarrative}${decisionAppendix}`;

    const statusBadgeText = victory
      ? (s.extractionDecision === 'BROUGHT_ALLIES'
          ? `UNIT EXTRACTED // DAY ${s.day} OF 100`
          : s.extractionDecision === 'LEFT_ALLIES_BEHIND'
            ? `SOLO BETRAYAL // DAY ${s.day} OF 100`
            : `EXTRACTED // DAY ${s.day} OF 100`)
      : `FALLEN // DAY ${s.day} OF 100`;

    document.getElementById('end-status-pill').textContent = statusBadgeText;
    document.getElementById('end-archetype-pill').textContent = `${s.survivorName} • ${s.archetypeName}`;
    document.getElementById('end-title').textContent = victory
      ? (s.extractionDecision === 'BROUGHT_ALLIES'
          ? 'VANGUARD EXTRACTION — ALLIES SAVED AT HELIPAD CHARLIE'
          : s.extractionDecision === 'LEFT_ALLIES_BEHIND'
            ? 'EXTRACTED ALONE — ALLIES ABANDONED AT HELIPAD CHARLIE'
            : 'EXTRACTION COMPLETE — SECTOR 9 SURVIVOR')
      : 'EXPEDITION TERMINATED';
    document.getElementById('end-narrative').textContent = finalNarrative;
    document.getElementById('end-stat-days').textContent = `${s.day} / 100`;
    document.getElementById('end-stat-health').textContent = `${s.stats.health}%`;
    document.getElementById('end-stat-morale').textContent = `${s.stats.morale} / ${s.inv.defense}`;
    const mor = s.stats.morality || 0;
    const alignLabel = mor >= 15 ? 'Altruist' : mor <= -15 ? 'Ruthless' : 'Neutral';
    document.getElementById('end-stat-karma').textContent = `${alignLabel} (${mor >= 0 ? '+' : ''}${mor})`;

    const ladderRes = typeof recordCompletedRunToLadder === 'function'
      ? recordCompletedRunToLadder(s, victory)
      : null;
    const decisionScoreMod = victory
      ? (s.extractionDecision === 'BROUGHT_ALLIES' ? 600 : s.extractionDecision === 'LEFT_ALLIES_BEHIND' ? -450 : 0)
      : 0;
    const scoreTotal = Math.max(0, (ladderRes ? ladderRes.scoreObj.total : (s.day * 50)) + decisionScoreMod);
    const rankTier = typeof resolveVanguardTier === 'function'
      ? resolveVanguardTier(scoreTotal)
      : { icon: '🎖️', tier: 'I', title: 'QUARANTINE RECRUIT', percentile: 'ACTIVE RECRUIT' };
    const passportCode = ladderRes ? ladderRes.passportCode : `DR9-RUN-D${s.day}`;
    const challengeUrl = ladderRes && ladderRes.challengeUrl ? ladderRes.challengeUrl : `https://deadreckoning100.gamer.gd/#rival=${passportCode}`;

    const rankBadgeEl = document.getElementById('end-vanguard-rank-badge');
    if (rankBadgeEl) {
      rankBadgeEl.textContent = `${rankTier.icon} TIER ${rankTier.tier}: ${rankTier.title} • ${scoreTotal.toLocaleString()} RR (${rankTier.percentile})`;
    }
    const passportEl = document.getElementById('end-passport-code');
    if (passportEl) {
      passportEl.textContent = passportCode;
    }

    const shareText = `DEAD RECKONING // 100 DAYS\nOperative: ${s.survivorName} (${s.archetypeName})\nOutcome: ${victory ? 'EXTRACTED' : 'FALLEN'} on Day ${s.day}/100\nVanguard Rank: ${rankTier.title} (${scoreTotal.toLocaleString()} RR)\nPassport Code: ${passportCode}\nChallenge Link: ${challengeUrl}`;
    document.getElementById('end-share-preview').textContent = shareText;
  }

  /* ==================== GLOBAL WINDOW EXPORTS ==================== */
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.MAX_DAILY_AP = MAX_DAILY_AP;
  root.getGearById = getGearById;
  root.getGearRarityMeta = getGearRarityMeta;
  root.getEnemyCategoryStyle = getEnemyCategoryStyle;
  root.getCurrentTimeStage = getCurrentTimeStage;
  root.getPathogenIllnessState = getPathogenIllnessState;
  root.invalidateModifierCache = invalidateModifierCache;
  root.getEffectiveModifiers = getEffectiveModifiers;
  root.checkMilestoneRetentionPerks = checkMilestoneRetentionPerks;
  root.checkVitalsSpeechTriggers = checkVitalsSpeechTriggers;
  root.checkEndgameConditions = checkEndgameConditions;
  root.getBackpackCapacity = getBackpackCapacity;
  root.performStealthDiceCheck = performStealthDiceCheck;
  root.showD20RollOverlay = showD20RollOverlay;
  root.showToast = showToast;
  root.addChronicleEntry = addChronicleEntry;
  root.addLootLogEntry = addLootLogEntry;
  root.applyDeltaToState = applyDeltaToState;
  root.awardOrPromptGear = awardOrPromptGear;
  root.performCampAction = performCampAction;
  root.openDailyBriefingHub = openDailyBriefingHub;
  root.triggerQuickExplore = triggerQuickExplore;
  root.handleRoamChoice = handleRoamChoice;
  root.handleRoamRoomAction = handleRoamRoomAction;
  root.ensureExplorationMemory = ensureExplorationMemory;
  root.getOpsProgressionContext = getOpsProgressionContext;
  root.triggerOpsSlot4Action = triggerOpsSlot4Action;
  root.triggerOpsSlot5Action = triggerOpsSlot5Action;
  root.getMapWorldState = getMapWorldState;
  root.checkUnlockableMapZones = checkUnlockableMapZones;
  root.getCarriedFoodAmbushPenalty = getCarriedFoodAmbushPenalty;
  root.computeRouteAmbushRisk = computeRouteAmbushRisk;
  root.droneScanMapZone = droneScanMapZone;
  root.huntMapBoss = huntMapBoss;
  root.triggerQuickHunt = triggerQuickHunt;
  root.triggerQuickGatherEssentials = triggerQuickGatherEssentials;
  root.triggerQuickWaterCollect = triggerQuickGatherEssentials;
  root.triggerReinforceBaseCamp = triggerReinforceBaseCamp;
  root.triggerQuestOrScenarioOp = triggerQuestOrScenarioOp;
  root.startDungeonRaid = startDungeonRaid;
  root.handleDungeonWingAction = handleDungeonWingAction;
  root.descendDungeonFloor = descendDungeonFloor;
  root.extractDungeonRaid = extractDungeonRaid;
  root.openArmsBroker = openArmsBroker;
  root.resolveEventChoice = resolveEventChoice;
  root.continueSameDayEncounter = continueSameDayEncounter;
  root.advanceToNextDay = advanceToNextDay;
  root.travelToMapZone = travelToMapZone;
  root.startNewRun = startNewRun;
  root.resumeSavedRun = resumeSavedRun;
  root.selectSetupArchetype = selectSetupArchetype;
  root.selectSetupStartLocation = selectSetupStartLocation;
  root.initSetupScreen = initSetupScreen;
  root.triggerDay100ExtractionSituation = triggerDay100ExtractionSituation;

  root.__chooseEvent = resolveEventChoice;
  root.__equipPack = equipBackpackItem;
  root.__salvagePack = salvageBackpackItem;
  root.__selectMagazine = (idx) => {
    if (!state || typeof ensureAmmoPouchState !== 'function' || typeof getActiveWeaponAmmoSummary !== 'function') return;
    const p = ensureAmmoPouchState(state);
    const sum = getActiveWeaponAmmoSummary(state);
    if (sum.category === 'rifle') p.activeRifleMagIdx = clamp(idx, 0, p.rifleMags.length - 1);
    else p.activePistolClipIdx = clamp(idx, 0, p.pistolClips.length - 1);
    if (typeof renderUI === 'function') renderUI();
  };
  root.__buyOffer = buyMerchantOffer;
  root.__swapPackItem = (idx, newGearId) => {
    if (!state || !state.backpack) return;
    state.backpack[idx] = { id: newGearId, durability: 100 };
    const modal = document.getElementById('modal-loot-choice');
    if (modal) modal.classList.add('hidden');
    showToast('Swapped item into Tactical Pack.', true);
    if (typeof renderUI === 'function') renderUI();
  };
})();