/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — ZERO-DATABASE VANGUARD LADDER
 *   - 100% Client-Side, Zero-Server Competitive Ranking System
 *   - Deterministic Expedition Score (ES) & 7 Competitive Rank Tiers
 *   - Tamper-Evident FNV-1a Checksum "Vanguard Passport Codes" & #rival= URLs
 *   - Synchronized UTC Weekly Seed Directive (YYYY-Www)
 *   - Personal Hall of Fame + Canonical Sector 9 Ghost Operatives
 * ============================================================================
 */
(function () {
  const LADDER_STORAGE_KEY = 'dr_vanguard_ladder_v1';
  const CODE_SALT = 'DR9_SECTOR9_VANGUARD_2026';

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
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

  /* ==================== 7 COMPETITIVE VANGUARD TIERS ==================== */
  const VANGUARD_TIERS = [
    { tier: 'VII', title: 'SECTOR 9 IMMORTAL', minScore: 11500, percentile: 'TOP 1% ELITE', colorClass: 'text-[#fbbf24] border-[#f59e0b]', icon: '👑' },
    { tier: 'VI', title: 'EXTRACTION VANGUARD', minScore: 9500, percentile: 'TOP 5% VANGUARD', colorClass: 'text-[#4ade80] border-[#22c55e]', icon: '🦅' },
    { tier: 'V', title: 'APEX HUNTER', minScore: 7500, percentile: 'TOP 15% VETERAN', colorClass: 'text-[#fb923c] border-[#f97316]', icon: '☠️' },
    { tier: 'IV', title: 'BASTION COMMANDER', minScore: 5500, percentile: 'TOP 30% COMMANDER', colorClass: 'text-[#38bdf8] border-[#0ea5e9]', icon: '🛡️' },
    { tier: 'III', title: 'SECTOR PATHFINDER', minScore: 3500, percentile: 'TOP 50% PATHFINDER', colorClass: 'text-[#a5b4fc] border-[#818cf8]', icon: '🧭' },
    { tier: 'II', title: 'PERIMETER RUNNER', minScore: 1500, percentile: 'TOP 75% RUNNER', colorClass: 'text-[#e4e7ec] border-[#6b7280]', icon: '🏃' },
    { tier: 'I', title: 'QUARANTINE RECRUIT', minScore: 0, percentile: 'ACTIVE RECRUIT', colorClass: 'text-[#9ca3af] border-[#383d47]', icon: '🎖️' }
  ];

  function resolveVanguardTier(score) {
    const s = Math.max(0, Number(score) || 0);
    for (let i = 0; i < VANGUARD_TIERS.length; i++) {
      if (s >= VANGUARD_TIERS[i].minScore) return VANGUARD_TIERS[i];
    }
    return VANGUARD_TIERS[VANGUARD_TIERS.length - 1];
  }

  /* ==================== CANONICAL SECTOR 9 GHOST OPERATIVES ==================== */
  const GHOST_OPERATIVES = [
    { id: 'ghost_1', isGhost: true, callsign: 'Cmdr. Vance', archCode: 'VET', archName: 'Veteran Marksman', day: 100, extracted: true, bosses: 5, hqLevel: 9, score: 11650 },
    { id: 'ghost_2', isGhost: true, callsign: 'Dr. Elena Thorne', archCode: 'MED', archName: 'Field Medic', day: 100, extracted: true, bosses: 4, hqLevel: 8, score: 10240 },
    { id: 'ghost_3', isGhost: true, callsign: 'Vex Kowalski', archCode: 'ENG', archName: 'Combat Engineer', day: 100, extracted: true, bosses: 3, hqLevel: 8, score: 9120 },
    { id: 'ghost_4', isGhost: true, callsign: 'Mara Chen', archCode: 'SCV', archName: 'Urban Scavenger', day: 88, extracted: false, bosses: 3, hqLevel: 6, score: 7450 },
    { id: 'ghost_5', isGhost: true, callsign: 'Sgt. Marcus Hale', archCode: 'VET', archName: 'Veteran Marksman', day: 72, extracted: false, bosses: 2, hqLevel: 5, score: 5890 },
    { id: 'ghost_6', isGhost: true, callsign: 'Rook-09', archCode: 'SCV', archName: 'Urban Scavenger', day: 54, extracted: false, bosses: 2, hqLevel: 4, score: 4320 },
    { id: 'ghost_7', isGhost: true, callsign: 'Nurse Holloway', archCode: 'MED', archName: 'Field Medic', day: 36, extracted: false, bosses: 1, hqLevel: 3, score: 2840 },
    { id: 'ghost_8', isGhost: true, callsign: 'Recruit Miller', archCode: 'ENG', archName: 'Combat Engineer', day: 18, extracted: false, bosses: 0, hqLevel: 1, score: 1350 }
  ];

  /* ==================== DETERMINISTIC EXPEDITION SCORE CALCULATOR ==================== */
  function calculateExpeditionScore(s, isVictory = false) {
    if (!s) {
      return { total: 0, breakdown: { survival: 0, extraction: 0, bosses: 0, basecraft: 0, mastery: 0, discipline: 0 } };
    }
    const day = clamp(s.day || 1, 1, 100);
    const survival = day * 50;
    const extraction = isVictory ? 2500 : 0;
    const bossesCount = Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds.length : 0;
    const bosses = bossesCount * 400;

    const bc = s.basecamp || {};
    const hqLevel = clamp(bc.basecampLevel || 1, 1, 10);
    const invasionsSurvived = bc.invasionsSurvived || 0;
    const worldIntel = typeof getMapWorldState === 'function' ? getMapWorldState(s) : null;
    const securedSectors = worldIntel ? (worldIntel.securedCount || 1) : 1;
    const basecraft = (hqLevel * 120) + (securedSectors * 100) + (invasionsSurvived * 150);

    const rep = (s.overseer && s.overseer.rep) || 0;
    const alliesCount = typeof getActiveAllies === 'function' ? getActiveAllies(s).length : 0;
    const perksCount = Array.isArray(s.perks) ? s.perks.length : 0;
    const mastery = (rep * 5) + (alliesCount * 250) + (perksCount * 150);

    let discipline = 0;
    if ((s.stats && s.stats.infection) === 0 && !(s.flags && s.flags.bitten)) discipline += 300;
    if ((s.stats && (s.stats.trauma || 0)) < 25) discipline += 200;

    const total = survival + extraction + bosses + basecraft + mastery + discipline;
    return {
      total,
      breakdown: { survival, extraction, bosses, basecraft, mastery, discipline }
    };
  }

  /* ==================== FNV-1A TAMPER-EVIDENT VANGUARD PASSPORT CODE ==================== */
  function computeFnv1aHex(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return ((hash >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  }

  function archIdToCode(archId) {
    const map = { medic: 'MED', scavenger: 'SCV', veteran: 'VET', engineer: 'ENG' };
    return map[archId] || 'MED';
  }

  function archCodeToName(code) {
    const map = { MED: 'Field Medic', SCV: 'Urban Scavenger', VET: 'Veteran Marksman', ENG: 'Combat Engineer' };
    return map[code] || 'Field Medic';
  }

  function sanitizeCallsignForCode(rawName) {
    const cleaned = String(rawName || 'MERCER')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
    return cleaned || 'MERCER';
  }

  function generateVanguardPassportCode(s, isVictory = false, weekTag = null) {
    if (!s) return '';
    const scoreObj = calculateExpeditionScore(s, isVictory);
    const callsign = sanitizeCallsignForCode(s.survivorName);
    const archCode = archIdToCode(s.archetype);
    const day = clamp(s.day || 1, 1, 100);
    const extFlag = isVictory ? 'X1' : 'X0';
    const bosses = clamp(Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds.length : 0, 0, 5);
    const hq = clamp((s.basecamp && s.basecamp.basecampLevel) || 1, 1, 10);
    const score = clamp(scoreObj.total, 0, 14500);
    const wk = weekTag || (s.weeklySeedId ? s.weeklySeedId.replace('-', '') : 'STD');

    const payload = `DR9-${callsign}-${archCode}-D${day}-${extFlag}-B${bosses}-HQ${hq}-${wk}-${score}`;
    const checksum = computeFnv1aHex(`${payload}:${CODE_SALT}`);
    return `${payload}-${checksum}`;
  }

  function buildRivalChallengeUrl(passportCode) {
    const baseUrl = (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null')
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://deadreckoning100.gamer.gd/';
    return `${baseUrl}#rival=${encodeURIComponent(passportCode)}`;
  }

  function parseAndVerifyPassportCode(rawCode) {
    const trimmed = String(rawCode || '').trim().toUpperCase();
    const parts = trimmed.split('-');
    if (parts.length !== 10 || parts[0] !== 'DR9') {
      return { valid: false, error: 'Invalid passport format. Expected DR9-CALLSIGN-ARCH-D100-...' };
    }

    const [, callsign, archCode, dayStr, extStr, bossStr, hqStr, wkStr, scoreStr, sigHex] = parts;
    const payload = parts.slice(0, 9).join('-');
    const expectedSig = computeFnv1aHex(`${payload}:${CODE_SALT}`);
    if (sigHex !== expectedSig) {
      return { valid: false, error: 'Tampered or corrupted passport code (Checksum mismatch).' };
    }

    const day = Number(dayStr.replace(/^D/, ''));
    const extracted = extStr === 'X1';
    const bosses = Number(bossStr.replace(/^B/, ''));
    const hqLevel = Number(hqStr.replace(/^HQ/, ''));
    const score = Number(scoreStr);

    if (
      !callsign ||
      !['MED', 'SCV', 'VET', 'ENG'].includes(archCode) ||
      !Number.isFinite(day) || day < 1 || day > 100 ||
      !['X0', 'X1'].includes(extStr) ||
      !Number.isFinite(bosses) || bosses < 0 || bosses > 5 ||
      !Number.isFinite(hqLevel) || hqLevel < 1 || hqLevel > 10 ||
      !Number.isFinite(score) || score < 0 || score > 14500
    ) {
      return { valid: false, error: 'Stat bounds verification failed.' };
    }

    return {
      valid: true,
      entry: {
        id: `rival_${trimmed}`,
        isRival: true,
        passportCode: trimmed,
        callsign,
        archCode,
        archName: archCodeToName(archCode),
        day,
        extracted,
        bosses,
        hqLevel,
        weekTag: wkStr,
        score,
        importedAt: Date.now()
      }
    };
  }

  /* ==================== SYNCHRONIZED WEEKLY DIRECTIVE (UTC ISO WEEK) ==================== */
  const WEEKLY_DIRECTIVES = [
    {
      id: 'wk_subzero_siege',
      title: 'OPERATION PERMAFROST',
      startZone: 'iron_fab_bay',
      startTempC: -4,
      modifierText: 'Sub-Zero Insertion (-4°C) • Industrial Foundry Foothold',
      bonusDelta: { steelPlates: 2, scrap: 2 }
    },
    {
      id: 'wk_quarantine_surge',
      title: 'OPERATION BIO-CONTAINMENT',
      startZone: 'st_mercy_clinic',
      startTempC: 19,
      modifierText: 'Quarantine Outbreak (+10% Initial Threat) • Extra Antiviral Vial',
      bonusDelta: { threat: 10, vaccines: 1 }
    },
    {
      id: 'wk_harbor_blackout',
      title: 'OPERATION IRON HARBOR',
      startZone: 'pier4_checkpoint',
      startTempC: 11,
      modifierText: 'Pier 4 Naval Lockdown • Extra Ammunition & Steel Plates',
      bonusDelta: { ammo: 8, steelPlates: 1 }
    },
    {
      id: 'wk_heatwave_relay',
      title: 'OPERATION SOLAR MIRAGE',
      startZone: 'rooftop_skyline',
      startTempC: 37,
      modifierText: 'Scorching Heatwave (37°C) • High-Altitude Recon Start',
      bonusDelta: { water: 2, opticRelays: 1 }
    }
  ];

  function getCurrentIsoWeekInfo(dateObj = new Date()) {
    const d = new Date(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    const weekId = `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    const compactTag = `${d.getUTCFullYear()}W${String(weekNo).padStart(2, '0')}`;
    const hashNum = parseInt(computeFnv1aHex(weekId), 16) || 0;
    const directive = WEEKLY_DIRECTIVES[hashNum % WEEKLY_DIRECTIVES.length];
    return {
      weekId,
      compactTag,
      directive
    };
  }

  /* ==================== LOCAL HALL OF FAME & RIVAL STORAGE ==================== */
  function loadLadderStore() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LADDER_STORAGE_KEY) : null;
      if (!raw) return { personalRuns: [], rivals: [], masteryWins: {} };
      const parsed = JSON.parse(raw);
      return {
        personalRuns: Array.isArray(parsed.personalRuns) ? parsed.personalRuns : [],
        rivals: Array.isArray(parsed.rivals) ? parsed.rivals : [],
        masteryWins: (parsed.masteryWins && typeof parsed.masteryWins === 'object') ? parsed.masteryWins : {}
      };
    } catch (_) {
      return { personalRuns: [], rivals: [], masteryWins: {} };
    }
  }

  function saveLadderStore(store) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LADDER_STORAGE_KEY, JSON.stringify(store));
      }
    } catch (_) {}
  }

  function recordCompletedRunToLadder(s, isVictory = false) {
    if (!s) return null;
    const store = loadLadderStore();
    const scoreObj = calculateExpeditionScore(s, isVictory);
    const passportCode = generateVanguardPassportCode(s, isVictory);
    const challengeUrl = buildRivalChallengeUrl(passportCode);
    const entry = {
      id: `self_${Date.now()}`,
      isSelf: true,
      passportCode,
      callsign: (s.survivorName || 'Mercer').trim() || 'Mercer',
      archCode: archIdToCode(s.archetype),
      archName: s.archetypeName || 'Field Medic',
      day: clamp(s.day || 1, 1, 100),
      extracted: Boolean(isVictory),
      bosses: Array.isArray(s.defeatedBossIds) ? s.defeatedBossIds.length : 0,
      hqLevel: (s.basecamp && s.basecamp.basecampLevel) || 1,
      weekTag: s.weeklySeedId ? s.weeklySeedId.replace('-', '') : 'STD',
      score: scoreObj.total,
      recordedAt: Date.now()
    };

    store.personalRuns.unshift(entry);
    store.personalRuns.sort((a, b) => (b.score || 0) - (a.score || 0));
    if (store.personalRuns.length > 15) store.personalRuns.length = 15;

    if (isVictory && s.archetype) {
      store.masteryWins[s.archetype] = (store.masteryWins[s.archetype] || 0) + 1;
    }

    saveLadderStore(store);
    return { entry, scoreObj, passportCode, challengeUrl };
  }

  function importRivalPassportCode(rawInput) {
    let cleanedInput = String(rawInput || '').trim();
    const urlMatch = cleanedInput.match(/rival=([A-Za-z0-9-]+)/i);
    if (urlMatch && urlMatch[1]) {
      cleanedInput = urlMatch[1];
    }
    const res = parseAndVerifyPassportCode(cleanedInput);
    if (!res.valid) return res;
    const store = loadLadderStore();
    const existsIdx = store.rivals.findIndex((r) => r.passportCode === res.entry.passportCode);
    if (existsIdx !== -1) {
      store.rivals[existsIdx] = res.entry;
    } else {
      store.rivals.unshift(res.entry);
    }
    if (store.rivals.length > 30) store.rivals.length = 30;
    saveLadderStore(store);
    return res;
  }

  function buildCombinedLeaderboard(filterMode = 'OVERALL') {
    const store = loadLadderStore();
    const weekly = getCurrentIsoWeekInfo();
    const activeState = typeof window !== 'undefined' ? window.state : null;

    let liveEntry = null;
    if (activeState && !activeState.isGameOver) {
      const liveScore = calculateExpeditionScore(activeState, false).total;
      liveEntry = {
        id: 'live_current_run',
        isSelf: true,
        isLive: true,
        callsign: `${activeState.survivorName} (ACTIVE)`,
        archCode: archIdToCode(activeState.archetype),
        archName: activeState.archetypeName,
        day: activeState.day || 1,
        extracted: false,
        bosses: Array.isArray(activeState.defeatedBossIds) ? activeState.defeatedBossIds.length : 0,
        hqLevel: (activeState.basecamp && activeState.basecamp.basecampLevel) || 1,
        weekTag: activeState.weeklySeedId ? activeState.weeklySeedId.replace('-', '') : 'STD',
        score: liveScore
      };
    }

    let pool = [
      ...GHOST_OPERATIVES,
      ...store.personalRuns,
      ...store.rivals,
      ...(liveEntry ? [liveEntry] : [])
    ];

    if (filterMode === 'WEEKLY') {
      pool = pool.filter((r) => !r.isGhost && r.weekTag === weekly.compactTag);
    } else if (filterMode === 'RIVALS') {
      pool = pool.filter((r) => r.isRival || r.isSelf);
    }

    pool.sort((a, b) => (b.score || 0) - (a.score || 0));
    return pool;
  }

  /* ==================== MODAL UI & URL #rival= AUTO-IMPORT ==================== */
  let activeLadderTab = 'OVERALL';

  function renderVanguardLadderModal() {
    if (typeof document === 'undefined') return;
    const weekly = getCurrentIsoWeekInfo();
    const store = loadLadderStore();
    const rows = buildCombinedLeaderboard(activeLadderTab);

    const wkBanner = document.getElementById('ladder-weekly-banner');
    if (wkBanner) {
      wkBanner.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-pixel text-[11px] font-bold text-[#fbbf24]">📅 WEEKLY DIRECTIVE [${weekly.weekId}]: ${escapeHtml(weekly.directive.title)}</div>
            <div class="font-mono text-[10px] text-[#cbd2d9] mt-0.5">${escapeHtml(weekly.directive.modifierText)}</div>
          </div>
          <button type="button" id="btn-launch-weekly-seed" class="pixel-btn-primary min-h-[36px] px-3 py-1 font-pixel text-[10px] font-bold uppercase shrink-0">
            ▶ DEPLOY WEEKLY SEED
          </button>
        </div>
      `;
      const launchBtn = document.getElementById('btn-launch-weekly-seed');
      if (launchBtn) {
        launchBtn.onclick = () => {
          closeVanguardLadderModal();
          startWeeklyDirectiveRun();
        };
      }
    }

    ['OVERALL', 'WEEKLY', 'RIVALS'].forEach((t) => {
      const btn = document.getElementById(`ladder-tab-${t.toLowerCase()}`);
      if (btn) {
        btn.className = `min-h-[36px] px-3 py-1 font-pixel text-[10px] uppercase ${activeLadderTab === t ? 'pixel-btn-primary' : 'pixel-btn'}`;
      }
    });

    const masteryEl = document.getElementById('ladder-mastery-strip');
    if (masteryEl) {
      const classes = [
        { id: 'medic', label: 'MEDIC' },
        { id: 'scavenger', label: 'SCAVENGER' },
        { id: 'veteran', label: 'MARKSMAN' },
        { id: 'engineer', label: 'ENGINEER' }
      ];
      const wonCount = classes.filter((c) => (store.masteryWins[c.id] || 0) > 0).length;
      masteryEl.innerHTML = `
        <span class="font-pixel text-[10px] text-[#9ca3af]">EXTRACTION MASTERY (${wonCount}/4):</span>
        <div class="flex flex-wrap gap-1.5">
          ${classes.map((c) => {
            const wins = store.masteryWins[c.id] || 0;
            return `<span class="mil-badge-tag ${wins > 0 ? 'text-[#4ade80] border-[#828f78]' : 'text-[#6b7280]'}">${wins > 0 ? '★' : '☆'} ${c.label} (${wins})</span>`;
          }).join('')}
        </div>
      `;
    }

    const listEl = document.getElementById('ladder-leaderboard-rows');
    if (listEl) {
      if (rows.length === 0) {
        listEl.innerHTML = `<div class="p-4 text-center font-mono text-xs text-[#9ca3af]">No runs logged for this filter yet. Deploy on the ${weekly.weekId} Weekly Directive or import a friend's Vanguard Passport Code below!</div>`;
      } else {
        listEl.innerHTML = rows.map((r, idx) => {
          const rankNum = idx + 1;
          const tier = resolveVanguardTier(r.score);
          const tagHtml = r.isLive
            ? '<span class="px-1.5 py-0.5 bg-[#13251b] border border-[#22c55e] font-mono text-[9px] text-[#4ade80]">LIVE RUN</span>'
            : r.isSelf
              ? '<span class="px-1.5 py-0.5 bg-[#102332] border border-[#0ea5e9] font-mono text-[9px] text-[#38bdf8]">YOUR RECORD</span>'
              : r.isRival
                ? '<span class="px-1.5 py-0.5 bg-[#291f0e] border border-[#f59e0b] font-mono text-[9px] text-[#fbbf24]">RIVAL</span>'
                : '<span class="px-1.5 py-0.5 bg-[#181a1f] border border-[#383d47] font-mono text-[9px] text-[#9ca3af]">SECTOR BENCHMARK</span>';

          return `
            <div class="bg-[#121316] border ${r.isSelf ? 'border-[#828f78]' : 'border-[#2e323b]'} p-2.5 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-7 text-center font-pixel text-xs font-bold ${rankNum <= 3 ? 'text-[#fbbf24]' : 'text-[#cbd2d9]'} shrink-0">#${rankNum}</span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-pixel text-xs font-bold text-white truncate">${escapeHtml(r.callsign)}</span>
                    ${tagHtml}
                  </div>
                  <div class="font-mono text-[10px] text-[#9ca3af] mt-0.5">
                    ${escapeHtml(r.archName)} • Day ${r.day}/100 ${r.extracted ? '• 🚁 EXTRACTED' : ''} • ${r.bosses}/5 Bosses • HQ Lv.${r.hqLevel}
                  </div>
                </div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-xs sm:text-sm font-bold text-white">${(r.score || 0).toLocaleString()} RR</div>
                <div class="font-pixel text-[9px] ${tier.colorClass.split(' ')[0]}">${tier.icon} ${tier.title}</div>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  }

  function openVanguardLadderModal(initialTab = 'OVERALL') {
    activeLadderTab = initialTab;
    renderVanguardLadderModal();
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-vanguard-ladder');
      if (modal) modal.classList.remove('hidden');
    }
  }

  function closeVanguardLadderModal() {
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('modal-vanguard-ladder');
      if (modal) modal.classList.add('hidden');
    }
  }

  function startWeeklyDirectiveRun() {
    const weekly = getCurrentIsoWeekInfo();
    const dir = weekly.directive;
    const nameInp = typeof document !== 'undefined' ? document.getElementById('input-survivor-name') : null;
    const callsign = (nameInp && nameInp.value) || 'Mercer';

    if (typeof startNewRun === 'function') {
      const s = startNewRun('veteran', callsign, dir.startZone);
      if (s) {
        s.weeklySeedId = weekly.weekId;
        s.weather = typeof generateWeatherForTemp === 'function' ? generateWeatherForTemp(dir.startTempC) : s.weather;
        if (dir.bonusDelta && typeof applyDeltaToState === 'function') {
          applyDeltaToState(s, dir.bonusDelta, true);
        }
        if (typeof addChronicleEntry === 'function') {
          addChronicleEntry(`Day 1: Deployed on Weekly Directive [${weekly.weekId}] — ${dir.title} (${dir.modifierText}).`, s);
        }
        if (typeof showToast === 'function') {
          showToast(`📅 WEEKLY SEED [${weekly.weekId}] STARTED: ${dir.title}!`, true);
        }
        if (typeof renderUI === 'function') renderUI();
      }
    }
  }

  function checkUrlHashForRivalCode() {
    if (typeof window === 'undefined' || !window.location || !window.location.hash) return;
    const hash = window.location.hash;
    const match = hash.match(/rival=([A-Za-z0-9-]+)/);
    if (match && match[1]) {
      const res = importRivalPassportCode(match[1]);
      if (res.valid) {
        if (typeof showToast === 'function') {
          showToast(`🏆 Imported Rival Challenge: ${res.entry.callsign} (${res.entry.score.toLocaleString()} RR)!`, true);
        }
        openVanguardLadderModal('RIVALS');
      }
    }
  }

  function initVanguardLadderBindings() {
    if (typeof document === 'undefined') return;
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el && !el.__drLadderBound) {
        el.__drLadderBound = true;
        el.addEventListener('click', fn);
      }
    };

    bind('btn-open-ladder', () => openVanguardLadderModal('OVERALL'));
    bind('btn-close-ladder', closeVanguardLadderModal);
    bind('ladder-tab-overall', () => { activeLadderTab = 'OVERALL'; renderVanguardLadderModal(); });
    bind('ladder-tab-weekly', () => { activeLadderTab = 'WEEKLY'; renderVanguardLadderModal(); });
    bind('ladder-tab-rivals', () => { activeLadderTab = 'RIVALS'; renderVanguardLadderModal(); });

    bind('btn-import-rival-code', () => {
      const inp = document.getElementById('input-rival-passport-code');
      const feedbackEl = document.getElementById('rival-import-feedback');
      if (!inp) return;
      const res = importRivalPassportCode(inp.value);
      if (!res.valid) {
        if (feedbackEl) {
          feedbackEl.textContent = `⚠️ ${res.error}`;
          feedbackEl.className = 'font-mono text-[10px] text-[#f87171] mt-1';
        }
        return;
      }
      inp.value = '';
      if (feedbackEl) {
        feedbackEl.textContent = `✔ Verified & Added ${res.entry.callsign} (${res.entry.score.toLocaleString()} RR) to your Vanguard Ladder!`;
        feedbackEl.className = 'font-mono text-[10px] text-[#4ade80] mt-1';
      }
      renderVanguardLadderModal();
    });

    bind('btn-copy-passport-code', () => {
      const codeEl = document.getElementById('end-passport-code');
      if (!codeEl) return;
      const code = codeEl.textContent.trim();
      const challengeUrl = buildRivalChallengeUrl(code);
      const payload = `${code}\nChallenge Link: ${challengeUrl}`;
      const ta = document.createElement('textarea');
      ta.value = payload;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (typeof showToast === 'function') {
        showToast('🔗 Vanguard Passport Code & #rival= Challenge Link copied!', true);
      }
    });

    checkUrlHashForRivalCode();
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.VANGUARD_TIERS = VANGUARD_TIERS;
  root.resolveVanguardTier = resolveVanguardTier;
  root.calculateExpeditionScore = calculateExpeditionScore;
  root.generateVanguardPassportCode = generateVanguardPassportCode;
  root.buildRivalChallengeUrl = buildRivalChallengeUrl;
  root.parseAndVerifyPassportCode = parseAndVerifyPassportCode;
  root.getCurrentIsoWeekInfo = getCurrentIsoWeekInfo;
  root.recordCompletedRunToLadder = recordCompletedRunToLadder;
  root.importRivalPassportCode = importRivalPassportCode;
  root.openVanguardLadderModal = openVanguardLadderModal;
  root.closeVanguardLadderModal = closeVanguardLadderModal;
  root.startWeeklyDirectiveRun = startWeeklyDirectiveRun;
  root.initVanguardLadderBindings = initVanguardLadderBindings;
})();