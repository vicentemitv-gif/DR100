/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — TACTICAL COMMUNICATION RADIO
 *   - Interactive Frequency/Channel Monitor, Speaker Grille & Tuning Knobs
 *   - Allied Roster Live Radio Transmissions & Speech Bubbles
 *   - Chance-Only Easter Egg Distress Speech Bubble over Radio Tab when away
 *   - Radio Hardware Malfunction, Parts Scavenging & 3-Game-Day Repair Cycle
 *   - Two-Way Player Roster <-> Allied / Easter Egg Radio Call Exchanges
 * ============================================================================
 */
(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function esc(str) {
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

  const NPC_RADIO_FREQUENCIES = {
    mara: '142.45 MHz',
    hale: '148.90 MHz',
    vex: '144.20 MHz',
    thorne: '146.15 MHz',
    kira: '149.75 MHz',
    thomas: '141.80 MHz',
    leon: '147.60 MHz',
    jill: '145.35 MHz'
  };

  /* ==================== EASTER EGG DISTRESS SIGNALS (151.25 MHz) ==================== */
  const EASTER_EGG_DISTRESS_CALLS = [
    {
      id: 'ee_distress_double_tap',
      sender: '📻 SURVIVOR RELAY // TALLAHASSEE',
      franchise: 'Zombieland',
      speechIndex: 0,
      fallbackSpeech: 'Rule #2: Double Tap. Always make sure they stay down.',
      playerReplies: {
        medic: '"Copy that—vital check first, double tap second. Trauma teams staying sharp!"',
        scavenger: '"Rule #1 is Cardio, Rule #2 is Double Tap! Way ahead of you on 151.25 MHz!"',
        veteran: '"Good copy, Tallahassee. Two to the chest, one to the head—3rd Recon standard."',
        engineer: '"Copy—and Rule #48: always weld a steel plate over the basement door!"'
      },
      rewardLabel: '📡 LOG TACTICAL RULE #2 INTEL (+6 AMMO, +6 MORALE)',
      rewardDelta: { ammo: 6, morale: 6 }
    },
    {
      id: 'ee_distress_jill_sandwich',
      sender: '📻 S.T.A.R.S. ALPHA // BARRY & JILL',
      franchise: 'Resident Evil',
      speechIndex: 1,
      fallbackSpeech: 'Wait a second... you were almost a Jill sandwich back there!',
      playerReplies: {
        medic: '"Copy S.T.A.R.S. Alpha—watch out for descending ceiling traps in Sector 9!"',
        scavenger: '"Ha! Keep a spare lockpick handy, Master of Unlocking!"',
        veteran: '"Roger that, Barry. Keep your .44 Magnum loaded and watch the hallways."',
        engineer: '"Next time wedge a steel crowbar under the ceiling grate before grabbing the shotgun!"'
      },
      rewardLabel: '📡 LOG S.T.A.R.S. BIO-INTEL (-5% THREAT, +1 MEDS)',
      rewardDelta: { threat: -5, meds: 1, morale: 8 }
    },
    {
      id: 'ee_distress_winchester',
      sender: '📻 CROUCH END RELAY // SHAUN',
      franchise: 'Shaun of the Dead',
      speechIndex: 2,
      fallbackSpeech: 'Let’s head down to the Winchester, have a nice cold pint, and wait for all this to blow over.',
      playerReplies: {
        medic: '"Hold off on the pints until we clear the infection—stay behind bolted doors!"',
        scavenger: '"Save a spot at the bar and keep that lever-action rifle behind the counter!"',
        veteran: '"Copy that—just don’t turn on the jukebox when the horde’s outside!"',
        engineer: '"Reinforce the pub shutters first, then we’ll talk about waiting it out!"'
      },
      rewardLabel: '📡 SYNC PUB PANTRY CACHE (+2 FOOD, +6 MORALE)',
      rewardDelta: { food: 2, morale: 6 }
    },
    {
      id: 'ee_distress_harran',
      sender: '📻 GRE RUNNER // KYLE CRANE',
      franchise: 'Dying Light',
      speechIndex: 3,
      fallbackSpeech: 'Good night, and good luck... once the sun drops, the Volatiles come out.',
      playerReplies: {
        medic: '"Copy Crane—checking our watch and pre-staging trauma kits before nightfall!"',
        scavenger: '"Rooftops are my home turf! See you on the zip-lines before dark, Runner!"',
        veteran: '"Copy that, GRE. Floodlights are charged and firing slits are manned for night watch."',
        engineer: '"Wiring up high-voltage UV traps on the perimeter right now—good night, and good luck!"'
      },
      rewardLabel: '📡 CALIBRATE UV PERIMETER FLARES (+8 DEF, +6 MORALE)',
      rewardDelta: { defense: 8, morale: 6 }
    },
    {
      id: 'ee_distress_frank_west',
      sender: '📻 PHOTOJOURNALIST // FRANK WEST',
      franchise: 'Dead Rising',
      speechIndex: 5,
      fallbackSpeech: 'I’ve covered wars, you know—and nothing prepares you for a mall full of shamblers.',
      playerReplies: {
        medic: '"Copy Frank—stay out of the crowds and keep your stamina up!"',
        scavenger: '"A fellow looter! Leave some canned goods and orange juice in the food court for the rest of us!"',
        veteran: '"Roger that, West. Keep your camera rolling and stay behind cover until the chopper arrives."',
        engineer: '"Grab a broomstick and a machete—duct-tape engineering keeps you alive in a mall full of shamblers!"'
      },
      rewardLabel: '📡 DECODE MALL PANTRY DROP (+2 FOOD, +6 MORALE)',
      rewardDelta: { food: 2, morale: 6 }
    },
    {
      id: 'ee_distress_pills_here',
      sender: '📻 SAFE-ROOM VET // LOUIS & BILL',
      franchise: 'Left 4 Dead',
      speechIndex: 6,
      fallbackSpeech: 'Grabbing pills! Never leave a first-aid cabinet unchecked.',
      playerReplies: {
        medic: '"Copy Sarge—lights out, quiet boots, and grabbing every bottle of pills we see!"',
        scavenger: '"Don’t worry, old-timer—nobody’s startling the Witch on my watch!"',
        veteran: '"Good copy, Sergeant. Keep a red gas can handy in case a Tank shows up."',
        engineer: '"Bolt that red steel safe-room door tight—we’ll hold the line until extraction!"'
      },
      rewardLabel: '📡 RECOVER SAFE-ROOM PILLS (+1 MEDS, +1 H2O)',
      rewardDelta: { meds: 1, water: 1, morale: 6 }
    },
    {
      id: 'ee_distress_tlou',
      sender: '📻 FIREFLY RELAY // JOEL & ELLIE',
      franchise: 'The Last of Us',
      speechIndex: 7,
      fallbackSpeech: 'Endure and survive... keep a brick and a bottle handy.',
      playerReplies: {
        medic: '"Copy that—filtering masks are sealed and we’re carrying extra antiseptic. Stay safe out there."',
        scavenger: '"Way ahead of you—always keep a brick and a glass bottle in the pack for Clickers!"',
        veteran: '"Understood. Suppressed rounds and slow footsteps—appreciate the warning."',
        engineer: '"Good intel. We’ll craft extra shivs before breaching any subterranean vaults."'
      },
      rewardLabel: '📡 APPLY SPORE TUNNEL INTEL (+2 SCRAP, -5% THREAT)',
      rewardDelta: { scrap: 2, threat: -5 }
    }
  ];

  function resolveEasterEggDistressSpeech(call, previousSpeech = '') {
    const bank = (typeof window !== 'undefined' &&
      window.SURVIVOR_SPEECH_LINES &&
      window.SURVIVOR_SPEECH_LINES.ZOMBIE_EASTER_EGG &&
      window.SURVIVOR_SPEECH_LINES.ZOMBIE_EASTER_EGG.default) || [];
    if (call && typeof call.speechIndex === 'number' && bank[call.speechIndex]) {
      return `"${bank[call.speechIndex]}"`;
    }
    if (typeof window !== 'undefined' && typeof window.pickRandomEasterEggSpeech === 'function') {
      return `"${window.pickRandomEasterEggSpeech(previousSpeech)}"`;
    }
    return `"${(call && call.fallbackSpeech) || 'Rule #2: Double Tap. Always make sure they stay down.'}"`;
  }

  const SECTOR_INTEL_TEMPLATES = {
    st_mercy_clinic: {
      zoneName: 'ST. MERCY CLINIC',
      quest: {
        title: 'Quarantine Pharmacy Sweep',
        desc: 'Allied recon spotted sealed trauma kits in St. Mercy’s Dispensary.',
        actionLabel: '📋 ACCEPT PHARMACY CONTRACT',
        questType: 'drugstore',
        rewardText: '+2 Meds, +15 REP'
      },
      request: {
        title: 'Sterile Bandage & Ration Request',
        desc: '"I’m stabilizing wounded stragglers near St. Mercy—send 1 Food and I’ll synthesize an antiviral dose."',
        costRes: 'food',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 FOOD → +1 MEDS, -10% INF & +8 TRUST',
        rewardDelta: { food: -1, meds: 1, infection: -10, morale: 8 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Frenzied Trauma Orderly',
        desc: 'A mutated bio-warden is blocking St. Mercy’s ambulance bay.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_mercy', name: 'Bounty: St. Mercy Bio-Orderly', category: 'SPECIAL INFECTED', tier: 'RADIO BOUNTY', hp: 56, maxHp: 56, dmg: 14, infRisk: 16, speedDC: 11, loot: { meds: 2, scrap: 3, morale: 16, threat: -6 } }
      },
      intel: {
        title: 'RECON: Triage Back-Alley Blindspot',
        desc: 'Patrol schedules decoded around St. Mercy Clinic.',
        actionLabel: '📡 APPLY RECON INTEL (-6% THREAT, +1 H2O)',
        delta: { threat: -6, water: 1, morale: 6 }
      }
    },
    rooftop_skyline: {
      zoneName: 'SKYLINE ROOFTOP',
      quest: {
        title: 'High-Rise Cistern & Relay Check',
        desc: 'Rooftop rainwater collectors need a quick perimeter sweep.',
        actionLabel: '📋 ACCEPT WATER RECON CONTRACT',
        questType: 'water',
        rewardText: '+2 H2O, +2 Food, +12 REP'
      },
      request: {
        title: 'Antenna Capacitor Request',
        desc: '"Relay dish is drifting off-axis—spare 1 Scrap and I’ll boost sector-wide threat jamming."',
        costRes: 'scrap',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 SCRAP → -10% THREAT & +8 TRUST',
        rewardDelta: { scrap: -1, threat: -10, morale: 10 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Rogue Tower Sniper',
        desc: 'Hostile spotter taking potshots across Skyline catwalks.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_skyline', name: 'Bounty: Skyline Roof Sniper', category: 'HOSTILE SURVIVORS', tier: 'RADIO BOUNTY', hp: 52, maxHp: 52, dmg: 15, infRisk: 0, speedDC: 12, loot: { ammo: 8, scrap: 3, morale: 16, threat: -6 } }
      },
      intel: {
        title: 'RECON: Thermal Optics Sweep',
        desc: 'Long-range binoculars spotted an unguarded ration drop on the roof.',
        actionLabel: '📡 APPLY RECON INTEL (+1 FOOD, -5% THREAT)',
        delta: { food: 1, threat: -5, morale: 6 }
      }
    },
    neon_arcade: {
      zoneName: 'NEON ALLEY',
      quest: {
        title: 'Starlight Diner & Bazaar Sweep',
        desc: 'Unlooted kitchen lockers spotted behind the 24-Hr Neon Diner.',
        actionLabel: '📋 ACCEPT DINER PROVISION CONTRACT',
        questType: 'diner',
        rewardText: '+3 Food, +2 H2O, +15 REP'
      },
      request: {
        title: 'Black-Market Barter Request',
        desc: '"Got a smuggler holding 8 rounds of match-grade ammo—toss 1 Scrap to seal the deal."',
        costRes: 'scrap',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 SCRAP → +8 AMMO & +8 TRUST',
        rewardDelta: { scrap: -1, ammo: 8, morale: 8 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Neon-Syndicate Enforcer',
        desc: 'Extortion crew shaking down scavengers in Lantern Row.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_neon', name: 'Bounty: Syndicate Enforcer', category: 'HOSTILE SURVIVORS', tier: 'RADIO BOUNTY', hp: 58, maxHp: 58, dmg: 15, infRisk: 0, speedDC: 11, loot: { scrap: 4, ammo: 6, morale: 16, threat: -6 } }
      },
      intel: {
        title: 'RECON: Alleyway Smuggler Stash',
        desc: 'Coordinates to a hidden neon-sign maintenance locker.',
        actionLabel: '📡 APPLY RECON INTEL (+2 SCRAP, +6 MORALE)',
        delta: { scrap: 2, morale: 6 }
      }
    },
    overpass_9: {
      zoneName: 'OVERPASS 9',
      quest: {
        title: '3rd Recon Convoy Armory Sweep',
        desc: 'Overturned military Humvees still hold intact ordinance crates.',
        actionLabel: '📋 ACCEPT ARMORY CONTRACT',
        questType: 'armory',
        rewardText: '+10 Ammo, +2 Scrap, +20 REP'
      },
      request: {
        title: 'Forward Overwatch Ration Request',
        desc: '"Pinned on Overpass 9 watching the main highway—send 1 Food and I’ll cover your flanks."',
        costRes: 'food',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 FOOD → +12 DEF, -6% THREAT & +8 TRUST',
        rewardDelta: { food: -1, defense: 12, threat: -6, morale: 8 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Reaver Highway Heavy',
        desc: 'Armored Reaver gunner blocking the central overpass ramp.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_overpass', name: 'Bounty: Reaver Highway Heavy', category: 'HOSTILE SURVIVORS', tier: 'RADIO BOUNTY', hp: 64, maxHp: 64, dmg: 16, infRisk: 0, speedDC: 12, loot: { ammo: 10, scrap: 3, morale: 18, threat: -8 } }
      },
      intel: {
        title: 'RECON: Convoy Traffic Chokepoint',
        desc: 'Mapped safe underpass routes beneath Overpass 9.',
        actionLabel: '📡 APPLY RECON INTEL (+6 AMMO, -5% THREAT)',
        delta: { ammo: 6, threat: -5 }
      }
    },
    subway_concourse: {
      zoneName: 'SUBWAY VAULT',
      quest: {
        title: 'Sub-Platform Aquifer & Tunnel Sweep',
        desc: 'Clean aquifer pumps and FEMA relief cars detected below ground.',
        actionLabel: '📋 ACCEPT SUBWAY CONTRACT',
        questType: 'water',
        rewardText: '+2 H2O, +2 Food, +12 REP'
      },
      request: {
        title: 'Tunnel Flare & Battery Request',
        desc: '"Third-rail lights are dying down here—send 1 Scrap and I’ll haul up two water jugs."',
        costRes: 'scrap',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 SCRAP → +2 H2O, +1 FOOD & +8 TRUST',
        rewardDelta: { scrap: -1, water: 2, food: 1, morale: 8 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Spore-Blind Tunnel Clicker',
        desc: 'Apex subterranean stalker hunting near Track 3.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_subway', name: 'Bounty: Tunnel Alpha Clicker', category: 'SPECIAL INFECTED', tier: 'RADIO BOUNTY', hp: 60, maxHp: 60, dmg: 15, infRisk: 18, speedDC: 12, loot: { meds: 1, food: 2, scrap: 3, morale: 16, threat: -6 } }
      },
      intel: {
        title: 'RECON: Maintenance Drain Bypass',
        desc: 'Secret maintenance hatch lowers underground ambush exposure.',
        actionLabel: '📡 APPLY RECON INTEL (-7% THREAT, +1 H2O)',
        delta: { threat: -7, water: 1 }
      }
    },
    iron_fab_bay: {
      zoneName: 'IRONWORKS BAY',
      quest: {
        title: 'Foundry Alloy & Scrap Salvage',
        desc: 'Heavy steel plates and arc-welding rods await on the casting floor.',
        actionLabel: '📋 ACCEPT SALVAGE CONTRACT',
        questType: 'scrap',
        rewardText: '+4 Scrap, +8 DEF, +18 REP'
      },
      request: {
        title: 'Welding Flux & Ration Request',
        desc: '"Firing up the foundry press—send 1 Water and I’ll forge reinforced armor plates for your camp."',
        costRes: 'water',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 H2O → +18 CAMP DEF & +8 TRUST',
        rewardDelta: { water: -1, defense: 18, morale: 8 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Slag-Scarred Foundry Brute',
        desc: 'Massive armored infected tearing apart the machine shop.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_iron', name: 'Bounty: Slag Foundry Brute', category: 'SPECIAL INFECTED', tier: 'RADIO BOUNTY', hp: 70, maxHp: 70, dmg: 17, infRisk: 14, speedDC: 12, loot: { scrap: 6, defense: 8, morale: 18, threat: -8 } }
      },
      intel: {
        title: 'RECON: Blueprint & Tool Crib Cache',
        desc: 'Located a locked machinist drawer with high-grade alloy scrap.',
        actionLabel: '📡 APPLY RECON INTEL (+3 SCRAP, +6 DEF)',
        delta: { scrap: 3, defense: 6 }
      }
    },
    pier4_checkpoint: {
      zoneName: 'PIER 4 HARBOR',
      quest: {
        title: 'Drydock Ordinance Bunker Sweep',
        desc: 'Naval drydock lockers still contain military cartridges.',
        actionLabel: '📋 ACCEPT HARBOR ARMORY CONTRACT',
        questType: 'armory',
        rewardText: '+10 Ammo, +2 Scrap, +20 REP'
      },
      request: {
        title: 'Harbor Beacon Fuel Request',
        desc: '"Keeping Helipad Charlie’s transponder warm—send 1 Scrap and I’ll share Coast Guard rations."',
        costRes: 'scrap',
        costAmt: 1,
        actionLabel: '🤝 SEND 1 SCRAP → +2 FOOD, +6 AMMO & +8 TRUST',
        rewardDelta: { scrap: -1, food: 2, ammo: 6, morale: 10 },
        trustGain: 8
      },
      bounty: {
        title: 'BOUNTY: Rogue Drydock Spec-Ops',
        desc: 'Hostile commando squad patrolling Pier 4 containers.',
        actionLabel: '🎯 ENGAGE BOUNTY TARGET (1 AP)',
        enemy: { id: 'rad_bounty_pier4', name: 'Bounty: Rogue Drydock Sentry', category: 'HOSTILE SURVIVORS', tier: 'RADIO BOUNTY', hp: 72, maxHp: 72, dmg: 18, infRisk: 0, speedDC: 13, loot: { ammo: 12, scrap: 4, meds: 1, morale: 20, threat: -8 } }
      },
      intel: {
        title: 'RECON: Harbor Fog Patrol Schedule',
        desc: 'Decoded coastal patrol intervals near Extraction Helipad Charlie.',
        actionLabel: '📡 APPLY RECON INTEL (+8 AMMO, -6% THREAT)',
        delta: { ammo: 8, threat: -6 }
      }
    }
  };

  function isPlayerOnRadioTab() {
    if (typeof window !== 'undefined' && typeof window.getActiveCenterView === 'function') {
      return window.getActiveCenterView() === 'radio';
    }
    if (typeof document !== 'undefined') {
      const radioPanel = document.getElementById('hud-panel-radio');
      return Boolean(radioPanel && !radioPanel.classList.contains('hidden'));
    }
    return false;
  }

  function hideRadioTabDistressBubble() {
    if (typeof document === 'undefined') return;
    const tabBubble = document.getElementById('radio-tab-distress-bubble');
    if (tabBubble) tabBubble.classList.add('hidden');
  }

  function ensureRadioState(s) {
    if (!s) return null;
    if (!s.radioState) {
      s.radioState = {
        selectedChannelIdx: 0,
        dialAngle: 25,
        squelchLevel: 65,
        claimedTodayIds: [],
        lastBroadcastDay: 0,
        activeDistressIdx: 0,
        distressSignalActive: false,
        distressSignalDay: 0,
        lastPlayerReply: '',
        isBroken: false,
        brokenReason: '',
        radioParts: 0,
        repairInProgress: false,
        repairDaysRemaining: 0
      };
    }
    if (typeof s.radioState.distressSignalActive !== 'boolean') s.radioState.distressSignalActive = false;
    if (typeof s.radioState.isBroken !== 'boolean') s.radioState.isBroken = false;
    if (typeof s.radioState.radioParts !== 'number') s.radioState.radioParts = 0;
    if (typeof s.radioState.repairInProgress !== 'boolean') s.radioState.repairInProgress = false;
    if (typeof s.radioState.repairDaysRemaining !== 'number') s.radioState.repairDaysRemaining = 0;

    if (s.radioState.lastBroadcastDay !== s.day) {
      s.radioState.claimedTodayIds = [];
      s.radioState.lastBroadcastDay = s.day;
      s.radioState.lastPlayerReply = '';
      if (s.radioState.distressSignalDay !== s.day) {
        s.radioState.distressSignalActive = false;
      }
    }
    return s.radioState;
  }

  function processDailyRadioCondition(s) {
    if (!s || s.isGameOver) return;
    const rState = ensureRadioState(s);

    if (rState.isBroken && rState.repairInProgress) {
      rState.repairDaysRemaining = Math.max(0, (rState.repairDaysRemaining || 0) - 1);
      if (rState.repairDaysRemaining <= 0) {
        rState.isBroken = false;
        rState.repairInProgress = false;
        rState.brokenReason = '';
        if (typeof addChronicleEntry === 'function') {
          addChronicleEntry(`Day ${s.day}: AN/PRC-152 Tactical Radio repair complete — all frequencies back online!`, s);
        }
        if (typeof showToast === 'function') {
          showToast('📻 RADIO REPAIRED: Sector 9 Transceiver is back online!', true);
        }
      } else if (typeof showToast === 'function') {
        showToast(`🔧 Radio Repair in progress: ${rState.repairDaysRemaining} game day(s) remaining.`, true);
      }
      return;
    }

    if (!rState.isBroken && (s.day || 1) >= 4) {
      const weatherStress = s.weather && (s.weather.profileId === 'freezing' || s.weather.profileId === 'heatwave') ? 7 : 0;
      const breakChance = 11 + weatherStress;
      if (rInt(1, 100) <= breakChance) {
        rState.isBroken = true;
        rState.repairInProgress = false;
        rState.repairDaysRemaining = 0;
        rState.distressSignalActive = false;
        hideRadioTabDistressBubble();
        const reasons = [
          'Moisture & static surge shorted the main receiver capacitor.',
          'Thermal expansion cracked the frequency synthesizer crystal.',
          'Power-relay burnout silenced the acoustic transceiver amplifier.'
        ];
        rState.brokenReason = reasons[rInt(0, reasons.length - 1)];
        if (typeof addChronicleEntry === 'function') {
          addChronicleEntry(`Day ${s.day}: ⚠️ Tactical Radio broke down (${rState.brokenReason}) — requires 2 Radio Parts + 3-Day Repair.`, s);
        }
        if (typeof showToast === 'function') {
          showToast('⚠️ RADIO MALFUNCTION: Transceiver offline! Gather 2 Radio Parts to repair (3-day calibration).', false);
        }
      }
    }
  }

  function startRadioRepair() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver) return false;
    const rState = ensureRadioState(s);
    if (!rState.isBroken) {
      if (typeof showToast === 'function') showToast('Transceiver is already operational!', true);
      return false;
    }
    if (rState.repairInProgress) {
      if (typeof showToast === 'function') showToast(`Repair already underway (${rState.repairDaysRemaining} day(s) left).`, false);
      return false;
    }
    if ((rState.radioParts || 0) < 2) {
      if (typeof showToast === 'function') showToast(`Need 2 Radio Relay Parts (currently ${rState.radioParts || 0}/2) — sweep buildings or forage essentials!`, false);
      return false;
    }
    rState.radioParts -= 2;
    rState.repairInProgress = true;
    rState.repairDaysRemaining = 3;
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Installed 2 Radio Parts into AN/PRC-152 — 3-day calibration & soldering repair started.`, s);
    }
    if (typeof showToast === 'function') {
      showToast('🔧 Installed 2 Radio Parts — full transceiver restoration will complete in 3 game days!', true);
    }
    renderRadioPanel();
    return true;
  }

  function buildPlayerReplyLine(s, channel, distressCall = null) {
    const archId = (s && s.archetype) || 'medic';
    const name = (s && s.survivorName) || 'Mercer';

    if (distressCall && distressCall.playerReplies) {
      const line = distressCall.playerReplies[archId] || distressCall.playerReplies.medic;
      return `🎙️ ${name.toUpperCase()} [REPLY]: ${line}`;
    }

    if (channel && channel.isAllied && channel.npc) {
      const allyFirst = channel.npc.name.split(' ')[0];
      const byArch = {
        medic: `"Copy ${allyFirst}, this is ${name}. Medkits are stocked and vitals are holding—appreciate the sector intel!"`,
        scavenger: `"Read you five-by-five, ${allyFirst}! Marking those coordinates on my map—watch your blindspots!"`,
        veteran: `"Roger that, ${allyFirst}. ${name} standing by—we’ll keep the firing lanes clear."`,
        engineer: `"Loud and clear, ${allyFirst}! Perimeter bolts are tight—keep that frequency open!"`
      };
      return `🎙️ ${name.toUpperCase()} [REPLY]: ${byArch[archId] || byArch.medic}`;
    }

    return `🎙️ ${name.toUpperCase()} [CHECK]: "Sector 9 Command Net, this is ${name}—radio check, over."`;
  }

  function getRadioChannels(s) {
    const rState = s ? ensureRadioState(s) : null;
    const channels = [
      {
        id: 'ch_command',
        code: 'CH-01',
        freq: '146.80 MHz',
        label: 'CMD NET',
        isAllied: false,
        npc: null,
        zoneId: (s && s.currentZone) || 'st_mercy_clinic'
      }
    ];

    if (rState && rState.isBroken) {
      return channels;
    }

    const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];
    allies.forEach((ally, idx) => {
      const zones = (typeof window !== 'undefined' && window.SECTOR_9_MAP_ZONES) || [];
      const occupiedZoneId = ally.occupiedZoneId || ally.homeZoneId || (zones[(idx + (s ? s.day : 1)) % Math.max(1, zones.length)] || {}).id || 'overpass_9';
      channels.push({
        id: `ch_ally_${ally.id}`,
        code: `CH-0${idx + 2}`,
        freq: NPC_RADIO_FREQUENCIES[ally.id] || `14${idx + 3}.50 MHz`,
        label: ally.name.split(' ')[0].toUpperCase(),
        isAllied: true,
        npc: ally,
        zoneId: occupiedZoneId
      });
    });

    if (rState && rState.distressSignalActive) {
      channels.push({
        id: 'ch_distress',
        code: `CH-0${channels.length + 1}`,
        freq: '151.25 MHz',
        label: 'DISTRESS',
        isAllied: false,
        isDistress: true,
        npc: null,
        zoneId: 'overpass_9'
      });
    }

    return channels;
  }

  function buildAlliedTransmission(s, channel) {
    const ally = channel.npc;
    const zoneId = channel.zoneId || ally.homeZoneId || 'overpass_9';
    const intelPack = SECTOR_INTEL_TEMPLATES[zoneId] || SECTOR_INTEL_TEMPLATES.overpass_9;
    const seed = ((s.day || 1) + ally.name.length) % 4;
    const modes = ['QUEST', 'REQUEST', 'BOUNTY', 'INTEL'];
    const mode = modes[seed];

    const quotePrefix = `${ally.icon} ${ally.name} [${intelPack.zoneName}]: `;
    if (mode === 'QUEST') {
      return {
        uid: `tx_${s.day}_${ally.id}_quest`,
        mode: 'QUEST',
        badge: '📋 SECTOR CONTRACT',
        zoneName: intelPack.zoneName,
        speech: `${quotePrefix}"I’ve got eyes on a high-value target here in ${intelPack.zoneName}. ${intelPack.quest.desc}"`,
        actionTitle: intelPack.quest.title,
        actionLabel: intelPack.quest.actionLabel,
        payload: intelPack.quest
      };
    }
    if (mode === 'REQUEST') {
      return {
        uid: `tx_${s.day}_${ally.id}_request`,
        mode: 'REQUEST',
        badge: '🤝 ALLY REQUEST',
        zoneName: intelPack.zoneName,
        speech: `${quotePrefix}${intelPack.request.desc}`,
        actionTitle: intelPack.request.title,
        actionLabel: intelPack.request.actionLabel,
        payload: intelPack.request
      };
    }
    if (mode === 'BOUNTY') {
      return {
        uid: `tx_${s.day}_${ally.id}_bounty`,
        mode: 'BOUNTY',
        badge: '🎯 HOSTILE BOUNTY',
        zoneName: intelPack.zoneName,
        speech: `${quotePrefix}"Watch your scope near ${intelPack.zoneName}—${intelPack.bounty.desc}"`,
        actionTitle: intelPack.bounty.title,
        actionLabel: intelPack.bounty.actionLabel,
        payload: intelPack.bounty
      };
    }
    return {
      uid: `tx_${s.day}_${ally.id}_intel`,
      mode: 'INTEL',
      badge: '📡 TACTICAL RECON',
      zoneName: intelPack.zoneName,
      speech: `${quotePrefix}"Transmitting live sector telemetry from ${intelPack.zoneName}—${intelPack.intel.desc}"`,
      actionTitle: intelPack.intel.title,
      actionLabel: intelPack.intel.actionLabel,
      payload: intelPack.intel
    };
  }

  function transmitPlayerRosterReply() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    const rState = ensureRadioState(s);
    if (rState.isBroken) {
      if (typeof showToast === 'function') showToast('Cannot transmit — radio transceiver is broken!', false);
      return;
    }
    const channels = getRadioChannels(s);
    const ch = channels[clamp(rState.selectedChannelIdx, 0, channels.length - 1)];

    let distressCall = null;
    if (ch && ch.isDistress) {
      distressCall = EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx % EASTER_EGG_DISTRESS_CALLS.length];
    }

    const replyLine = buildPlayerReplyLine(s, ch, distressCall);
    rState.lastPlayerReply = replyLine;

    if (typeof triggerRosterSpeechBubble === 'function') {
      const cleanQuote = replyLine.replace(/^[^"]*"|"$/g, '');
      triggerRosterSpeechBubble('ZOMBIE_EASTER_EGG', s, cleanQuote);
    }
    if (typeof showToast === 'function') {
      showToast('🎙️ Roster transmitted response over Sector 9 transceiver!', true);
    }
    renderRadioPanel();
  }

  let radioDistressPopupTimer = null;

  function triggerRadioDistressBubble(call, s) {
    if (typeof document === 'undefined' || !call) return;
    // Only display the tab speech bubble when player is NOT actively viewing Radio comms
    if (isPlayerOnRadioTab()) {
      hideRadioTabDistressBubble();
      return;
    }
    const speechText = resolveEasterEggDistressSpeech(call);

    const tabBubble = document.getElementById('radio-tab-distress-bubble');
    const tabSender = document.getElementById('radio-tab-bubble-sender');
    const tabText = document.getElementById('radio-tab-bubble-text');
    if (tabBubble && tabSender && tabText) {
      tabSender.textContent = `⚡ ${call.franchise.toUpperCase()} // 151.25 MHz`;
      tabText.textContent = speechText;
      tabBubble.classList.remove('hidden');
    }

    if (radioDistressPopupTimer) clearTimeout(radioDistressPopupTimer);
    radioDistressPopupTimer = setTimeout(() => {
      hideRadioTabDistressBubble();
    }, 9000);
  }

  function cycleRandomDistressSignal(chancePct = 100) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver) return false;
    const rState = ensureRadioState(s);
    if (rState.isBroken) return false;
    // Only intercept Easter egg distress calls randomly by chance when NOT actively on the Radio tab
    if (isPlayerOnRadioTab()) return false;
    if (rInt(1, 100) > chancePct) return false;

    rState.distressSignalActive = true;
    rState.distressSignalDay = s.day;
    rState.activeDistressIdx = (rState.activeDistressIdx + rInt(1, EASTER_EGG_DISTRESS_CALLS.length - 1)) % EASTER_EGG_DISTRESS_CALLS.length;
    const call = EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx];

    triggerRadioDistressBubble(call, s);
    renderRadioPanel();
    return true;
  }

  function tuneRadioStep(deltaStep = 1) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    const rState = ensureRadioState(s);
    if (rState.isBroken) {
      if (typeof showToast === 'function') showToast('Tuner dead — transceiver requires repair!', false);
      return;
    }
    const channels = getRadioChannels(s);
    rState.selectedChannelIdx = (rState.selectedChannelIdx + deltaStep + channels.length) % channels.length;
    rState.dialAngle = (rState.dialAngle + deltaStep * 48 + 360) % 360;

    const ch = channels[rState.selectedChannelIdx];
    if (ch && ch.isAllied && ch.npc) {
      const tx = buildAlliedTransmission(s, ch);
      rState.lastPlayerReply = buildPlayerReplyLine(s, ch, null);
      if (typeof triggerRosterSpeechBubble === 'function') {
        triggerRosterSpeechBubble('RESUME_GAME', s, tx.speech.replace(/^[^"]*"|"$/g, ''));
      }
    } else if (ch && ch.isDistress) {
      const call = EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx % EASTER_EGG_DISTRESS_CALLS.length];
      rState.lastPlayerReply = buildPlayerReplyLine(s, ch, call);
    }
    renderRadioPanel();
  }

  function scanAlliedFrequency() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    const rState = ensureRadioState(s);
    if (rState.isBroken) {
      if (typeof showToast === 'function') showToast('Scanner offline — transceiver requires repair!', false);
      return;
    }
    const channels = getRadioChannels(s);
    const allyIndices = channels.map((c, i) => (c.isAllied ? i : -1)).filter((i) => i !== -1);

    if (allyIndices.length === 0) {
      if (typeof showToast === 'function') {
        showToast('📻 Wideband scan complete: Only static across Sector 9 frequencies right now.', false);
      }
      renderRadioPanel();
      return;
    }

    const nextIdx = allyIndices.find((i) => i > rState.selectedChannelIdx) ?? allyIndices[0];
    rState.selectedChannelIdx = nextIdx;
    rState.dialAngle = (nextIdx * 65 + 35) % 360;
    const ch = channels[nextIdx];
    const tx = buildAlliedTransmission(s, ch);
    rState.lastPlayerReply = buildPlayerReplyLine(s, ch, null);
    if (typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble('RESUME_GAME', s, tx.speech.replace(/^[^"]*"|"$/g, ''));
    }
    if (typeof showToast === 'function') {
      showToast(`📻 Locked onto ${ch.freq} (${ch.npc.name} • ${tx.zoneName})!`, true);
    }
    renderRadioPanel();
  }

  function executeRadioAction() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver) return;
    const rState = ensureRadioState(s);
    if (rState.isBroken) {
      if (typeof showToast === 'function') showToast('Transceiver offline — repair required!', false);
      return;
    }
    const channels = getRadioChannels(s);
    const ch = channels[clamp(rState.selectedChannelIdx, 0, channels.length - 1)];
    if (!ch) return;

    if (ch.isDistress) {
      const call = EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx % EASTER_EGG_DISTRESS_CALLS.length];
      const uid = `distress_${s.day}_${call.id}`;
      if (rState.claimedTodayIds.includes(uid)) {
        if (typeof showToast === 'function') showToast('Already logged this distress transmission today!', false);
        return;
      }
      rState.claimedTodayIds.push(uid);
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, call.rewardDelta, true);
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Intercepted ${call.franchise} distress broadcast on 151.25 MHz.`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`📻 Logged ${call.franchise} distress telemetry!`, true);
      }
      if (typeof renderUI === 'function') renderUI();
      else renderRadioPanel();
      return;
    }

    if (!ch.isAllied || !ch.npc) return;

    const tx = buildAlliedTransmission(s, ch);
    if (rState.claimedTodayIds.includes(tx.uid)) {
      if (typeof showToast === 'function') showToast('Already acted on this transmission today!', false);
      return;
    }

    if (tx.mode === 'QUEST') {
      if (typeof ensureQuestAndOverseerState === 'function') ensureQuestAndOverseerState(s);
      if (s.quests.active.length >= 2) {
        if (typeof showToast === 'function') showToast('Quest Board full (2/2 active)! Complete or claim an active contract first.', false);
        return;
      }
      const tpl = (window.SECTOR_9_QUEST_TEMPLATES || []).find((q) => q.type === tx.payload.questType) || {
        id: `qst_radio_${s.day}`,
        title: tx.payload.title,
        type: tx.payload.questType,
        target: 2,
        desc: tx.payload.desc,
        rewardText: tx.payload.rewardText,
        rewardDelta: { meds: 1, scrap: 2, morale: 10 },
        repGain: 15
      };
      s.quests.active.push({ ...tpl, id: `${tpl.id}_${s.day}`, progress: 0, completed: false, claimed: false });
      rState.claimedTodayIds.push(tx.uid);
      if (typeof showToast === 'function') showToast(`📋 Accepted Allied Radio Contract: ${tpl.title}!`, true);
    } else if (tx.mode === 'REQUEST') {
      const req = tx.payload;
      if ((s.inv[req.costRes] || 0) < req.costAmt) {
        if (typeof showToast === 'function') showToast(`Requires ${req.costAmt} ${req.costRes.toUpperCase()} to fulfill ally request!`, false);
        return;
      }
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, req.rewardDelta, true);
      if (typeof shiftNpcTrust === 'function') shiftNpcTrust(s, ch.npc.id, req.trustGain || 8, 'ALLIED', 'ALLY_PACT');
      rState.claimedTodayIds.push(tx.uid);
      if (typeof showToast === 'function') showToast(`🤝 Fulfilled ${ch.npc.name}’s radio request (+${req.trustGain} Trust)!`, true);
    } else if (tx.mode === 'BOUNTY') {
      if ((s.dailyActionsRemaining || 0) < 1) {
        if (typeof showToast === 'function') showToast('Requires 1 Action Point (AP) to deploy on a Radio Bounty!', false);
        return;
      }
      s.dailyActionsRemaining -= 1;
      s.currentZone = ch.zoneId;
      rState.claimedTodayIds.push(tx.uid);
      if (typeof startTacticalCombat === 'function') {
        startTacticalCombat(s, { ...tx.payload.enemy }, `📻 RADIO BOUNTY DEPLOYMENT (${tx.zoneName}): ${tx.payload.desc}`);
      }
      return;
    } else if (tx.mode === 'INTEL') {
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, tx.payload.delta, true);
      rState.claimedTodayIds.push(tx.uid);
      if (typeof showToast === 'function') showToast(`📡 Applied ${ch.npc.name}’s sector recon telemetry!`, true);
    }

    if (typeof renderUI === 'function') renderUI();
    else renderRadioPanel();
  }

  function renderRadioPanel() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (typeof document === 'undefined' || !s) return;
    const rState = ensureRadioState(s);
    const channels = getRadioChannels(s);
    const activeIdx = clamp(rState.selectedChannelIdx, 0, channels.length - 1);
    rState.selectedChannelIdx = activeIdx;
    const ch = channels[activeIdx];
    const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];

    if (isPlayerOnRadioTab()) {
      hideRadioTabDistressBubble();
    }

    const navBadge = document.getElementById('radio-nav-badge');
    if (navBadge) {
      if (rState.isBroken) {
        navBadge.textContent = rState.repairInProgress ? `FIX ${rState.repairDaysRemaining}D` : 'ERR';
        navBadge.className = 'font-mono text-[9px] text-[#f87171] font-bold';
      } else {
        navBadge.textContent = allies.length > 0 ? `${allies.length} ON` : rState.distressSignalActive ? 'SOS' : '0';
        navBadge.className = allies.length > 0
          ? 'font-mono text-[9px] text-[#4ade80]'
          : rState.distressSignalActive
            ? 'font-mono text-[9px] text-[#fbbf24]'
            : 'font-mono text-[9px] text-[#9ca3af]';
      }
    }

    const freqDisplay = document.getElementById('radio-freq-display');
    const chCodeDisplay = document.getElementById('radio-channel-code');
    const statusBadge = document.getElementById('radio-signal-status');
    const speakerEl = document.getElementById('radio-speaker-grille');
    const dialKnobEl = document.getElementById('radio-tuning-knob-needle');
    const bubbleEl = document.getElementById('radio-speech-bubble');
    const speakerTagEl = document.getElementById('radio-speech-sender');
    const speechBodyEl = document.getElementById('radio-speech-text');
    const playerReplyEl = document.getElementById('radio-player-reply-text');
    const intelMetaEl = document.getElementById('radio-intel-meta');
    const actionAreaEl = document.getElementById('radio-action-slot');
    const presetRowEl = document.getElementById('radio-channel-presets');

    if (rState.isBroken) {
      if (freqDisplay) {
        freqDisplay.textContent = '---.-- ERR';
        freqDisplay.style.color = '#f87171';
      }
      if (chCodeDisplay) chCodeDisplay.textContent = 'OFFLINE // HARDWARE FAULT';
      if (statusBadge) {
        statusBadge.textContent = rState.repairInProgress
          ? `🔧 CALIBRATING REPAIR (${rState.repairDaysRemaining} DAY(S) LEFT)`
          : `⚠️ TRANSCEIVER DAMAGED (${rState.radioParts || 0}/2 PARTS)`;
        statusBadge.className = 'font-mono text-[10px] font-bold text-[#f87171]';
      }
      if (speakerEl) speakerEl.classList.remove('radio-speaker-active');
      if (presetRowEl) presetRowEl.innerHTML = '';
      if (bubbleEl) {
        bubbleEl.className = 'radio-speech-bubble p-3 sm:p-3.5 bg-[#121316] border border-[#ef4444] space-y-2';
      }
      if (speakerTagEl) {
        speakerTagEl.textContent = '⚠️ TRANSCEIVER HARDWARE FAILURE';
        speakerTagEl.className = 'font-pixel text-[10px] font-bold text-[#f87171] uppercase';
      }
      if (speechBodyEl) {
        speechBodyEl.textContent = `${rState.brokenReason || 'Internal transceiver relay shorted out.'} Gather 2 Radio Relay Parts while sweeping buildings or foraging essentials, then run a 3-game-day soldering & calibration repair.`;
      }
      if (playerReplyEl) {
        playerReplyEl.textContent = `🔧 PARTS INVENTORY: ${rState.radioParts || 0} / 2 RADIO RELAY PARTS`;
      }
      if (intelMetaEl) {
        intelMetaEl.textContent = rState.repairInProgress
          ? `STATUS: REPAIRING • COMPLETION IN ${rState.repairDaysRemaining} GAME DAY(S)`
          : 'STATUS: OFFLINE • GATHER 2 RADIO PARTS TO BEGIN 3-DAY REPAIR';
      }
      if (actionAreaEl) {
        if (rState.repairInProgress) {
          actionAreaEl.innerHTML = `<div class="px-3 py-2 bg-[#121316] border border-[#f59e0b] font-mono text-xs text-[#fbbf24]">⏳ Technicians soldering &amp; recalibrating transceiver — ${rState.repairDaysRemaining} game day(s) remaining until online.</div>`;
        } else if ((rState.radioParts || 0) >= 2) {
          actionAreaEl.innerHTML = `<button type="button" data-action="radio-start-repair" class="w-full pixel-btn-primary min-h-[44px] px-3 py-2 font-pixel text-xs font-bold uppercase flex items-center justify-center gap-1.5"><img src="./images/icons/act_repair.png" alt="" class="w-4 h-4 object-contain" onerror="this.style.display='none';this.nextElementSibling.classList.remove('hidden');" /><span class="hidden">🔧</span><span>INSTALL 2 RADIO PARTS &amp; START 3-DAY REPAIR</span></button>`;
        } else {
          actionAreaEl.innerHTML = `<div class="px-3 py-2 bg-[#121316] border border-[#2e323b] font-mono text-xs text-[#9ca3af]">🔍 Explore sector buildings or gather survival essentials to scavenge ${2 - (rState.radioParts || 0)} more Radio Relay Part(s).</div>`;
        }
      }
      return;
    }

    if (freqDisplay) {
      freqDisplay.textContent = ch.freq;
      freqDisplay.style.color = '#4ade80';
    }
    if (chCodeDisplay) chCodeDisplay.textContent = `${ch.code} // ${ch.label}`;
    if (dialKnobEl) {
      dialKnobEl.style.transform = `rotate(${rState.dialAngle}deg)`;
    }

    if (presetRowEl) {
      presetRowEl.innerHTML = channels.map((c, i) => `
        <button type="button" data-action="radio-preset" data-idx="${i}"
          class="min-h-[34px] px-2 py-1 font-mono text-[10px] border transition cursor-pointer ${
            i === activeIdx
              ? 'bg-[#3f4f3a] border-[#828f78] text-white font-bold'
              : c.isAllied
                ? 'bg-[#121316] border-[#22c55e]/60 text-[#4ade80]'
                : c.isDistress
                  ? 'bg-[#121316] border-[#f59e0b]/60 text-[#fbbf24]'
                  : 'bg-[#121316] border-[#2e323b] text-[#9ca3af]'
          }">
          ${c.code}: ${esc(c.label)}${c.isAllied ? ' ●' : c.isDistress ? ' ⚡' : ''}
        </button>
      `).join('');
    }

    if (ch.isAllied && ch.npc) {
      const tx = buildAlliedTransmission(s, ch);
      const alreadyClaimed = rState.claimedTodayIds.includes(tx.uid);
      if (statusBadge) {
        statusBadge.textContent = `● ENCRYPTED ALLY LINK (${tx.zoneName})`;
        statusBadge.className = 'font-mono text-[10px] font-bold text-[#4ade80]';
      }
      if (speakerEl) speakerEl.classList.add('radio-speaker-active');
      if (bubbleEl) {
        bubbleEl.className = 'radio-speech-bubble p-3 sm:p-3.5 bg-[#121316] border border-[#4ade80] space-y-2';
      }
      if (speakerTagEl) {
        speakerTagEl.textContent = `${tx.badge} • ${ch.npc.name.toUpperCase()} (${ch.npc.trust}/100 TRUST)`;
        speakerTagEl.className = 'font-pixel text-[10px] font-bold text-[#4ade80] uppercase';
      }
      if (speechBodyEl) {
        speechBodyEl.textContent = tx.speech;
      }
      if (playerReplyEl) {
        playerReplyEl.textContent = rState.lastPlayerReply || buildPlayerReplyLine(s, ch, null);
      }
      if (intelMetaEl) {
        intelMetaEl.textContent = `OCCUPYING SECTOR: ${tx.zoneName} • FREQUENCY: ${ch.freq}`;
      }
      if (actionAreaEl) {
        actionAreaEl.innerHTML = alreadyClaimed
          ? `<div class="px-3 py-2 bg-[#121316] border border-[#2e323b] font-mono text-xs text-[#4ade80]">✔ Transmission acknowledged &amp; logged for Day ${s.day}. Tune another channel or check back tomorrow.</div>`
          : `<button type="button" data-action="radio-exec" class="w-full pixel-btn-primary min-h-[46px] px-3 py-2 font-pixel text-xs font-bold uppercase">${esc(tx.actionLabel)}</button>`;
      }
    } else if (ch.isDistress) {
      const call = EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx % EASTER_EGG_DISTRESS_CALLS.length];
      const uid = `distress_${s.day}_${call.id}`;
      const alreadyClaimed = rState.claimedTodayIds.includes(uid);
      if (statusBadge) {
        statusBadge.textContent = `⚡ INTERCEPTED DISTRESS [${call.franchise.toUpperCase()}]`;
        statusBadge.className = 'font-mono text-[10px] font-bold text-[#fbbf24]';
      }
      if (speakerEl) speakerEl.classList.add('radio-speaker-active');
      if (bubbleEl) {
        bubbleEl.className = 'radio-speech-bubble p-3 sm:p-3.5 bg-[#121316] border border-[#f59e0b] space-y-2';
      }
      if (speakerTagEl) {
        speakerTagEl.textContent = `${call.sender} • [${call.franchise.toUpperCase()}]`;
        speakerTagEl.className = 'font-pixel text-[10px] font-bold text-[#fbbf24] uppercase';
      }
      if (speechBodyEl) {
        speechBodyEl.textContent = resolveEasterEggDistressSpeech(call);
      }
      if (playerReplyEl) {
        playerReplyEl.textContent = rState.lastPlayerReply || buildPlayerReplyLine(s, ch, call);
      }
      if (intelMetaEl) {
        intelMetaEl.textContent = `EMERGENCY BAND 151.25 MHz • EASTER EGG SIGNAL • SQUELCH: ${rState.squelchLevel}%`;
      }
      if (actionAreaEl) {
        actionAreaEl.innerHTML = alreadyClaimed
          ? `<div class="px-3 py-2 bg-[#121316] border border-[#2e323b] font-mono text-xs text-[#4ade80]">✔ Distress Intel Logged Today</div>`
          : `<button type="button" data-action="radio-exec" class="w-full pixel-btn-primary min-h-[44px] px-3 py-2 font-pixel text-[11px] font-bold uppercase">${esc(call.rewardLabel)}</button>`;
      }
    } else {
      const zoneObj = typeof window !== 'undefined' && window.MAP_ZONE_BY_ID ? window.MAP_ZONE_BY_ID.get(s.currentZone) : null;
      const zName = zoneObj ? zoneObj.shortName : 'SECTOR 9';
      if (statusBadge) {
        statusBadge.textContent = allies.length > 0 ? `● ${allies.length} ALLY CHANNEL(S) ONLINE` : '○ STANDBY // SCANNING BANDS';
        statusBadge.className = allies.length > 0 ? 'font-mono text-[10px] font-bold text-[#4ade80]' : 'font-mono text-[10px] text-[#9ca3af]';
      }
      if (speakerEl) speakerEl.classList.toggle('radio-speaker-active', allies.length > 0);
      if (bubbleEl) {
        bubbleEl.className = 'radio-speech-bubble p-3 sm:p-3.5 bg-[#121316] border border-[#383d47] space-y-2';
      }
      if (speakerTagEl) {
        speakerTagEl.textContent = '🎖️ SECTOR 9 COMMAND NET // OVERSEER RELAY';
        speakerTagEl.className = 'font-pixel text-[10px] font-bold text-[#38bdf8] uppercase';
      }
      if (speechBodyEl) {
        speechBodyEl.textContent = allies.length > 0
          ? `"Operative ${s.survivorName}, you have ${allies.length} allied survivor(s) broadcasting from Sector 9. Tune to their frequency for live field intel."`
          : `"Command Net clear over ${zName}. Establish an Alliance with Sector 9 survivors to unlock encrypted radio calls, or monitor the bands for stray distress signals."`;
      }
      if (playerReplyEl) {
        playerReplyEl.textContent = rState.lastPlayerReply || buildPlayerReplyLine(s, ch, null);
      }
      if (intelMetaEl) {
        intelMetaEl.textContent = `CURRENT POSITION: ${zName} • THREAT LEVEL: ${s.threat}%`;
      }
      if (actionAreaEl) {
        actionAreaEl.innerHTML = allies.length > 0
          ? `<button type="button" data-action="radio-scan" class="w-full pixel-btn-primary min-h-[44px] px-3 py-2 font-pixel text-xs uppercase flex items-center justify-center gap-1.5"><img src="./images/icons/radio_scan.png" alt="" class="w-4 h-4 object-contain" onerror="this.style.display='none';this.nextElementSibling.classList.remove('hidden');" /><span class="hidden">📡</span><span>TUNE TO ALLIED TRANSMISSION (${allies.length} ACTIVE)</span></button>`
          : `<button type="button" data-action="radio-scan" class="w-full pixel-btn min-h-[44px] px-3 py-2 font-pixel text-xs uppercase flex items-center justify-center gap-1.5"><img src="./images/icons/radio_scan.png" alt="" class="w-4 h-4 object-contain" onerror="this.style.display='none';this.nextElementSibling.classList.remove('hidden');" /><span class="hidden">📡</span><span>SWEEP WIDEBAND FREQUENCIES</span></button>`;
      }
    }
  }

  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest('[data-action]');
    if (!target) return;
    const act = target.getAttribute('data-action');
    if (act === 'radio-preset') {
      const s = typeof window !== 'undefined' ? window.state : null;
      if (s) {
        const rState = ensureRadioState(s);
        rState.selectedChannelIdx = Number(target.getAttribute('data-idx')) || 0;
        rState.dialAngle = (rState.selectedChannelIdx * 55 + 25) % 360;
        const channels = getRadioChannels(s);
        const ch = channels[rState.selectedChannelIdx];
        rState.lastPlayerReply = buildPlayerReplyLine(
          s,
          ch,
          ch && ch.isDistress ? EASTER_EGG_DISTRESS_CALLS[rState.activeDistressIdx] : null
        );
        renderRadioPanel();
      }
    } else if (act === 'radio-scan') {
      scanAlliedFrequency();
    } else if (act === 'radio-exec') {
      executeRadioAction();
    } else if (act === 'radio-reply') {
      transmitPlayerRosterReply();
    } else if (act === 'radio-start-repair') {
      startRadioRepair();
    } else if (act === 'radio-dismiss-tab-bubble') {
      hideRadioTabDistressBubble();
    } else if (act === 'radio-open-distress') {
      hideRadioTabDistressBubble();
      const s = typeof window !== 'undefined' ? window.state : null;
      if (s) {
        const rState = ensureRadioState(s);
        const channels = getRadioChannels(s);
        const dIdx = channels.findIndex((c) => c.isDistress);
        if (dIdx !== -1) rState.selectedChannelIdx = dIdx;
      }
      if (typeof switchCenterView === 'function') switchCenterView('radio');
      renderRadioPanel();
    } else if (act === 'goto-unit') {
      if (typeof switchCenterView === 'function') switchCenterView('contacts');
    }
  });

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.EASTER_EGG_DISTRESS_CALLS = EASTER_EGG_DISTRESS_CALLS;
  root.ensureRadioState = ensureRadioState;
  root.processDailyRadioCondition = processDailyRadioCondition;
  root.startRadioRepair = startRadioRepair;
  root.getRadioChannels = getRadioChannels;
  root.hideRadioTabDistressBubble = hideRadioTabDistressBubble;
  root.triggerRadioDistressBubble = triggerRadioDistressBubble;
  root.tuneRadioStep = tuneRadioStep;
  root.scanAlliedFrequency = scanAlliedFrequency;
  root.cycleRandomDistressSignal = cycleRandomDistressSignal;
  root.transmitPlayerRosterReply = transmitPlayerRosterReply;
  root.executeRadioAction = executeRadioAction;
  root.renderRadioPanel = renderRadioPanel;
})();