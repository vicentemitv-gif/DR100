/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — QUEST BOARD & OVERSEER MODULE (v2.6.2)
 * ============================================================================
 */
(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const SECTOR_9_QUEST_TEMPLATES = [
    {
      id: 'qst_drugstore_sweep',
      title: 'Pharmacy & Dispensary Sweep',
      type: 'drugstore',
      target: 2,
      desc: 'Sweep Corner Drug Stores or Harbor Dispensaries 2 times for sterile medical reserves.',
      rewardText: '+2 Meds, +15 Overseer Rep, +10 Morale',
      rewardDelta: { meds: 2, morale: 10 },
      repGain: 15
    },
    {
      id: 'qst_diner_provisions',
      title: 'Sector 9 Diner & Galley Run',
      type: 'diner',
      target: 2,
      desc: 'Sweep 24-Hr Diners, Cafeterias, or Galleys 2 times to recover preserved rations & water.',
      rewardText: '+3 Food, +2 H2O, +15 Overseer Rep',
      rewardDelta: { food: 3, water: 2, morale: 8 },
      repGain: 15
    },
    {
      id: 'qst_scrap_salvage',
      title: 'Industrial Scrap & Relay Salvage',
      type: 'scrap',
      target: 2,
      desc: 'Sweep Foundry Floors, Hardware Stalls, or Maintenance Vaults 2 times for alloy scrap.',
      rewardText: '+4 Scrap, +8 Defense, +18 Overseer Rep',
      rewardDelta: { scrap: 4, defense: 8, morale: 10 },
      repGain: 18
    },
    {
      id: 'qst_armory_ordnance',
      title: 'Checkpoint & Bunker Armory Sweep',
      type: 'armory',
      target: 2,
      desc: 'Sweep Overpass Armories, Tool Cribs, or Naval Bunkers 2 times for ammunition.',
      rewardText: '+10 Ammo, +2 Scrap, +20 Overseer Rep',
      rewardDelta: { ammo: 10, scrap: 2, morale: 12 },
      repGain: 20
    },
    {
      id: 'qst_hostile_cull',
      title: 'Sector 9 Perimeter Pacification',
      type: 'kill',
      target: 3,
      desc: 'Neutralize 3 infected or hostile targets threatening Sector 9.',
      rewardText: '+8 Ammo, +3 Scrap, +20 Overseer Rep',
      rewardDelta: { ammo: 8, scrap: 3, morale: 12 },
      repGain: 20
    },
    {
      id: 'qst_dungeon_breach',
      title: 'Sublevel Bio-Vault Recon',
      type: 'dungeon',
      target: 2,
      desc: 'Clear 2 wings inside any Multi-Floor Sublevel Dungeon Raid.',
      rewardText: '+1 Vaccine, +2 Meds, +25 Overseer Rep',
      rewardDelta: { vaccines: 1, meds: 2, morale: 15 },
      repGain: 25
    },
    {
      id: 'qst_water_cistern',
      title: 'Clean Water Cistern Collection',
      type: 'water',
      target: 2,
      desc: 'Collect Purified Water or sweep Rooftop Cisterns 2 times for hydration reserves.',
      rewardText: '+2 H2O, +2 Food, +12 Overseer Rep',
      rewardDelta: { water: 2, food: 2, morale: 8 },
      repGain: 12
    }
  ];

  function ensureQuestAndOverseerState(s) {
    if (!s) return;
    if (!s.overseer) {
      s.overseer = {
        name: 'Commander Vance',
        rep: 0,
        briefingsCount: 0,
        lastQuote: 'Sector 9 Command online. Accept contracts on the Quest Board to earn supply drops and extraction priority.'
      };
    }
    if (!s.quests) {
      s.quests = {
        available: SECTOR_9_QUEST_TEMPLATES.slice(0, 3).map((q) => ({ ...q })),
        active: [
          { ...SECTOR_9_QUEST_TEMPLATES[0], progress: 0, completed: false, claimed: false }
        ],
        completedIds: []
      };
    }
  }

  function acceptSectorQuest(questId) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    ensureQuestAndOverseerState(s);
    const qState = s.quests;
    if (qState.active.length >= 2) {
      if (typeof showToast === 'function') showToast('Max 2 active contracts! Complete or claim an active contract first.', false);
      return;
    }
    const idx = qState.available.findIndex((q) => q.id === questId);
    if (idx === -1) return;
    const [tpl] = qState.available.splice(idx, 1);
    qState.active.push({ ...tpl, progress: 0, completed: false, claimed: false });
    if (typeof showToast === 'function') showToast(`Contract Accepted: ${tpl.title}`, true);
    if (typeof renderUI === 'function') renderUI();
  }

  function incrementQuestProgress(s, eventType, amount = 1) {
    if (!s) return false;
    ensureQuestAndOverseerState(s);
    let anyCompleted = false;
    (s.quests.active || []).forEach((q) => {
      if (q.completed || q.type !== eventType) return;
      q.progress = Math.min(q.target, (q.progress || 0) + amount);
      if (q.progress >= q.target) {
        q.completed = true;
        anyCompleted = true;
        if (typeof showToast === 'function') showToast(`CONTRACT COMPLETE: ${q.title} — Claim payout in UNIT tab!`, true);
        if (typeof triggerRosterSpeechBubble === 'function') {
          triggerRosterSpeechBubble('QUEST_COMPLETE', s);
        }
      }
    });
    return anyCompleted;
  }

  function claimQuestReward(questId) {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    ensureQuestAndOverseerState(s);
    const idx = s.quests.active.findIndex((q) => q.id === questId && q.completed && !q.claimed);
    if (idx === -1) return;
    const [q] = s.quests.active.splice(idx, 1);
    q.claimed = true;
    s.quests.completedIds.push(q.id);
    s.overseer.rep = (s.overseer.rep || 0) + (q.repGain || 15);
    s.overseer.lastQuote = `"Contract '${q.title}' verified. Your standing with Sector 9 Command is now ${s.overseer.rep} REP."`;
    if (typeof applyDeltaToState === 'function') applyDeltaToState(s, q.rewardDelta || { morale: 10 }, true);
    if (typeof addChronicleEntry === 'function') addChronicleEntry(`Day ${s.day}: Completed Overseer contract "${q.title}" (+${q.repGain} REP).`, s);

    const usedIds = new Set([
      ...s.quests.active.map((x) => x.id),
      ...s.quests.available.map((x) => x.id),
      ...s.quests.completedIds
    ]);
    const nextTpl = SECTOR_9_QUEST_TEMPLATES.find((t) => !usedIds.has(t.id)) || SECTOR_9_QUEST_TEMPLATES[randInt(0, SECTOR_9_QUEST_TEMPLATES.length - 1)];
    if (nextTpl && s.quests.available.length < 3) {
      s.quests.available.push({ ...nextTpl });
    }

    if (typeof showToast === 'function') showToast(`Claimed ${q.title} payout (+${q.repGain} Overseer REP)!`, true);
    if (typeof renderUI === 'function') renderUI();
  }

  function requestOverseerBriefing() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    ensureQuestAndOverseerState(s);
    const zoneMap = typeof window !== 'undefined' ? window.MAP_ZONE_BY_ID : null;
    const zones = (typeof window !== 'undefined' && window.SECTOR_9_MAP_ZONES) || [{ shortName: 'ST. MERCY CLINIC' }];
    const zone = (zoneMap && zoneMap.get(s.currentZone)) || zones[0];
    const sweepList = (zone && Array.isArray(zone.sweepLocations)) ? zone.sweepLocations.map((l) => l.name).join(', ') : 'Drug Store & Diner';
    const dng = typeof getDungeonForZone === 'function' ? getDungeonForZone(s.currentZone) : { name: 'Bio-Sublevel 4' };
    const quotes = [
      `"Operative ${s.survivorName}, recon drones highlight priority targets in ${zone.shortName}: ${sweepList}, plus ${dng.name}."`,
      `"Sweeping sector buildings directly fulfills matching Overseer Quest Board contracts—claim payouts to build REP!"`,
      `"Extraction Window remains locked until Day 100 at Pier 4 Helipad Charlie. Hold the line and keep Sector Threat below 80%."`
    ];
    s.overseer.briefingsCount = (s.overseer.briefingsCount || 0) + 1;
    s.overseer.lastQuote = quotes[s.overseer.briefingsCount % quotes.length];
    s.threat = Math.max(5, Math.min(100, (s.threat || 15) - 3));
    if (typeof showToast === 'function') showToast('Overseer Commander Vance updated tactical intel (-3% Threat).', true);
    if (typeof renderUI === 'function') renderUI();
  }

  function requestOverseerRequisition() {
    const s = typeof window !== 'undefined' ? window.state : null;
    if (!s) return;
    ensureQuestAndOverseerState(s);
    if ((s.overseer.rep || 0) < 15) {
      if (typeof showToast === 'function') showToast('Requires 15 Overseer REP! Complete Quest Board contracts first.', false);
      return;
    }
    s.overseer.rep -= 15;
    s.overseer.lastQuote = '"Requisition approved. Dropping priority rations, medical kit, and ammunition to your coordinates."';
    if (typeof applyDeltaToState === 'function') applyDeltaToState(s, { food: 2, water: 1, meds: 1, ammo: 6, scrap: 2, morale: 10 }, true);
    if (typeof addChronicleEntry === 'function') addChronicleEntry(`Day ${s.day}: Redeemed 15 Overseer REP for a Command Supply Requisition.`, s);
    if (typeof showToast === 'function') showToast('Overseer Requisition delivered (+2 MRE, +1 H2O, +1 Med, +6 Ammo, +2 Scrap)!', true);
    if (typeof renderUI === 'function') renderUI();
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SECTOR_9_QUEST_TEMPLATES = SECTOR_9_QUEST_TEMPLATES;
  root.ensureQuestAndOverseerState = ensureQuestAndOverseerState;
  root.acceptSectorQuest = acceptSectorQuest;
  root.incrementQuestProgress = incrementQuestProgress;
  root.claimQuestReward = claimQuestReward;
  root.requestOverseerBriefing = requestOverseerBriefing;
  root.requestOverseerRequisition = requestOverseerRequisition;
})();