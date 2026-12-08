/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — BASECAMP, DAY/NIGHT & INVASIONS (v3.9.0)
 * Standalone module managing:
 *   1. Basecamp Home Sector Anchoring (bound to player's chosen starting sector)
 *   2. Remote Field Camp (⛺ Pitch Field Camp) when lacking AP to return to Basecamp
 *   3. 5-AP Dynamic Day & Night Cycle (Dawn -> Morning -> Afternoon -> Dusk -> Night -> Midnight)
 *   4. 14 Specialized Basecamp Upgrade Materials & Multi-Material Escalating Costs
 *   5. Animated Upgrade & Fabrication Progress Engine (startAnimatedUpgradeTask)
 *   6. Basecamp HQ (Lv.1-10), 4 Expansions (Lv.1-10), 4 Facilities (Lv.1-10) & Recon Drone Bay
 *   7. Custom Quantity ('X' Amount) & Bulk Stash/Withdraw Basecamp Storage Cache
 *   8. Progression-Scaled Storage Hoarding Invasion Risk (Food, Scrap & Ammo stash heat)
 *   9. Real-Time Active-Time Battle (ATB) Multi-Wave Basecamp Invasions
 * ============================================================================
 */
(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ==================== ANIMATED UPGRADE & FABRICATION PROGRESS ENGINE ==================== */
  const activeUpgradeProgressMap = new Map();
  const recentlyCompletedUpgrades = new Set();

  function getActiveUpgradeProgress(taskKey) {
    return activeUpgradeProgressMap.get(taskKey) || null;
  }

  function isUpgradeRecentlyCompleted(taskKey) {
    return recentlyCompletedUpgrades.has(taskKey);
  }

  function startAnimatedUpgradeTask(taskKey, label, durationMs, onComplete) {
    if (activeUpgradeProgressMap.has(taskKey)) return false;

    const totalMs = Math.max(250, durationMs || 650);
    const startTime = Date.now();
    activeUpgradeProgressMap.set(taskKey, {
      key: taskKey,
      label: label || 'BUILDING...',
      pct: 4
    });

    if (typeof playSfx === 'function') playSfx('ui_click');
    if (typeof renderUI === 'function') renderUI();

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = clamp(Math.round((elapsed / totalMs) * 100), 4, 100);
      const cur = activeUpgradeProgressMap.get(taskKey);
      if (cur) cur.pct = pct;

      if (typeof document !== 'undefined') {
        const fillEl = document.querySelector(`[data-upg-progress-fill="${taskKey}"]`);
        const lblEl = document.querySelector(`[data-upg-progress-label="${taskKey}"]`);
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (lblEl) lblEl.textContent = `${label} ${pct}%`;
      }

      if (elapsed >= totalMs) {
        clearInterval(timer);
        activeUpgradeProgressMap.delete(taskKey);
        recentlyCompletedUpgrades.add(taskKey);
        setTimeout(() => {
          recentlyCompletedUpgrades.delete(taskKey);
        }, 900);
        if (typeof onComplete === 'function') {
          onComplete();
        }
      }
    }, 55);

    return true;
  }

  /* ==================== 5-AP DAY & NIGHT CYCLE ==================== */
  const DAY_NIGHT_STAGES = [
    { ap: 5, id: 'DAWN', icon: '🌅', iconUrl: './images/icons/tod_dawn.png', label: 'DAWN', clock: '06:00', isNight: false, threatMult: 0.9, ambushBonus: 0, desc: 'Cool dawn mist covers Sector 9. Visibility is clear and infected are sluggish.' },
    { ap: 4, id: 'MORNING', icon: '☀️', iconUrl: './images/icons/tod_morning.png', label: 'MORNING', clock: '09:30', isNight: false, threatMult: 1.0, ambushBonus: 0, desc: 'Full daylight across Sector 9. Optimal visibility for scavenging and travel.' },
    { ap: 3, id: 'AFTERNOON', icon: '🌤️', iconUrl: './images/icons/tod_afternoon.png', label: 'AFTERNOON', clock: '14:00', isNight: false, threatMult: 1.05, ambushBonus: 0, desc: 'Mid-afternoon shadows lengthen across the avenues.' },
    { ap: 2, id: 'DUSK', icon: '🌇', iconUrl: './images/icons/tod_dusk.png', label: 'DUSK', clock: '18:30', isNight: false, threatMult: 1.2, ambushBonus: 1, desc: 'Fading twilight. Infected begin stirring and raiders scout camp perimeters.' },
    { ap: 1, id: 'NIGHT', icon: '🌙', iconUrl: './images/icons/tod_night.png', label: 'NIGHT', clock: '22:00', isNight: true, threatMult: 1.45, ambushBonus: 2, desc: 'DARKNESS FALLS: +2 Enemy DC, heightened ambush risk, and basecamp invasion danger!' },
    { ap: 0, id: 'MIDNIGHT', icon: '🌑', iconUrl: './images/icons/tod_midnight.png', label: 'MIDNIGHT', clock: '01:00', isNight: true, threatMult: 1.6, ambushBonus: 3, desc: 'PITCH BLACK: All daily AP expended. Return to shelter and conclude the night.' }
  ];

  function getTimeOfDayInfo(apRemaining = 5) {
    const clampedAp = clamp(typeof apRemaining === 'number' ? apRemaining : 5, 0, 5);
    return DAY_NIGHT_STAGES.find((st) => st.ap === clampedAp) || DAY_NIGHT_STAGES[0];
  }

  /* ==================== 14 SPECIALIZED BASECAMP UPGRADE MATERIALS ==================== */
  const BASECAMP_MATERIAL_DEFS = [
    { id: 'steelPlates', name: 'Steel Plates', shortLabel: 'PLATES', icon: '🛡️', usedFor: 'Barricades & Munitions', preferredZones: ['iron_fab_bay', 'overpass_9', 'pier4_checkpoint'] },
    { id: 'lockParts', name: 'Locking Cylinders', shortLabel: 'LOCKS', icon: '🔐', usedFor: 'Storage Vault & Infirmary', preferredZones: ['st_mercy_clinic', 'subway_concourse', 'pier4_checkpoint'] },
    { id: 'opticRelays', name: 'Optic Relays', shortLabel: 'RELAYS', icon: '📡', usedFor: 'Watchtower & Solar Array', preferredZones: ['rooftop_skyline', 'neon_arcade', 'overpass_9'] },
    { id: 'condenserCoils', name: 'Condenser Coils', shortLabel: 'COILS', icon: '⚙️', usedFor: 'Rain-Still & Hydroponics', preferredZones: ['iron_fab_bay', 'st_mercy_clinic', 'subway_concourse'] },
    { id: 'titaniumBolts', name: 'Titanium Bolts', shortLabel: 'BOLTS', icon: '🔩', usedFor: 'Heavy Structural Bracing', preferredZones: ['iron_fab_bay', 'overpass_9', 'pier4_checkpoint'] },
    { id: 'powerInverters', name: 'Power Inverters', shortLabel: 'INVRTR', icon: '⚡', usedFor: 'Micro-Grid & Floodlights', preferredZones: ['neon_arcade', 'rooftop_skyline', 'subway_concourse'] },
    { id: 'filterMembranes', name: 'Filtration Membranes', shortLabel: 'FILTER', icon: '🧪', usedFor: 'Purification & Isolation Ward', preferredZones: ['st_mercy_clinic', 'subway_concourse', 'rooftop_skyline'] },
    { id: 'lithiumCells', name: 'Lithium Cells', shortLabel: 'LITHIUM', icon: '🔋', usedFor: 'Battery Banks & Drone Bay', preferredZones: ['neon_arcade', 'rooftop_skyline', 'pier4_checkpoint'] },
    { id: 'concreteMix', name: 'Reinforced Concrete Mix', shortLabel: 'CNCRT', icon: '🧱', usedFor: 'Bunker Walls & Vault Silos', preferredZones: ['overpass_9', 'iron_fab_bay', 'subway_concourse'] },
    { id: 'copperWiring', name: 'Heavy Copper Wiring', shortLabel: 'WIRING', icon: '🔌', usedFor: 'Electric Fences & Presses', preferredZones: ['iron_fab_bay', 'neon_arcade', 'subway_concourse'] },
    { id: 'bioSealant', name: 'Bio-Sealant Gel', shortLabel: 'SEALNT', icon: '🔬', usedFor: 'Quarantine & Airlocks', preferredZones: ['st_mercy_clinic', 'pier4_checkpoint'] },
    { id: 'kevlarWeave', name: 'Ballistic Kevlar Weave', shortLabel: 'KEVLAR', icon: '🎯', usedFor: 'Armored Slits & Ordnance', preferredZones: ['pier4_checkpoint', 'overpass_9'] },
    { id: 'solarCells', name: 'Photovoltaic Solar Cells', shortLabel: 'SOLAR', icon: '☀️', usedFor: 'Greenhouse & Solar Grid', preferredZones: ['rooftop_skyline', 'neon_arcade'] },
    { id: 'thermalRegulators', name: 'Thermal Regulators', shortLabel: 'THERML', icon: '🌡️', usedFor: 'Smelter & Climate Bio-Dome', preferredZones: ['iron_fab_bay', 'st_mercy_clinic', 'pier4_checkpoint'] }
  ];

  const MATERIAL_BY_ID = new Map(BASECAMP_MATERIAL_DEFS.map((m) => [m.id, m]));

  function rollBasecampUpgradeMaterial(s, sourceType = 'SWEEP') {
    if (!s || !s.inv) return null;
    const zoneId = s.currentZone || 'st_mercy_clinic';
    const baseChance = sourceType === 'DUNGEON' ? 88 : sourceType === 'SWEEP' ? 62 : 46;
    if (rInt(1, 100) > baseChance) return null;

    const preferred = BASECAMP_MATERIAL_DEFS.filter((m) => m.preferredZones.includes(zoneId));
    const pool = preferred.length > 0 && Math.random() < 0.72 ? preferred : BASECAMP_MATERIAL_DEFS;
    const chosen = pool[rInt(0, pool.length - 1)];
    const qty = sourceType === 'DUNGEON' ? rInt(1, 3) : (rInt(1, 100) <= 35 ? 2 : 1);

    s.inv[chosen.id] = (s.inv[chosen.id] || 0) + qty;

    let secondDrop = null;
    if ((sourceType === 'DUNGEON' && rInt(1, 100) <= 55) || (sourceType === 'SWEEP' && rInt(1, 100) <= 24)) {
      const otherPool = BASECAMP_MATERIAL_DEFS.filter((m) => m.id !== chosen.id);
      const second = otherPool[rInt(0, otherPool.length - 1)];
      if (second) {
        s.inv[second.id] = (s.inv[second.id] || 0) + 1;
        secondDrop = second;
      }
    }

    const combinedLabel = secondDrop
      ? `+${qty} ${chosen.name} & +1 ${secondDrop.name}`
      : `+${qty} ${chosen.name}`;

    if (typeof addLootLogEntry === 'function') {
      addLootLogEntry(`Day ${s.day}: Salvaged ${combinedLabel} (Basecamp Upgrade Mats)`, s, 'uncommon');
    }
    if (typeof showToast === 'function') {
      showToast(`${chosen.icon} Salvaged ${combinedLabel} (Basecamp Upgrade Material)!`, true);
    }
    return {
      id: chosen.id,
      name: chosen.name,
      icon: chosen.icon,
      qty,
      secondDrop,
      combinedLabel
    };
  }

  /* ==================== MULTI-MATERIAL ESCALATING COST RESOLVER ==================== */
  const ESCALATING_SCRAP_COSTS = [2, 3, 5, 7, 9, 12, 15, 18, 22, 26];

  function getUpgradeNextCost(def, curLv) {
    const scrapCost = (def.scrapCosts && def.scrapCosts[curLv]) || ESCALATING_SCRAP_COSTS[curLv] || (2 + curLv * 2);
    const materials = [];

    const primaryCount = (def.reqMaterialCounts && def.reqMaterialCounts[curLv]) || 0;
    if (primaryCount > 0 && def.reqMaterialKey) {
      const mDef = MATERIAL_BY_ID.get(def.reqMaterialKey);
      materials.push({
        key: def.reqMaterialKey,
        count: primaryCount,
        label: (mDef && mDef.name) || def.reqMaterialLabel || def.reqMaterialKey,
        shortLabel: (mDef && mDef.shortLabel) || def.reqMaterialLabel || def.reqMaterialKey,
        icon: (mDef && mDef.icon) || def.reqMaterialIcon || '⚙️'
      });
    }

    if (curLv >= 3 && def.secondaryMaterialKey) {
      const secCount = Math.max(1, Math.floor((curLv - 1) / 2));
      const mDef = MATERIAL_BY_ID.get(def.secondaryMaterialKey);
      materials.push({
        key: def.secondaryMaterialKey,
        count: secCount,
        label: (mDef && mDef.name) || def.secondaryMaterialKey,
        shortLabel: (mDef && mDef.shortLabel) || def.secondaryMaterialKey,
        icon: (mDef && mDef.icon) || '🔩'
      });
    }

    if (curLv >= 6 && def.tertiaryMaterialKey) {
      const terCount = Math.max(1, curLv - 5);
      const mDef = MATERIAL_BY_ID.get(def.tertiaryMaterialKey);
      materials.push({
        key: def.tertiaryMaterialKey,
        count: terCount,
        label: (mDef && mDef.name) || def.tertiaryMaterialKey,
        shortLabel: (mDef && mDef.shortLabel) || def.tertiaryMaterialKey,
        icon: (mDef && mDef.icon) || '🔋'
      });
    }

    const first = materials[0] || { key: null, count: 0, label: '', icon: '' };
    return {
      scrapCost,
      materials,
      matCost: first.count,
      matKey: first.key,
      matLabel: first.label,
      matIcon: first.icon
    };
  }

  function formatUpgradeCostString(costInfo, inv) {
    if (!costInfo) return '';
    const parts = [`${costInfo.scrapCost} SCRAP`];
    (costInfo.materials || []).forEach((m) => {
      const owned = (inv && inv[m.key]) || 0;
      parts.push(`${m.count} ${m.icon} ${m.shortLabel} (${owned}/${m.count})`);
    });
    return parts.join(' + ');
  }

  function canAffordUpgradeCost(costInfo, inv) {
    if (!costInfo || !inv) return false;
    if ((inv.scrap || 0) < costInfo.scrapCost) return false;
    return (costInfo.materials || []).every((m) => (inv[m.key] || 0) >= m.count);
  }

  function deductUpgradeCost(costInfo, inv) {
    if (!costInfo || !inv) return;
    inv.scrap = Math.max(0, (inv.scrap || 0) - costInfo.scrapCost);
    (costInfo.materials || []).forEach((m) => {
      inv[m.key] = Math.max(0, (inv[m.key] || 0) - m.count);
    });
  }

  /* ==================== BASECAMP UPGRADES (UP TO LEVEL 10) & STORAGE ==================== */
  const MAX_BASECAMP_UPGRADE_LEVEL = 10;

  const BARRICADE_BREACH_MULT = [1.0, 0.90, 0.82, 0.74, 0.67, 0.60, 0.54, 0.48, 0.43, 0.39, 0.35];
  const VAULT_PROTECTION_PCT = [0, 20, 35, 50, 62, 72, 80, 87, 92, 96, 99];
  const WATCHTOWER_D20_BONUS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const WATCHTOWER_THREAT_REDUCE = [0, 2, 4, 6, 8, 10, 12, 14, 15, 17, 18];

  const ESCALATING_MAT_COSTS = [0, 1, 2, 2, 3, 4, 5, 6, 8, 10];

  const BASECAMP_UPGRADE_DEFS = [
    {
      id: 'barricades',
      name: 'Perimeter Barricades',
      icon: '🧱',
      iconUrl: './images/icons/base_barricades.png',
      maxLevel: MAX_BASECAMP_UPGRADE_LEVEL,
      scrapCosts: [...ESCALATING_SCRAP_COSTS],
      reqMaterialKey: 'steelPlates',
      secondaryMaterialKey: 'titaniumBolts',
      tertiaryMaterialKey: 'concreteMix',
      reqMaterialLabel: 'Steel Plates',
      reqMaterialIcon: '🛡️',
      reqMaterialCounts: [...ESCALATING_MAT_COSTS],
      descByLevel: [
        'Lv.0 Unreinforced plywood shutters (100 Max Walls, 0% Breach Reduction).',
        'Lv.1 Steel-braced doors & spike-boards (+15 DEF, 125 Max Walls, -10% Breach DMG).',
        'Lv.2 Welded rebar palisade & razor wire (+30 DEF, 150 Max Walls, -18% Breach DMG).',
        'Lv.3 Reinforced concrete & steel wall (+45 DEF, 175 Max Walls, -26% Breach DMG).',
        'Lv.4 Titanium-bolted perimeter fencing (+60 DEF, 200 Max Walls, -33% Breach DMG).',
        'Lv.5 Double-layered Hesco bastion (+75 DEF, 225 Max Walls, -40% Breach DMG).',
        'Lv.6 Heavy I-beam tank traps & pillboxes (+90 DEF, 250 Max Walls, -46% Breach DMG).',
        'Lv.7 Concrete-poured pneumatic gate locks (+105 DEF, 275 Max Walls, -52% Breach DMG).',
        'Lv.8 Sloped ballistic armor plating (+120 DEF, 300 Max Walls, -57% Breach DMG).',
        'Lv.9 Sector 9 Fortress Curtain Wall (+135 DEF, 325 Max Walls, -61% Breach DMG).',
        'Lv.10 Titan Citadel Blast Perimeter (+150 DEF, 350 Max Walls, -65% Breach DMG).'
      ]
    },
    {
      id: 'storageVault',
      name: 'Reinforced Storage Locker',
      icon: '🔐',
      iconUrl: './images/icons/base_vault.png',
      maxLevel: MAX_BASECAMP_UPGRADE_LEVEL,
      scrapCosts: [...ESCALATING_SCRAP_COSTS],
      reqMaterialKey: 'lockParts',
      secondaryMaterialKey: 'concreteMix',
      tertiaryMaterialKey: 'bioSealant',
      reqMaterialLabel: 'Locking Cylinders',
      reqMaterialIcon: '🔐',
      reqMaterialCounts: [...ESCALATING_MAT_COSTS],
      descByLevel: [
        'Lv.0 Exposed wooden crates (0% Theft/Trample protection).',
        'Lv.1 Padlocked steel footlocker (20% Theft/Trample protection).',
        'Lv.2 Welded heavy-gauge supply chest (35% Theft/Trample protection).',
        'Lv.3 Subterranean reinforced stash room (50% Theft/Trample protection).',
        'Lv.4 Concrete-lined armory & pantry cage (62% Theft/Trample protection).',
        'Lv.5 Hidden false-wall concrete bunker (72% Theft/Trample protection).',
        'Lv.6 Keypad-locked blast-door cache (80% Theft/Trample protection).',
        'Lv.7 Bio-sealed pressurized vault (87% Theft/Trample protection).',
        'Lv.8 Reinforced military ordnance silo (92% Theft/Trample protection).',
        'Lv.9 Biometric subterranean strongroom (96% Theft/Trample protection).',
        'Lv.10 Impenetrable Sector 9 Ark Vault (99% Theft/Trample protection).'
      ]
    },
    {
      id: 'watchtower',
      name: 'Watchtower & Floodlights',
      icon: '🗼',
      iconUrl: './images/icons/base_watchtower.png',
      maxLevel: MAX_BASECAMP_UPGRADE_LEVEL,
      scrapCosts: [...ESCALATING_SCRAP_COSTS],
      reqMaterialKey: 'opticRelays',
      secondaryMaterialKey: 'powerInverters',
      tertiaryMaterialKey: 'kevlarWeave',
      reqMaterialLabel: 'Optic Relays',
      reqMaterialIcon: '📡',
      reqMaterialCounts: [...ESCALATING_MAT_COSTS],
      descByLevel: [
        'Lv.0 Ground-level blindspots around camp.',
        'Lv.1 Roof crow’s nest (+1 Invasion D20, -2% Daily Threat).',
        'Lv.2 Halogen floodlights & tripwires (+2 Invasion D20, -4% Daily Threat).',
        'Lv.3 Elevated steel sniper perch (+3 Invasion D20, -6% Daily Threat).',
        'Lv.4 Inverter-powered perimeter strobes (+4 Invasion D20, -8% Daily Threat).',
        'Lv.5 Thermal night-vision optics array (+5 Invasion D20, -10% Daily Threat).',
        'Lv.6 Acoustic gunshot-locator mast (+6 Invasion D20, -12% Daily Threat).',
        'Lv.7 Kevlar-shielded spotlight gantry (+7 Invasion D20, -14% Daily Threat).',
        'Lv.8 Automated IR laser grid (+8 Invasion D20, -15% Daily Threat).',
        'Lv.9 Long-range radar & flare tower (+9 Invasion D20, -17% Daily Threat).',
        'Lv.10 Orbital-uplink Overlord Bastion Tower (+10 Invasion D20, -18% Daily Threat).'
      ]
    },
    {
      id: 'workshop',
      name: 'Rain-Still & Salvage Bench',
      icon: '⚙️',
      iconUrl: './images/icons/base_workshop.png',
      maxLevel: MAX_BASECAMP_UPGRADE_LEVEL,
      scrapCosts: [...ESCALATING_SCRAP_COSTS],
      reqMaterialKey: 'condenserCoils',
      secondaryMaterialKey: 'filterMembranes',
      tertiaryMaterialKey: 'thermalRegulators',
      reqMaterialLabel: 'Condenser Coils',
      reqMaterialIcon: '⚙️',
      reqMaterialCounts: [...ESCALATING_MAT_COSTS],
      descByLevel: [
        'Lv.0 No passive camp resource generation.',
        'Lv.1 Roof rain-still (+1 Purified Water stored overnight).',
        'Lv.2 Rain-still + Scrap press (+1 Water & +1 Scrap overnight).',
        'Lv.3 Solar condenser + Arc-bench (+2 Water & +1 Scrap overnight).',
        'Lv.4 Membrane-filtered herb tray (+2 Water, +1 Scrap, +1 Food overnight).',
        'Lv.5 Heavy alloy smelter (+2 Water, +2 Scrap, +1 Food overnight).',
        'Lv.6 Automated atmospheric purifier (+3 Water, +2 Scrap, +1 Food overnight).',
        'Lv.7 Thermally regulated CNC shop (+3 Water, +2 Scrap, +1 Food, +4 DEF overnight).',
        'Lv.8 Closed-loop greenhouse & forge (+3 Water, +3 Scrap, +1 Food, +6 DEF overnight).',
        'Lv.9 Industrial self-sustaining micro-plant (+4 Water, +3 Scrap, +1 Food, +8 DEF overnight).',
        'Lv.10 Apex Sector 9 Auto-Foundry (+4 Water, +3 Scrap, +2 Food, +10 DEF overnight).'
      ]
    }
  ];

  /* ==================== MAIN BASECAMP CORE LEVEL (LV. 1-10) & EXPANSIONS (LV. 1-10) ==================== */
  const MAX_MAIN_BASECAMP_LEVEL = 10;
  const MAIN_BASECAMP_SCRAP_COSTS = [0, 4, 6, 9, 13, 17, 22, 27, 33, 40];
  const MAIN_BASECAMP_MAT_COSTS = [0, 1, 2, 3, 4, 5, 7, 9, 11, 14];

  const BASECAMP_EXPANSION_DEFS = [
    {
      id: 'exp_hydroponics',
      name: 'Hydroponics Greenhouse',
      icon: '🌱',
      unlockBasecampLevel: 2,
      maxLevel: 10,
      scrapCosts: [3, 5, 7, 10, 13, 16, 20, 24, 28, 33],
      reqMaterialKey: 'condenserCoils',
      secondaryMaterialKey: 'solarCells',
      tertiaryMaterialKey: 'filterMembranes',
      reqMaterialLabel: 'Condenser Coils',
      reqMaterialIcon: '⚙️',
      reqMaterialCounts: [1, 2, 2, 3, 4, 5, 6, 7, 9, 11],
      descByLevel: [
        'Locked/Unbuilt — Build at Basecamp Lv.2+ to grow fresh rations overnight.',
        'Lv.1 UV Grow-Beds (+1 Food stored overnight, +3 overnight Morale).',
        'Lv.2 Drip-Irrigated Planters (+2 Food stored overnight, +5 overnight Morale).',
        'Lv.3 Multi-Tier Aeroponic Racks (+2 Food & +1 Water stored overnight).',
        'Lv.4 Solar-Lit Bio-Dome (+3 Food & +1 Water stored overnight, +5 HP rest).',
        'Lv.5 Nutrient-Recirculation Bays (+3 Food & +2 Water stored overnight, +6 HP rest).',
        'Lv.6 Vertical Aquaponic Towers (+4 Food & +2 Water stored overnight, +7 Morale).',
        'Lv.7 Membrane-Purified Conservatory (+4 Food & +2 Water, +8 HP & +8 Morale overnight).',
        'Lv.8 Automated Climate Orchards (+5 Food & +2 Water, +9 HP & +10 Morale overnight).',
        'Lv.9 High-Yield Genetically Stabilized Crop (+5 Food & +3 Water, +10 HP & +11 Morale).',
        'Lv.10 Self-Sustaining Eden Conservatory (+6 Food, +3 Water, +10 HP & +12 Morale overnight).'
      ]
    },
    {
      id: 'exp_munitions',
      name: 'Ballistics & Munitions Press',
      icon: '🔫',
      unlockBasecampLevel: 3,
      maxLevel: 10,
      scrapCosts: [4, 6, 8, 11, 14, 18, 22, 26, 31, 36],
      reqMaterialKey: 'steelPlates',
      secondaryMaterialKey: 'copperWiring',
      tertiaryMaterialKey: 'kevlarWeave',
      reqMaterialLabel: 'Steel Plates',
      reqMaterialIcon: '🛡️',
      reqMaterialCounts: [1, 2, 2, 3, 4, 5, 6, 8, 10, 12],
      descByLevel: [
        'Locked/Unbuilt — Build at Basecamp Lv.3+ to press ammunition & tune weapons.',
        'Lv.1 Hand-Loading Brass Press (+4 Ammo stored overnight, +2 Ranged DMG).',
        'Lv.2 Powder-Measure & Rifling Bench (+6 Ammo stored overnight, +4 Ranged DMG).',
        'Lv.3 Ballistics Chronograph & Lathe (+8 Ammo stored overnight, +6 Ranged / +2 Melee DMG).',
        'Lv.4 Copper-Coiled Induction Forge (+10 Ammo stored overnight, +8 Ranged / +4 Melee DMG).',
        'Lv.5 Automated Shell & Cartridge Line (+12 Ammo stored overnight, +10 Ranged / +5 Melee DMG).',
        'Lv.6 Precision Match-Grade Die Press (+14 Ammo stored overnight, +12 Ranged / +6 Melee DMG).',
        'Lv.7 Kevlar-Lined Ordnance Testing Vault (+16 Ammo & +1 Frag every 3d, +14 Ranged DMG).',
        'Lv.8 High-Velocity Propellant Synthesizer (+18 Ammo & +1 Frag every 3d, +15 Ranged DMG).',
        'Lv.9 Automated Gauss & Ballistic Foundry (+21 Ammo & +1 Frag every 2d, +17 Ranged DMG).',
        'Lv.10 Sector 9 Apex Ordnance Arsenal (+24 Ammo & +1 Frag every 2d, +18 Ranged / +10 Melee DMG).'
      ]
    },
    {
      id: 'exp_infirmary',
      name: 'Quarantine Field Infirmary',
      icon: '🏥',
      unlockBasecampLevel: 4,
      maxLevel: 10,
      scrapCosts: [4, 6, 9, 12, 15, 19, 23, 28, 33, 38],
      reqMaterialKey: 'lockParts',
      secondaryMaterialKey: 'bioSealant',
      tertiaryMaterialKey: 'thermalRegulators',
      reqMaterialLabel: 'Locking Cylinders',
      reqMaterialIcon: '🔐',
      reqMaterialCounts: [1, 2, 2, 3, 4, 5, 7, 8, 10, 12],
      descByLevel: [
        'Locked/Unbuilt — Build at Basecamp Lv.4+ for overnight infection suppression & med synthesis.',
        'Lv.1 Sterile Trauma Bay (-2% Overnight Infection, +4 Overnight HP recovery).',
        'Lv.2 Autoclave & Antiseptic Still (-3% Overnight Infection, +6 HP, +1 Medkit every 3d).',
        'Lv.3 Negative-Pressure Isolation Ward (-4% Overnight Infection, +8 HP, +1 Medkit every 3d).',
        'Lv.4 Bio-Sealed Quarantine Suite (-5% Overnight Infection, +9 HP, +1 Medkit every 2d).',
        'Lv.5 Bio-Centrifuge & Antigen Lab (-6% Overnight Infection, +10 HP, +1 Medkit every 2d).',
        'Lv.6 Cryo-Pathogen Stabilizer Vault (-8% Overnight Infection, +12 HP, +1 Medkit every 2d).',
        'Lv.7 Thermal-Controlled Vaccine Lab (-10% Overnight Inf, +14 HP, +1 Vaccine every 4d).',
        'Lv.8 Automated Trauma & Antiviral ICU (-11% Overnight Inf, +15 HP, +1 Medkit nightly).',
        'Lv.9 Gene-Sequencing Pathogen Countermeasure (-12% Overnight Inf, +16 HP, +1 Vaccine every 3d).',
        'Lv.10 Full Bio-Regeneration Citadel Ward (-14% Overnight Inf, +18 HP, +1 Med nightly & Vaccine/3d).'
      ]
    },
    {
      id: 'exp_solar_grid',
      name: 'Solar Micro-Grid & Comms Array',
      icon: '⚡',
      unlockBasecampLevel: 5,
      maxLevel: 10,
      scrapCosts: [5, 7, 10, 13, 17, 21, 25, 30, 35, 42],
      reqMaterialKey: 'opticRelays',
      secondaryMaterialKey: 'lithiumCells',
      tertiaryMaterialKey: 'powerInverters',
      reqMaterialLabel: 'Optic Relays',
      reqMaterialIcon: '📡',
      reqMaterialCounts: [1, 2, 3, 4, 5, 6, 7, 9, 11, 13],
      descByLevel: [
        'Locked/Unbuilt — Build at Basecamp Lv.5+ to power automated defenses & rapid drone charging.',
        'Lv.1 Roof Solar Array (-2% Daily Threat, +1 Scrap overnight, -1d Drone Cooldown).',
        'Lv.2 High-Efficiency Panel Bank (-4% Daily Threat, +1 Scrap & +4 DEF overnight, -1d Drone CD).',
        'Lv.3 High-Gain Radar & Electric Fence (-5% Daily Threat, +2 Scrap & +6 DEF overnight).',
        'Lv.4 Lithium Storage Bank (-7% Daily Threat, +2 Scrap & +8 DEF overnight, -2d Drone CD).',
        'Lv.5 Automated Perimeter Sensors (-9% Daily Threat, +2 Scrap & +10 DEF overnight, -2d Drone CD).',
        'Lv.6 Encrypted Satellite Relay (-11% Daily Threat, +3 Scrap & +12 DEF overnight, -2d Drone CD).',
        'Lv.7 Dual-Inverter Micro-Grid (-13% Daily Threat, +3 Scrap & +15 DEF overnight, -3d Drone CD).',
        'Lv.8 Active Radar Jamming Dome (-15% Daily Threat, +4 Scrap & +18 DEF overnight, -3d Drone CD).',
        'Lv.9 Autonomous Defense Grid (-16% Daily Threat, +4 Scrap & +20 DEF overnight, -3d Drone CD).',
        'Lv.10 Sector 9 Citadel Power Core (-18% Daily Threat, +5 Scrap & +22 DEF overnight, -3d Drone CD).'
      ]
    }
  ];

  function getMainBasecampUpgradeCost(curLv) {
    const lv = clamp(curLv || 1, 1, MAX_MAIN_BASECAMP_LEVEL);
    if (lv >= MAX_MAIN_BASECAMP_LEVEL) return null;
    const scrapCost = MAIN_BASECAMP_SCRAP_COSTS[lv] || (4 + lv * 3);
    const matCost = MAIN_BASECAMP_MAT_COSTS[lv] || lv;

    const primaryCycle = ['steelPlates', 'lockParts', 'opticRelays', 'condenserCoils'];
    const secondaryCycle = ['titaniumBolts', 'concreteMix', 'powerInverters', 'filterMembranes', 'copperWiring'];
    const tertiaryCycle = ['lithiumCells', 'bioSealant', 'kevlarWeave', 'solarCells', 'thermalRegulators'];

    const materials = [];
    const pKey = primaryCycle[(lv - 1) % primaryCycle.length];
    const pDef = MATERIAL_BY_ID.get(pKey);
    materials.push({
      key: pKey,
      count: matCost,
      label: pDef.name,
      shortLabel: pDef.shortLabel,
      icon: pDef.icon
    });

    if (lv >= 3) {
      const sKey = secondaryCycle[(lv - 1) % secondaryCycle.length];
      const sDef = MATERIAL_BY_ID.get(sKey);
      materials.push({
        key: sKey,
        count: Math.max(1, Math.floor(lv / 2)),
        label: sDef.name,
        shortLabel: sDef.shortLabel,
        icon: sDef.icon
      });
    }

    if (lv >= 6) {
      const tKey = tertiaryCycle[(lv - 1) % tertiaryCycle.length];
      const tDef = MATERIAL_BY_ID.get(tKey);
      materials.push({
        key: tKey,
        count: Math.max(1, lv - 5),
        label: tDef.name,
        shortLabel: tDef.shortLabel,
        icon: tDef.icon
      });
    }

    return {
      scrapCost,
      materials,
      matCost: materials[0].count,
      matKey: materials[0].key,
      matLabel: materials[0].label,
      matIcon: materials[0].icon
    };
  }

  function createInitialBasecampState(homeZoneId = 'st_mercy_clinic') {
    return {
      homeZoneId: homeZoneId || 'st_mercy_clinic',
      basecampLevel: 1,
      wallIntegrity: 100,
      maxWallIntegrity: 100,
      upgrades: {
        barricades: 0,
        storageVault: 0,
        watchtower: 0,
        workshop: 0
      },
      expansions: {
        exp_hydroponics: 0,
        exp_munitions: 0,
        exp_infirmary: 0,
        exp_solar_grid: 0
      },
      storage: {
        food: 2,
        water: 2,
        meds: 1,
        ammo: 8,
        scrap: 2
      },
      invasionsSurvived: 0,
      lastInvasionDay: 0,
      droneUnlocked: false,
      droneCooldownDays: 0,
      droneEarlyWarningUntilDay: 0,
      lastDroneReport: null
    };
  }

  function ensureBasecampState(s) {
    if (!s) return createInitialBasecampState();
    const fallbackHome = (Array.isArray(s.visitedZones) && s.visitedZones[0]) || s.currentZone || 'st_mercy_clinic';
    if (!s.basecamp) {
      s.basecamp = createInitialBasecampState(fallbackHome);
    }
    if (!s.basecamp.homeZoneId) {
      s.basecamp.homeZoneId = fallbackHome;
    }
    if (typeof s.basecamp.basecampLevel !== 'number') {
      s.basecamp.basecampLevel = 1;
    }
    if (!s.basecamp.upgrades) {
      s.basecamp.upgrades = { barricades: 0, storageVault: 0, watchtower: 0, workshop: 0 };
    }
    if (!s.basecamp.expansions) {
      s.basecamp.expansions = { exp_hydroponics: 0, exp_munitions: 0, exp_infirmary: 0, exp_solar_grid: 0 };
    }
    if (!s.basecamp.storage) {
      s.basecamp.storage = { food: 0, water: 0, meds: 0, ammo: 0, scrap: 0 };
    }
    if (s.inv) {
      BASECAMP_MATERIAL_DEFS.forEach((m) => {
        if (typeof s.inv[m.id] !== 'number') s.inv[m.id] = 0;
      });
    }
    if (typeof s.basecamp.wallIntegrity !== 'number') s.basecamp.wallIntegrity = 100;
    if (typeof s.basecamp.maxWallIntegrity !== 'number') s.basecamp.maxWallIntegrity = 100;
    if (typeof s.basecamp.droneUnlocked !== 'boolean') s.basecamp.droneUnlocked = false;
    if (typeof s.basecamp.droneCooldownDays !== 'number') s.basecamp.droneCooldownDays = 0;
    if (typeof s.basecamp.droneEarlyWarningUntilDay !== 'number') s.basecamp.droneEarlyWarningUntilDay = 0;
    return s.basecamp;
  }

  /* ==================== BASECAMP LOCATION CHECK & FIELD CAMPING ==================== */
  function isPlayerAtBasecamp(s = (typeof window !== 'undefined' ? window.state : null)) {
    if (!s) return true;
    const bc = ensureBasecampState(s);
    return (s.currentZone || 'st_mercy_clinic') === (bc.homeZoneId || 'st_mercy_clinic');
  }

  function getBasecampTravelInfo(s = (typeof window !== 'undefined' ? window.state : null)) {
    if (!s) return { isAtBase: true, homeZoneId: 'st_mercy_clinic', apCost: 0, hops: 0, distanceKm: 0, canReturnNow: true };
    const bc = ensureBasecampState(s);
    const homeId = bc.homeZoneId || 'st_mercy_clinic';
    const curId = s.currentZone || homeId;
    if (curId === homeId) {
      return { isAtBase: true, homeZoneId: homeId, apCost: 0, hops: 0, distanceKm: 0, canReturnNow: true };
    }
    const route = typeof findShortestZonePath === 'function'
      ? findShortestZonePath(curId, homeId)
      : { hops: 1, apCost: 1, distanceKm: 2.5, intermediateZones: [] };
    const apCost = Math.max(1, route.apCost || 1);
    const apLeft = s.dailyActionsRemaining || 0;
    return {
      isAtBase: false,
      homeZoneId: homeId,
      route,
      apCost,
      hops: route.hops || 1,
      distanceKm: route.distanceKm || 2.5,
      canReturnNow: apLeft >= apCost
    };
  }

  function getFieldCampAmbushInfo(s = (typeof window !== 'undefined' ? window.state : null)) {
    if (!s) return { chance: 20, baseChance: 20, zoneMod: 0, allyReduction: 0, protectingAllies: [] };
    const zoneId = s.currentZone || 'st_mercy_clinic';
    const zoneRiskOffsets = {
      rooftop_skyline: -4,
      subway_concourse: -2,
      st_mercy_clinic: 0,
      neon_arcade: 2,
      iron_fab_bay: 3,
      overpass_9: 4,
      pier4_checkpoint: 6
    };
    const zoneMod = zoneRiskOffsets[zoneId] || 0;
    const timeStage = typeof getCurrentTimeStage === 'function' ? getCurrentTimeStage(s) : { isNight: false };
    const nightMod = timeStage.isNight ? 4 : 0;

    const allies = typeof getActiveAllies === 'function' ? getActiveAllies(s) : [];
    const protectingAllies = allies.filter((a) => {
      const aZone = a.occupiedZoneId || a.homeZoneId;
      return aZone === zoneId;
    });

    let allyReduction = 0;
    if (protectingAllies.length > 0) {
      const topTrust = Math.max(...protectingAllies.map((a) => a.trust || 0));
      allyReduction = topTrust >= 70 ? 14 : 9;
      if (protectingAllies.length > 1) allyReduction += 4;
    }

    const baseChance = 20;
    const chance = clamp(baseChance + zoneMod + nightMod - allyReduction, 4, 45);
    return {
      chance,
      baseChance,
      zoneMod,
      nightMod,
      allyReduction,
      protectingAllies
    };
  }

  function pitchFieldCamp() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver) return false;
    if (s.phase === 'COMBAT' || s.phase === 'INVASION' || s.phase === 'DROP_DEFENSE') {
      if (typeof showToast === 'function') showToast('Cannot pitch field camp during active combat!', false);
      return false;
    }

    const travelInfo = getBasecampTravelInfo(s);
    if (travelInfo.isAtBase) {
      if (typeof showToast === 'function') showToast('You are already inside your Basecamp!', true);
      return false;
    }

    const maxAp = (typeof window !== 'undefined' && window.MAX_DAILY_AP) || 5;
    const zoneMap = typeof window !== 'undefined' ? window.MAP_ZONE_BY_ID : null;
    const zoneObj = (zoneMap && zoneMap.get(s.currentZone)) || { name: 'Sector 9 Ruins', shortName: 'SECTOR 9' };
    const ambushInfo = getFieldCampAmbushInfo(s);

    const apGain = Math.min(maxAp - (s.dailyActionsRemaining || 0), Math.max(2, travelInfo.apCost - (s.dailyActionsRemaining || 0)));
    s.dailyActionsRemaining = clamp((s.dailyActionsRemaining || 0) + Math.max(2, apGain), 1, maxAp);
    if (s.stats) {
      s.stats.stamina = clamp((s.stats.stamina || 85) + 18, 0, 100);
      s.stats.fatigue = clamp((s.stats.fatigue || 0) - 22, 0, 100);
      s.stats.pressure = clamp((s.stats.pressure || 0) - 12, 0, 100);
    }

    if (typeof triggerRosterSpeechBubble === 'function') {
      triggerRosterSpeechBubble('FIELD_CAMP_PITCHED', s);
    }

    const allyNames = ambushInfo.protectingAllies.map((a) => a.name).join(' & ');
    const allyNote = allyNames
      ? ` 🛡️ ${allyNames} stood watch in ${zoneObj.shortName} (-${ambushInfo.allyReduction}% Ambush Risk).`
      : '';

    const didAmbush = rInt(1, 100) <= ambushInfo.chance;
    if (didAmbush && typeof startTacticalCombat === 'function') {
      const locs = zoneObj.sweepLocations || [];
      const campFoe = (locs[rInt(0, Math.max(0, locs.length - 1))] || {}).enemy || {
        id: 'field_camp_stalker',
        name: `${zoneObj.shortName} Night-Prowler`,
        category: 'INFECTED',
        tier: 'CAMP AMBUSH',
        hp: 46,
        maxHp: 46,
        dmg: 12,
        infRisk: 14,
        speedDC: 11,
        loot: { scrap: 2, food: 1, morale: 10 }
      };
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Pitched Field Camp in ${zoneObj.shortName} (+${Math.max(2, apGain)} AP), but hostiles ambushed the perimeter!`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`🚨 FIELD CAMP AMBUSHED (${ambushInfo.chance}% Risk) in ${zoneObj.shortName}!`, false);
      }
      startTacticalCombat(
        s,
        { ...campFoe },
        `⛺ FIELD CAMP AMBUSH (${ambushInfo.chance}% Risk)! While resting in your makeshift camp at ${zoneObj.name}, ${campFoe.name} crept past your tripwires!`,
        false,
        true
      );
      return true;
    }

    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Pitched Field Camp in ${zoneObj.name} (+${Math.max(2, apGain)} AP, +18 SAT).`, s);
    }
    if (typeof showToast === 'function') {
      showToast(`⛺ Field Camp pitched in ${zoneObj.shortName}: +${Math.max(2, apGain)} AP, +18 SAT, -22% Fatigue (${ambushInfo.chance}% Ambush Risk avoided).`, true);
    }

    s.phase = 'OUTCOME';
    s.lastOutcome = {
      status: 'FIELD CAMP SECURED',
      narrative: `You pitched a concealed Field Camp (⛺) in ${zoneObj.name}, resting under cover to replenish +${Math.max(2, apGain)} Action Points (AP), +18 Stamina, and -22% Fatigue.${allyNote}\n\nYou now have ${s.dailyActionsRemaining} AP ready to march back to your Basecamp or continue operations.`,
      delta: { stamina: 18, fatigue: -22, pressure: -12 }
    };
    if (typeof switchCenterView === 'function') switchCenterView('ops');
    if (typeof renderUI === 'function') renderUI();
    return true;
  }

  function requireAtBasecamp(s) {
    if (!isPlayerAtBasecamp(s)) {
      const bc = ensureBasecampState(s);
      const zoneMap = typeof window !== 'undefined' ? window.MAP_ZONE_BY_ID : null;
      const homeZ = (zoneMap && zoneMap.get(bc.homeZoneId)) || { shortName: 'HOME SECTOR' };
      if (typeof showToast === 'function') {
        showToast(`⚠️ Return to your Basecamp at ${homeZ.shortName} to use Basecamp facilities!`, false);
      }
      return false;
    }
    return true;
  }

  function upgradeMainBasecamp() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    const curLv = clamp(bc.basecampLevel || 1, 1, MAX_MAIN_BASECAMP_LEVEL);
    if (curLv >= MAX_MAIN_BASECAMP_LEVEL) {
      if (typeof showToast === 'function') showToast('Basecamp HQ is already at Max Level 10!', false);
      return false;
    }
    const cost = getMainBasecampUpgradeCost(curLv);
    if (!canAffordUpgradeCost(cost, s.inv)) {
      if (typeof showToast === 'function') {
        showToast(`Requires ${formatUpgradeCostString(cost, s.inv)} to upgrade Basecamp HQ to Lv.${curLv + 1}!`, false);
      }
      return false;
    }

    return startAnimatedUpgradeTask('main-basecamp', `CONSTRUCTING HQ LV.${curLv + 1}...`, 720, () => {
      if (!canAffordUpgradeCost(cost, s.inv)) return;
      deductUpgradeCost(cost, s.inv);
      bc.basecampLevel = curLv + 1;
      bc.maxWallIntegrity += 20;
      bc.wallIntegrity = clamp(bc.wallIntegrity + 20, 0, bc.maxWallIntegrity);
      s.inv.defense = (s.inv.defense || 0) + 12;

      if (typeof playSfx === 'function') playSfx('upgrade');
      const newlyUnlocked = BASECAMP_EXPANSION_DEFS.filter((e) => e.unlockBasecampLevel === bc.basecampLevel);
      const unlockNote = newlyUnlocked.length > 0
        ? ` Unlocked Expansion: ${newlyUnlocked.map((e) => `${e.icon} ${e.name}`).join(', ')}!`
        : '';

      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Upgraded Basecamp Command HQ to Level ${bc.basecampLevel}/${MAX_MAIN_BASECAMP_LEVEL}.${unlockNote}`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`🏰 BASECAMP UPGRADED TO LV.${bc.basecampLevel}! (+20 Max Walls, +12 DEF)${unlockNote}`, true);
      }
      if (typeof renderUI === 'function') renderUI();
    });
  }

  function upgradeBasecampExpansion(expansionId) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    const def = BASECAMP_EXPANSION_DEFS.find((e) => e.id === expansionId);
    if (!def) return false;

    const baseLv = clamp(bc.basecampLevel || 1, 1, MAX_MAIN_BASECAMP_LEVEL);
    if (baseLv < def.unlockBasecampLevel) {
      if (typeof showToast === 'function') {
        showToast(`Requires Basecamp HQ Level ${def.unlockBasecampLevel}+ to unlock ${def.name}!`, false);
      }
      return false;
    }

    bc.expansions = bc.expansions || {};
    const curLv = bc.expansions[expansionId] || 0;
    if (curLv >= def.maxLevel) {
      if (typeof showToast === 'function') showToast(`${def.name} is already at Max Level (${def.maxLevel})!`, false);
      return false;
    }

    const costInfo = getUpgradeNextCost(def, curLv);
    if (!canAffordUpgradeCost(costInfo, s.inv)) {
      if (typeof showToast === 'function') {
        showToast(`Requires ${formatUpgradeCostString(costInfo, s.inv)} to upgrade ${def.name} to Lv.${curLv + 1}!`, false);
      }
      return false;
    }

    const taskKey = `exp-${expansionId}`;
    return startAnimatedUpgradeTask(taskKey, `${curLv === 0 ? 'BUILDING' : 'UPGRADING'} LV.${curLv + 1}...`, 650, () => {
      if (!canAffordUpgradeCost(costInfo, s.inv)) return;
      deductUpgradeCost(costInfo, s.inv);
      bc.expansions[expansionId] = curLv + 1;

      if (typeof playSfx === 'function') playSfx('upgrade');
      if (typeof invalidateModifierCache === 'function') invalidateModifierCache();
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: ${curLv === 0 ? 'Constructed' : 'Upgraded'} Basecamp Expansion — ${def.name} (Lv.${curLv + 1}/${def.maxLevel}).`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`${def.icon} ${curLv === 0 ? 'Constructed' : 'Upgraded'} ${def.name} to Lv.${curLv + 1}/${def.maxLevel}!`, true);
      }
      if (typeof renderUI === 'function') renderUI();
    });
  }

  function getBasecampExpansionModifiers(s) {
    if (!s || !s.basecamp || !s.basecamp.expansions) {
      return { rangedDmg: 0, meleeDmg: 0, healBonus: 0, infCureBonus: 0, droneCooldownReduce: 0 };
    }
    const exp = s.basecamp.expansions;
    const munLv = clamp(exp.exp_munitions || 0, 0, 10);
    const infLv = clamp(exp.exp_infirmary || 0, 0, 10);
    const solLv = clamp(exp.exp_solar_grid || 0, 0, 10);

    return {
      rangedDmg: munLv === 10 ? 18 : munLv === 9 ? 17 : munLv === 8 ? 15 : munLv * 2,
      meleeDmg: munLv >= 3 ? Math.min(10, munLv - 1) : 0,
      healBonus: infLv * 2,
      infCureBonus: infLv + 2,
      droneCooldownReduce: solLv >= 7 ? 3 : solLv >= 4 ? 2 : solLv >= 1 ? 1 : 0
    };
  }

  function getBasecampNightlySummary(s) {
    const bc = ensureBasecampState(s);
    const wsLv = clamp(bc.upgrades.workshop || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const wtLv = clamp(bc.upgrades.watchtower || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const exp = bc.expansions || {};
    const hydroLv = clamp(exp.exp_hydroponics || 0, 0, 10);
    const munLv = clamp(exp.exp_munitions || 0, 0, 10);
    const infLv = clamp(exp.exp_infirmary || 0, 0, 10);
    const solLv = clamp(exp.exp_solar_grid || 0, 0, 10);

    let food = (wsLv >= 10 ? 2 : wsLv >= 4 ? 1 : 0) + (hydroLv >= 10 ? 6 : hydroLv >= 8 ? 5 : hydroLv >= 6 ? 4 : hydroLv >= 4 ? 3 : hydroLv >= 2 ? 2 : hydroLv >= 1 ? 1 : 0);
    let water = (wsLv >= 9 ? 4 : wsLv >= 6 ? 3 : wsLv >= 3 ? 2 : wsLv >= 1 ? 1 : 0) + (hydroLv >= 9 ? 3 : hydroLv >= 5 ? 2 : hydroLv >= 3 ? 1 : 0);
    let scrap = (wsLv >= 8 ? 3 : wsLv >= 5 ? 2 : wsLv >= 2 ? 1 : 0) + (solLv >= 10 ? 5 : solLv >= 8 ? 4 : solLv >= 6 ? 3 : solLv >= 3 ? 2 : solLv >= 1 ? 1 : 0);
    const ammoTable = [0, 4, 6, 8, 10, 12, 14, 16, 18, 21, 24];
    let ammo = ammoTable[munLv] || 0;
    let infPurge = infLv > 0 ? (infLv >= 10 ? 14 : infLv + 2) : 0;
    const solThreatTable = [0, 2, 4, 5, 7, 9, 11, 13, 15, 16, 18];
    let threatReduce = (WATCHTOWER_THREAT_REDUCE[wtLv] || 0) + (solThreatTable[solLv] || 0);

    return { food, water, scrap, ammo, infPurge, threatReduce };
  }

  function getBasecampSecurityRating(s) {
    const bc = ensureBasecampState(s);
    const vaultLv = clamp(bc.upgrades.storageVault || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const barLv = clamp(bc.upgrades.barricades || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const wtLv = clamp(bc.upgrades.watchtower || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const vaultProtection = VAULT_PROTECTION_PCT[vaultLv] ?? 0;
    const totalSecurity = clamp(vaultProtection + barLv * 2 + wtLv * 2, 0, 100);
    const label = totalSecurity >= 85
      ? 'ARK CITADEL VAULT'
      : totalSecurity >= 60
        ? 'FORTIFIED VAULT'
        : totalSecurity >= 30
          ? 'SECURED LOCKER'
          : 'EXPOSED CRATES';
    return { totalSecurity, vaultProtection, label };
  }

  function isBasecampDroneProgressionReady(s) {
    if (!s) return false;
    const bc = ensureBasecampState(s);
    if (bc.droneUnlocked) return true;
    const dayReady = (s.day || 1) >= 18;
    const wtReady = (bc.upgrades && (bc.upgrades.watchtower || 0) >= 2);
    return dayReady || wtReady;
  }

  function unlockBasecampReconDrone() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    if (bc.droneUnlocked) return true;
    if (!isBasecampDroneProgressionReady(s)) {
      if (typeof showToast === 'function') {
        showToast('Requires Day 18+ or Watchtower Lv.2+ to unlock the Recon Drone Bay!', false);
      }
      return false;
    }
    if ((s.inv.scrap || 0) < 4 || (s.inv.opticRelays || 0) < 1 || (s.inv.lithiumCells || 0) < 1) {
      if (typeof showToast === 'function') {
        showToast('Requires 4 Scrap + 1 Optic Relay + 1 Lithium Cell to assemble the Recon Drone Bay!', false);
      }
      return false;
    }

    return startAnimatedUpgradeTask('drone-bay', 'ASSEMBLING DRONE BAY...', 700, () => {
      if ((s.inv.scrap || 0) < 4 || (s.inv.opticRelays || 0) < 1 || (s.inv.lithiumCells || 0) < 1) return;
      s.inv.scrap -= 4;
      s.inv.opticRelays -= 1;
      s.inv.lithiumCells -= 1;
      bc.droneUnlocked = true;
      bc.droneCooldownDays = 0;
      bc.lastDroneReport = {
        day: s.day,
        riskLabel: 'STANDBY',
        summary: 'Recon Drone Bay online and charged. Launch a perimeter sweep to detect incoming Horde or Raider threats before nightfall.'
      };
      if (typeof playSfx === 'function') playSfx('upgrade');
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Constructed Basecamp Tactical Recon Drone Bay.`, s);
      }
      if (typeof showToast === 'function') {
        showToast('🚁 Basecamp Recon Drone Bay constructed and ready for launch!', true);
      }
      if (typeof renderUI === 'function') renderUI();
    });
  }

  function deployBasecampReconDrone() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    if (!bc.droneUnlocked) {
      if (typeof showToast === 'function') showToast('Construct the Basecamp Recon Drone Bay first!', false);
      return false;
    }
    if ((bc.droneCooldownDays || 0) > 0) {
      if (typeof showToast === 'function') {
        showToast(`Recon Drone recharging — ready in ${bc.droneCooldownDays} game day(s).`, false);
      }
      return false;
    }

    const threat = s.threat || 15;
    const invasionChance = clamp(Math.round(threat * 0.55) + 10, 12, 65);
    const predictedType = (s.day % 2 === 0 || threat >= 55) ? 'HORDE' : 'RAIDERS';
    const riskLabel = invasionChance >= 48 ? 'CRITICAL // IMMINENT ASSAULT' : invasionChance >= 30 ? 'ELEVATED // SCOUTS SPOTTED' : 'LOW // PERIMETER QUIET';

    const forecastDetail = invasionChance >= 48
      ? `⚠️ HIGH DANGER (${invasionChance}% Raid Odds): Thermal optics detected a large ${predictedType === 'HORDE' ? 'Infected Horde' : 'Armed Raider Warband'} massing 2 blocks out! Patch walls, stash valuables in your Storage Locker, and keep Ammo/Scrap ready!`
      : invasionChance >= 30
        ? `⚡ MODERATE DANGER (${invasionChance}% Raid Odds): ${predictedType === 'HORDE' ? 'Wandering shambler clusters' : 'Raider recon outriders'} probing outer Sector 9 avenues. Reinforce barricades before nightfall.`
        : `✔ LOW DANGER (${invasionChance}% Raid Odds): Aerial sweep confirms nearby avenues are clear of organized assault forces.`;

    const expMods = getBasecampExpansionModifiers(s);
    const cooldownTotal = Math.max(2, 5 - (expMods.droneCooldownReduce || 0));
    bc.droneCooldownDays = cooldownTotal;
    bc.droneEarlyWarningUntilDay = (s.day || 1) + 2;
    bc.lastDroneReport = {
      day: s.day,
      invasionChance,
      predictedType,
      riskLabel,
      summary: `${forecastDetail} [Early-Warning Lock active through Day ${bc.droneEarlyWarningUntilDay}: +10 DEF, -8% Threat, +2 Invasion D20].`
    };

    s.inv.defense = (s.inv.defense || 0) + 10;
    s.threat = clamp(threat - 8, 5, 100);
    s.stats.morale = clamp((s.stats.morale || 50) + 6, 0, 100);

    if (typeof playSfx === 'function') playSfx('drop_beacon');
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Launched Basecamp Recon Drone — ${riskLabel} (${cooldownTotal}-day cooldown).`, s);
    }
    if (typeof showToast === 'function') {
      showToast(`🚁 DRONE SCOUT COMPLETE: ${riskLabel}! (+10 DEF, -8% Threat • ${cooldownTotal}-Day Cooldown)`, true);
    }
    if (typeof renderUI === 'function') renderUI();
    return true;
  }

  function upgradeBasecampFacility(upgradeId) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    const def = BASECAMP_UPGRADE_DEFS.find((u) => u.id === upgradeId);
    if (!def) return false;

    const curLv = bc.upgrades[upgradeId] || 0;
    if (curLv >= def.maxLevel) {
      if (typeof showToast === 'function') showToast(`${def.name} is already at Max Level (${def.maxLevel})!`, false);
      return false;
    }
    const costInfo = getUpgradeNextCost(def, curLv);
    if (!canAffordUpgradeCost(costInfo, s.inv)) {
      if (typeof showToast === 'function') {
        showToast(`Requires ${formatUpgradeCostString(costInfo, s.inv)} to upgrade ${def.name} to Lv.${curLv + 1}!`, false);
      }
      return false;
    }

    const taskKey = `fac-${upgradeId}`;
    return startAnimatedUpgradeTask(taskKey, `UPGRADING LV.${curLv + 1}...`, 650, () => {
      if (!canAffordUpgradeCost(costInfo, s.inv)) return;
      deductUpgradeCost(costInfo, s.inv);
      bc.upgrades[upgradeId] = curLv + 1;

      if (upgradeId === 'barricades') {
        s.inv.defense = (s.inv.defense || 0) + 15;
        bc.maxWallIntegrity += 25;
        bc.wallIntegrity = clamp(bc.wallIntegrity + 25, 0, bc.maxWallIntegrity);
      } else if (upgradeId === 'watchtower') {
        s.threat = clamp((s.threat || 15) - 4, 5, 100);
      }

      if (typeof playSfx === 'function') playSfx('upgrade');
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Upgraded Basecamp ${def.name} to Level ${curLv + 1}/${def.maxLevel}.`, s);
      }
      if (typeof showToast === 'function') {
        showToast(`🏗️ Upgraded ${def.name} to Lv.${curLv + 1}/${def.maxLevel}!`, true);
      }
      if (typeof renderUI === 'function') renderUI();
    });
  }

  function transferBasecampStorage(resourceKey, direction = 'deposit', customAmount = null) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    const validKeys = ['food', 'water', 'meds', 'ammo', 'scrap'];
    if (!validKeys.includes(resourceKey)) return false;

    const defaultStep = resourceKey === 'ammo' ? 4 : 1;
    const requested = customAmount != null ? Math.floor(Number(customAmount)) : defaultStep;
    if (!Number.isFinite(requested) || requested <= 0) {
      if (typeof showToast === 'function') showToast('Enter a valid quantity of 1 or more!', false);
      return false;
    }

    if (direction === 'deposit') {
      if (resourceKey === 'ammo') {
        const total = typeof getTotalAmmo === 'function' ? getTotalAmmo(s) : (s.inv.ammo || 0);
        if (total < 1) {
          if (typeof showToast === 'function') showToast('No Ammo in field pouch to stash!', false);
          return false;
        }
        const actual = Math.min(requested, total);
        if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { ammo: -actual }, false);
        bc.storage.ammo = (bc.storage.ammo || 0) + actual;
        if (typeof showToast === 'function') showToast(`📦 Stored +${actual} AMMO in Basecamp Cache.`, true);
      } else {
        const held = s.inv[resourceKey] || 0;
        if (held < 1) {
          if (typeof showToast === 'function') showToast(`No ${resourceKey.toUpperCase()} in field pack to deposit!`, false);
          return false;
        }
        const actual = Math.min(requested, held);
        s.inv[resourceKey] -= actual;
        bc.storage[resourceKey] = (bc.storage[resourceKey] || 0) + actual;
        if (typeof showToast === 'function') showToast(`📦 Stored +${actual} ${resourceKey.toUpperCase()} in Basecamp Cache.`, true);
      }
    } else {
      const stored = bc.storage[resourceKey] || 0;
      if (stored < 1) {
        if (typeof showToast === 'function') showToast(`Basecamp Cache has no ${resourceKey.toUpperCase()} to withdraw!`, false);
        return false;
      }
      if (resourceKey === 'meds') {
        const cap = s.inv.medsCap || 5;
        const space = Math.max(0, cap - (s.inv.meds || 0));
        if (space <= 0) {
          if (typeof showToast === 'function') showToast(`Medkit pouch is full (${cap}/${cap})!`, false);
          return false;
        }
        const actual = Math.min(requested, stored, space);
        bc.storage.meds -= actual;
        s.inv.meds = clamp((s.inv.meds || 0) + actual, 0, cap);
        if (typeof showToast === 'function') showToast(`🎒 Withdrew +${actual} MEDS to Field Pack.`, true);
      } else if (resourceKey === 'ammo') {
        const actual = Math.min(requested, stored);
        bc.storage.ammo -= actual;
        if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { ammo: actual }, false);
        if (typeof showToast === 'function') showToast(`🎒 Withdrew +${actual} AMMO to Field Pouch.`, true);
      } else {
        const actual = Math.min(requested, stored);
        bc.storage[resourceKey] -= actual;
        s.inv[resourceKey] = (s.inv[resourceKey] || 0) + actual;
        if (typeof showToast === 'function') showToast(`🎒 Withdrew +${actual} ${resourceKey.toUpperCase()} to Field Pack.`, true);
      }
    }

    if (typeof playSfx === 'function') playSfx('ui_click');
    if (typeof renderUI === 'function') renderUI();
    return true;
  }

  function repairBasecampWalls() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.isGameOver || !requireAtBasecamp(s)) return false;
    const bc = ensureBasecampState(s);
    if (bc.wallIntegrity >= bc.maxWallIntegrity) {
      if (typeof showToast === 'function') showToast('Basecamp perimeter walls are already at 100% integrity!', false);
      return false;
    }
    if ((s.inv.scrap || 0) < 1) {
      if (typeof showToast === 'function') showToast('Need 1 Scrap to patch Basecamp walls!', false);
      return false;
    }

    return startAnimatedUpgradeTask('wall-repair', 'PATCHING WALLS...', 520, () => {
      if ((s.inv.scrap || 0) < 1) return;
      s.inv.scrap -= 1;
      const barLv = clamp(bc.upgrades.barricades || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
      const patchAmt = 35 + barLv * 5;
      bc.wallIntegrity = clamp(bc.wallIntegrity + patchAmt, 0, bc.maxWallIntegrity);
      s.inv.defense = (s.inv.defense || 0) + 5;
      if (typeof playSfx === 'function') playSfx('upgrade');
      if (typeof showToast === 'function') showToast(`🧱 Patched Basecamp Walls (+${patchAmt} → ${bc.wallIntegrity}/${bc.maxWallIntegrity}) & +5 DEF!`, true);
      if (typeof renderUI === 'function') renderUI();
    });
  }

  /* ==================== OVERNIGHT FIELD PACK FOOD SPOILAGE ==================== */
  function processFieldFoodSpoilage(s) {
    if (!s || !s.inv || (s.inv.food || 0) <= 0) return null;
    const weatherId = (s.weather && s.weather.profileId) || 'temperate';
    const chanceMap = {
      heatwave: 38,
      hot: 26,
      temperate: 14,
      chilly: 6,
      freezing: 5
    };
    const spoilChance = chanceMap[weatherId] || 14;
    if (rInt(1, 100) > spoilChance) return null;

    const maxSpoil = weatherId === 'heatwave' && s.inv.food >= 3 ? 2 : 1;
    const spoiledCount = Math.min(s.inv.food, rInt(1, maxSpoil));
    s.inv.food = Math.max(0, s.inv.food - spoiledCount);

    const contaminated = rInt(1, 100) <= 30;
    if (contaminated && s.stats) {
      s.stats.health = Math.max(1, (s.stats.health || 100) - 4);
      s.stats.infection = clamp((s.stats.infection || 0) + 5, 0, 100);
    }

    const msg = contaminated
      ? `🤢 FIELD RATION SPOILED & CONTAMINATED (-${spoiledCount} Unstored Food, -4 HP, +5% Infection)! Stash surplus rations in Basecamp Storage (BASE tab) to prevent spoilage.`
      : `🥫 UNSTORED RATION SPOILED (-${spoiledCount} Field Food in ${s.weather ? s.weather.label : 'heat'})! Stash food in Basecamp Storage (BASE tab) to keep it fresh.`;

    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: ${msg}`, s);
    }
    if (typeof showToast === 'function') {
      showToast(msg, false);
    }
    return { spoiledCount, contaminated, msg };
  }

  /* ==================== RAID / TRAMPLE STORAGE LOSS LOGIC ==================== */
  function applyUnsecuredStorageBreach(s, invasionType = 'HORDE') {
    const bc = ensureBasecampState(s);
    const sec = getBasecampSecurityRating(s);
    const breachChance = clamp(100 - sec.vaultProtection, 1, 95);
    const st = bc.storage;
    const hasAnything = (st.food || 0) + (st.water || 0) + (st.meds || 0) + (st.ammo || 0) + (st.scrap || 0) > 0;

    if (!hasAnything) {
      return 'Your basecamp storage crates were empty, leaving nothing for the attackers to take.';
    }
    if (rInt(1, 100) > breachChance) {
      return `Your Lv.${bc.upgrades.storageVault} Reinforced Storage Locker (${sec.vaultProtection}% security) held firm—zero stored supplies were lost!`;
    }

    const losses = [];
    if (invasionType === 'RAIDERS') {
      if ((st.ammo || 0) > 0) {
        const stolen = Math.min(st.ammo, rInt(4, 8));
        st.ammo -= stolen;
        losses.push(`-${stolen} Stored Ammo`);
      }
      if ((st.scrap || 0) > 0) {
        const stolen = Math.min(st.scrap, rInt(1, 3));
        st.scrap -= stolen;
        losses.push(`-${stolen} Stored Scrap`);
      }
      if ((st.meds || 0) > 0) {
        st.meds -= 1;
        losses.push('-1 Stored Medkit');
      }
      if ((st.food || 0) > 0) {
        const stolen = Math.min(st.food, rInt(1, 2));
        st.food -= stolen;
        losses.push(`-${stolen} Stored Food`);
      }
      return losses.length > 0
        ? `🚨 UNSECURED STORAGE LOOTED BY RAIDERS: ${losses.join(', ')}! (Upgrade Storage Locker in BASE tab to prevent theft)`
        : 'Raiders pried open your crates, though little remained inside.';
    }

    if ((st.food || 0) > 0) {
      const ruined = Math.min(st.food, rInt(1, 3));
      st.food -= ruined;
      losses.push(`-${ruined} Food trampled/spoiled`);
    }
    if ((st.water || 0) > 0) {
      const spilled = Math.min(st.water, rInt(1, 2));
      st.water -= spilled;
      losses.push(`-${spilled} Water barrels smashed`);
    }
    if ((st.meds || 0) > 0 && Math.random() < 0.5) {
      st.meds -= 1;
      losses.push('-1 Medkit crushed');
    }
    return losses.length > 0
      ? `☣️ STORAGE TRAMPLED BY ZOMBIE HORDE: ${losses.join(', ')}! (Upgrade Storage Locker in BASE tab to protect supplies)`
      : 'Zombies smashed through empty storage crates.';
  }

  /* ==================== BASECAMP INVASION ENGINE (REAL-TIME HORDE OR RAIDERS) ==================== */
  const INVASION_DYNAMIC_EVENTS = {
    HORDE: [
      { id: 'horde_gate_ram', badge: '⚠️ BREACHING RAM', prompt: 'A bloated Breaker Mutant is slamming a concrete bollard against your main gate (+40% Wall DMG unless intercepted with Trap/Grenade)!', bonusPrompt: '⚡ GATE INTERCEPT!' },
      { id: 'horde_roof_climbers', badge: '⚠️ ROOF CLIMBERS', prompt: 'Agile Leapers are scaling the rain-gutters toward your Watchtower!', bonusPrompt: '⚡ ROOFTOP SWEEP!' },
      { id: 'horde_spore_cloud', badge: '☣️ SPORE SURGE', prompt: 'Ruptured spore-pods drift over the barricades, choking defenders!', bonusPrompt: '⚡ SPORE ALERT!' }
    ],
    RAIDERS: [
      { id: 'raider_sniper_glint', badge: '🎯 SNIPER OVERWATCH', prompt: 'A Raider marksman on the opposite roof is pinning down your firing slits!', bonusPrompt: '⚡ COUNTER-SNIPE!' },
      { id: 'raider_sapper_charge', badge: '🧨 BREACHING CHARGE', prompt: 'Two Raider sappers are planting an acetylene breach charge at the storage wall (+40% Wall DMG unless blasted)!', bonusPrompt: '⚡ SAPPER ALERT!' },
      { id: 'raider_ultimatum', badge: '📢 WARBAND ULTIMATUM', prompt: 'The Raider captain shouts: "Drop your stash or we burn the outer wall!"', bonusPrompt: '⚡ TACTICAL COUNTER!' }
    ]
  };

  function rollInvasionDynamicEvent(type) {
    const pool = INVASION_DYNAMIC_EVENTS[type] || INVASION_DYNAMIC_EVENTS.HORDE;
    return pool[rInt(0, pool.length - 1)];
  }

  function triggerBasecampInvasion(s = (typeof window !== 'undefined' ? window.state : null), forcedType = null) {
    if (!s || s.isGameOver) return false;
    const bc = ensureBasecampState(s);
    const type = forcedType || (Math.random() < 0.52 ? 'HORDE' : 'RAIDERS');
    const dayScale = Math.floor((s.day || 1) / 15);
    const waveTotal = rInt(3, 5);
    const maxEnemyStrength = (type === 'HORDE' ? 54 : 50) + dayScale * 10;
    const firstDynEvent = rollInvasionDynamicEvent(type);

    s.invasionState = {
      type,
      stage: 1,
      waveCurrent: 1,
      waveTotal,
      baseWaveStrength: maxEnemyStrength,
      dynamicEvent: firstDynEvent,
      rtEnemyIntervalMs: type === 'HORDE' ? 4400 : 4700,
      rtEnemyChargeMs: 0,
      rtPlayerCdMs: 0,
      rtPlayerCdTotalMs: 1300,
      title: type === 'HORDE'
        ? `☣️ NIGHTFALL HORDE SIEGE (${waveTotal} WAVES)!`
        : `🏴‍☠️ HOSTILE RAIDER WARBAND (${waveTotal} WAVES)!`,
      enemyName: type === 'HORDE'
        ? 'Sector 9 Shambler & Sprinter Swarm'
        : 'Iron-Reaver Scavenger Warband',
      enemyStrength: maxEnemyStrength,
      maxEnemyStrength,
      introDesc: type === 'HORDE'
        ? `Floodlights flicker as ${waveTotal} waves of infected hammer against your basecamp barricades! If they breach the perimeter, they will trample your stored rations and water!`
        : `${waveTotal} squads of armed raiders cut through the alley wire with crowbars and shotguns, aiming straight for your basecamp storage crates!`,
      logText: `${firstDynEvent.badge}: ${firstDynEvent.prompt}`
    };
    bc.lastInvasionDay = s.day;
    s.roamState = null;
    s.dungeonState = null;
    s.combatState = null;
    s.phase = 'INVASION';
    if (typeof startRealTimeBattleLoop === 'function') startRealTimeBattleLoop();

    if (typeof playSfx === 'function') playSfx('invasion_alarm');
    if (typeof addChronicleEntry === 'function') {
      addChronicleEntry(`Day ${s.day}: Basecamp attacked by ${waveTotal} waves of ${s.invasionState.enemyName}!`, s);
    }
    if (typeof showToast === 'function') {
      showToast(`🚨 BASECAMP INVASION: ${waveTotal} waves of ${s.invasionState.enemyName} assaulting perimeter!`, false);
    }
    if (typeof renderUI === 'function') renderUI();
    return true;
  }

  function tickRealTimeInvasion(s, dt) {
    if (!s || s.phase !== 'INVASION' || !s.invasionState) return;
    const inv = s.invasionState;
    const bc = ensureBasecampState(s);
    const barLv = clamp(bc.upgrades.barricades || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const breachMult = BARRICADE_BREACH_MULT[barLv] ?? 1.0;

    if ((inv.rtPlayerCdMs || 0) > 0) {
      inv.rtPlayerCdMs = Math.max(0, inv.rtPlayerCdMs - dt);
    }

    inv.rtEnemyChargeMs = (inv.rtEnemyChargeMs || 0) + dt;
    if (inv.rtEnemyChargeMs >= (inv.rtEnemyIntervalMs || 4500)) {
      inv.rtEnemyChargeMs = 0;
      const breacherMult = (inv.dynamicEvent && (inv.dynamicEvent.id === 'horde_gate_ram' || inv.dynamicEvent.id === 'raider_sapper_charge')) ? 1.35 : 1.0;
      const rawWallHit = inv.type === 'HORDE' ? 11 : 10;
      const wallLoss = Math.max(3, Math.round(rawWallHit * breachMult * breacherMult));
      bc.wallIntegrity = Math.max(0, bc.wallIntegrity - wallLoss);
      if (typeof playSfx === 'function') playSfx('damage');

      if (bc.wallIntegrity <= 0) {
        if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
        const breachSummary = applyUnsecuredStorageBreach(s, inv.type);
        s.stats.health = Math.max(0, s.stats.health - 10);
        s.invasionState = null;
        s.phase = 'OUTCOME';
        s.lastOutcome = {
          status: 'FAILURE',
          narrative: `💥 REAL-TIME GATE BREACH! ${inv.enemyName} smashed through your perimeter walls (-10 HP) while battering the gates!\n\n${breachSummary}`,
          delta: { health: -10, morale: -15, threat: -12 }
        };
        if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
        if (typeof renderUI === 'function') renderUI();
        return;
      }

      inv.logText = `💥 [REAL-TIME ASSAULT] ${inv.enemyName} slammed your barricades (-${wallLoss} Wall Integrity → ${bc.wallIntegrity}/${bc.maxWallIntegrity})!`;
      if (typeof renderUI === 'function') renderUI();
    }
  }

  function handleInvasionAction(action) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s || s.phase !== 'INVASION' || !s.invasionState) return;
    const inv = s.invasionState;
    if ((inv.rtPlayerCdMs || 0) > 0 && action !== 'fallback') {
      if (typeof showToast === 'function') {
        showToast(`⏱️ Defenders reloading (${(inv.rtPlayerCdMs / 1000).toFixed(1)}s)...`, false);
      }
      return;
    }
    const bc = ensureBasecampState(s);
    const mods = typeof getEffectiveModifiers === 'function' ? getEffectiveModifiers(s) : {};
    const barLv = clamp(bc.upgrades.barricades || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const wtLv = clamp(bc.upgrades.watchtower || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    const breachMult = BARRICADE_BREACH_MULT[barLv] ?? 1.0;
    const wtD20Bonus = WATCHTOWER_D20_BONUS[wtLv] ?? 0;

    let playerReport = '';
    let wallLoss = 0;
    let hpLoss = 0;
    let wavesCollapsedByBlast = 0;

    if (action === 'volley') {
      const hasAmmo = typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(s) : (s.inv.ammo || 0) >= 2;
      if (!hasAmmo) {
        if (typeof showToast === 'function') showToast('Not enough Ammo for Defensive Volley!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('fire');
      if (typeof consumeAmmoRounds === 'function') consumeAmmoRounds(s, 2);
      const dmg = 28 + Math.floor((mods.rangedDmg || 0) * 0.6) + wtLv * 4;
      inv.enemyStrength = Math.max(0, inv.enemyStrength - dmg);
      wallLoss = Math.max(3, Math.round((14 - Math.floor((s.inv.defense || 0) / 10)) * breachMult));
      playerReport = `🔫 Fired coordinated bursts from your perimeter slits (-2 Ammo), cutting attacker strength by ${dmg}!`;
    } else if (action === 'trap') {
      if ((s.inv.scrap || 0) < 1) {
        if (typeof showToast === 'function') showToast('Need 1 Scrap to detonate a Gate Trap!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      s.inv.scrap -= 1;
      const dmg = 34 + Math.floor((mods.fortifyBonus || 0) * 0.5);
      inv.enemyStrength = Math.max(0, inv.enemyStrength - dmg);
      wallLoss = Math.max(2, Math.round(7 * breachMult));
      playerReport = `💥 Detonated a scrap-nail gate trap (-1 Scrap), blasting attackers for ${dmg} DMG!`;
    } else if (action === 'grenade') {
      if ((s.inv.grenades || 0) < 1) {
        if (typeof showToast === 'function') showToast('No Frag Grenades or Pipe Bombs in inventory!', false);
        return;
      }
      if (typeof playSfx === 'function') playSfx('explosion');
      s.inv.grenades -= 1;
      const dmg = 62 + wtLv * 3;
      inv.enemyStrength = Math.max(0, inv.enemyStrength - dmg);
      wallLoss = 0;
      wavesCollapsedByBlast = 1;
      playerReport = `💣 HURLED FRAG GRENADE / PIPE BOMB OVER THE BARRICADE! Dealt ${dmg} AoE siege DMG, collapsed up to 2 assault waves, and prevented any wall breach!`;
    } else if (action === 'flank_or_parley') {
      if (s.stats.stamina < 6) {
        if (typeof showToast === 'function') showToast('Need 6 Stamina for Tactical Flank!', false);
        return;
      }
      s.stats.stamina -= 6;
      const roll = rInt(1, 20);
      const total = roll + (mods.stealth || 0) + wtD20Bonus;
      const success = roll === 20 || (roll !== 1 && total >= 12);
      if (typeof showD20RollOverlay === 'function') {
        showD20RollOverlay({ label: 'BASECAMP DEFENSE D20', roll, bonus: (mods.stealth || 0) + wtD20Bonus, total, dc: 12, success, isCrit: roll === 20, isFumble: roll === 1 });
      }
      if (success) {
        const dmg = 32;
        inv.enemyStrength = Math.max(0, inv.enemyStrength - dmg);
        wallLoss = Math.max(1, Math.round(6 * breachMult));
        playerReport = `🎯 Watchtower-guided flank maneuver succeeded (Rolled ${total} vs DC 12), scattering attackers for ${dmg} DMG!`;
      } else {
        if (typeof playSfx === 'function') playSfx('damage');
        wallLoss = Math.max(5, Math.round(18 * breachMult));
        hpLoss = 7;
        playerReport = `⚠️ Flank attempt spotted (Rolled ${total} vs DC 12)! You took ${hpLoss} DMG scrambling back inside.`;
      }
    } else if (action === 'fallback') {
      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      if (typeof playSfx === 'function') playSfx('damage');
      bc.wallIntegrity = Math.max(0, bc.wallIntegrity - Math.round(35 * breachMult));
      const breachSummary = applyUnsecuredStorageBreach(s, inv.type);
      s.invasionState = null;
      s.phase = 'OUTCOME';
      s.lastOutcome = {
        status: 'PARTIAL',
        narrative: `You sealed yourself inside the inner safe-room while ${inv.enemyName} overran the outer yard.\n\n${breachSummary}`,
        delta: { morale: -12, threat: -10 }
      };
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { morale: -12, threat: -10 }, false);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    const breacherMult = (inv.dynamicEvent && (inv.dynamicEvent.id === 'horde_gate_ram' || inv.dynamicEvent.id === 'raider_sapper_charge') && action !== 'trap' && action !== 'grenade') ? 1.4 : 1.0;
    wallLoss = Math.round(wallLoss * breacherMult);

    if (inv.enemyStrength <= 0) {
      const remWaves = (inv.waveTotal || 1) - (inv.waveCurrent || 1);
      if (remWaves > 0) {
        const advanceBy = Math.min(remWaves, 1 + wavesCollapsedByBlast);
        inv.waveCurrent += advanceBy;
        if ((inv.waveCurrent || 1) <= (inv.waveTotal || 1) && advanceBy <= remWaves && !(wavesCollapsedByBlast > 0 && remWaves === 1)) {
          const nextStrength = Math.round((inv.baseWaveStrength || 54) * (1 + (inv.waveCurrent - 1) * 0.08));
          const nextDyn = rollInvasionDynamicEvent(inv.type);
          inv.enemyStrength = nextStrength;
          inv.maxEnemyStrength = nextStrength;
          inv.dynamicEvent = nextDyn;
          inv.rtEnemyChargeMs = 0;
          inv.rtPlayerCdTotalMs = 1250;
          inv.rtPlayerCdMs = 1250;
          inv.stage += 1;
          inv.logText = `${playerReport}\n\n🌊 WAVE ${inv.waveCurrent}/${inv.waveTotal} (${nextStrength} STR) — ${nextDyn.badge}: ${nextDyn.prompt}`;
          if (typeof playSfx === 'function') playSfx('alert');
          if (typeof showToast === 'function') {
            showToast(`🌊 Wave cleared! Wave ${inv.waveCurrent}/${inv.waveTotal}: ${nextDyn.badge}!`, false);
          }
          if (typeof renderUI === 'function') renderUI();
          return;
        }
      }

      if (typeof playSfx === 'function') playSfx('victory');
      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      bc.invasionsSurvived = (bc.invasionsSurvived || 0) + 1;
      const totalWavesRepelled = inv.waveTotal || 1;
      const lootDelta = inv.type === 'RAIDERS'
        ? { scrap: 4, ammo: 8, morale: 16, threat: -14 }
        : { scrap: 3, food: 2, morale: 15, threat: -14 };
      s.invasionState = null;
      s.phase = 'OUTCOME';
      if (typeof applyDeltaToState === 'function') applyDeltaToState(s, lootDelta, true);
      if (typeof addChronicleEntry === 'function') {
        addChronicleEntry(`Day ${s.day}: Repelled all ${totalWavesRepelled} waves of ${inv.enemyName}!`, s);
      }
      s.lastOutcome = {
        status: 'SUCCESS',
        narrative: `${playerReport}\n\n🏆 ALL ${totalWavesRepelled} WAVES OF ${inv.enemyName.toUpperCase()} REPELLED! Your basecamp perimeter held and your stored supplies are completely safe!`,
        delta: lootDelta
      };
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    if (typeof playSfx === 'function') playSfx('damage');
    bc.wallIntegrity = Math.max(0, bc.wallIntegrity - wallLoss);
    if (hpLoss > 0) s.stats.health = Math.max(0, s.stats.health - hpLoss);

    if (bc.wallIntegrity <= 0) {
      if (typeof stopRealTimeBattleLoop === 'function') stopRealTimeBattleLoop();
      const breachSummary = applyUnsecuredStorageBreach(s, inv.type);
      s.stats.health = Math.max(0, s.stats.health - 10);
      s.invasionState = null;
      s.phase = 'OUTCOME';
      s.lastOutcome = {
        status: 'FAILURE',
        narrative: `${playerReport}\n\n💥 PERIMETER WALLS BREACHED! ${inv.enemyName} smashed through your gates (-10 HP) before dispersing at dawn.\n\n${breachSummary}`,
        delta: { health: -10, morale: -15, threat: -12 }
      };
      if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
      if (typeof renderUI === 'function') renderUI();
      return;
    }

    inv.rtPlayerCdTotalMs = 1300;
    inv.rtPlayerCdMs = 1300;
    inv.rtEnemyChargeMs = Math.max(0, (inv.rtEnemyChargeMs || 0) - 650);
    inv.stage += 1;
    inv.logText = `${playerReport} Perimeter pushed back (-650ms breach delay • Walls ${bc.wallIntegrity}/${bc.maxWallIntegrity}).`;
    if (typeof checkEndgameConditions === 'function') checkEndgameConditions(s);
    if (typeof renderUI === 'function') renderUI();
  }

  function getStorageHoardingInvasionBonus(s) {
    const bc = ensureBasecampState(s);
    const st = bc.storage || {};
    const day = clamp(s.day || 1, 1, 100);
    const vaultLv = clamp((bc.upgrades && bc.upgrades.storageVault) || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);

    const foodLimit = (day <= 15 ? 4 : day <= 40 ? 7 : day <= 75 ? 10 : 14) + vaultLv;
    const scrapLimit = (day <= 15 ? 4 : day <= 40 ? 7 : day <= 75 ? 11 : 15) + vaultLv;
    const ammoLimit = (day <= 15 ? 12 : day <= 40 ? 20 : day <= 75 ? 30 : 40) + vaultLv * 3;

    const foodExcess = Math.max(0, (st.food || 0) - foodLimit);
    const scrapExcess = Math.max(0, (st.scrap || 0) - scrapLimit);
    const ammoExcess = Math.max(0, (st.ammo || 0) - ammoLimit);

    const eraMult = day <= 15 ? 1.0 : day <= 40 ? 1.3 : day <= 75 ? 1.6 : 1.9;
    const foodBonus = Math.round(foodExcess * 2.2 * eraMult);
    const scrapBonus = Math.round(scrapExcess * 2.0 * eraMult);
    const ammoBonus = Math.round((ammoExcess / 4) * 2.2 * eraMult);

    const totalBonus = clamp(foodBonus + scrapBonus + ammoBonus, 0, 38);
    const preferredType = (scrapBonus + ammoBonus) > foodBonus ? 'RAIDERS' : foodBonus > 0 ? 'HORDE' : null;
    const reasons = [];
    if (foodExcess > 0) reasons.push(`Food +${foodExcess} over safe limit`);
    if (scrapExcess > 0) reasons.push(`Scrap +${scrapExcess} over safe limit`);
    if (ammoExcess > 0) reasons.push(`Ammo +${ammoExcess} over safe limit`);

    return {
      totalBonus,
      preferredType,
      foodExcess,
      scrapExcess,
      ammoExcess,
      reasons
    };
  }

  function processOvernightBasecampAndInvasion(s) {
    if (!s || s.isGameOver) return false;
    const bc = ensureBasecampState(s);

    if ((bc.droneCooldownDays || 0) > 0) {
      bc.droneCooldownDays = Math.max(0, bc.droneCooldownDays - 1);
    }

    const wsLv = clamp(bc.upgrades.workshop || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    if (wsLv >= 1) {
      const waterYield = wsLv >= 9 ? 4 : wsLv >= 6 ? 3 : wsLv >= 3 ? 2 : 1;
      bc.storage.water = (bc.storage.water || 0) + waterYield;
    }
    if (wsLv >= 2) {
      const scrapYield = wsLv >= 8 ? 3 : wsLv >= 5 ? 2 : 1;
      bc.storage.scrap = (bc.storage.scrap || 0) + scrapYield;
    }
    if (wsLv >= 4) {
      const foodYield = wsLv >= 10 ? 2 : 1;
      bc.storage.food = (bc.storage.food || 0) + foodYield;
    }
    if (wsLv >= 7) {
      const defYield = wsLv >= 10 ? 10 : wsLv >= 9 ? 8 : wsLv >= 8 ? 6 : 4;
      s.inv.defense = (s.inv.defense || 0) + defYield;
    }

    const wtLv = clamp(bc.upgrades.watchtower || 0, 0, MAX_BASECAMP_UPGRADE_LEVEL);
    if (wtLv > 0) {
      const reduce = WATCHTOWER_THREAT_REDUCE[wtLv] ?? 2;
      s.threat = clamp((s.threat || 15) - reduce, 5, 100);
    }

    const exp = bc.expansions || {};
    const hydroLv = clamp(exp.exp_hydroponics || 0, 0, 10);
    if (hydroLv > 0) {
      const foodGain = hydroLv >= 10 ? 6 : hydroLv >= 8 ? 5 : hydroLv >= 6 ? 4 : hydroLv >= 4 ? 3 : hydroLv >= 2 ? 2 : 1;
      bc.storage.food = (bc.storage.food || 0) + foodGain;
      if (hydroLv >= 3) {
        bc.storage.water = (bc.storage.water || 0) + (hydroLv >= 9 ? 3 : hydroLv >= 5 ? 2 : 1);
      }
      if (s.stats) {
        s.stats.morale = clamp((s.stats.morale || 50) + (hydroLv >= 10 ? 12 : hydroLv >= 8 ? 10 : hydroLv >= 6 ? 7 : hydroLv >= 2 ? 5 : 3), 0, 100);
        if (hydroLv >= 4) s.stats.health = clamp((s.stats.health || 100) + Math.min(10, hydroLv + 1), 0, 100);
      }
    }

    const munLv = clamp(exp.exp_munitions || 0, 0, 10);
    if (munLv > 0) {
      const ammoTable = [0, 4, 6, 8, 10, 12, 14, 16, 18, 21, 24];
      bc.storage.ammo = (bc.storage.ammo || 0) + (ammoTable[munLv] || 4);
      if (munLv >= 7 && (s.day % (munLv >= 9 ? 2 : 3) === 0) && s.inv) {
        s.inv.grenades = (s.inv.grenades || 0) + 1;
      }
    }

    const infLv = clamp(exp.exp_infirmary || 0, 0, 10);
    if (infLv > 0 && s.stats) {
      const infPurge = infLv >= 10 ? 14 : infLv + 2;
      const hpRegen = infLv >= 10 ? 18 : infLv + 5;
      s.stats.infection = clamp((s.stats.infection || 0) - infPurge, 0, 100);
      s.stats.health = clamp((s.stats.health || 100) + hpRegen, 0, 100);
      if (infLv >= 2 && (infLv >= 8 || s.day % (infLv >= 4 ? 2 : 3) === 0)) {
        bc.storage.meds = (bc.storage.meds || 0) + 1;
      }
      if (infLv >= 7 && (s.day % (infLv >= 9 ? 3 : 4) === 0) && s.inv) {
        s.inv.vaccines = (s.inv.vaccines || 0) + 1;
      }
    }

    const solLv = clamp(exp.exp_solar_grid || 0, 0, 10);
    if (solLv > 0) {
      const threatTable = [0, 2, 4, 5, 7, 9, 11, 13, 15, 16, 18];
      const scrapGain = solLv >= 10 ? 5 : solLv >= 8 ? 4 : solLv >= 6 ? 3 : solLv >= 3 ? 2 : 1;
      const defTable = [0, 0, 4, 6, 8, 10, 12, 15, 18, 20, 22];
      s.threat = clamp((s.threat || 15) - (threatTable[solLv] || 2), 5, 100);
      bc.storage.scrap = (bc.storage.scrap || 0) + scrapGain;
      const defGain = defTable[solLv] || 0;
      if (defGain > 0 && s.inv) s.inv.defense = (s.inv.defense || 0) + defGain;
    }

    if (s.day >= 3 && bc.lastInvasionDay !== s.day && isPlayerAtBasecamp(s)) {
      const hoardInfo = getStorageHoardingInvasionBonus(s);
      const baseChance = Math.round((s.threat || 15) * 0.55) + 10;
      const invasionChance = clamp(baseChance + hoardInfo.totalBonus, 12, 85);
      if (rInt(1, 100) <= invasionChance) {
        if (hoardInfo.totalBonus > 0 && typeof showToast === 'function') {
          showToast(`🚨 STASH HEAT (+${hoardInfo.totalBonus}% Raid Odds): ${hoardInfo.reasons.join(', ')} attracted attackers!`, false);
        }
        triggerBasecampInvasion(s, hoardInfo.preferredType);
        return true;
      }
    }
    return false;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.getActiveUpgradeProgress = getActiveUpgradeProgress;
  root.isUpgradeRecentlyCompleted = isUpgradeRecentlyCompleted;
  root.startAnimatedUpgradeTask = startAnimatedUpgradeTask;
  root.MAX_BASECAMP_UPGRADE_LEVEL = MAX_BASECAMP_UPGRADE_LEVEL;
  root.MAX_MAIN_BASECAMP_LEVEL = MAX_MAIN_BASECAMP_LEVEL;
  root.BASECAMP_EXPANSION_DEFS = BASECAMP_EXPANSION_DEFS;
  root.getMainBasecampUpgradeCost = getMainBasecampUpgradeCost;
  root.upgradeMainBasecamp = upgradeMainBasecamp;
  root.upgradeBasecampExpansion = upgradeBasecampExpansion;
  root.getBasecampExpansionModifiers = getBasecampExpansionModifiers;
  root.getBasecampNightlySummary = getBasecampNightlySummary;
  root.BASECAMP_MATERIAL_DEFS = BASECAMP_MATERIAL_DEFS;
  root.MATERIAL_BY_ID = MATERIAL_BY_ID;
  root.rollBasecampUpgradeMaterial = rollBasecampUpgradeMaterial;
  root.getUpgradeNextCost = getUpgradeNextCost;
  root.formatUpgradeCostString = formatUpgradeCostString;
  root.canAffordUpgradeCost = canAffordUpgradeCost;
  root.DAY_NIGHT_STAGES = DAY_NIGHT_STAGES;
  root.getTimeOfDayInfo = getTimeOfDayInfo;
  root.BASECAMP_UPGRADE_DEFS = BASECAMP_UPGRADE_DEFS;
  root.createInitialBasecampState = createInitialBasecampState;
  root.ensureBasecampState = ensureBasecampState;
  root.isPlayerAtBasecamp = isPlayerAtBasecamp;
  root.getBasecampTravelInfo = getBasecampTravelInfo;
  root.getFieldCampAmbushInfo = getFieldCampAmbushInfo;
  root.pitchFieldCamp = pitchFieldCamp;
  root.getBasecampSecurityRating = getBasecampSecurityRating;
  root.isBasecampDroneProgressionReady = isBasecampDroneProgressionReady;
  root.unlockBasecampReconDrone = unlockBasecampReconDrone;
  root.deployBasecampReconDrone = deployBasecampReconDrone;
  root.upgradeBasecampFacility = upgradeBasecampFacility;
  root.transferBasecampStorage = transferBasecampStorage;
  root.repairBasecampWalls = repairBasecampWalls;
  root.getStorageHoardingInvasionBonus = getStorageHoardingInvasionBonus;
  root.processFieldFoodSpoilage = processFieldFoodSpoilage;
  root.applyUnsecuredStorageBreach = applyUnsecuredStorageBreach;
  root.triggerBasecampInvasion = triggerBasecampInvasion;
  root.tickRealTimeInvasion = tickRealTimeInvasion;
  root.handleInvasionAction = handleInvasionAction;
  root.processOvernightBasecampAndInvasion = processOvernightBasecampAndInvasion;
})();