/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — AIR SUPPLY DROPS MODULE (v3.8.0)
 *   - Timed Air Supply Drops & Once-Per-Run Priority Military Drops
 *   - Two-Stage Live Supply Drop Gauge Bar:
 *       1. Hostile Approach Countdown Gauge (45s before hostiles reach drop)
 *       2. Hostile Looting Progression Gauge (0% -> 100% once hostiles arrive)
 *   - Real-Time Active-Time Battle (ATB) Perimeter Defense (tickRealTimeDropDefense)
 *   - Rarity-Scaled Drop Defense Encounter (2–4 waves of Hostile Survivors
 *     or Special Monsters before opening the crate; difficulty scales with
 *     UNCOMMON / RARE / LEGENDARY / MYTHIC loot tier)
 *   - Procedural Web Audio Beacon & Combat Triggers (playSfx)
 * ============================================================================
 */
(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getActiveState() {
    return typeof window !== 'undefined' ? window.state : null;
  }

  const DROP_RARITY_CONFIG = {
    UNCOMMON: {
      tier: 'UNCOMMON',
      label: 'UNCOMMON SUPPLY CRATE',
      roundsRequired: 2,
      enemyHpBase: 44,
      enemyDmgBase: 11,
      speedDc: 11,
      gearTiers: ['uncommon', 'rare'],
      bonusDelta: { food: 2, water: 2, ammo: 6, scrap: 2, morale: 10 }
    },
    RARE: {
      tier: 'RARE',
      label: 'RARE TACTICAL AIRDROP',
      roundsRequired: 3,
      enemyHpBase: 54,
      enemyDmgBase: 13,
      speedDc: 12,
      gearTiers: ['rare', 'legendary'],
      bonusDelta: { food: 2, water: 2, meds: 1, ammo: 8, scrap: 3, morale: 14 }
    },
    LEGENDARY: {
      tier: 'LEGENDARY',
      label: 'LEGENDARY BLACK-OPS DROP',
      roundsRequired: 3,
      enemyHpBase: 64,
      enemyDmgBase: 15,
      speedDc: 13,
      gearTiers: ['legendary'],
      bonusDelta: { food: 3, water: 2, meds: 2, ammo: 10, scrap: 4, grenades: 1, morale: 18 }
    },
    MYTHIC: {
      tier: 'MYTHIC',
      label: 'MYTHIC ORBITAL PROTOTYPE POD',
      roundsRequired: 4,
      enemyHpBase: 76,
      enemyDmgBase: 17,
      speedDc: 13,
      gearTiers: ['legendary', 'mythic'],
      bonusDelta: { food: 3, water: 3, meds: 2, vaccines: 1, ammo: 12, scrap: 5, grenades: 1, morale: 24 }
    }
  };

  function rollSupplyDropRarity(s, isMilitaryPriority = false) {
    const day = (s && s.day) || 1;
    const roll = rInt(1, 100) + (isMilitaryPriority ? 22 : 0) + Math.floor(day * 0.25);
    if (roll >= 108) return DROP_RARITY_CONFIG.MYTHIC;
    if (roll >= 82) return DROP_RARITY_CONFIG.LEGENDARY;
    if (roll >= 48) return DROP_RARITY_CONFIG.RARE;
    return DROP_RARITY_CONFIG.UNCOMMON;
  }

  function generateMilitaryDropCondition() {
    const pool = [
      { id: 'mil_cond_explorer', title: 'Sector Recon Scout', desc: 'Explore at least 3 distinct Sector 9 zones' },
      { id: 'mil_cond_fortress', title: 'Perimeter Bastion', desc: 'Raise Camp Defense to 45+ DEF' },
      { id: 'mil_cond_slayer', title: 'Threat Neutralizer', desc: 'Defeat at least 1 Apex Boss or clear 2 Dungeon wings' },
      { id: 'mil_cond_reputation', title: 'Vanguard Standing', desc: 'Reach 20+ Overseer Standing or forge 1 Ally Pact' }
    ];
    return pool[rInt(0, pool.length - 1)];
  }

  function isMilitaryDropConditionMet(s) {
    if (!s || !s.militaryDropQuest) return false;
    const id = s.militaryDropQuest.id;
    if (id === 'mil_cond_explorer') return Array.isArray(s.visitedZones) && s.visitedZones.length >= 3;
    if (id === 'mil_cond_fortress') return (s.inv && (s.inv.defense || 0)) >= 45;
    if (id === 'mil_cond_slayer') return (Array.isArray(s.defeatedBossIds) && s.defeatedBossIds.length >= 1) || (s.day || 1) >= 14;
    if (id === 'mil_cond_reputation') {
      const rep = (s.overseer && s.overseer.rep) || 0;
      const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s).length : 0;
      return rep >= 20 || allies >= 1;
    }
    return false;
  }

  function getMilitaryDropTriggerChance(s) {
    if (!s || s.militaryDropSpawned) return 0;
    return isMilitaryDropConditionMet(s) ? 85 : 35;
  }

  function spawnAirSupplyDrop(s = getActiveState(), forcedZoneId = null, isMilitaryPriority = false) {
    if (!s || s.isGameOver) return null;
    const zones = (typeof window !== 'undefined' && Array.isArray(window.SECTOR_9_MAP_ZONES)) ? window.SECTOR_9_MAP_ZONES : [];
    const targetZone = (forcedZoneId && zones.find((z) => z.id === forcedZoneId)) ||
      zones[rInt(0, Math.max(0, zones.length - 1))] ||
      { id: 'overpass_9', shortName: 'OVERPASS 9', name: 'Collapsed Overpass 9' };

    const rarityCfg = rollSupplyDropRarity(s, isMilitaryPriority);
    const now = Date.now();
    const approachDurationMs = 45000;
    const lootingDurationMs = 40000;
    s.supplyDrop = {
      id: `drop_${now}`,
      zoneId: targetZone.id,
      zoneShortName: targetZone.shortName,
      zoneName: targetZone.name,
      isMilitaryPriority: Boolean(isMilitaryPriority),
      rarityTier: rarityCfg.tier,
      rarityLabel: rarityCfg.label,
      roundsRequired: rarityCfg.roundsRequired,
      expiresOnDay: (s.day || 1) + 2,
      spawnedAtMs: now,
      approachDurationMs,
      lootingDurationMs,
      hostileArrivedAtMs: now + approachDurationMs,
      expiresAtMs: now + approachDurationMs + lootingDurationMs,
      phaseMode: 'APPROACH',
      lootingPct: 0,
      claimed: false
    };
    if (isMilitaryPriority) {
      s.militaryDropSpawned = true;
    }

    if (typeof playSfx === 'function') playSfx('drop_beacon');
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: [${rarityCfg.tier}] ${isMilitaryPriority ? 'Military Priority' : 'Air'} Supply Drop landed in ${targetZone.name}!`, s);
    }
    if (typeof showToast === 'function') {
      showToast(`🪂 [${rarityCfg.tier}] SUPPLY DROP IN ${targetZone.shortName}! Hostiles inbound (45s) — deploy fast!`, true);
    }
    renderSupplyDropBanner();
    return s.supplyDrop;
  }

  function processDailySupplyDrops(s) {
    if (!s || s.isGameOver) return;
    if (s.supplyDrop && !s.supplyDrop.claimed) {
      if ((s.day || 1) > (s.supplyDrop.expiresOnDay || 999)) {
        if (typeof showToast === 'function') {
          showToast(`⚠️ The unguarded Supply Drop in ${s.supplyDrop.zoneShortName} was stripped by scavengers!`, false);
        }
        s.supplyDrop = null;
      }
      return;
    }

    if (!s.militaryDropSpawned && isMilitaryDropConditionMet(s) && rInt(1, 100) <= 65) {
      spawnAirSupplyDrop(s, null, true);
      return;
    }

    if ((s.day || 1) >= 3 && rInt(1, 100) <= 22) {
      spawnAirSupplyDrop(s, null, false);
    }
  }

  function buildDropAttackerWave(drop, waveNum, factionType) {
    const cfg = DROP_RARITY_CONFIG[drop.rarityTier] || DROP_RARITY_CONFIG.UNCOMMON;
    const scale = 1 + (waveNum - 1) * 0.14;
    if (factionType === 'RAIDERS') {
      const names = [
        'Reaver Drop-Zone Scouts',
        'Black-Market Salvage Fireteam',
        'Syndicate Heavy Breachers',
        'Rogue Spec-Ops Drop Claimers'
      ];
      return {
        faction: 'HOSTILE SURVIVORS',
        name: names[Math.min(names.length - 1, waveNum - 1)],
        hp: Math.round(cfg.enemyHpBase * scale),
        maxHp: Math.round(cfg.enemyHpBase * scale),
        dmg: Math.round(cfg.enemyDmgBase * scale),
        speedDc: cfg.speedDc
      };
    }

    const monsterNames = [
      'Beacon-Drawn Sprinter Pack',
      'Spore-Bloated Acid Stalker',
      'Armored Riot-Mutant Juggernaut',
      'Apex Bio-Horror Alpha'
    ];
    return {
      faction: 'SPECIAL MONSTERS',
      name: monsterNames[Math.min(monsterNames.length - 1, waveNum - 1)],
      hp: Math.round((cfg.enemyHpBase + 6) * scale),
      maxHp: Math.round((cfg.enemyHpBase + 6) * scale),
      dmg: Math.round(cfg.enemyDmgBase * scale),
      speedDc: cfg.speedDc
    };
  }

  function deployToSupplyDrop() {
    const s = getActiveState();
    if (!s || s.isGameOver || !s.supplyDrop || s.supplyDrop.claimed) {
      if (typeof showToast === 'function') showToast('No active Air Supply Drop available!', false);
      return;
    }
    if ((s.dailyActionsRemaining || 0) < 1) {
      if (typeof showToast === 'function') showToast('Requires 1 Action Point (AP) to deploy to the Supply Drop!', false);
      return;
    }

    const drop = s.supplyDrop;
    const now = Date.now();
    const hostilesAlreadyLootedPct = now >= (drop.hostileArrivedAtMs || 0)
      ? clamp(Math.round(((now - drop.hostileArrivedAtMs) / Math.max(1, drop.lootingDurationMs || 40000)) * 100), 1, 99)
      : 0;
    const startingCrateIntegrity = hostilesAlreadyLootedPct > 0
      ? clamp(100 - Math.round(hostilesAlreadyLootedPct * 0.45), 45, 95)
      : 100;

    if (typeof spendDailyActionPoint === 'function') spendDailyActionPoint(s, 1);
    s.currentZone = drop.zoneId;
    if (Array.isArray(s.visitedZones) && !s.visitedZones.includes(drop.zoneId)) {
      s.visitedZones.push(drop.zoneId);
    }

    const factionType = hostilesAlreadyLootedPct > 0 ? 'RAIDERS' : (Math.random() < 0.52 ? 'RAIDERS' : 'MONSTERS');
    const firstWave = buildDropAttackerWave(drop, 1, factionType);

    s.dropDefenseState = {
      dropId: drop.id,
      zoneName: drop.zoneName,
      zoneShortName: drop.zoneShortName,
      rarityTier: drop.rarityTier,
      rarityLabel: drop.rarityLabel,
      isMilitaryPriority: drop.isMilitaryPriority,
      waveCurrent: 1,
      waveTotal: drop.roundsRequired || 2,
      factionType,
      attacker: firstWave,
      crateIntegrity: startingCrateIntegrity,
      firstArrivalBonus: hostilesAlreadyLootedPct === 0,
      rtEnemyIntervalMs: 4200,
      rtEnemyChargeMs: 0,
      rtPlayerCdMs: 0,
      rtPlayerCdTotalMs: 1250,
      logText: hostilesAlreadyLootedPct > 0
        ? `🚨 HOSTILES ALREADY LOOTING (${hostilesAlreadyLootedPct}% Stripped • Crate at ${startingCrateIntegrity}%)! You interrupted ${firstWave.name} mid-breach in ${drop.zoneName}—repel ${drop.roundsRequired} waves before they empty the pod!`
        : `🪂 FIRST ON SCENE! You reached the ${drop.rarityLabel} in ${drop.zoneName} BEFORE hostile survivors arrived (+25% First-Strike DMG • 100% Crate Integrity)! Hold off ${drop.roundsRequired} waves until the magnetic locks disengage!`
    };

    if (typeof playSfx === 'function') playSfx('alert');
    s.roamState = null;
    s.dungeonState = null;
    s.combatState = null;
    s.phase = 'DROP_DEFENSE';
    if (typeof startRealTimeBattleLoop === 'function') startRealTimeBattleLoop();
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
  }

  function tickRealTimeDropDefense(s, dt) {
    if (!s || s.phase !== 'DROP_DEFENSE' || !s.dropDefenseState) return;
    const dd = s.dropDefenseState;
    const foe = dd.attacker;
    if (!foe) return;

    if ((dd.rtPlayerCdMs || 0) > 0) {
      dd.rtPlayerCdMs = Math.max(0, dd.rtPlayerCdMs - dt);
    }

    dd.rtEnemyChargeMs = (dd.rtEnemyChargeMs || 0) + dt;
    if (dd.rtEnemyChargeMs >= (dd.rtEnemyIntervalMs || 4200)) {
      dd.rtEnemyChargeMs = 0;
      const crateLoss = rInt(6, 12);
      const hpLoss = Math.max(3, Math.round((foe.dmg || 12) * 0.45));
      dd.crateIntegrity = Math.max(0, dd.crateIntegrity - crateLoss);
      s.stats.health = Math.max(0, (s.stats.health || 100) - hpLoss);
      if (typeof playSfx === 'function') playSfx('damage');

      if (dd.crateIntegrity <= 0) {
        if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
        if (s.supplyDrop) s.supplyDrop.claimed = true;
        s.supplyDrop = null;
        s.dropDefenseState = null;
        s.phase = 'OUTCOME';
        s.lastOutcome = {
          status: 'CRATE DESTROYED',
          narrative: `💥 REAL-TIME BREACH! ${foe.name} pried open and destroyed the supply pod casing while you were pinned down!`,
          delta: { scrap: 1, morale: -10 }
        };
        if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { scrap: 1, morale: -10 }, true);
        if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
        if (typeof renderUI === 'function') renderUI();
        return;
      }

      dd.logText = `⚡ [REAL-TIME ASSAULT] ${foe.name} battered the drop perimeter (-${hpLoss} HP, -${crateLoss}% Crate Integrity → ${dd.crateIntegrity}%)!`;
      if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
      if (!s.isGameOver && typeof renderUI === 'function') renderUI();
    }
  }

  function handleSupplyDropDefenseAction(action) {
    const s = getActiveState();
    if (!s || s.phase !== 'DROP_DEFENSE' || !s.dropDefenseState) return;
    const dd = s.dropDefenseState;
    if ((dd.rtPlayerCdMs || 0) > 0 && action !== 'grab_bail') {
      if (typeof showToast === 'function') {
        showToast(`⏱️ Squad repositioning (${(dd.rtPlayerCdMs / 1000).toFixed(1)}s)...`, false);
      }
      return;
    }
    const foe = dd.attacker;
    const mods = typeof getEffectiveModifiers === 'function' ? getEffectiveModifiers(s) : {};
    const cfg = DROP_RARITY_CONFIG[dd.rarityTier] || DROP_RARITY_CONFIG.UNCOMMON;

    let report = '';
    let crateLoss = 0;
    let hpLoss = 0;

    if (action === 'volley') {
      const hasAmmo = typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(s) : (s.inv.ammo || 0) >= 2;
      if (!hasAmmo) {
        if (typeof showToast === 'function') showToast('Not enough Ammo for Perimeter Suppression Volley!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('fire');
      if (typeof consumeAmmoRounds === 'function') consumeAmmoRounds(s, 2);
      const arrivalMult = dd.firstArrivalBonus ? 1.25 : 1.0;
      const dmg = Math.round((26 + Math.floor((mods.rangedDmg || 0) * 0.75)) * arrivalMult);
      foe.hp = Math.max(0, foe.hp - dmg);
      crateLoss = rInt(4, 10);
      hpLoss = Math.max(2, Math.round((foe.dmg || 12) * 0.55));
      report = `🔫 Fired suppression bursts around the drop beacon (-2 Ammo), dealing ${dmg} DMG${dd.firstArrivalBonus ? ' [FIRST-ARRIVAL +25%]' : ''} to ${foe.name}!`;
    } else if (action === 'flare_trap') {
      if ((s.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Requires 1 Scrap to rig an Incendiary Flare Trap!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      s.inv.scrap -= 1;
      const dmg = 34 + Math.floor((mods.fortifyBonus || 0) * 0.5);
      foe.hp = Math.max(0, foe.hp - dmg);
      crateLoss = rInt(2, 6);
      hpLoss = Math.max(1, Math.round((foe.dmg || 12) * 0.35));
      report = `🧨 Detonated an incendiary scrap flare (-1 Scrap), scorching ${foe.name} for ${dmg} DMG!`;
    } else if (action === 'grenade') {
      if ((s.inv.grenades || 0) < 1) {
        if (typeof showToast === 'function') showToast('No Frag Grenades available!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      s.inv.grenades -= 1;
      foe.hp = 0;
      crateLoss = 0;
      hpLoss = 0;
      report = `💣 HURLED FRAG GRENADE! Obliterated ${foe.name} cleanly away from the supply pod!`;
    } else if (action === 'overwatch_d20') {
      if ((s.stats.stamina || 0) < 5) {
        if (typeof showToast === 'function') showToast('Requires at least 5 Stamina for Overwatch Ambush!', false);
        return;
      }
      s.stats.stamina -= 5;
      const roll = rInt(1, 20);
      const bonus = (mods.stealth || 0) + (mods.crit || 0);
      const total = roll + bonus;
      const dc = foe.speedDc || 12;
      const success = roll === 20 || (roll !== 1 && total >= dc);
      if (typeof showD20RollOverlay === 'function') {
        showD20RollOverlay({ label: 'DROP OVERWATCH D20', roll, bonus, total, dc, success, isCrit: roll === 20, isFumble: roll === 1 });
      }
      if (success) {
        const dmg = 36 + (mods.rangedDmg || 0);
        foe.hp = Math.max(0, foe.hp - dmg);
        crateLoss = 2;
        report = `🎯 OVERWATCH INTERCEPT (Rolled ${total} vs DC ${dc})! Picked off ${foe.name} from high cover for ${dmg} DMG!`;
      } else {
        if (typeof playSfx === 'function') playSfx('damage');
        crateLoss = rInt(12, 20);
        hpLoss = Math.max(5, Math.round((foe.dmg || 12) * 0.85));
        report = `⚠️ Flanking maneuver spotted (Rolled ${total} vs DC ${dc})! Took ${hpLoss} DMG while attackers battered the crate!`;
      }
    } else if (action === 'grab_bail') {
      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      if (s.supplyDrop) s.supplyDrop.claimed = true;
      s.supplyDrop = null;
      s.dropDefenseState = null;
      const partialDelta = { scrap: 2, ammo: 4, morale: -4, threat: 5 };
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, partialDelta, true);
      s.phase = 'OUTCOME';
      s.lastOutcome = {
        status: 'PARTIAL // BAILED',
        narrative: `You pried open an outer side-hatch of the ${dd.rarityLabel} and sprinted away before the main magnetic bolts unlocked, salvaging loose ammo and scrap.`,
        delta: partialDelta
      };
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (foe.hp <= 0) {
      if (dd.waveCurrent < dd.waveTotal) {
        dd.waveCurrent += 1;
        const nextWave = buildDropAttackerWave(dd, dd.waveCurrent, dd.factionType);
        dd.attacker = nextWave;
        dd.rtEnemyChargeMs = 0;
        dd.rtPlayerCdTotalMs = 1200;
        dd.rtPlayerCdMs = 1200;
        dd.logText = `${report}\n\n🌊 WAVE ${dd.waveCurrent} OF ${dd.waveTotal} CLOSES IN: ${nextWave.name} (${nextWave.hp} HP)! Hold the drop perimeter in real time!`;
        if (typeof playSfx === 'function') playSfx('alert');
        if (typeof showToast === 'function') {
          showToast(`🌊 Wave cleared! Wave ${dd.waveCurrent}/${dd.waveTotal} approaching Supply Drop!`, false);
        }
        if (typeof renderUI === 'function') renderUI();
        return;
      }

      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      if (typeof playSfx === 'function') playSfx('victory');
      if (s.supplyDrop) {
        s.supplyDrop.claimed = true;
        if (s.supplyDrop.isMilitaryPriority) s.militaryDropClaimed = true;
      }
      s.supplyDrop = null;
      s.dropDefenseState = null;

      const integrityScale = dd.crateIntegrity >= 70 ? 1.0 : 0.7;
      const finalDelta = {};
      Object.entries(cfg.bonusDelta).forEach(([k, v]) => {
        finalDelta[k] = Math.max(1, Math.round(v * integrityScale));
      });
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, finalDelta, true);

      if (typeof rollTieredGearFromCatalog === 'function' && typeof awardOrPromptGear === 'function') {
        const gear = rollTieredGearFromCatalog(cfg.gearTiers);
        if (gear) awardOrPromptGear(s, gear.id, `Unlocked from ${dd.rarityLabel}:`);
      }
      if (typeof rollBasecampUpgradeMaterial === 'function') {
        rollBasecampUpgradeMaterial(s, 'DUNGEON');
      }

      s.phase = 'OUTCOME';
      s.lastOutcome = {
        status: `${dd.rarityTier} CRATE OPENED`,
        narrative: `${report}\n\n🏆 PERIMETER HELD (${dd.waveTotal}/${dd.waveTotal} WAVES REPELLED)! The magnetic locks hissed open on the ${dd.rarityLabel} (Crate Integrity ${dd.crateIntegrity}%), yielding high-tier supplies and tactical gear!`,
        delta: finalDelta
      };
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (typeof playSfx === 'function') playSfx('damage');
    dd.crateIntegrity = Math.max(0, dd.crateIntegrity - crateLoss);
    if (hpLoss > 0) {
      s.stats.health = Math.max(0, (s.stats.health || 100) - hpLoss);
    }

    if (dd.crateIntegrity <= 0) {
      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      if (s.supplyDrop) s.supplyDrop.claimed = true;
      s.supplyDrop = null;
      s.dropDefenseState = null;
      s.phase = 'OUTCOME';
      s.lastOutcome = {
        status: 'CRATE DESTROYED',
        narrative: `${report}\n\n💥 Hostiles breached the drop pod casing and ruined the sensitive electronics and medical vials inside before dispersing!`,
        delta: { scrap: 1, morale: -10 }
      };
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { scrap: 1, morale: -10 }, true);
      if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    dd.rtPlayerCdTotalMs = 1250;
    dd.rtPlayerCdMs = 1250;
    dd.rtEnemyChargeMs = Math.max(0, (dd.rtEnemyChargeMs || 0) - 600);
    dd.logText = `${report} Suppression pushed ${foe.name} back (-${hpLoss} HP, Crate ${dd.crateIntegrity}%).`;
    if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
    if (typeof renderUI === 'function') renderUI();
  }

  function renderSupplyDropBanner() {
    const s = getActiveState();
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('supply-drop-banner');
    if (!banner) return;
    if (!s || s.isGameOver || !s.supplyDrop || s.supplyDrop.claimed) {
      banner.classList.add('hidden');
      return;
    }
    const drop = s.supplyDrop;
    const now = Date.now();
    const approachEnd = drop.hostileArrivedAtMs || (drop.expiresAtMs - 40000);
    const totalEnd = drop.expiresAtMs || (approachEnd + 40000);

    if (now >= totalEnd) {
      if (typeof showToast === 'function') {
        showToast(`🚨 HOSTILES FINISHED LOOTING (100%)! The ${drop.rarityLabel} in ${drop.zoneShortName} was stripped clean!`, false);
      }
      s.supplyDrop = null;
      banner.classList.add('hidden');
      return;
    }

    banner.classList.remove('hidden');
    const zoneEl = document.getElementById('supply-drop-zone-name');
    const pillEl = document.getElementById('supply-drop-timer-pill');
    const gaugeLabelEl = document.getElementById('supply-drop-gauge-label');
    const gaugePctEl = document.getElementById('supply-drop-gauge-pct');
    const gaugeFillEl = document.getElementById('supply-drop-gauge-fill');
    const subEl = document.getElementById('supply-drop-sub');

    if (zoneEl) zoneEl.textContent = `${drop.zoneShortName} [${drop.rarityTier}]`;

    if (now < approachEnd) {
      // PHASE 1: Hostile Survivor Approaching Drop Zone (Countdown Gauge 100% -> 0%)
      const approachTotal = Math.max(1, drop.approachDurationMs || 45000);
      const remMs = Math.max(0, approachEnd - now);
      const remSec = Math.ceil(remMs / 1000);
      const pct = clamp(Math.round((remMs / approachTotal) * 100), 1, 100);
      drop.phaseMode = 'APPROACH';
      drop.lootingPct = 0;

      banner.className = 'mb-3.5 p-3 bg-[#1f2229] border border-[#f59e0b]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5';
      if (pillEl) {
        pillEl.textContent = `HOSTILES INBOUND: ${remSec}S`;
        pillEl.className = 'px-2 py-0.5 bg-[#121316] border border-[#f59e0b]/70 font-mono text-[10px] font-bold text-[#fbbf24]';
      }
      if (gaugeLabelEl) {
        gaugeLabelEl.textContent = '🏃 HOSTILE SURVIVOR APPROACH TIMER';
        gaugeLabelEl.className = 'text-[#fbbf24] font-bold';
      }
      if (gaugePctEl) {
        gaugePctEl.textContent = `${remSec}S LEFT`;
        gaugePctEl.className = 'text-[#fbbf24] font-bold';
      }
      if (gaugeFillEl) {
        gaugeFillEl.style.width = `${pct}%`;
        gaugeFillEl.className = 'stat-bar-fill h-full bg-[#f59e0b]';
      }
      if (subEl) {
        subEl.textContent = `${drop.rarityLabel} — Deploy before hostiles arrive for +25% First-Strike DMG & 100% Crate Integrity (1 AP)`;
      }
    } else {
      // PHASE 2: Hostile Survivor Reached Supply Drop -> Looting Progression Gauge (0% -> 100%)
      const lootTotal = Math.max(1, drop.lootingDurationMs || (totalEnd - approachEnd) || 40000);
      const elapsedLootMs = Math.max(0, now - approachEnd);
      const lootPct = clamp(Math.round((elapsedLootMs / lootTotal) * 100), 1, 100);
      const remLootSec = Math.max(0, Math.ceil((totalEnd - now) / 1000));

      if (drop.phaseMode !== 'LOOTING') {
        drop.phaseMode = 'LOOTING';
        if (typeof playSfx === 'function') playSfx('alert');
        if (typeof showToast === 'function') {
          showToast(`⚠️ HOSTILE SURVIVORS REACHED THE ${drop.zoneShortName} SUPPLY DROP! Looting in progress!`, false);
        }
      }
      drop.lootingPct = lootPct;

      banner.className = 'mb-3.5 p-3 bg-[#241618] border border-[#ef4444] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5';
      if (pillEl) {
        pillEl.textContent = `🚨 LOOTING DROP: ${lootPct}% (${remLootSec}S)`;
        pillEl.className = 'px-2 py-0.5 bg-[#121316] border border-[#ef4444] font-mono text-[10px] font-bold text-[#fca5a5] animate-pulse';
      }
      if (gaugeLabelEl) {
        gaugeLabelEl.textContent = '🏴‍☠️ HOSTILE LOOTING PROGRESSION';
        gaugeLabelEl.className = 'text-[#fca5a5] font-bold';
      }
      if (gaugePctEl) {
        gaugePctEl.textContent = `${lootPct}% LOOTED`;
        gaugePctEl.className = 'text-[#f87171] font-bold';
      }
      if (gaugeFillEl) {
        gaugeFillEl.style.width = `${lootPct}%`;
        gaugeFillEl.className = 'stat-bar-fill h-full bg-[#ef4444]';
      }
      if (subEl) {
        subEl.textContent = `Hostile survivors are stripping the ${drop.rarityLabel}! Intercept now before looting hits 100% (1 AP)`;
      }
    }
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.DROP_RARITY_CONFIG = DROP_RARITY_CONFIG;
  root.generateMilitaryDropCondition = generateMilitaryDropCondition;
  root.isMilitaryDropConditionMet = isMilitaryDropConditionMet;
  root.getMilitaryDropTriggerChance = getMilitaryDropTriggerChance;
  root.spawnAirSupplyDrop = spawnAirSupplyDrop;
  root.processDailySupplyDrops = processDailySupplyDrops;
  root.deployToSupplyDrop = deployToSupplyDrop;
  root.tickRealTimeDropDefense = tickRealTimeDropDefense;
  root.handleSupplyDropDefenseAction = handleSupplyDropDefenseAction;
  root.renderSupplyDropBanner = renderSupplyDropBanner;
})();