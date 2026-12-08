/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — COMBAT ENGINE MODULE (v4.5.0)
 * Real-Time Active-Time Battle (ATB) + High-Tension Telegraph Tactical Loop:
 *   - Real-Time Enemy Strike Charge Bar & Player Action Cooldown (GCD)
 *   - Unified Real-Time Tick Driver across COMBAT, INVASION & DROP_DEFENSE
 *   - Critical Headshot Portrait Flash & Player Damage Screen Vignette Pulse
 *   - Animated Reload / Magazine Swap Progress Integration
 *   - Zone Access Panel 4-Digit PIN Code Drops from Hostiles & Bosses
 *   - Enemy Intent Telegraphs (LUNGE_BITE, AIMED_SHOT, GUARD_BRACE, FRENZIED_SWARM)
 *   - Engagement Range Bands (CLOSE 0-5M vs MID 15M)
 *   - 3-Way Tactical Combat Stances (SNAP, FOCUS AIM, GUARD & RIPOSTE)
 *   - Progressive Pathogen Illness Effects (Hallucinations, Vertigo & Delirium)
 *   - Procedural Web Audio Combat Sound Triggers (playSfx)
 *   - In-Combat Emergency Medkit / Bandage / Antiviral Action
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

  function resolveGear(gearId) {
    if (!gearId) return null;
    if (typeof window !== 'undefined' && typeof window.getGearById === 'function') {
      return window.getGearById(gearId);
    }
    const map = typeof window !== 'undefined' ? window.GEAR_BY_ID : null;
    return (map && map.get(gearId)) || null;
  }

  /* ==================== ENEMY TELEGRAPHS & ENGAGEMENT RANGE ==================== */
  const ENEMY_TELEGRAPHS = {
    LUNGE_BITE: {
      id: 'LUNGE_BITE',
      icon: '🦷',
      label: 'LUNGE & BITE WIND-UP',
      hint: 'High bite/bleed risk! Guard/Riposte, Decoy Stun, or Break Contact.',
      counterAction: 'decoy',
      dmgMult: 1.25,
      extraBiteChance: 28
    },
    AIMED_SHOT: {
      id: 'AIMED_SHOT',
      icon: '🎯',
      label: 'LASER-SIGHTED AIM',
      hint: 'Lining up a heavy ranged shot! Suppress with Fire or Guard.',
      counterAction: 'fire',
      dmgMult: 1.3,
      extraBiteChance: 0
    },
    GUARD_BRACE: {
      id: 'GUARD_BRACE',
      icon: '🛡️',
      label: 'RIOT BRACE & COVER',
      hint: 'Hunkered down (-45% Ranged DMG taken). Melee or Decoy breaks guard!',
      counterAction: 'melee',
      dmgMult: 0.75,
      rangedArmorMult: 0.55,
      extraBiteChance: 0
    },
    FRENZIED_SWARM: {
      id: 'FRENZIED_SWARM',
      icon: '🌊',
      label: 'FRENZIED PACK SURGE',
      hint: 'Relentless multi-strike rush! Frag Grenade, Decoy, or Guard holds the line.',
      counterAction: 'grenade',
      dmgMult: 1.15,
      extraBiteChance: 15
    }
  };

  function rollNextEnemyTelegraph(foe, rangeBand = 'CLOSE') {
    if (!foe) return ENEMY_TELEGRAPHS.LUNGE_BITE;
    const isHuman = isHostileSurvivorFoe(foe);
    const hay = `${foe.category || ''} ${foe.tier || ''} ${foe.name || ''}`.toUpperCase();

    if (isHuman) {
      const roll = rInt(1, 100);
      if (roll <= 48) return ENEMY_TELEGRAPHS.AIMED_SHOT;
      if (roll <= 80) return ENEMY_TELEGRAPHS.GUARD_BRACE;
      return ENEMY_TELEGRAPHS.LUNGE_BITE;
    }

    if (hay.includes('HORDE') || hay.includes('SWARM') || hay.includes('PACK')) {
      return rInt(1, 100) <= 60 ? ENEMY_TELEGRAPHS.FRENZIED_SWARM : ENEMY_TELEGRAPHS.LUNGE_BITE;
    }

    if (rangeBand === 'MID' && rInt(1, 100) <= 35) {
      return ENEMY_TELEGRAPHS.GUARD_BRACE;
    }
    return rInt(1, 100) <= 68 ? ENEMY_TELEGRAPHS.LUNGE_BITE : ENEMY_TELEGRAPHS.FRENZIED_SWARM;
  }

  function isHostileSurvivorFoe(foe) {
    if (!foe) return false;
    const hay = `${foe.category || ''} ${foe.tier || ''} ${foe.name || ''}`.toUpperCase();
    return (
      hay.includes('HOSTILE SURVIVOR') ||
      hay.includes('RAIDER') ||
      hay.includes('SNIPER') ||
      hay.includes('BANDIT') ||
      hay.includes('CORSAIR') ||
      hay.includes('SPEC-OPS') ||
      hay.includes('MERCENARY') ||
      hay.includes('SMUGGLER') ||
      hay.includes('ENFORCER') ||
      hay.includes('WARLORD') ||
      hay.includes('SYNDICATE')
    );
  }

  function computeHostileSurvivorDodgeChance(s, foe, attackType = 'melee') {
    if (!foe || !isHostileSurvivorFoe(foe)) return 0;
    if (s && s.combatState && (s.combatState.stunnedRounds || 0) > 0) return 0;

    const speedBonus = Math.max(0, ((foe.speedDC || 11) - 11) * 4);
    const bossBonus = foe.isBoss ? 8 : 0;
    const fatigueBonus = (s && s.stats && (s.stats.fatigue || 0) >= 55) ? 6 : 0;
    const pressureBonus = (s && s.stats && (s.stats.pressure || 0) >= 60) ? 4 : 0;

    if (attackType === 'melee') {
      return clamp(22 + speedBonus + bossBonus + fatigueBonus + pressureBonus, 15, 45);
    }
    return clamp(8 + Math.round(speedBonus * 0.6) + (foe.isBoss ? 5 : 0), 5, 22);
  }

  function getWeaponBaseAccuracy(wpn) {
    if (!wpn) return 70;
    if (typeof wpn.baseAcc === 'number') return wpn.baseAcc;
    const typeMap = {
      SHOTGUN: 84,
      PISTOL: 80,
      BOW: 79,
      SMG: 78,
      GAUSS: 82,
      CARBINE: 76,
      RIFLE: 75,
      THROWN: 74,
      MARKSMAN: 72,
      IMPROVISED: 66
    };
    const wType = String(wpn.weaponType || '').toUpperCase();
    if (typeMap[wType]) return typeMap[wType];
    const nameHay = String(wpn.name || '').toUpperCase();
    if (nameHay.includes('SHOTGUN') || nameHay.includes('COACH')) return 84;
    if (nameHay.includes('BOW')) return 79;
    if (nameHay.includes('DMR') || nameHay.includes('SNIPER') || nameHay.includes('MARKSMAN')) return 72;
    if (nameHay.includes('PISTOL') || nameHay.includes('9MM') || nameHay.includes('SMG')) return 80;
    if (nameHay.includes('CARBINE') || nameHay.includes('RIFLE')) return 76;
    return 68;
  }

  function computeRangedHitChance(s, foe = null) {
    if (!s) return { chance: 75, pressurePenalty: 0, pressureReasons: [], weaponType: 'RANGED' };
    const mods = typeof getEffectiveModifiers === 'function' ? getEffectiveModifiers(s) : {};
    const wpn = resolveGear(s.equipped && s.equipped.weaponId) || { baseAcc: 70, weaponType: 'SIDEARM' };
    const wType = String(wpn.weaponType || '').toUpperCase();
    const cmb = s.combatState || {};
    const stance = cmb.stance || 'SNAP';
    const rangeBand = cmb.rangeBand || 'CLOSE';

    let chance = getWeaponBaseAccuracy(wpn) + (mods.accuracy || 0);

    if (stance === 'FOCUS') chance += 16;
    else if (stance === 'GUARD') chance -= 8;

    if (rangeBand === 'MID') {
      if (['RIFLE', 'CARBINE', 'MARKSMAN', 'BOW', 'GAUSS'].includes(wType)) chance += 8;
      else if (wType === 'SHOTGUN') chance -= 12;
    } else if (rangeBand === 'CLOSE') {
      if (wType === 'SHOTGUN' || wType === 'PISTOL' || wType === 'SMG') chance += 6;
      else if (wType === 'MARKSMAN') chance -= 8;
    }

    let pressurePenalty = 0;
    const pressureReasons = [];

    if ((s.stats.health ?? 100) <= 25) {
      pressurePenalty += 14;
      pressureReasons.push('Critical Wounds');
    } else if ((s.stats.health ?? 45) <= 45) {
      pressurePenalty += 7;
      pressureReasons.push('Injured Tremor');
    }

    if ((s.stats.stamina ?? 85) <= 25) {
      pressurePenalty += 7;
      pressureReasons.push('Fatigue Sway');
    }

    if ((s.equipped && (s.equipped.weaponDurability ?? 100)) < 50) {
      pressurePenalty += 6;
      pressureReasons.push('Worn Barrel');
    }

    const weather = s.weather || {};
    if ((weather.wpnAccPenalty || 0) > 0) {
      pressurePenalty += weather.wpnAccPenalty;
      pressureReasons.push(weather.profileId === 'freezing' || weather.profileId === 'chilly' ? 'Sub-Zero Cold' : 'Barrel Heat');
    }

    if (foe) {
      if (foe.isBoss) {
        pressurePenalty += 8;
        pressureReasons.push('Apex Boss Pressure');
      }
      if ((foe.speedDC || 10) >= 13) {
        pressurePenalty += 6;
        pressureReasons.push('Evasive Target');
      }
      if ((cmb.round || 1) >= 4) {
        pressurePenalty += 4;
        pressureReasons.push('Sustained Firefight');
      }
    }

    if ((cmb.hallucinationAimPenalty || 0) > 0) {
      pressurePenalty += cmb.hallucinationAimPenalty;
      pressureReasons.push('Hallucination Double-Vision');
    }

    chance = clamp(Math.round(chance - pressurePenalty), 22, 97);
    return {
      chance,
      pressurePenalty,
      pressureReasons,
      weaponType: wType || 'RANGED'
    };
  }

  function triggerCombatImpactShake() {
    if (typeof document === 'undefined') return;
    const card = document.getElementById('combat-enemy-card');
    if (!card) return;
    card.classList.remove('combat-shake');
    void card.offsetWidth;
    card.classList.add('combat-shake');
  }

  function triggerEnemyCritFlash() {
    if (typeof document === 'undefined') return;
    const frame = document.getElementById('combat-enemy-portrait-frame');
    if (!frame) return;
    frame.classList.remove('combat-crit-flash');
    void frame.offsetWidth;
    frame.classList.add('combat-crit-flash');
  }

  function triggerPlayerDamageVignette() {
    if (typeof document === 'undefined') return;
    const scr = document.getElementById('screen-game');
    if (!scr) return;
    scr.classList.remove('screen-damage-pulse');
    void scr.offsetWidth;
    scr.classList.add('screen-damage-pulse');
  }

  /* ==================== REAL-TIME ACTIVE-TIME BATTLE (ATB) LOOP ==================== */
  let realTimeBattleTimerId = null;
  let lastRealTimeTickMs = 0;

  function getEnemyRealTimeIntervalMs(foe) {
    if (!foe) return 4000;
    const speed = foe.speedDC || 11;
    return foe.isBoss ? 3400 : speed >= 13 ? 3300 : speed >= 12 ? 3800 : 4300;
  }

  function startRealTimeBattleLoop() {
    if (realTimeBattleTimerId) return;
    lastRealTimeTickMs = Date.now();
    realTimeBattleTimerId = setInterval(tickRealTimeBattle, 100);
  }

  function stopRealTimeBattleLoop() {
    if (realTimeBattleTimerId) {
      clearInterval(realTimeBattleTimerId);
      realTimeBattleTimerId = null;
    }
  }

  function updateRealTimeGaugeBars(s) {
    if (typeof document === 'undefined' || !s) return;
    if (s.phase === 'COMBAT' && s.combatState) {
      const cmb = s.combatState;
      const eBar = document.getElementById('cmb-rt-enemy-bar');
      const eSec = document.getElementById('cmb-rt-enemy-sec');
      const eLbl = document.getElementById('cmb-rt-enemy-label');
      const pBar = document.getElementById('cmb-rt-player-bar');
      const pSec = document.getElementById('cmb-rt-player-sec');

      const stunned = (cmb.stunnedRounds || 0) > 0;
      const ePct = stunned ? 0 : clamp(Math.round(((cmb.rtEnemyChargeMs || 0) / Math.max(1, cmb.rtEnemyIntervalMs || 4000)) * 100), 0, 100);
      const remEnemySec = stunned ? 0 : Math.max(0, ((cmb.rtEnemyIntervalMs || 4000) - (cmb.rtEnemyChargeMs || 0)) / 1000).toFixed(1);

      if (eBar) {
        eBar.style.width = `${ePct}%`;
        eBar.className = `h-full transition-none ${stunned ? 'bg-[#4ade80]' : ePct >= 75 ? 'bg-[#ef4444] animate-pulse' : 'bg-[#f59e0b]'}`;
      }
      if (eSec) eSec.textContent = stunned ? 'STUNNED' : `${remEnemySec}S`;
      if (eLbl) eLbl.textContent = stunned ? '💫 STUN RECOVERY' : ePct >= 75 ? '🚨 STRIKE IMMINENT!' : '⏱️ HOSTILE STRIKE TIMER';

      const cdTotal = Math.max(1, cmb.rtPlayerCdTotalMs || 1200);
      const cdRem = Math.max(0, cmb.rtPlayerCdMs || 0);
      const pReadyPct = clamp(Math.round(((cdTotal - cdRem) / cdTotal) * 100), 0, 100);
      if (pBar) {
        pBar.style.width = `${pReadyPct}%`;
        pBar.className = `h-full transition-none ${cdRem > 0 ? 'bg-[#38bdf8]' : 'bg-[#22c55e]'}`;
      }
      if (pSec) pSec.textContent = cdRem > 0 ? `${(cdRem / 1000).toFixed(1)}S` : 'READY';
    } else if (s.phase === 'INVASION' && s.invasionState) {
      const inv = s.invasionState;
      const eBar = document.getElementById('inv-rt-enemy-bar');
      const eSec = document.getElementById('inv-rt-enemy-sec');
      const pBar = document.getElementById('inv-rt-player-bar');
      const pSec = document.getElementById('inv-rt-player-sec');

      const ePct = clamp(Math.round(((inv.rtEnemyChargeMs || 0) / Math.max(1, inv.rtEnemyIntervalMs || 4500)) * 100), 0, 100);
      const remEnemySec = Math.max(0, ((inv.rtEnemyIntervalMs || 4500) - (inv.rtEnemyChargeMs || 0)) / 1000).toFixed(1);
      if (eBar) eBar.style.width = `${ePct}%`;
      if (eSec) eSec.textContent = `${remEnemySec}S`;

      const cdTotal = Math.max(1, inv.rtPlayerCdTotalMs || 1300);
      const cdRem = Math.max(0, inv.rtPlayerCdMs || 0);
      const pReadyPct = clamp(Math.round(((cdTotal - cdRem) / cdTotal) * 100), 0, 100);
      if (pBar) {
        pBar.style.width = `${pReadyPct}%`;
        pBar.className = `h-full transition-none ${cdRem > 0 ? 'bg-[#38bdf8]' : 'bg-[#22c55e]'}`;
      }
      if (pSec) pSec.textContent = cdRem > 0 ? `${(cdRem / 1000).toFixed(1)}S` : 'READY';
    } else if (s.phase === 'DROP_DEFENSE' && s.dropDefenseState) {
      const dd = s.dropDefenseState;
      const eBar = document.getElementById('drop-rt-enemy-bar');
      const eSec = document.getElementById('drop-rt-enemy-sec');
      const pBar = document.getElementById('drop-rt-player-bar');
      const pSec = document.getElementById('drop-rt-player-sec');

      const ePct = clamp(Math.round(((dd.rtEnemyChargeMs || 0) / Math.max(1, dd.rtEnemyIntervalMs || 4200)) * 100), 0, 100);
      const remEnemySec = Math.max(0, ((dd.rtEnemyIntervalMs || 4200) - (dd.rtEnemyChargeMs || 0)) / 1000).toFixed(1);
      if (eBar) eBar.style.width = `${ePct}%`;
      if (eSec) eSec.textContent = `${remEnemySec}S`;

      const cdTotal = Math.max(1, dd.rtPlayerCdTotalMs || 1250);
      const cdRem = Math.max(0, dd.rtPlayerCdMs || 0);
      const pReadyPct = clamp(Math.round(((cdTotal - cdRem) / cdTotal) * 100), 0, 100);
      if (pBar) {
        pBar.style.width = `${pReadyPct}%`;
        pBar.className = `h-full transition-none ${cdRem > 0 ? 'bg-[#38bdf8]' : 'bg-[#22c55e]'}`;
      }
      if (pSec) pSec.textContent = cdRem > 0 ? `${(cdRem / 1000).toFixed(1)}S` : 'READY';
    }
  }

  function tickRealTimeBattle() {
    const s = getActiveState();
    const now = Date.now();
    const dt = Math.min(350, Math.max(50, now - (lastRealTimeTickMs || now)));
    lastRealTimeTickMs = now;

    if (!s || s.isGameOver) {
      stopRealTimeBattleLoop();
      return;
    }

    const activePhases = ['COMBAT', 'INVASION', 'DROP_DEFENSE'];
    if (!activePhases.includes(s.phase)) {
      stopRealTimeBattleLoop();
      return;
    }

    if (typeof document !== 'undefined') {
      const lootModal = document.getElementById('modal-loot-choice');
      const confirmModal = document.getElementById('modal-confirm');
      if ((lootModal && !lootModal.classList.contains('hidden')) || (confirmModal && !confirmModal.classList.contains('hidden'))) {
        return;
      }
    }

    if (s.phase === 'COMBAT' && s.combatState) {
      const cmb = s.combatState;
      const foe = cmb.enemy;
      if (!foe) return;

      if ((cmb.rtPlayerCdMs || 0) > 0) {
        cmb.rtPlayerCdMs = Math.max(0, cmb.rtPlayerCdMs - dt);
      }

      if ((cmb.stunnedRounds || 0) > 0) {
        cmb.rtStunMs = (cmb.rtStunMs || 2800) - dt;
        if (cmb.rtStunMs <= 0) {
          cmb.stunnedRounds = 0;
          cmb.rtEnemyChargeMs = 0;
          cmb.enemyLog = `💫 ${foe.name} shook off the stun and resumed attacking!`;
          if (typeof renderUI === 'function') renderUI();
        }
      } else {
        cmb.rtEnemyIntervalMs = cmb.rtEnemyIntervalMs || getEnemyRealTimeIntervalMs(foe);
        cmb.rtEnemyChargeMs = (cmb.rtEnemyChargeMs || 0) + dt;
        if (cmb.rtEnemyChargeMs >= cmb.rtEnemyIntervalMs) {
          cmb.rtEnemyChargeMs = 0;
          const strikeReport = resolveEnemyStrikeOnPlayer(s, foe, false);
          if ((cmb.enemyIntent && (cmb.enemyIntent.id === 'LUNGE_BITE' || cmb.enemyIntent.id === 'FRENZIED_SWARM'))) {
            cmb.rangeBand = 'CLOSE';
          }
          cmb.round += 1;
          cmb.enemyIntent = rollNextEnemyTelegraph(foe, cmb.rangeBand);
          cmb.enemyLog = `⚡ [REAL-TIME STRIKE] ${strikeReport}`;
          cmb.logText = `${cmb.playerLog || ''}\n${cmb.enemyLog}`;

          if (foe.hp <= 0) {
            handleCombatAction('__riposte_check');
            return;
          }
          if (typeof checkVitalsSpeechTriggers === 'function') checkVitalsSpeechTriggers(s);
          if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
          if (!s.isGameOver && typeof renderUI === 'function') renderUI();
          return;
        }
      }
      updateRealTimeGaugeBars(s);
    } else if (s.phase === 'INVASION' && s.invasionState && typeof tickRealTimeInvasion === 'function') {
      tickRealTimeInvasion(s, dt);
      updateRealTimeGaugeBars(s);
    } else if (s.phase === 'DROP_DEFENSE' && s.dropDefenseState && typeof tickRealTimeDropDefense === 'function') {
      tickRealTimeDropDefense(s, dt);
      updateRealTimeGaugeBars(s);
    }
  }

  function resolveEnemyStrikeOnPlayer(s, foe, isPreemptive = false) {
    const cmb = s.combatState || {};
    const stance = cmb.stance || 'SNAP';
    const telegraph = cmb.enemyIntent || ENEMY_TELEGRAPHS.LUNGE_BITE;

    const arm = resolveGear(s.equipped && s.equipped.armorId) || { dmgReduce: 3, infResist: 10 };
    const isNight = typeof getCurrentTimeStage === 'function' ? getCurrentTimeStage(s).isNight : false;
    const nightDmgBonus = isNight ? 2 : 0;
    const telegraphMult = isPreemptive ? 1.0 : (telegraph.dmgMult || 1.0);
    const stanceIncomingMult = isPreemptive ? 1.0 : (stance === 'GUARD' ? 0.5 : stance === 'FOCUS' ? 1.2 : 1.0);

    const rawEnemyDmg = Math.round(((foe.dmg || 12) + nightDmgBonus) * telegraphMult);
    const armorMit = arm.dmgReduce || 0;
    const defMit = Math.floor((s.inv.defense || 0) / 15);
    let netDmg = Math.max(1, Math.round((rawEnemyDmg - armorMit - defMit) * stanceIncomingMult));

    const critChance = isPreemptive ? 22 : (stance === 'GUARD' ? 3 : 10);
    const isEnemyCrit = rInt(1, 100) <= critChance;
    if (isEnemyCrit) {
      netDmg = Math.round(netDmg * 1.5);
    }

    s.stats.health = Math.max(0, s.stats.health - netDmg);
    if (s.equipped) {
      s.equipped.armorDurability = Math.max(0, (s.equipped.armorDurability ?? 100) - (isEnemyCrit ? 4 : 2));
    }

    let infLog = '';
    let biteLog = '';
    if ((foe.infRisk || 0) > 0 && stance !== 'GUARD') {
      const effectiveInfChance = Math.max(4, foe.infRisk - Math.round((arm.infResist || 0) * 0.35));
      if (rInt(1, 100) <= effectiveInfChance) {
        const baseInfAdd = rInt(5, 10);
        const biteMult = (s.flags && s.flags.bitten) ? 2 : 1;
        const infAdd = baseInfAdd * biteMult;
        s.stats.infection = clamp(s.stats.infection + infAdd, 0, 100);
        infLog = ` (+${infAdd}% Infection${biteMult > 1 ? ' [2X BITE]' : ''}!)`;

        const extraBite = isPreemptive ? 10 : (telegraph.extraBiteChance || 0);
        const biteRollChance = clamp(Math.round(effectiveInfChance * 0.65) + extraBite + (isEnemyCrit ? 15 : 0), 10, 68);
        if (s.flags && !s.flags.bitten && rInt(1, 100) <= biteRollChance) {
          s.flags.bitten = true;
          biteLog = ' 🦷 BITTEN! (2X Infection Gain — Only Antiviral Vaccine can cure!)';
        }
      }
    }

    if (typeof playSfx === 'function') {
      playSfx(biteLog ? 'bite' : 'damage');
    }

    if (stance !== 'GUARD' && (netDmg >= 12 || isEnemyCrit) && Math.random() < 0.4) {
      s.flags.bleeding = true;
    }

    let riposteLog = '';
    if (!isPreemptive && stance === 'GUARD' && (telegraph.id === 'LUNGE_BITE' || telegraph.id === 'FRENZIED_SWARM')) {
      const wpn = resolveGear(s.equipped && s.equipped.weaponId) || { meleeDmg: 20 };
      const riposteDmg = Math.max(10, Math.round((wpn.meleeDmg || 20) * 0.75));
      foe.hp = Math.max(0, foe.hp - riposteDmg);
      riposteLog = ` 🛡️ COUNTER-RIPOSTE! Blocked bite & slashed back for ${riposteDmg} DMG!`;
    }

    const roundPressure = (isPreemptive ? 8 : 4) + (isEnemyCrit ? 6 : 0) + (netDmg >= 12 ? 4 : 0) + (foe.isBoss ? 3 : 0);
    s.stats.pressure = clamp((s.stats.pressure || 0) + roundPressure, 0, 100);
    s.stats.fatigue = clamp((s.stats.fatigue || 0) + (isPreemptive ? 2 : 3), 0, 100);

    triggerCombatImpactShake();
    if (netDmg >= 10 || biteLog || isEnemyCrit) triggerPlayerDamageVignette();

    const guardTag = (!isPreemptive && stance === 'GUARD') ? ' [GUARDED -50%]' : '';
    const strikeHeader = isPreemptive
      ? (isEnemyCrit ? `⚡ CRITICAL PREEMPTIVE AMBUSH! ${foe.name} blindsides you for ${netDmg} DMG` : `⚡ PREEMPTIVE AMBUSH! ${foe.name} hits first for ${netDmg} DMG`)
      : (isEnemyCrit ? `💥 CRITICAL HIT! ${foe.name} slams you for ${netDmg} DMG${guardTag}` : `${foe.name} executes ${telegraph.label} for ${netDmg} DMG${guardTag}`);

    return `${strikeHeader}${infLog}${biteLog}${riposteLog} (+${roundPressure}% Pressure)`;
  }

  function detectMultiWaveCount(enemy) {
    if (!enemy || enemy.isBoss) return 1;
    if (typeof enemy.waveCount === 'number' && enemy.waveCount >= 3) return clamp(enemy.waveCount, 3, 6);
    const hay = `${enemy.name || ''} ${enemy.tier || ''} ${enemy.category || ''}`.toUpperCase();
    if (enemy.isMultiWave || hay.includes('HORDE') || hay.includes('SWARM') || hay.includes('PACK') || hay.includes('SQUAD') || hay.includes('FIRETEAM') || hay.includes('ESCORT')) {
      return rInt(3, 6);
    }
    return 1;
  }

  function setCombatStance(stanceId) {
    const state = getActiveState();
    if (!state || state.phase !== 'COMBAT' || !state.combatState) return;
    const valid = ['SNAP', 'FOCUS', 'GUARD'];
    if (!valid.includes(stanceId)) return;
    state.combatState.stance = stanceId;
    if (typeof playSfx === 'function') playSfx('ui_click');
    if (typeof renderUI === 'function') renderUI();
  }

  function cycleCombatStance() {
    const state = getActiveState();
    if (!state || state.phase !== 'COMBAT' || !state.combatState) return;
    const order = ['SNAP', 'FOCUS', 'GUARD'];
    const cur = state.combatState.stance || 'SNAP';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setCombatStance(next);
  }

  function startTacticalCombat(s, enemy, introText = 'Hostile contact!', returnToDungeon = false, isAmbush = null) {
    if (!s || !enemy) return;
    const detectedAmbush = typeof isAmbush === 'boolean'
      ? isAmbush
      : /ambush|blindside|lunge|spring|surprise/i.test(String(introText || ''));
    const waveTotal = detectMultiWaveCount(enemy);
    const perWaveHp = waveTotal > 1 ? Math.max(28, Math.round((enemy.hp || 48) * 0.72)) : (enemy.hp || 48);

    const isHuman = isHostileSurvivorFoe(enemy);
    const rangeBand = (detectedAmbush || !isHuman) ? 'CLOSE' : 'MID';
    const initialIntent = rollNextEnemyTelegraph(enemy, rangeBand);

    const combatSurge = enemy.isBoss ? 24 : detectedAmbush ? 18 : waveTotal > 1 ? 16 : 12;
    s.stats.pressure = clamp((s.stats.pressure || 0) + combatSurge, 0, 100);

    s.combatState = {
      round: 1,
      waveCurrent: 1,
      waveTotal,
      baseWaveHp: perWaveHp,
      isAmbush: detectedAmbush,
      stance: 'SNAP',
      rangeBand,
      enemyIntent: initialIntent,
      hallucinationAimPenalty: 0,
      rtEnemyIntervalMs: getEnemyRealTimeIntervalMs(enemy),
      rtEnemyChargeMs: detectedAmbush ? 900 : 0,
      rtPlayerCdMs: 0,
      rtPlayerCdTotalMs: 1200,
      rtStunMs: 0,
      enemy: {
        ...enemy,
        hp: perWaveHp,
        maxHp: perWaveHp
      },
      stunnedRounds: 0,
      returnToDungeon,
      playerLog: '',
      enemyLog: '',
      logText: ''
    };

    const fullIntro = waveTotal > 1
      ? `${introText} [${waveTotal} SEQUENTIAL WAVES ENGAGED!]`
      : introText;

    if (detectedAmbush) {
      const preemptiveReport = resolveEnemyStrikeOnPlayer(s, enemy, true);
      s.combatState.playerLog = fullIntro;
      s.combatState.enemyLog = preemptiveReport;
      s.combatState.logText = `${fullIntro}\n${preemptiveReport}`;
      if (typeof showToast === 'function') {
        showToast(`⚡ AMBUSHED! ${enemy.name} landed a preemptive strike!`, false);
      }
    } else {
      s.combatState.playerLog = fullIntro;
      s.combatState.enemyLog = `⏱️ Charging ${initialIntent.icon} ${initialIntent.label} in real time — strike or counter before timer fills!`;
      s.combatState.logText = fullIntro;
      if (typeof playSfx === 'function') playSfx('alert');
    }

    s.phase = 'COMBAT';
    startRealTimeBattleLoop();
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (enemy.isBoss && typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble(enemy.isEasterEgg ? 'ZOMBIE_EASTER_EGG' : 'NEMESIS_ENGAGED', s);
    }
    if (typeof checkVitalsSpeechTriggers === 'function') checkVitalsSpeechTriggers(s);
    if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
    if (!s.isGameOver && typeof renderUI === 'function') {
      renderUI();
    }
  }

  function handleCombatAction(action) {
    const state = getActiveState();
    if (!state || state.phase !== 'COMBAT' || !state.combatState) return;
    const cmb = state.combatState;
    if (action !== '__riposte_check' && (cmb.rtPlayerCdMs || 0) > 0) {
      if (typeof showToast === 'function') {
        showToast(`⏱️ Recovering stance (${(cmb.rtPlayerCdMs / 1000).toFixed(1)}s)...`, false);
      }
      return;
    }
    const foe = cmb.enemy;
    const stance = cmb.stance || 'SNAP';
    const rangeBand = cmb.rangeBand || 'CLOSE';
    const currentTelegraph = cmb.enemyIntent || ENEMY_TELEGRAPHS.LUNGE_BITE;
    const mods = typeof getEffectiveModifiers === 'function' ? getEffectiveModifiers(state) : {};
    const illness = typeof getPathogenIllnessState === 'function' ? getPathogenIllnessState(state) : { stage: 0 };
    const wpn = resolveGear(state.equipped.weaponId) || { rangedDmg: 22, meleeDmg: 20, ammoSaveChance: 0.05 };
    const ammoSummary = typeof getActiveWeaponAmmoSummary === 'function'
      ? getActiveWeaponAmmoSummary(state)
      : { category: 'pistol', carrierCount: 1, carrierLabel: 'Ammo' };

    if (stance === 'FOCUS') {
      if ((state.stats.stamina || 0) < 4) {
        if (typeof showToast === 'function') showToast('Need at least 4 Stamina for Steady Aim Stance!', false);
        return;
      }
      state.stats.stamina = Math.max(0, state.stats.stamina - 4);
      state.stats.pressure = clamp((state.stats.pressure || 0) + 6, 0, 100);
    } else if (stance === 'GUARD') {
      if ((state.stats.stamina || 0) < 3) {
        if (typeof showToast === 'function') showToast('Need at least 3 Stamina for Guard & Riposte Stance!', false);
        return;
      }
      state.stats.stamina = Math.max(0, state.stats.stamina - 3);
      state.stats.pressure = clamp((state.stats.pressure || 0) - 10, 0, 100);
    }

    let playerLog = '';
    let wavesClearedByBlast = 0;

    if (action === 'fire') {
      const hasAmmo = typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(state) : (state.inv.ammo || 0) > 0;
      if (!hasAmmo) {
        const emptyMsg = ammoSummary.category === 'bow' && ammoSummary.carrierCount === 0
          ? 'No Archery Quiver equipped! Loot a quiver on Rooftops/Overpass or use Melee.'
          : `${ammoSummary.carrierLabel} empty! Swap carrier, refill, or use Melee.`;
        if (typeof showToast === 'function') showToast(emptyMsg, false);
        return;
      }
      const weather = state.weather || {};
      const curDur = state.equipped.weaponDurability ?? 100;
      const isBow = ammoSummary.category === 'bow';
      const wearBonus = curDur < 50 ? 4 : 0;
      const jamChance = isBow ? 0 : ((weather.wpnJamChance || 0) + (weather.wpnJamChance > 0 ? wearBonus : 0));

      if (jamChance > 0 && rInt(1, 100) <= jamChance) {
        if (typeof playSfx === 'function') playSfx('lock_snap');
        const jamWear = 2 + (weather.wpnExtraWear || 0);
        state.equipped.weaponDurability = Math.max(0, curDur - jamWear);
        state.stats.pressure = clamp((state.stats.pressure || 0) + 6, 0, 100);
        const thermalCause = (weather.profileId === 'freezing' || weather.profileId === 'chilly')
          ? `🥶 SUB-ZERO BOLT FREEZE (${weather.tempC}°C)`
          : `🔥 BARREL OVERHEAT JAM (${weather.tempC}°C)`;
        playerLog = `${thermalCause}! Firearm misfired (${jamChance}% Thermal Jam Risk • -${jamWear}% Durability) — no round fired!`;
      } else {
        if (typeof playSfx === 'function') playSfx('fire');
        const saveChance = (wpn.ammoSaveChance || 0) + (mods.ammoSaveBonus || 0);
        if (Math.random() >= saveChance && typeof consumeAmmoRounds === 'function') {
          consumeAmmoRounds(state, 1);
        }
        if (!isBow) {
          state.threat = clamp(state.threat + Math.max(1, 5 - (mods.threatReduce || 0)), 5, 100);
        }
        const totalWear = 1 + (isBow ? 0 : (weather.wpnExtraWear || 0));
        state.equipped.weaponDurability = Math.max(0, curDur - totalWear);

        const hitEval = computeRangedHitChance(state, foe);
        const hitRoll = rInt(1, 100);
        const didHit = hitRoll <= hitEval.chance;

        if (!didHit) {
          const reasonTag = hitEval.pressureReasons.length > 0
            ? ` (${hitEval.pressureReasons[0]})`
            : '';
          playerLog = `💨 SHOT MISSED! (${hitEval.chance}% Hit Odds${reasonTag}) — ${isBow ? 'Arrow' : 'Round'} went wide!`;
        } else {
          const rangedDodge = computeHostileSurvivorDodgeChance(state, foe, 'ranged');
          if (rangedDodge > 0 && rInt(1, 100) <= rangedDodge) {
            playerLog = `🏃 DODGED! ${foe.name} ducked behind cover at the last split-second (${rangedDodge}% Raider Evasion)!`;
          } else {
            const stanceCritBonus = stance === 'FOCUS' ? 3 : 0;
            const critRoll = rInt(1, 20) + (mods.crit || 0) + stanceCritBonus;
            const isCrit = critRoll >= 19;
            let baseDmg = (wpn.rangedDmg || 22) + (mods.rangedDmg || 0);
            if (rangeBand === 'CLOSE' && ammoSummary.category === 'shotgun') baseDmg = Math.round(baseDmg * 1.2);
            if (currentTelegraph.id === 'GUARD_BRACE' && !isCrit) {
              baseDmg = Math.round(baseDmg * (currentTelegraph.rangedArmorMult || 0.55));
            }
            const dmg = isCrit ? Math.round(baseDmg * 1.55) : baseDmg;
            foe.hp = Math.max(0, foe.hp - dmg);
            const coverNote = (currentTelegraph.id === 'GUARD_BRACE' && !isCrit) ? ' [Cover Reduced]' : '';
            const stanceTag = stance === 'FOCUS' ? ' [STEADY AIM]' : '';
            playerLog = isCrit
              ? `🎯 CRITICAL HEADSHOT!${stanceTag} (${hitEval.chance}% Acc) Dealt ${dmg} DMG to ${foe.name}!`
              : `${isBow ? '🏹 Silent Arrow' : '🔫 Hit target'}${stanceTag} (${hitEval.chance}% Acc) for ${dmg} DMG${coverNote}.`;
            if (isCrit) {
              triggerEnemyCritFlash();
              if (typeof playSfx === 'function') playSfx('crit');
              if (typeof triggerRosterSpeechBubble === 'function') triggerRosterSpeechBubble('CRITICAL_HIT', state);
            }
          }
        }
      }
    } else if (action === 'melee') {
      if (state.stats.stamina < 4) {
        if (typeof showToast === 'function') showToast('Not enough Stamina for Melee Strike!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('melee');
      state.stats.stamina -= 4;
      state.stats.fatigue = clamp((state.stats.fatigue || 0) + 4, 0, 100);
      state.equipped.weaponDurability = Math.max(0, (state.equipped.weaponDurability ?? 100) - 2);
      cmb.rangeBand = 'CLOSE';

      if ((illness.tremorChance || 0) > 0 && rInt(1, 100) <= illness.tremorChance) {
        state.stats.pressure = clamp((state.stats.pressure || 0) + 5, 0, 100);
        playerLog = `🤢 VERTIGO TREMOR! Fever-induced muscle spasm threw off your melee swing (${illness.label})!`;
      } else {
        const meleeDodge = computeHostileSurvivorDodgeChance(state, foe, 'melee');
        if (meleeDodge > 0 && rInt(1, 100) <= meleeDodge && currentTelegraph.id !== 'GUARD_BRACE') {
          state.stats.pressure = clamp((state.stats.pressure || 0) + 4, 0, 100);
          playerLog = `🤸 PARRIED & DODGED! ${foe.name} sidestepped your melee swing (${meleeDodge}% Raider Dodge)!`;
        } else {
          let dmg = Math.max(6, (wpn.meleeDmg || 20) + (mods.meleeDmg || 0));
          if (rangeBand === 'CLOSE') dmg = Math.round(dmg * 1.15);
          let guardBreakNote = '';
          if (currentTelegraph.id === 'GUARD_BRACE') {
            dmg = Math.round(dmg * 1.25);
            cmb.stunnedRounds = 1;
            cmb.rtStunMs = 2800;
            cmb.rtEnemyChargeMs = 0;
            guardBreakNote = ' ★ GUARD BROKEN & STUNNED!';
          }
          foe.hp = Math.max(0, foe.hp - dmg);
          playerLog = `⚔️ Close-Quarters Melee dealt ${dmg} DMG to ${foe.name}.${guardBreakNote}`;
        }
      }
    } else if (action === 'decoy') {
      if ((state.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Need 1 Scrap to rig a Shrapnel Decoy!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      state.inv.scrap -= 1;
      const blastDmg = currentTelegraph.id === 'LUNGE_BITE' ? 30 : 24;
      foe.hp = Math.max(0, foe.hp - blastDmg);
      cmb.stunnedRounds = 1;
      cmb.rtStunMs = 3000;
      cmb.rtEnemyChargeMs = 0;
      const counterNote = currentTelegraph.id === 'LUNGE_BITE' ? ' ★ LUNGE INTERRUPTED!' : '';
      playerLog = `💥 Scrap Shrapnel Decoy detonated for ${blastDmg} DMG and stunned ${foe.name}!${counterNote}`;
    } else if (action === 'grenade') {
      if ((state.inv.grenades || 0) < 1) {
        if (typeof showToast === 'function') showToast('No Frag Grenades or Pipe Bombs in inventory!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      state.inv.grenades -= 1;
      const blastDmg = 52;
      foe.hp = Math.max(0, foe.hp - blastDmg);
      cmb.stunnedRounds = 1;
      cmb.rtStunMs = 3200;
      cmb.rtEnemyChargeMs = 0;
      wavesClearedByBlast = 1;
      state.threat = clamp(state.threat + 6, 5, 100);
      playerLog = `💣 FRAG GRENADE / PIPE BOMB DETONATION! Dealt ${blastDmg} AoE DMG, stunned survivors & obliterated up to 2 waves!`;
    } else if (action === 'meds') {
      const isBitten = Boolean(state.flags && state.flags.bitten);
      const isBleeding = Boolean(state.flags && state.flags.bleeding);
      if (isBitten && (state.inv.vaccines || 0) > 0) {
        if (typeof playSfx === 'function') playSfx('heal');
        state.inv.vaccines -= 1;
        state.flags.bitten = false;
        state.stats.infection = 0;
        state.stats.health = clamp(state.stats.health + 15, 0, 100);
        if (typeof invalidateModifierCache === 'function') invalidateModifierCache();
        playerLog = '💉 IN-COMBAT ANTIVIRAL INJECTION! Cured Bite Wound, purged Infection to 0% & +15 HP!';
      } else if ((state.inv.meds || 0) > 0) {
        if (typeof playSfx === 'function') playSfx('heal');
        state.inv.meds -= 1;
        const healAmt = 30 + (mods.healBonus || 0);
        const infCure = 15 + (mods.infCureBonus || 0);
        state.stats.health = clamp(state.stats.health + healAmt, 0, 100);
        state.stats.infection = clamp(state.stats.infection - infCure, 0, 100);
        if (state.flags) state.flags.bleeding = false;
        state.stats.pressure = clamp((state.stats.pressure || 0) - 14, 0, 100);
        if (typeof invalidateModifierCache === 'function') invalidateModifierCache();
        playerLog = `💊 FIELD TRAUMA MEDKIT! Restored +${healAmt} HP, stopped bleeding & -${infCure}% Infection!`;
      } else if (isBleeding && (state.inv.scrap || 0) > 0) {
        if (typeof playSfx === 'function') playSfx('heal');
        state.inv.scrap -= 1;
        state.flags.bleeding = false;
        state.stats.health = clamp(state.stats.health + 6, 0, 100);
        playerLog = '🩹 EMERGENCY PRESSURE BANDAGE! Stopped active bleeding (+6 HP)!';
      } else {
        if (typeof showToast === 'function') showToast('No Medkits, Vaccines, or Scrap Bandages available!', false);
        return;
      }
    } else if (action === 'evade') {
      if (foe.isBoss || foe.isMiniBoss) {
        if (typeof showToast === 'function') showToast(`Cannot break contact from ${foe.name} — hold your ground!`, false);
        return;
      }
      const check = typeof performStealthDiceCheck === 'function'
        ? performStealthDiceCheck(state, foe.speedDC || 11, 'BREAK CONTACT D20')
        : { success: true, total: 14, dc: 11 };
      state.stats.stamina = Math.max(0, state.stats.stamina - 6);
      if (check.success) {
        stopRealTimeBattleLoop();
        const retDungeon = cmb.returnToDungeon;
        state.combatState = null;
        if (retDungeon && state.dungeonState) {
          state.phase = 'DUNGEON';
          state.dungeonState.logText = `Broke contact from ${foe.name} and regrouped in the corridor.`;
        } else {
          state.phase = 'OUTCOME';
          state.lastOutcome = {
            status: 'PARTIAL',
            diceCheck: check,
            narrative: `You broke contact cleanly and slipped away from ${foe.name}.`,
            delta: { stamina: -6 }
          };
        }
        if (typeof renderUI === 'function') renderUI();
        return;
      }
      playerLog = `Failed to break contact (Rolled ${check.total} vs DC ${check.dc})!`;
    } else if (action === 'reload') {
      if (typeof startAnimatedUpgradeTask === 'function') {
        startAnimatedUpgradeTask('ammo-reload', 'SWAPPING MAG...', 440, () => {
          if (typeof swapToFullestMagazine === 'function') swapToFullestMagazine(state);
          if (typeof renderUI === 'function') renderUI();
        });
      } else if (typeof swapToFullestMagazine === 'function') {
        swapToFullestMagazine(state);
      }
      playerLog = `Swapped/refilled ${ammoSummary.carrierLabel}.`;
    } else if (action === '__riposte_check') {
      playerLog = cmb.playerLog || 'Counter-riposte landed!';
    }

    if (foe.hp <= 0) {
      const remWaves = (cmb.waveTotal || 1) - (cmb.waveCurrent || 1);
      if (remWaves > 0) {
        const advanceBy = Math.min(remWaves, 1 + wavesClearedByBlast);
        cmb.waveCurrent += advanceBy;
        if ((cmb.waveCurrent || 1) <= (cmb.waveTotal || 1) && advanceBy <= remWaves && !(wavesClearedByBlast > 0 && remWaves === 1)) {
          const nextHp = Math.round((cmb.baseWaveHp || 36) * (1 + (cmb.waveCurrent - 1) * 0.06));
          foe.hp = nextHp;
          foe.maxHp = nextHp;
          cmb.round += 1;
          cmb.rtEnemyChargeMs = 0;
          cmb.rtPlayerCdTotalMs = 1150;
          cmb.rtPlayerCdMs = 1150;
          cmb.enemyIntent = rollNextEnemyTelegraph(foe, cmb.rangeBand);
          cmb.playerLog = playerLog;
          cmb.enemyLog = `🌊 WAVE ${cmb.waveCurrent} / ${cmb.waveTotal} RUSHES IN (${nextHp} HP) — Charging ${cmb.enemyIntent.icon} ${cmb.enemyIntent.label}!`;
          cmb.logText = `${playerLog}\n${cmb.enemyLog}`;
          if (typeof playSfx === 'function') playSfx('alert');
          if (typeof showToast === 'function') showToast(`🌊 Wave cleared! Wave ${cmb.waveCurrent}/${cmb.waveTotal} advancing!`, false);
          if (typeof renderUI === 'function') renderUI();
          return;
        }
      }

      stopRealTimeBattleLoop();
      if (typeof playSfx === 'function') playSfx('victory');
      const loot = foe.loot || { scrap: 2, morale: 10 };
      const retDungeon = cmb.returnToDungeon;
      const totalWavesCleared = cmb.waveTotal || 1;
      state.combatState = null;

      if (foe.isBoss && typeof recordBossDefeat === 'function') {
        recordBossDefeat(state, foe);
      }
      if (typeof incrementQuestProgress === 'function') {
        incrementQuestProgress(state, 'kill', totalWavesCleared);
      }
      if (typeof triggerRosterSpeechBubble === 'function') {
        const isHuman = (foe.category || '').includes('SURVIVOR');
        triggerRosterSpeechBubble(isHuman ? 'KILL_HOSTILE_SURVIVOR' : 'KILL_MONSTER', state);
      }
      if (typeof rollEnemyWeaponAccessoryDrop === 'function' && typeof awardOrPromptGear === 'function') {
        const modDrop = rollEnemyWeaponAccessoryDrop(foe);
        if (modDrop) awardOrPromptGear(state, modDrop.id, `Salvaged from ${foe.name}:`);
      }
      if (typeof grantDiscoveredPinForZone === 'function' && state.currentZone) {
        const hasPinAlready = state.explorationMemory && state.explorationMemory.discoveredPins && state.explorationMemory.discoveredPins[state.currentZone];
        const pinDropOdds = foe.isBoss ? 100 : 45;
        if (!hasPinAlready && rInt(1, 100) <= pinDropOdds) {
          grantDiscoveredPinForZone(state, state.currentZone, foe.name);
        }
      }

      if (typeof applyDeltaToState === 'function') applyDeltaToState(state, loot, true);
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${state.day}: Defeated ${foe.name}${totalWavesCleared > 1 ? ` (${totalWavesCleared} waves)` : ''}.`, state);
      }

      if (retDungeon && state.dungeonState) {
        state.phase = 'DUNGEON';
        state.dungeonState.logText = `Neutralized ${foe.name} and secured the sublevel wing!`;
      } else {
        state.phase = 'OUTCOME';
        state.lastOutcome = {
          status: foe.isBoss ? 'BOSS SLAIN' : 'SUCCESS',
          narrative: totalWavesCleared > 1
            ? `${playerLog}\n\n🏆 ALL ${totalWavesCleared} WAVES OF ${foe.name.toUpperCase()} NEUTRALIZED!`
            : `${playerLog} ${foe.name} is neutralized!`,
          delta: loot
        };
      }
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (action !== '__riposte_check') {
      const cdMs = action === 'reload' ? 950 : action === 'meds' ? 1100 : 1250;
      cmb.rtPlayerCdTotalMs = cdMs;
      cmb.rtPlayerCdMs = cdMs;
      if (action === 'fire' || action === 'melee') {
        cmb.rtEnemyChargeMs = Math.max(0, (cmb.rtEnemyChargeMs || 0) - 450);
      }
    }

    cmb.round += 1;
    cmb.hallucinationAimPenalty = 0;
    let nextTelegraph = cmb.enemyIntent || rollNextEnemyTelegraph(foe, cmb.rangeBand);
    let hallucinationLog = '';

    const curIllness = typeof getPathogenIllnessState === 'function' ? getPathogenIllnessState(state) : { stage: 0 };
    if ((curIllness.hallucinationChance || 0) > 0 && rInt(1, 100) <= curIllness.hallucinationChance) {
      if (typeof playSfx === 'function') playSfx('hallucination');
      const episodeRoll = rInt(1, 3);
      if (episodeRoll === 1) {
        cmb.hallucinationAimPenalty = curIllness.stage >= 4 ? 22 : 15;
        state.stats.pressure = clamp((state.stats.pressure || 0) + 8, 0, 100);
        hallucinationLog = `\n👁️ PATHOGEN HALLUCINATION (${curIllness.label}): Shadow double-vision warps your sights (-${cmb.hallucinationAimPenalty}% Next Shot Acc, +8% Pressure)!`;
      } else if (episodeRoll === 2) {
        const phantomKeys = Object.keys(ENEMY_TELEGRAPHS);
        nextTelegraph = ENEMY_TELEGRAPHS[phantomKeys[rInt(0, phantomKeys.length - 1)]];
        hallucinationLog = `\n👁️ AUDITORY HALLUCINATION (${curIllness.label}): Phantom footsteps & distorted whispers scramble your read on the hostile's next move!`;
      } else {
        const satLoss = curIllness.stage >= 4 ? 10 : 6;
        state.stats.stamina = Math.max(0, (state.stats.stamina || 85) - satLoss);
        state.stats.pressure = clamp((state.stats.pressure || 0) + 10, 0, 100);
        hallucinationLog = `\n🧠 FEVER DELIRIUM (${curIllness.label}): Sudden dizziness & cold sweats sap -${satLoss} Stamina and +10% Pressure!`;
      }
    }

    cmb.enemyIntent = nextTelegraph;
    cmb.playerLog = playerLog;
    if (cmb.stunnedRounds > 0) {
      cmb.enemyLog = `💫 ${foe.name} is STUNNED (${((cmb.rtStunMs || 2800) / 1000).toFixed(1)}s recovery window)!`;
    } else {
      cmb.enemyLog = `⏱️ ${foe.name} charging ${nextTelegraph.icon} ${nextTelegraph.label}...`;
    }
    cmb.logText = `${playerLog} ${cmb.enemyLog}${hallucinationLog}`;

    if (typeof checkVitalsSpeechTriggers === 'function') checkVitalsSpeechTriggers(state);
    if (typeof checkEndgameConditions === 'function') checkEndgameConditions(state);
    if (typeof renderUI === 'function') renderUI();
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ENEMY_TELEGRAPHS = ENEMY_TELEGRAPHS;
  root.startRealTimeBattleLoop = startRealTimeBattleLoop;
  root.stopRealTimeBattleLoop = stopRealTimeBattleLoop;
  root.isHostileSurvivorFoe = isHostileSurvivorFoe;
  root.computeHostileSurvivorDodgeChance = computeHostileSurvivorDodgeChance;
  root.getWeaponBaseAccuracy = getWeaponBaseAccuracy;
  root.computeRangedHitChance = computeRangedHitChance;
  root.resolveEnemyStrikeOnPlayer = resolveEnemyStrikeOnPlayer;
  root.detectMultiWaveCount = detectMultiWaveCount;
  root.setCombatStance = setCombatStance;
  root.cycleCombatStance = cycleCombatStance;
  root.startTacticalCombat = startTacticalCombat;
  root.handleCombatAction = handleCombatAction;
})();