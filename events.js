/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — CORE EVENTS & WEATHER (v2.7.0)
 * Standalone event registry, weather profiles, contextual exploration/hunting
 * scenario triggers, and core Sector 9 encounters.
 * ============================================================================
 */
(function () {
  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ==================== WEATHER & TEMPERATURE PROFILES ==================== */
  const WEATHER_PROFILES = [
    { id: 'freezing', code: 'FRZ', badgeClass: 'temp-freezing', label: 'Freezing Snap', minC: -6, maxC: 2, satDelta: -4, morDelta: -3, speech: 'TEMP_FREEZING', effectText: 'FREEZING SNAP (-4 SAT, -3 MOR OVERNIGHT)' },
    { id: 'chilly', code: 'CHL', badgeClass: 'temp-chilly', label: 'Chilly Fog', minC: 5, maxC: 12, satDelta: -2, morDelta: -1, speech: 'TEMP_CHILLY', effectText: 'CHILLY FOG (-2 SAT, -1 MOR OVERNIGHT)' },
    { id: 'temperate', code: 'CLR', badgeClass: 'temp-temperate', label: 'Temperate Clear', minC: 16, maxC: 24, satDelta: 4, morDelta: 3, speech: 'TEMP_TEMPERATE', effectText: 'TEMPERATE CLEAR (+4 SAT, +3 MOR OVERNIGHT)' },
    { id: 'hot', code: 'HOT', badgeClass: 'temp-hot', label: 'Dry Heat', minC: 28, maxC: 34, hydDelta: -5, satDelta: -2, speech: 'TEMP_HOT', effectText: 'DRY HEAT (-5 HYD, -2 SAT OVERNIGHT)' },
    { id: 'heatwave', code: 'HTW', badgeClass: 'temp-heatwave', label: 'Scorching Heatwave', minC: 36, maxC: 42, hydDelta: -10, satDelta: -5, morDelta: -3, speech: 'TEMP_HEATWAVE', effectText: 'SCORCHING HEATWAVE (-10 HYD, -5 SAT OVERNIGHT)' }
  ];

  function generateWeatherForTemp(forcedTempC = null) {
    let profile;
    let tempC;
    if (typeof forcedTempC === 'number') {
      tempC = forcedTempC;
      if (tempC <= 2) profile = WEATHER_PROFILES[0];
      else if (tempC <= 13) profile = WEATHER_PROFILES[1];
      else if (tempC <= 25) profile = WEATHER_PROFILES[2];
      else if (tempC <= 34) profile = WEATHER_PROFILES[3];
      else profile = WEATHER_PROFILES[4];
    } else {
      profile = WEATHER_PROFILES[rInt(0, WEATHER_PROFILES.length - 1)];
      tempC = rInt(profile.minC, profile.maxC);
    }
    const tempF = Math.round((tempC * 9) / 5 + 32);
    return {
      profileId: profile.id,
      code: profile.code,
      badgeClass: profile.badgeClass,
      label: profile.label,
      tempC,
      tempF,
      satDelta: profile.satDelta || 0,
      hydDelta: profile.hydDelta || 0,
      morDelta: profile.morDelta || 0,
      speech: profile.speech,
      effectText: profile.effectText
    };
  }

  /* ==================== CORE SECTOR 9 SCENARIOS ==================== */
  const BASE_SCENARIOS = [
    {
      id: 'core_day1_arrival',
      category: 'SECTOR 9 INSERTION',
      activityTags: ['EXPLORE', 'ESSENTIALS', 'QUEST'],
      title: 'Perimeter Breach at Dawn',
      desc: 'Siren echoes fade across the quarantined avenues of Sector 9. You check your pack, test the bolt on your weapon, and scan the fog-draped intersection ahead.',
      choices: [
        {
          text: 'Sweep the nearby storefront quietly for rations and salvage (D20 vs DC 10)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function'
              ? performStealthDiceCheck(s, 10)
              : { success: true, roll: 14, bonus: 0, total: 14, dc: 10 };
            if (check.success) {
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'Moving through broken display glass without a sound, you recover preserved rations, clean water, and alloy scrap.',
                delta: { food: +2, water: +1, scrap: +2, morale: +8 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'A tin shelf clatters in the back room—you grab a single ration pack and slip out before lurkers converge.',
              delta: { food: +1, stamina: -6, threat: +4 }
            };
          }
        },
        {
          text: 'Fortify your immediate safe-room perimeter with salvaged timber (-1 Scrap → +12 Defense)',
          tag: 'FORTIFY',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'You wedge steel struts and heavy planking across the ground-floor shutters, hardening your shelter against night probes.',
            delta: { scrap: -1, defense: +12, morale: +6 }
          })
        },
        {
          text: 'Scout the rooftops to map patrol routes and lower local threat',
          tag: 'RECON',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'From a water-tower catwalk you chart safe alleys and spot an unguarded rainwater catch.',
            delta: { water: +1, threat: -6, morale: +6 }
          })
        }
      ]
    },
    {
      id: 'core_pharmacy_vault',
      category: 'SCAVENGE // MEDICAL',
      activityTags: ['EXPLORE', 'ESSENTIALS'],
      title: 'Shattered Corner Apothecary',
      desc: 'Behind a bent security grille, overturned shelves hold scattered blister packs, antiseptic bottles, and a locked narcotics drawer.',
      choices: [
        {
          text: 'Pick the cabinet lock quietly and extract sterile medical supplies (D20 vs DC 11)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function'
              ? performStealthDiceCheck(s, 11)
              : { success: true, roll: 15, bonus: 0, total: 15, dc: 11 };
            if (check.success) {
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'The tumbler clicks open cleanly! You pack sterile trauma dressings, antibiotics, and clean water.',
                delta: { meds: +2, water: +1, infection: -8, morale: +10 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'Glass crunches beneath your boot, drawing an infected orderly from the back office—you grab one medkit and bolt.',
              delta: { meds: +1, stamina: -8, threat: +5 }
            };
          }
        },
        {
          text: '[Use 1 Scrap] Pry the steel dispensary box open cleanly',
          tag: 'SALVAGE',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'Leveraging your pry-bar, you pop the steel drawer and secure trauma kits and bottled water.',
            delta: { scrap: -1, meds: +2, water: +1, morale: +8 }
          })
        }
      ]
    },
    {
      id: 'core_convoy_ambush',
      category: 'MILITARY WRECK',
      activityTags: ['HUNT', 'EXPLORE', 'QUEST'],
      title: 'Overturned Relief Convoy',
      desc: 'An olive-drab 5-ton supply truck lies jackknifed across the avenue, its rear canvas torn open beside crates of MREs and ammo cans.',
      choices: [
        {
          text: 'Clear the guarding walkers in tactical combat and claim the convoy haul',
          tag: 'COMBAT',
          resolve: (s) => {
            const foe = {
              id: 'core_convoy_guard',
              name: 'Fallen Convoy Escort Squad',
              category: 'SPECIAL INFECTED',
              tier: 'ARMORED',
              hp: 54,
              maxHp: 54,
              dmg: 14,
              infRisk: 14,
              speedDC: 11,
              loot: { food: 3, ammo: 8, scrap: 3, morale: 14 }
            };
            if (typeof startTacticalCombat === 'function') {
              startTacticalCombat(s, foe, 'Armored infected soldiers lurch out from behind the overturned truck!');
              return null;
            }
            return { status: 'SUCCESS', narrative: 'You clear the convoy perimeter and recover supplies.', delta: foe.loot };
          }
        },
        {
          text: 'Slip under the trailer chassis and drag out a ration & ammo crate unseen (D20 vs DC 11)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function'
              ? performStealthDiceCheck(s, 11)
              : { success: true, roll: 14, bonus: 0, total: 14, dc: 11 };
            if (check.success) {
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'Crawling beneath the axle, you hook a sealed MRE case and brass ammo tin without alerting the shamblers.',
                delta: { food: +2, ammo: +6, morale: +8 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'Your pack snags on a leaf-spring! You yank free with a single ration pouch as groans echo behind you.',
              delta: { food: +1, stamina: -8, threat: +5 }
            };
          }
        }
      ]
    },
    {
      id: 'core_arms_broker',
      category: 'ENCOUNTER // BARTER',
      activityTags: ['EXPLORE', 'QUEST'],
      title: 'Silas "The Broker" — Black-Market Armory',
      desc: 'A lantern flickers inside a reinforced shipping container. Silas taps a brass shell against a steel counter: "Got loose rounds, scrap, or need a hardware upgrade?"',
      choices: [
        {
          text: 'Open Silas’s Black-Market Armory & Ammo Conversion Bench',
          tag: 'BARTER',
          resolve: (s) => {
            if (typeof openArmsBroker === 'function') {
              openArmsBroker(s);
              return null;
            }
            return { status: 'SUCCESS', narrative: 'Silas shares local patrol intel.', delta: { threat: -4 } };
          }
        },
        {
          text: 'Trade 1 Scrap on the spot for 6 fresh rounds & local patrol intel',
          tag: 'QUICK TRADE',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'Silas pockets your scrap, slides a fresh box of cartridges across the counter, and marks patrol blind-spots on your map.',
            delta: { scrap: -1, ammo: +6, threat: -4, morale: +6 }
          })
        }
      ]
    },
    {
      id: 'core_rooftop_rain_catcher',
      category: 'SURVIVAL // HYDRATION',
      activityTags: ['ESSENTIALS', 'EXPLORE'],
      title: 'Distilled Rain-Barrel Array',
      desc: 'Corrugated aluminum sheets funnel condensation into blue food-grade drums behind a rusted HVAC unit.',
      choices: [
        {
          text: 'Filter and bottle clean drinking water (+2 H2O, +6 Morale)',
          tag: 'WATER',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'Using charcoal cloth filters, you fill two canteens with crystal-clear drinking water.',
            delta: { water: +2, morale: +6 }
          })
        },
        {
          text: 'Reinforce the catchment frame with 1 Scrap for extra runoff (+3 H2O, +4 Defense)',
          tag: 'ENGINEER',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'You brace the aluminum gutters and collect three full bottles of clean water.',
            delta: { scrap: -1, water: +3, defense: +4, morale: +8 }
          })
        }
      ]
    },
    {
      id: 'core_emergency_radio_beacon',
      category: 'RECON // SIGNAL',
      activityTags: ['QUEST', 'HUNT', 'EXPLORE'],
      title: 'Automated Sector 9 Relay Beacon',
      desc: 'A solar-charged civil defense transponder blinks amber on a collapsed overpass pillar, broadcasting encrypted supply coordinates.',
      choices: [
        {
          text: 'Decode the patrol frequency to lower local ambush threat (-8% Threat, +8 Morale)',
          tag: 'RECON',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'Syncing your handheld transceiver to the relay, you map nearby walker clusters and clear a safe corridor.',
            delta: { threat: -8, morale: +8 }
          })
        },
        {
          text: 'Strip the auxiliary lithium battery pack (+3 Scrap, +4% Threat)',
          tag: 'SALVAGE',
          resolve: () => ({
            status: 'PARTIAL',
            narrative: 'You unbolt the heavy lithium cells and copper leads, silencing the beacon.',
            delta: { scrap: +3, threat: +4 }
          })
        }
      ]
    }
  ];

  const RANDOM_EVENTS = [...BASE_SCENARIOS];

  function registerExpansionEvents(events) {
    if (!Array.isArray(events)) return;
    const existing = new Set(RANDOM_EVENTS.map((e) => e.id));
    events.forEach((ev) => {
      if (ev && ev.id && !existing.has(ev.id)) {
        RANDOM_EVENTS.push(ev);
        existing.add(ev.id);
      }
    });
  }

  function matchesActivityContext(ev, contextMode) {
    if (!contextMode || contextMode === 'ANY') return true;
    const cat = (ev.category || '').toUpperCase();
    const tags = Array.isArray(ev.activityTags) ? ev.activityTags : [];
    if (tags.includes(contextMode)) return true;

    if (contextMode === 'HUNT') {
      return cat.includes('COMBAT') || cat.includes('THREAT') || cat.includes('HOSTILE') || cat.includes('CRUCIBLE') || cat.includes('MILITARY') || cat.includes('RECON');
    }
    if (contextMode === 'ESSENTIALS') {
      return cat.includes('SCAVENGE') || cat.includes('MEDICAL') || cat.includes('HYDRATION') || cat.includes('RESPITE') || cat.includes('AID') || cat.includes('INDUSTRIAL');
    }
    if (contextMode === 'QUEST') {
      return cat.includes('PERSONAL QUEST') || cat.includes('RECURRING') || cat.includes('MORAL') || cat.includes('RECON') || cat.includes('SIGNAL') || cat.includes('HIGH VALUE');
    }
    if (contextMode === 'EXPLORE') {
      return !cat.includes('NIGHTMARE') && !cat.includes('FLASHBACK');
    }
    return true;
  }

  function pickNextEncounter(s, contextMode = 'ANY') {
    const baseEligible = RANDOM_EVENTS.filter((ev) => {
      if (ev.id === 'core_day1_arrival' && s && s.day > 1) return false;
      if (typeof ev.condition === 'function' && !ev.condition(s)) return false;
      if (ev.involvedNpcId && typeof computeRecurringEncounterChance === 'function') {
        const baseChance = ev.encounterWeightChance || 65;
        const chance = computeRecurringEncounterChance(s, ev.involvedNpcId, baseChance);
        if (rInt(1, 100) > chance) return false;
      }
      return true;
    });

    const contextFiltered = baseEligible.filter((ev) => matchesActivityContext(ev, contextMode));
    const pool = contextFiltered.length > 0
      ? contextFiltered
      : (baseEligible.length > 0 ? baseEligible : BASE_SCENARIOS.slice(1));

    let chosen = pool[rInt(0, pool.length - 1)];
    if (typeof attachRecurringCharacterToEvent === 'function') {
      chosen = attachRecurringCharacterToEvent(s, chosen);
    }
    return chosen;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.WEATHER_PROFILES = WEATHER_PROFILES;
  root.generateWeatherForTemp = generateWeatherForTemp;
  root.BASE_SCENARIOS = BASE_SCENARIOS;
  root.RANDOM_EVENTS = RANDOM_EVENTS;
  root.registerExpansionEvents = registerExpansionEvents;
  root.pickNextEncounter = pickNextEncounter;
})();