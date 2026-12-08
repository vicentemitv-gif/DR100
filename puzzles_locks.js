/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — PUZZLES & MANUAL LOCKS (v4.2.0)
 *   1. Manual Pin-Tumbler Lockpicking (3-5 Shear-Line Pins + Tension Feedback)
 *   2. Manual Rotary Safe & Vault Combination Dial (00-39 Dial + Clue Discovery)
 *   3. Tactical Power-Relay Circuit Bypass Puzzle (Grid Node Alignment)
 *   4. Zone-Specific Electronic Access Panels & Collectible 4-Digit PIN Codes
 *   5. Searchable Clue Notes & Force Break Lock / Force Open Vault with Injury Risk
 * ============================================================================
 */
(function () {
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

  function getActiveState() {
    return typeof window !== 'undefined' ? window.state : null;
  }

  /* ==================== CLUE LORE TEMPLATES ==================== */
  const VAULT_CLUE_TEMPLATES = [
    {
      label: 'Torn Calendar & Desk Blotter',
      hints: [
        (c) => `Circled in red ink on a wall calendar: Day ${c[0]} of the quarantine lockdown.`,
        (c) => `Scratched beneath the desk lamp: "Second turn stops at ${String(c[1]).padStart(2, '0')} — don't overshoot."`,
        (c) => `Written on the back of a faded family polaroid: "Final tumbler clicks on ${String(c[2]).padStart(2, '0')}."`
      ]
    },
    {
      label: 'Quartermaster Clipboard & Tag',
      hints: [
        (c) => `Stenciled on an ammo crate lid: "LOT-${String(c[0]).padStart(2, '0')} // FIRST DIAL."`,
        (c) => `Sticky note inside a hollowed-out manual: "Reverse left to ${String(c[1]).padStart(2, '0')}."`,
        (c) => `Etched onto a brass dog-tag on the floor: "FINAL GATE: ${String(c[2]).padStart(2, '0')}."`
      ]
    },
    {
      label: 'Blood-Smudged Survivor Notebook',
      hints: [
        (c) => `Page 1 entry: "Turn right to ${String(c[0]).padStart(2, '0')} before the sirens start."`,
        (c) => `Margin sketch of a dial pointing straight to ${String(c[1]).padStart(2, '0')}.`,
        (c) => `Last legible line: "Third number is ${String(c[2]).padStart(2, '0')}—God help us."`
      ]
    }
  ];

  /* ==================== PUZZLE GENERATORS ==================== */
  function getLockpickBreakChance(s) {
    if (!s) return 55;
    if (s.archetype === 'scavenger') return 15;
    if (s.archetype === 'engineer') return 20;
    return 55;
  }

  function createLockpickPuzzle(options = {}) {
    const s = getActiveState();
    const isScav = s && s.archetype === 'scavenger';
    const isEng = s && s.archetype === 'engineer';
    const hasJill = s && s.recurringCast && s.recurringCast.jill_valentine && s.recurringCast.jill_valentine.status === 'ALLIED';
    const pinCount = clamp(options.pinCount || (s && s.day >= 35 ? 4 : 3), 3, 5);
    const tolerance = 1 + (isScav ? 1 : 0) + (hasJill ? 1 : 0);
    const breakChance = getLockpickBreakChance(s);

    if (s && s.inv && typeof s.inv.lockpicks !== 'number') {
      s.inv.lockpicks = isScav ? 4 : isEng ? 3 : 2;
    }

    const pins = [];
    for (let i = 0; i < pinCount; i++) {
      pins.push({
        index: i,
        targetHeight: rInt(2, 8),
        currentHeight: 1,
        locked: false
      });
    }

    const archPerkLabel = isScav
      ? 'URBAN SCAVENGER: 15% Break Risk'
      : isEng
        ? 'COMBAT ENGINEER: 20% Break Risk'
        : 'STANDARD: 55% Break Risk';

    return {
      type: 'LOCKPICK',
      title: options.title || 'Reinforced Pin-Tumbler Security Lock',
      subtitle: options.subtitle || 'Simulate tension & pin lift using a disposable lockpick. Find the shear-line sweet spot before the pick snaps.',
      sourceContext: options.sourceContext || 'ROAM',
      returnPhase: options.returnPhase || 'ROAMING',
      rewardDelta: options.rewardDelta || { scrap: 2, ammo: 5, meds: 1, morale: 10 },
      rewardGearChance: options.rewardGearChance || 45,
      onSuccessCallback: options.onSuccessCallback || null,
      onFailCallback: options.onFailCallback || null,
      pins,
      activePinIdx: 0,
      tolerance,
      breakChance,
      archPerkLabel,
      pickStress: 0,
      noiseGenerated: 0,
      feedbackText: `Disposable Lockpick inserted (${pins.length} pins • Tolerance ±${tolerance} • ${archPerkLabel}). Lift pin to shear line and press SET PIN!`
    };
  }

  function createVaultDialPuzzle(options = {}) {
    const s = getActiveState();
    const combo = [rInt(2, 37), rInt(2, 37), rInt(2, 37)];
    const tpl = VAULT_CLUE_TEMPLATES[rInt(0, VAULT_CLUE_TEMPLATES.length - 1)];
    const revealedIndices = Array.isArray(options.preRevealedIndices) ? [...options.preRevealedIndices] : [];

    // Urban Scavenger starts with 1 digit already deduced
    if (revealedIndices.length === 0 && s && s.archetype === 'scavenger') {
      revealedIndices.push(0);
    }

    const clues = combo.map((_, idx) => ({
      digitIdx: idx,
      source: tpl.label,
      text: tpl.hints[idx](combo),
      discovered: revealedIndices.includes(idx)
    }));

    return {
      type: 'VAULT_DIAL',
      title: options.title || 'Heavy Steel Combination Safe & Vault',
      subtitle: options.subtitle || 'Rotate the 00–39 dial to deduce the 3-number combination, or search the room for clue notes.',
      sourceContext: options.sourceContext || 'ROAM',
      returnPhase: options.returnPhase || 'ROAMING',
      rewardDelta: options.rewardDelta || { scrap: 3, ammo: 8, meds: 1, food: 1, morale: 14 },
      rewardGearChance: options.rewardGearChance || 65,
      onSuccessCallback: options.onSuccessCallback || null,
      onFailCallback: options.onFailCallback || null,
      combo,
      dialPos: 0,
      enteredDigits: [],
      attemptsLeft: 4,
      clues,
      searchesDone: 0,
      maxSearches: 2,
      lastDirection: 'NONE',
      feedbackText: 'Dial resting at 00. Grab & drag the rotary vault knob (or use step buttons) to feel heavy tumbler clicks within ±2 ticks!'
    };
  }

  /* ==================== TACTILE MECHANICAL DIAL CLICK AUDIO ==================== */
  let dialAudioCtx = null;
  function playVaultTickSound(proximity = 99) {
    if (typeof playSfx === 'function' && proximity === 0) {
      playSfx('lock_click');
      return;
    }
    if (typeof isSoundEffectsEnabled === 'function' && !isSoundEffectsEnabled()) {
      return;
    }
    try {
      if (typeof window === 'undefined') return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!dialAudioCtx) dialAudioCtx = new Ctx();
      if (dialAudioCtx.state === 'suspended') dialAudioCtx.resume();

      const osc = dialAudioCtx.createOscillator();
      const gain = dialAudioCtx.createGain();
      osc.type = proximity === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(proximity === 0 ? 520 : proximity <= 2 ? 340 : 210, dialAudioCtx.currentTime);
      gain.gain.setValueAtTime(proximity === 0 ? 0.14 : 0.05, dialAudioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, dialAudioCtx.currentTime + (proximity === 0 ? 0.09 : 0.035));
      osc.connect(gain);
      gain.connect(dialAudioCtx.destination);
      osc.start();
      osc.stop(dialAudioCtx.currentTime + (proximity === 0 ? 0.095 : 0.04));
    } catch (_) {}
  }

  function createCircuitBypassPuzzle(options = {}) {
    const s = getActiveState();
    const isEng = s && s.archetype === 'engineer';
    const nodes = [
      { id: 0, label: 'RELAY A', state: rInt(1, 3), target: 0 },
      { id: 1, label: 'RELAY B', state: rInt(1, 3), target: 0 },
      { id: 2, label: 'RELAY C', state: rInt(1, 3), target: 0 },
      { id: 3, label: 'BREAKER D', state: rInt(1, 3), target: 0 }
    ];
    return {
      type: 'CIRCUIT_PUZZLE',
      title: options.title || 'Mag-Lock Security Relay Override',
      subtitle: options.subtitle || 'Align all 4 power relays to [0° CLOSED] before the auxiliary capacitor drains.',
      sourceContext: options.sourceContext || 'DUNGEON',
      returnPhase: options.returnPhase || 'DUNGEON',
      rewardDelta: options.rewardDelta || { scrap: 3, ammo: 6, morale: 12 },
      rewardGearChance: options.rewardGearChance || 60,
      onSuccessCallback: options.onSuccessCallback || null,
      onFailCallback: options.onFailCallback || null,
      nodes,
      movesLeft: isEng ? 11 : 8,
      feedbackText: 'Rotating a relay also shifts its adjacent neighbor by +1 step. Align all 4 relays to 0°!'
    };
  }

  /* ==================== ZONE ACCESS PANEL & 4-DIGIT PIN CODE PUZZLE ==================== */
  const ZONE_ACCESS_PANEL_CONFIGS = {
    st_mercy_clinic: {
      panelId: 'panel_st_mercy',
      panelName: 'St. Mercy BSL-3 Quarantine Airlock',
      pinCode: '0419',
      hintSource: 'Quarantine Ward Shamblers or Nurse Holloway’s Townhouse',
      rewardDelta: { meds: 2, vaccines: 1, scrap: 2, morale: 12 },
      rewardGearChance: 55
    },
    rooftop_skyline: {
      panelId: 'panel_skyline_relay',
      panelName: 'Skyline Microwave Telemetry Server',
      pinCode: '8820',
      hintSource: 'Rooftop Lookout Raiders or Suite 14B Apartment',
      rewardDelta: { scrap: 3, ammo: 6, threat: -8, morale: 12 },
      rewardGearChance: 55
    },
    neon_arcade: {
      panelId: 'panel_neon_vault',
      panelName: 'Kowalski’s Backroom Cage Keypad',
      pinCode: '2470',
      hintSource: 'Black-Market Enforcers or Marlowe Brownstone',
      rewardDelta: { food: 2, scrap: 3, ammo: 6, morale: 10 },
      rewardGearChance: 50
    },
    overpass_9: {
      panelId: 'panel_overpass_convoy',
      panelName: 'National Guard Mobile Armory Lock',
      pinCode: '9104',
      hintSource: 'Highway Reaver Gunners or Barricaded RV Shelter',
      rewardDelta: { ammo: 10, grenades: 1, scrap: 3, morale: 12 },
      rewardGearChance: 60
    },
    subway_concourse: {
      panelId: 'panel_subway_vault',
      panelName: 'Silver-Line FEMA Sub-Vault Door',
      pinCode: '3052',
      hintSource: 'Tunnel Rat Ambushers or Stationmaster’s Quarters',
      rewardDelta: { water: 3, food: 2, meds: 1, scrap: 3, morale: 12 },
      rewardGearChance: 60
    },
    iron_fab_bay: {
      panelId: 'panel_iron_foundry',
      panelName: 'Ironworks Smelter Blast-Gate Panel',
      pinCode: '7514',
      hintSource: 'Welding-Mask Juggernauts or Foreman’s Gatehouse',
      rewardDelta: { scrap: 5, defense: 12, ammo: 6, morale: 12 },
      rewardGearChance: 60
    },
    pier4_checkpoint: {
      panelId: 'panel_pier4_bulkhead',
      panelName: 'Pier 4 Naval Ordnance Bulkhead',
      pinCode: '4098',
      hintSource: 'Harbor Corsair Breachers or Harbormaster’s Cottage',
      rewardDelta: { ammo: 10, grenades: 1, meds: 1, scrap: 3, morale: 14 },
      rewardGearChance: 65
    },
    bio_research_lab: {
      panelId: 'panel_biolab_containment',
      panelName: 'BSL-4 Pathogen Cryo-Vault Keypad',
      pinCode: '6391',
      hintSource: 'BSL-4 Chimera Subjects or Virologist’s Suite',
      rewardDelta: { vaccines: 1, meds: 2, scrap: 4, morale: 15 },
      rewardGearChance: 70
    },
    black_site_bunker: {
      panelId: 'panel_blacksite_cmd',
      panelName: 'Black-Site Orbital Command Blast Door',
      pinCode: '9907',
      hintSource: 'Black-Site Exosuit Enforcers or Crisis Bunker',
      rewardDelta: { ammo: 14, grenades: 1, scrap: 5, defense: 12, morale: 18 },
      rewardGearChance: 80
    },
    helipad_charlie_pad: {
      panelId: 'panel_helipad_charlie',
      panelName: 'Helipad Charlie Flight-Control Override',
      pinCode: '1000',
      hintSource: 'Tarmac Siege Juggernauts or Evacuation Fuel Bunker',
      rewardDelta: { ammo: 10, meds: 2, scrap: 4, morale: 20 },
      rewardGearChance: 75
    }
  };

  function getZoneAccessPanelConfig(zoneId) {
    return ZONE_ACCESS_PANEL_CONFIGS[zoneId] || ZONE_ACCESS_PANEL_CONFIGS.st_mercy_clinic;
  }

  function grantDiscoveredPinForZone(s, zoneId, foundFromLabel = 'Area Recon') {
    if (!s) return null;
    const cfg = getZoneAccessPanelConfig(zoneId);
    if (!cfg) return null;
    if (!s.explorationMemory) {
      s.explorationMemory = { buildingStates: {}, diaryCaches: {}, pendingConsequences: [], boltedZones: {}, discoveredPins: {} };
    }
    if (!s.explorationMemory.discoveredPins) s.explorationMemory.discoveredPins = {};

    const alreadyHad = Boolean(s.explorationMemory.discoveredPins[zoneId]);
    s.explorationMemory.discoveredPins[zoneId] = {
      zoneId,
      panelId: cfg.panelId,
      panelName: cfg.panelName,
      pinCode: cfg.pinCode,
      foundFrom: foundFromLabel,
      dayFound: s.day || 1
    };

    if (!alreadyHad) {
      if (typeof playSfx === 'function') playSfx('toast_good');
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Recovered 4-digit PIN [${cfg.pinCode}] for ${cfg.panelName} (${foundFromLabel}).`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`🔢 PIN INTEL FOUND: [${cfg.pinCode}] for ${cfg.panelName}!`, true);
      }
    }
    return s.explorationMemory.discoveredPins[zoneId];
  }

  function createAccessPanelPuzzle(options = {}) {
    const s = getActiveState();
    const zoneId = options.zoneId || (s && s.currentZone) || 'st_mercy_clinic';
    const cfg = getZoneAccessPanelConfig(zoneId);
    const knownEntry = s && s.explorationMemory && s.explorationMemory.discoveredPins && s.explorationMemory.discoveredPins[zoneId];
    const isEng = s && s.archetype === 'engineer';

    return {
      type: 'ACCESS_PANEL',
      zoneId,
      panelId: cfg.panelId,
      title: options.title || `${cfg.panelName} — Security Access Panel`,
      subtitle: options.subtitle || 'Enter the 4-digit security PIN code recovered from local areas or hostile patrols, or attempt an electronic splice.',
      sourceContext: options.sourceContext || 'ROAM',
      returnPhase: options.returnPhase || 'ROAMING',
      rewardDelta: options.rewardDelta || cfg.rewardDelta,
      rewardGearChance: options.rewardGearChance || cfg.rewardGearChance,
      onSuccessCallback: options.onSuccessCallback || null,
      onFailCallback: options.onFailCallback || null,
      targetPin: cfg.pinCode,
      hintSource: cfg.hintSource,
      knownPin: knownEntry ? knownEntry.pinCode : null,
      knownFrom: knownEntry ? knownEntry.foundFrom : null,
      enteredDigits: '',
      attemptsLeft: isEng ? 4 : 3,
      feedbackText: knownEntry
        ? `✔ PIN INTEL ON FILE: [${knownEntry.pinCode}] (Recovered from ${knownEntry.foundFrom}). Enter or tap AUTO-FILL PIN!`
        : `🔒 ACCESS LOCKED: Search ${cfg.hintSource} to recover the 4-digit PIN, or splice with Scrap.`
    };
  }

  function handleAccessPanelAction(act, param = null) {
    const s = getActiveState();
    if (!s || !s.activePuzzle || s.activePuzzle.type !== 'ACCESS_PANEL') return;
    const puz = s.activePuzzle;

    if (act === 'pin-digit') {
      if ((puz.enteredDigits || '').length >= 4) return;
      const d = String(param || '').replace(/[^0-9]/g, '').slice(0, 1);
      if (!d) return;
      puz.enteredDigits += d;
      if (typeof playSfx === 'function') playSfx('lock_click');
      puz.feedbackText = `Keying PIN: ${puz.enteredDigits.padEnd(4, '_')} (${puz.enteredDigits.length}/4 digits)`;
    } else if (act === 'pin-clear') {
      puz.enteredDigits = '';
      if (typeof playSfx === 'function') playSfx('ui_click');
      puz.feedbackText = 'Keypad cleared. Ready for 4-digit PIN entry.';
    } else if (act === 'pin-autofill') {
      if (!puz.knownPin) return;
      puz.enteredDigits = puz.knownPin;
      if (typeof playSfx === 'function') playSfx('lock_click');
      puz.feedbackText = `Loaded recovered PIN [${puz.knownPin}] from ${puz.knownFrom}. Press ENTER!`;
    } else if (act === 'pin-submit') {
      if ((puz.enteredDigits || '').length < 4) {
        puz.feedbackText = '⚠️ Enter all 4 digits before submitting!';
        renderPuzzleModal();
        return;
      }
      if (puz.enteredDigits === puz.targetPin) {
        if (s.explorationMemory) {
          s.explorationMemory.unlockedPanels = s.explorationMemory.unlockedPanels || {};
          s.explorationMemory.unlockedPanels[puz.panelId] = true;
        }
        completePuzzleSuccess(s, puz);
        return;
      }
      if (typeof playSfx === 'function') playSfx('lock_snap');
      puz.attemptsLeft -= 1;
      puz.enteredDigits = '';
      if (puz.attemptsLeft <= 0) {
        failPuzzleLockout(s, puz, 'Security Access Panel triggered a silent tamper alarm after 3 invalid PINs!');
        return;
      }
      puz.feedbackText = `❌ INVALID PIN CODE! Access denied (${puz.attemptsLeft} attempt(s) remaining before alarm lockout).`;
    } else if (act === 'pin-hack') {
      if ((s.inv.scrap || 0) < 2) {
        if (typeof showToast === 'function') showToast('Requires 2 Scrap to wire a diagnostic bypass jumper!', false);
        return;
      }
      s.inv.scrap -= 2;
      const roll = rInt(1, 20);
      const bonus = s.archetype === 'engineer' ? 6 : 2;
      const total = roll + bonus;
      const dc = 13;
      const success = roll === 20 || (roll !== 1 && total >= dc);
      if (typeof showD20RollOverlay === 'function') {
        showD20RollOverlay({ label: 'KEYPAD DIAGNOSTIC SPLICE D20', roll, bonus, total, dc, success, isCrit: roll === 20, isFumble: roll === 1 });
      }
      if (success) {
        if (s.explorationMemory) {
          s.explorationMemory.unlockedPanels = s.explorationMemory.unlockedPanels || {};
          s.explorationMemory.unlockedPanels[puz.panelId] = true;
        }
        completePuzzleSuccess(s, puz);
        return;
      }
      puz.attemptsLeft -= 1;
      if (puz.attemptsLeft <= 0) {
        failPuzzleLockout(s, puz, 'Short-circuited the keypad relay and tripped the perimeter alarm!');
        return;
      }
      puz.feedbackText = `⚡ SPLICE FAILED (Rolled ${total} vs DC ${dc})! Sparks shorted the jumper (-2 Scrap • ${puz.attemptsLeft} attempt(s) left).`;
    }

    renderPuzzleModal();
  }

  /* ==================== OPEN & COMPLETE PUZZLE FLOW ==================== */
  function openPuzzleModal(puzzleObj) {
    const s = getActiveState();
    if (!s || !puzzleObj) return;
    s.activePuzzle = puzzleObj;
    renderPuzzleModal();
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-tactical-puzzle');
      if (modal) modal.classList.remove('hidden');
    }
  }

  function closePuzzleModal(cancelled = true) {
    const s = getActiveState();
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-tactical-puzzle');
      if (modal) modal.classList.add('hidden');
    }
    if (s) {
      const puz = s.activePuzzle;
      s.activePuzzle = null;
      if (cancelled && puz && typeof puz.onFailCallback === 'function') {
        puz.onFailCallback(s, true);
      }
    }
    if (typeof renderUI === 'function') renderUI();
  }

  function completePuzzleSuccess(s, puz) {
    if (!s || !puz) return;
    s.activePuzzle = null;
    if (typeof playSfx === 'function') playSfx('unlock');
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-tactical-puzzle');
      if (modal) modal.classList.add('hidden');
    }

    if (typeof applyDeltaToState === 'function' && puz.rewardDelta) {
      applyDeltaToState(s, puz.rewardDelta, true);
    }

    if (puz.rewardGearChance && rInt(1, 100) <= puz.rewardGearChance && typeof rollTieredGearFromCatalog === 'function' && typeof awardOrPromptGear === 'function') {
      const gear = rollTieredGearFromCatalog(['uncommon', 'rare', 'legendary']);
      if (gear) awardOrPromptGear(s, gear.id, `Unlocked from ${puz.title}:`);
    }

    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Bypassed ${puz.title} manually.`, s);
    }
    if (typeof showToast === 'function') {
      showToast(`🔓 UNLOCKED! Bypassed ${puz.title}!`, true);
    }

    if (typeof puz.onSuccessCallback === 'function') {
      puz.onSuccessCallback(s);
    } else if (typeof renderUI === 'function') {
      renderUI();
    }
  }

  function failPuzzleLockout(s, puz, reasonText) {
    if (!s || !puz) return;
    s.activePuzzle = null;
    if (typeof playSfx === 'function') playSfx('lock_snap');
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-tactical-puzzle');
      if (modal) modal.classList.add('hidden');
    }
    s.threat = clamp((s.threat || 15) + 6, 5, 100);
    s.stats.pressure = clamp((s.stats.pressure || 0) + 10, 0, 100);
    if (typeof showToast === 'function') {
      showToast(`⚠️ ${reasonText} (+6% Threat, +10% Pressure)`, false);
    }
    if (typeof puz.onFailCallback === 'function') {
      puz.onFailCallback(s, false);
    } else if (typeof renderUI === 'function') {
      renderUI();
    }
  }

  /* ==================== LOCKPICKING INTERACTION HANDLERS ==================== */
  function handleLockpickAction(act, param = null) {
    const s = getActiveState();
    if (!s || !s.activePuzzle || s.activePuzzle.type !== 'LOCKPICK') return;
    const puz = s.activePuzzle;
    if (s.inv && typeof s.inv.lockpicks !== 'number') s.inv.lockpicks = 2;

    if (act === 'craft-lockpicks') {
      if ((s.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Requires 1 Scrap to file 2 disposable lockpicks!', false);
        return;
      }
      s.inv.scrap -= 1;
      s.inv.lockpicks = (s.inv.lockpicks || 0) + 2;
      puz.pickStress = 0;
      puz.feedbackText = `🔧 Filed +2 Disposable Lockpicks from 1 Scrap (${s.inv.lockpicks} in pouch) and inserted a fresh pick!`;
      if (typeof playSfx === 'function') playSfx('upgrade');
      if (typeof showToast === 'function') showToast('🔑 Crafted +2 Disposable Lockpicks (-1 Scrap)!', true);
      renderPuzzleModal();
      return;
    }

    if ((s.inv.lockpicks || 0) <= 0) {
      puz.feedbackText = '⚠️ NO DISPOSABLE LOCKPICKS LEFT! Craft +2 Lockpicks from 1 Scrap below or step back from the lock.';
      renderPuzzleModal();
      return;
    }

    const pin = puz.pins[puz.activePinIdx];
    if (!pin) return;

    if (act === 'select-pin') {
      const idx = clamp(Number(param) || 0, 0, puz.pins.length - 1);
      if (!puz.pins[idx].locked) {
        puz.activePinIdx = idx;
        if (typeof playSfx === 'function') playSfx('ui_click');
        puz.feedbackText = `Selected Pin #${idx + 1}. Apply torque, feel for the shear-line click, and press SET PIN.`;
      }
    } else if (act === 'lift-up') {
      pin.currentHeight = clamp(pin.currentHeight + 1, 1, 9);
      const diff = Math.abs(pin.currentHeight - pin.targetHeight);
      puz.pickStress = clamp((puz.pickStress || 0) + (diff > puz.tolerance ? 12 : 4), 0, 100);
      if (typeof playSfx === 'function') playSfx(diff === 0 ? 'lock_click' : 'vault_tick');
      if (diff === 0) {
        puz.feedbackText = `✨ Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): CRISP METALLIC CLICK! Right on the shear line—press SET PIN now!`;
      } else if (diff <= puz.tolerance) {
        puz.feedbackText = `🔸 Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): Slight binding tension felt on the wrench... very close!`;
      } else {
        puz.feedbackText = `Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): Heavy spring resistance—don't force it!`;
      }
    } else if (act === 'drop-down') {
      pin.currentHeight = clamp(pin.currentHeight - 1, 1, 9);
      const diff = Math.abs(pin.currentHeight - pin.targetHeight);
      puz.pickStress = Math.max(0, (puz.pickStress || 0) - 5);
      if (typeof playSfx === 'function') playSfx(diff === 0 ? 'lock_click' : 'vault_tick');
      if (diff === 0) {
        puz.feedbackText = `✨ Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): CRISP METALLIC CLICK! Right on the shear line—press SET PIN now!`;
      } else if (diff <= puz.tolerance) {
        puz.feedbackText = `🔸 Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): Slight binding tension felt... very close!`;
      } else {
        puz.feedbackText = `Pin #${pin.index + 1} (Height ${pin.currentHeight}/9 • Stress ${puz.pickStress}%): Tension eased.`;
      }
    } else if (act === 'set-pin') {
      const diff = Math.abs(pin.currentHeight - pin.targetHeight);
      if (diff <= puz.tolerance) {
        pin.locked = true;
        puz.pickStress = Math.max(0, (puz.pickStress || 0) - 15);
        if (typeof playSfx === 'function') playSfx('lock_click');
        const nextUnlocked = puz.pins.findIndex((p) => !p.locked);
        if (nextUnlocked === -1) {
          if ((puz.pickStress || 0) >= 75 && rInt(1, 100) <= puz.breakChance) {
            s.inv.lockpicks = Math.max(0, (s.inv.lockpicks || 1) - 1);
            if (typeof showToast === 'function') showToast('🔑 Lock opened, though the worn disposable pick bent beyond reuse (-1 Lockpick).', true);
          }
          completePuzzleSuccess(s, puz);
          return;
        }
        puz.activePinIdx = nextUnlocked;
        puz.feedbackText = `✔ PIN #${pin.index + 1} SET! Cylinder rotated slightly—now working Pin #${nextUnlocked + 1}.`;
      } else {
        pin.currentHeight = 1;
        if (diff >= 4) {
          const prevLocked = [...puz.pins].reverse().find((p) => p.locked);
          if (prevLocked) {
            prevLocked.locked = false;
            prevLocked.currentHeight = 1;
          }
        }

        const effectiveBreakChance = clamp((puz.breakChance || 55) + Math.floor((puz.pickStress || 0) * 0.25), 10, 92);
        const didSnap = rInt(1, 100) <= effectiveBreakChance;

        if (didSnap) {
          if (typeof playSfx === 'function') playSfx('lock_snap');
          s.inv.lockpicks = Math.max(0, (s.inv.lockpicks || 1) - 1);
          puz.pickStress = 0;
          if ((s.inv.lockpicks || 0) <= 0) {
            failPuzzleLockout(s, puz, `Disposable lockpick snapped (${effectiveBreakChance}% break roll) and your pouch is empty!`);
            return;
          }
          puz.feedbackText = `💥 PICK SNAPPED! (${effectiveBreakChance}% Break Roll • ${puz.archPerkLabel}). Inserted spare disposable lockpick (${s.inv.lockpicks} left)!`;
        } else {
          puz.pickStress = clamp((puz.pickStress || 0) + 22, 0, 100);
          puz.feedbackText = `🛡️ PIN JAMMED — PICK HELD! (${effectiveBreakChance}% Break Roll resisted thanks to ${puz.archPerkLabel} • Stress ${puz.pickStress}%).`;
        }
      }
    } else if (act === 'scrap-shim') {
      if ((s.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Requires 1 Scrap to craft a bypass shim!', false);
        return;
      }
      s.inv.scrap -= 1;
      pin.currentHeight = pin.targetHeight;
      pin.locked = true;
      if (typeof playSfx === 'function') playSfx('lock_click');
      const nextUnlocked = puz.pins.findIndex((p) => !p.locked);
      if (nextUnlocked === -1) {
        completePuzzleSuccess(s, puz);
        return;
      }
      puz.activePinIdx = nextUnlocked;
      puz.feedbackText = `🔧 Crafted Scrap Shim — bypassed Pin #${pin.index + 1}! Now on Pin #${nextUnlocked + 1}.`;
    }

    renderPuzzleModal();
  }

  /* ==================== VAULT COMBINATION DIAL & CLUE SEARCH HANDLERS ==================== */
  function handleVaultDialAction(act, param = null) {
    const s = getActiveState();
    if (!s || !s.activePuzzle || s.activePuzzle.type !== 'VAULT_DIAL') return;
    const puz = s.activePuzzle;
    const stepIdx = puz.enteredDigits.length;
    const targetNum = puz.combo[stepIdx];

    if (act === 'turn-dial') {
      const delta = Number(param) || 0;
      puz.lastDirection = delta > 0 ? 'CW ↻' : delta < 0 ? 'CCW ↺' : puz.lastDirection;
      puz.dialPos = (puz.dialPos + delta + 40) % 40;
      const rawDist = Math.abs(puz.dialPos - targetNum);
      const wrapDist = Math.min(rawDist, 40 - rawDist);
      playVaultTickSound(wrapDist);

      if (wrapDist === 0) {
        puz.feedbackText = `✨ DIAL AT ${String(puz.dialPos).padStart(2, '0')} (${puz.lastDirection}): DEEP HEAVY TUMBLER DROP! The gate notched—press LOCK IN NUMBER!`;
      } else if (wrapDist <= 2) {
        puz.feedbackText = `🔸 DIAL AT ${String(puz.dialPos).padStart(2, '0')} (${puz.lastDirection}): Faint metallic scrape inside the gate... within ±2 ticks!`;
      } else {
        puz.feedbackText = `Dial turned ${puz.lastDirection} to ${String(puz.dialPos).padStart(2, '0')}. Smooth resistance—keep rotating.`;
      }
    } else if (act === 'set-dial-exact') {
      const exactNum = clamp(Number(param) || 0, 0, 39);
      const diffSteps = ((exactNum - puz.dialPos + 60) % 40) - 20;
      puz.lastDirection = diffSteps >= 0 ? 'CW ↻' : 'CCW ↺';
      puz.dialPos = exactNum;
      const rawDist = Math.abs(puz.dialPos - targetNum);
      const wrapDist = Math.min(rawDist, 40 - rawDist);
      playVaultTickSound(wrapDist);

      if (wrapDist === 0) {
        puz.feedbackText = `✨ DIAL AT ${String(puz.dialPos).padStart(2, '0')} (${puz.lastDirection}): DEEP HEAVY TUMBLER DROP! The gate notched—press LOCK IN NUMBER!`;
      } else if (wrapDist <= 2) {
        puz.feedbackText = `🔸 DIAL AT ${String(puz.dialPos).padStart(2, '0')} (${puz.lastDirection}): Faint metallic scrape inside the gate... within ±2 ticks!`;
      } else {
        puz.feedbackText = `Turned knob ${puz.lastDirection} to ${String(puz.dialPos).padStart(2, '0')}.`;
      }
    } else if (act === 'lock-digit') {
      const rawDist = Math.abs(puz.dialPos - targetNum);
      const wrapDist = Math.min(rawDist, 40 - rawDist);
      if (wrapDist === 0) {
        if (typeof playSfx === 'function') playSfx('lock_click');
        puz.enteredDigits.push(puz.dialPos);
        if (puz.enteredDigits.length >= 3) {
          completePuzzleSuccess(s, puz);
          return;
        }
        puz.feedbackText = `✔ NUMBER ${puz.enteredDigits.length}/3 LOCKED (${String(puz.dialPos).padStart(2, '0')})! Rotate dial to find Number ${puz.enteredDigits.length + 1}.`;
      } else {
        if (typeof playSfx === 'function') playSfx('lock_snap');
        puz.attemptsLeft -= 1;
        puz.enteredDigits = [];
        if (puz.attemptsLeft <= 0) {
          failPuzzleLockout(s, puz, 'Vault deadbolt auto-locked after too many failed combinations!');
          return;
        }
        puz.feedbackText = `❌ DEADBOLT JAMMED! Wrong number—tumblers reset to 0/3 (${puz.attemptsLeft} attempt(s) left).`;
      }
    } else if (act === 'search-clue') {
      if (puz.searchesDone >= puz.maxSearches) {
        if (typeof showToast === 'function') showToast('You have already searched every desk and drawer in this room!', false);
        return;
      }
      if ((s.stats.stamina || 0) < 3) {
        if (typeof showToast === 'function') showToast('Need at least 3 Stamina to search the room for combination clues!', false);
        return;
      }
      s.stats.stamina = Math.max(0, (s.stats.stamina || 85) - 3);
      puz.searchesDone += 1;

      const unrevealed = puz.clues.find((c) => !c.discovered);
      if (unrevealed) {
        unrevealed.discovered = true;
        if (typeof playSfx === 'function') playSfx('toast_good');
        puz.feedbackText = `📜 CLUE FOUND (${unrevealed.source}): "${unrevealed.text}" (-3 Stamina)`;
      } else {
        puz.feedbackText = 'All combination digits have already been uncovered!';
      }
    } else if (act === 'force-breach-vault') {
      if ((s.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Requires 1 Scrap to wedge and force-pry the steel vault door!', false);
        return;
      }
      s.inv.scrap -= 1;
      s.stats.stamina = Math.max(0, (s.stats.stamina || 85) - 6);
      if (s.roamState) {
        s.roamState.noise = clamp((s.roamState.noise || 0) + 30, 0, 100);
      }

      const injChance = s.archetype === 'engineer' ? 28 : 48;
      if (rInt(1, 100) <= injChance) {
        if (typeof playSfx === 'function') playSfx('damage');
        const dmg = rInt(9, 16);
        const bleed = rInt(1, 100) <= 55;
        s.stats.health = Math.max(0, (s.stats.health || 100) - dmg);
        if (bleed && s.flags) s.flags.bleeding = true;
        s.stats.pressure = clamp((s.stats.pressure || 0) + 12, 0, 100);
        if (s.equipped) {
          s.equipped.weaponDurability = Math.max(0, (s.equipped.weaponDurability ?? 100) - 5);
        }
        if (typeof showToast === 'function') {
          showToast(`💥 INJURED FORCING VAULT! Snapped pry-bar (-${dmg} HP${bleed ? ', Active Bleeding' : ''}, +30% Noise)!`, false);
        }
        if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
        if (s.isGameOver) return;
      } else if (typeof showToast === 'function') {
        showToast('🔧 Forced the steel vault bolt open (-1 Scrap, -6 SAT, +30% Noise)!', true);
      }

      completePuzzleSuccess(s, puz);
      return;
    }

    renderPuzzleModal();
  }

  function handleForceBreakLockAction() {
    const s = getActiveState();
    if (!s || !s.activePuzzle || s.activePuzzle.type !== 'LOCKPICK') return;
    const puz = s.activePuzzle;

    if ((s.stats.stamina || 0) < 4) {
      if (typeof showToast === 'function') showToast('Need at least 4 Stamina to smash/break the lock!', false);
      return;
    }
    s.stats.stamina = Math.max(0, (s.stats.stamina || 85) - 4);
    if (s.roamState) {
      s.roamState.noise = clamp((s.roamState.noise || 0) + 25, 0, 100);
    }

    const injChance = s.archetype === 'engineer' ? 24 : 42;
    if (rInt(1, 100) <= injChance) {
      if (typeof playSfx === 'function') playSfx('damage');
      const dmg = rInt(7, 13);
      const bleed = rInt(1, 100) <= 50;
      s.stats.health = Math.max(0, (s.stats.health || 100) - dmg);
      if (bleed && s.flags) s.flags.bleeding = true;
      s.stats.pressure = clamp((s.stats.pressure || 0) + 9, 0, 100);
      if (s.equipped) {
        s.equipped.weaponDurability = Math.max(0, (s.equipped.weaponDurability ?? 100) - 4);
      }
      if (typeof showToast === 'function') {
        showToast(`🩸 INJURED BREAKING LOCK! Jagged latch sheared your hand (-${dmg} HP${bleed ? ', Active Bleeding' : ''}, +25% Noise)!`, false);
      }
      if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
      if (s.isGameOver) return;
    } else if (typeof showToast === 'function') {
      showToast('💥 Smashed the tumbler latch open (-4 SAT, +25% Noise)!', true);
    }

    completePuzzleSuccess(s, puz);
  }

  /* ==================== CIRCUIT RELAY BYPASS HANDLERS ==================== */
  function handleCircuitAction(nodeIdx) {
    const s = getActiveState();
    if (!s || !s.activePuzzle || s.activePuzzle.type !== 'CIRCUIT_PUZZLE') return;
    const puz = s.activePuzzle;
    const idx = Number(nodeIdx);
    if (!puz.nodes[idx]) return;

    if (typeof playSfx === 'function') playSfx('ui_click');
    puz.nodes[idx].state = (puz.nodes[idx].state + 1) % 4;
    if (puz.nodes[idx + 1]) {
      puz.nodes[idx + 1].state = (puz.nodes[idx + 1].state + 1) % 4;
    }
    puz.movesLeft -= 1;

    const allAligned = puz.nodes.every((n) => n.state === 0);
    if (allAligned) {
      completePuzzleSuccess(s, puz);
      return;
    }

    if (puz.movesLeft <= 0) {
      failPuzzleLockout(s, puz, 'Capacitor drained — mag-lock breaker tripped!');
      return;
    }

    puz.feedbackText = `Toggled ${puz.nodes[idx].label} (${puz.movesLeft} charge step(s) left). Align all 4 nodes to 0° CLOSED!`;
    renderPuzzleModal();
  }

  /* ==================== MODAL UI RENDERER ==================== */
  function renderPuzzleModal() {
    const s = getActiveState();
    if (typeof document === 'undefined' || !s || !s.activePuzzle) return;
    const puz = s.activePuzzle;

    const titleEl = document.getElementById('puzzle-modal-title');
    const badgeEl = document.getElementById('puzzle-modal-badge');
    const subEl = document.getElementById('puzzle-modal-subtitle');
    const bodyEl = document.getElementById('puzzle-modal-body');
    const feedbackEl = document.getElementById('puzzle-modal-feedback');

    if (titleEl) titleEl.textContent = puz.title;
    if (subEl) subEl.textContent = puz.subtitle;
    if (feedbackEl) feedbackEl.textContent = puz.feedbackText || '';

    if (puz.type === 'LOCKPICK') {
      const picksHeld = (s.inv && typeof s.inv.lockpicks === 'number') ? s.inv.lockpicks : 2;
      if (badgeEl) badgeEl.textContent = `🔑 LOCKPICKS: ${picksHeld} • BREAK ODDS: ${puz.breakChance}%`;
      const pinsHtml = puz.pins.map((pin) => {
        const isAct = pin.index === puz.activePinIdx && !pin.locked;
        const pct = Math.round((pin.currentHeight / 9) * 100);
        const barColor = pin.locked ? 'bg-[#4ade80]' : isAct ? 'bg-[#fbbf24]' : 'bg-[#6b7280]';
        return `
          <button type="button" data-puzzle-act="select-pin" data-puzzle-val="${pin.index}"
            class="p-2 bg-[#121316] border ${pin.locked ? 'border-[#22c55e]' : isAct ? 'border-[#fbbf24]' : 'border-[#2e323b]'} flex flex-col items-center gap-1.5">
            <span class="font-pixel text-[10px] ${pin.locked ? 'text-[#4ade80]' : 'text-white'}">PIN ${pin.index + 1}</span>
            <div class="w-5 h-24 bg-[#181a1f] border border-[#383d47] flex flex-col justify-end p-0.5">
              <div class="w-full ${barColor} transition-all" style="height:${pct}%"></div>
            </div>
            <span class="font-mono text-[10px] text-[#cbd2d9]">${pin.locked ? '✔ SET' : `${pin.currentHeight}/9`}</span>
          </button>
        `;
      }).join('');

      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-1.5 bg-[#121316] border border-[#2e323b] px-2.5 py-1.5 font-mono text-[10px]">
            <span class="text-[#4ade80] font-bold">${escapeHtml(puz.archPerkLabel || 'STANDARD PICK')}</span>
            <span class="text-[#cbd2d9]">TOLERANCE: ±${puz.tolerance} • PICK STRESS: ${puz.pickStress || 0}%</span>
          </div>
          <div class="grid grid-cols-${puz.pins.length} gap-2">${pinsHtml}</div>
          <div class="grid grid-cols-3 gap-2 pt-1">
            <button type="button" ${picksHeld <= 0 ? 'disabled' : ''} data-puzzle-act="drop-down" class="pixel-btn min-h-[44px] p-2 font-pixel text-xs">▼ LOWER PIN</button>
            <button type="button" ${picksHeld <= 0 ? 'disabled' : ''} data-puzzle-act="lift-up" class="pixel-btn min-h-[44px] p-2 font-pixel text-xs">▲ LIFT PIN</button>
            <button type="button" ${picksHeld <= 0 ? 'disabled' : ''} data-puzzle-act="set-pin" class="pixel-btn-primary min-h-[44px] p-2 font-pixel text-xs font-bold">✔ SET PIN</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" data-puzzle-act="craft-lockpicks" class="w-full pixel-btn min-h-[38px] p-2 font-pixel text-[10px] text-[#fbbf24]">
              🔑 CRAFT +2 LOCKPICKS (-1 SCRP • HELD: ${picksHeld})
            </button>
            <button type="button" data-puzzle-act="scrap-shim" class="w-full pixel-btn min-h-[38px] p-2 font-pixel text-[10px] text-[#4ade80]">
              🔧 SCRAP SHIM AUTO-SET (-1 SCRP • ${(s.inv && s.inv.scrap) || 0})
            </button>
          </div>
          <button type="button" data-puzzle-act="force-break-lock" class="w-full pixel-btn min-h-[40px] p-2 font-pixel text-[10px] text-[#fca5a5] border-[#ef4444]/70">
            💥 BREAK LOCK BY FORCE (-4 SAT, +25% NOISE • ${s.archetype === 'engineer' ? '24%' : '42%'} INJURY RISK)
          </button>
        `;
      }
      return;
    }

    if (puz.type === 'VAULT_DIAL') {
      if (badgeEl) badgeEl.textContent = `🔐 ATTEMPTS: ${puz.attemptsLeft} • DIGITS: ${puz.enteredDigits.length}/3`;
      const deg = Math.round((puz.dialPos / 40) * 360);
      const comboSlots = [0, 1, 2].map((idx) => {
        const entered = puz.enteredDigits[idx];
        const clue = puz.clues[idx];
        const display = entered !== undefined
          ? `<span class="text-[#4ade80] font-bold">${String(entered).padStart(2, '0')} ✔</span>`
          : (clue && clue.discovered)
            ? `<span class="text-[#fbbf24] font-bold">${String(puz.combo[idx]).padStart(2, '0')} (CLUE)</span>`
            : '<span class="text-[#6b7280]">??</span>';
        return `<div class="bg-[#121316] border border-[#2e323b] p-2 text-center"><div class="font-pixel text-[9px] text-[#9ca3af]">DIGIT #${idx + 1}</div><div class="font-mono text-sm mt-0.5">${display}</div></div>`;
      }).join('');

      const cluesHtml = puz.clues.map((c) => `
        <div class="font-mono text-[10px] ${c.discovered ? 'text-[#fbbf24]' : 'text-[#6b7280]'}">
          ${c.discovered ? `📜 [DIGIT #${c.digitIdx + 1} CLUE] ${escapeHtml(c.text)}` : `🔒 [DIGIT #${c.digitIdx + 1}] Unsearched — search nearby drawers or feel the dial ticks.`}
        </div>
      `).join('');

      const ticksMarkup = Array.from({ length: 40 }, (_, i) => {
        const tickDeg = i * 9;
        const isMajor = i % 5 === 0;
        return `<div class="absolute inset-0 pointer-events-none" style="transform: rotate(${tickDeg}deg);"><div class="mx-auto ${isMajor ? 'w-0.5 h-2.5 bg-[#e4e7ec]' : 'w-px h-1.5 bg-[#4b5563]'}"></div></div>`;
      }).join('');

      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="grid grid-cols-3 gap-2">${comboSlots}</div>
          <div class="flex flex-col items-center justify-center py-2 select-none">
            <div class="font-mono text-[10px] text-[#fbbf24] mb-1">▼ INDEX MARKER (${escapeHtml(puz.lastDirection || 'DRAG KNOB')})</div>
            <div id="vault-rotary-knob-ring" title="Drag or spin the rotary vault knob with mouse/touch"
              class="w-36 h-36 rounded-full bg-[#121316] border-4 border-[#6b7280] hover:border-[#fbbf24] flex items-center justify-center relative shadow-inner cursor-grab active:cursor-grabbing touch-none">
              ${ticksMarkup}
              <div id="vault-rotary-needle" class="w-1.5 h-14 bg-[#fbbf24] origin-bottom absolute top-3 rounded-t pointer-events-none" style="transform: rotate(${deg}deg);"></div>
              <div class="w-16 h-16 rounded-full bg-[#1f2229] border-2 border-[#4b5563] flex flex-col items-center justify-center z-10 pointer-events-none shadow-md">
                <span id="vault-dial-readout" class="font-mono text-lg font-bold text-white leading-none">${String(puz.dialPos).padStart(2, '0')}</span>
                <span class="font-pixel text-[8px] text-[#9ca3af] mt-0.5">SPIN</span>
              </div>
            </div>
            <div class="font-mono text-[10px] text-[#9ca3af] mt-1">Drag the knurled dial circularly or use precision clicks below</div>
          </div>
          <div class="grid grid-cols-4 gap-1.5">
            <button type="button" data-puzzle-act="turn-dial" data-puzzle-val="-5" class="pixel-btn min-h-[42px] font-mono text-xs font-bold">↺ -5</button>
            <button type="button" data-puzzle-act="turn-dial" data-puzzle-val="-1" class="pixel-btn min-h-[42px] font-mono text-xs font-bold">↺ -1</button>
            <button type="button" data-puzzle-act="turn-dial" data-puzzle-val="1" class="pixel-btn min-h-[42px] font-mono text-xs font-bold">+1 ↻</button>
            <button type="button" data-puzzle-act="turn-dial" data-puzzle-val="5" class="pixel-btn min-h-[42px] font-mono text-xs font-bold">+5 ↻</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" data-puzzle-act="lock-digit" class="pixel-btn-primary min-h-[44px] p-2 font-pixel text-xs font-bold uppercase">
              ✔ LOCK IN NUMBER (<span id="vault-lock-btn-num">${String(puz.dialPos).padStart(2, '0')}</span>)
            </button>
            <button type="button" ${puz.searchesDone >= puz.maxSearches ? 'disabled' : ''} data-puzzle-act="search-clue" class="pixel-btn min-h-[44px] p-2 font-pixel text-[10px] uppercase">
              🔍 SEARCH FOR CLUE NOTE (-3 SAT • ${puz.maxSearches - puz.searchesDone} LEFT)
            </button>
          </div>
          <button type="button" data-puzzle-act="force-breach-vault" class="w-full pixel-btn min-h-[40px] p-2 font-pixel text-[10px] text-[#fca5a5] border-[#ef4444]/70 uppercase">
            💥 FORCE PRY VAULT OPEN (-1 SCRP, -6 SAT, +30% NOISE • ${s.archetype === 'engineer' ? '28%' : '48%'} INJURY RISK)
          </button>
          <div class="bg-[#121316] border border-[#2e323b] p-2.5 space-y-1">${cluesHtml}</div>
        `;
      }
      return;
    }

    if (puz.type === 'CIRCUIT_PUZZLE') {
      if (badgeEl) badgeEl.textContent = `⚡ CAPACITOR STEPS: ${puz.movesLeft}`;
      const angles = ['0° CLOSED ✔', '90° OPEN', '180° INVERTED', '270° OPEN'];
      const nodesHtml = puz.nodes.map((n) => {
        const isClosed = n.state === 0;
        return `
          <button type="button" data-puzzle-act="circuit-node" data-puzzle-val="${n.id}"
            class="p-3 bg-[#121316] border ${isClosed ? 'border-[#22c55e] text-[#4ade80]' : 'border-[#f59e0b] text-[#fbbf24]'} text-center space-y-1">
            <div class="font-pixel text-xs font-bold">${escapeHtml(n.label)}</div>
            <div class="font-mono text-xs">${angles[n.state]}</div>
          </button>
        `;
      }).join('');

      if (bodyEl) {
        bodyEl.innerHTML = `<div class="grid grid-cols-2 gap-2.5">${nodesHtml}</div>`;
      }
      return;
    }

    if (puz.type === 'ACCESS_PANEL') {
      if (badgeEl) badgeEl.textContent = `🔢 ATTEMPTS: ${puz.attemptsLeft} • ${puz.knownPin ? 'PIN ON FILE' : 'PIN UNKNOWN'}`;
      const entered = puz.enteredDigits || '';
      const slotsHtml = [0, 1, 2, 3].map((idx) => {
        const ch = entered[idx];
        return `<div class="bg-[#0b140e] border ${ch ? 'border-[#4ade80] text-[#4ade80]' : 'border-[#2e323b] text-[#6b7280]'} py-2.5 text-center font-mono text-xl font-bold">${ch || '•'}</div>`;
      }).join('');

      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];
      const keypadHtml = keys.map((k) => {
        if (k === 'CLR') {
          return `<button type="button" data-puzzle-act="pin-clear" class="pixel-btn min-h-[44px] font-pixel text-xs text-[#fca5a5]">CLR</button>`;
        }
        if (k === 'OK') {
          return `<button type="button" data-puzzle-act="pin-submit" class="pixel-btn-primary min-h-[44px] font-pixel text-xs font-bold">ENTER</button>`;
        }
        return `<button type="button" data-puzzle-act="pin-digit" data-puzzle-val="${k}" class="pixel-btn min-h-[44px] font-mono text-base font-bold text-white">${k}</button>`;
      }).join('');

      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="grid grid-cols-4 gap-2">${slotsHtml}</div>
          ${puz.knownPin
            ? `<button type="button" data-puzzle-act="pin-autofill" class="w-full pixel-btn-primary min-h-[40px] px-3 py-1.5 font-pixel text-[11px] font-bold uppercase">📋 AUTO-FILL RECOVERED PIN [${escapeHtml(puz.knownPin)}] (${escapeHtml(puz.knownFrom)})</button>`
            : `<div class="px-2.5 py-2 bg-[#121316] border border-[#2e323b] font-mono text-[10px] text-[#fbbf24]">💡 INTEL LEAD: Search or defeat ${escapeHtml(puz.hintSource)} to recover this panel's 4-digit PIN.</div>`}
          <div class="grid grid-cols-3 gap-1.5">${keypadHtml}</div>
          <button type="button" data-puzzle-act="pin-hack" class="w-full pixel-btn min-h-[40px] p-2 font-pixel text-[10px] text-[#38bdf8] border-[#0ea5e9]/60 uppercase">
            ⚡ DIAGNOSTIC JUMPER SPLICE (-2 SCRP • D20 DC 13${s.archetype === 'engineer' ? ' +6 ENG' : ''})
          </button>
        `;
      }
    }
  }

  function initPuzzleDelegation() {
    if (typeof document === 'undefined' || document.__drPuzzleBound) return;
    document.__drPuzzleBound = true;

    let isDraggingKnob = false;
    let lastDragTick = null;

    function resolveTickFromPointer(clientX, clientY, ringEl) {
      const rect = ringEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rad = Math.atan2(clientY - cy, clientX - cx);
      let deg = (rad * 180) / Math.PI + 90;
      if (deg < 0) deg += 360;
      return Math.round(deg / 9) % 40;
    }

    document.addEventListener('pointerdown', (e) => {
      const ringEl = e.target && e.target.closest('#vault-rotary-knob-ring');
      if (!ringEl) return;
      isDraggingKnob = true;
      lastDragTick = resolveTickFromPointer(e.clientX, e.clientY, ringEl);
      if (ringEl.setPointerCapture && e.pointerId != null) {
        try { ringEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
    });

    document.addEventListener('pointermove', (e) => {
      if (!isDraggingKnob) return;
      const ringEl = document.getElementById('vault-rotary-knob-ring');
      if (!ringEl) {
        isDraggingKnob = false;
        return;
      }
      const nextTick = resolveTickFromPointer(e.clientX, e.clientY, ringEl);
      if (nextTick !== lastDragTick) {
        lastDragTick = nextTick;
        handleVaultDialAction('set-dial-exact', nextTick);
      }
    });

    const endKnobDrag = () => {
      isDraggingKnob = false;
      lastDragTick = null;
    };
    document.addEventListener('pointerup', endKnobDrag);
    document.addEventListener('pointercancel', endKnobDrag);

    document.addEventListener('keydown', (e) => {
      const s = getActiveState();
      if (!s || !s.activePuzzle || s.activePuzzle.type !== 'ACCESS_PANEL') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleAccessPanelAction('pin-digit', e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleAccessPanelAction('pin-clear');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleAccessPanelAction('pin-submit');
      }
    });

    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest('[data-puzzle-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-puzzle-act');
      const val = btn.getAttribute('data-puzzle-val');
      if (act === 'close-puzzle') closePuzzleModal(true);
      else if (act === 'force-break-lock') handleForceBreakLockAction();
      else if (act === 'select-pin' || act === 'lift-up' || act === 'drop-down' || act === 'set-pin' || act === 'scrap-shim' || act === 'craft-lockpicks') {
        handleLockpickAction(act, val);
      } else if (act === 'turn-dial' || act === 'lock-digit' || act === 'search-clue' || act === 'force-breach-vault') {
        handleVaultDialAction(act, val);
      } else if (act === 'circuit-node') {
        handleCircuitAction(val);
      } else if (act === 'pin-digit' || act === 'pin-clear' || act === 'pin-autofill' || act === 'pin-submit' || act === 'pin-hack') {
        handleAccessPanelAction(act, val);
      }
    });
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ZONE_ACCESS_PANEL_CONFIGS = ZONE_ACCESS_PANEL_CONFIGS;
  root.getZoneAccessPanelConfig = getZoneAccessPanelConfig;
  root.grantDiscoveredPinForZone = grantDiscoveredPinForZone;
  root.createAccessPanelPuzzle = createAccessPanelPuzzle;
  root.getLockpickBreakChance = getLockpickBreakChance;
  root.createLockpickPuzzle = createLockpickPuzzle;
  root.createVaultDialPuzzle = createVaultDialPuzzle;
  root.createCircuitBypassPuzzle = createCircuitBypassPuzzle;
  root.openPuzzleModal = openPuzzleModal;
  root.closePuzzleModal = closePuzzleModal;
  root.initPuzzleDelegation = initPuzzleDelegation;
})();