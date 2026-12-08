/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — UI RENDERER MODULE (v4.5.0)
 *   - Telemetry, Vitals, ECG Monitor & Emergency Vitals Bar
 *   - Time-of-Day & Basecamp Facility Custom Micro-Icons (./images/icons/)
 *   - /images/icons/hud/ HUD Icon Asset Path Helper & Fallback Bindings
 *   - Weather Atmospheric Scene Overlays (Rain, Frost, Heatwave, Spore)
 *   - Tactical Weapon & Armor Class Vector Silhouettes & Uploaded Icons
 *   - Recovered Intel & 4-Digit PIN Quick-Notebook Strip on Sector 9 Map
 *   - Morning Night-Watch Overnight Summary Report Banner
 *   - Mobile Combat Viewport Ergonomics (Auto-hides quick supplies & docks)
 *   - Animated Progress Bars (Upgrades, Gear Repairs, Field Maintenance,
 *     Consumables, Magazine/Clip Reloading & Footsteps Zone Transit)
 *   - iOS & Android Mobile Touch Ergonomics & Haptic Feedback
 *   - Center Workspace Tabs (OPS, MAP, GEAR, BASE, RADIO, UNIT)
 *   - Draggable Desktop Supply & Loot Log Window
 * ============================================================================
 */
(function () {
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

  const HUD_ICON_ROOT = '/images/icons/hud/';
  const failedHudIconFiles = new Set();

  function markHudIconFailed(imgEl, filename) {
    if (filename) failedHudIconFiles.add(String(filename));
    if (imgEl) {
      imgEl.style.display = 'none';
      if (imgEl.nextElementSibling) imgEl.nextElementSibling.style.display = 'inline-block';
    }
  }

  function renderHudIconHtml(filename, fallbackEmoji = '', sizeClass = 'w-3.5 h-3.5', altText = '') {
    const cleanFile = String(filename || '').replace(/^\/+/, '');
    const safeAlt = escapeHtml(altText || cleanFile.replace(/\.[^.]+$/, ''));
    const safeFallback = fallbackEmoji ? escapeHtml(fallbackEmoji) : '';

    if (!cleanFile || failedHudIconFiles.has(cleanFile)) {
      return `<span class="inline-flex items-center justify-center shrink-0 align-middle leading-none">${safeFallback}</span>`;
    }

    const src = `${HUD_ICON_ROOT}${cleanFile}`;
    return `
      <span class="inline-flex items-center justify-center shrink-0 align-middle">
        <img src="${escapeHtml(src)}" alt="${safeAlt}" data-hud-file="${escapeHtml(cleanFile)}"
          onload="if(this.nextElementSibling)this.nextElementSibling.style.display='none';"
          onerror="window.__drMarkHudIconFailed && window.__drMarkHudIconFailed(this, this.getAttribute('data-hud-file'));"
          class="${sizeClass} object-contain inline-block" />
        <span class="inline-block leading-none" style="display:none;">${safeFallback}</span>
      </span>
    `;
  }

  function applyHudIconAssets() {
    if (typeof document === 'undefined') return;
    const emblemImg = document.getElementById('header-emblem-img');
    if (emblemImg && !emblemImg.__drHudIconBound) {
      emblemImg.__drHudIconBound = true;
      emblemImg.addEventListener('error', () => {
        if (!emblemImg.getAttribute('data-hud-tried')) {
          emblemImg.setAttribute('data-hud-tried', '1');
          emblemImg.src = `${HUD_ICON_ROOT}hud_emblem_s9.png`;
        }
      });
    }
  }

  function getActiveState() {
    return typeof window !== 'undefined' ? window.state : null;
  }

  function triggerMobileHaptic(ms = 12) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch (_) {}
  }

  let activeCenterView = 'ops';
  let activeMobileTab = 'ops';
  let selectedMapZoneId = 'st_mercy_clinic';
  let activeMapLayerFilter = 'ALL';
  let floatingLootOpen = false;
  let floatingLootPos = { left: null, top: null };
  let ecgPhaseOffset = 0;
  let debouncedSaveTimer = null;

  function scheduleDebouncedSave() {
    if (typeof autoSaveCurrentRun !== 'function') return;
    if (debouncedSaveTimer) clearTimeout(debouncedSaveTimer);
    debouncedSaveTimer = setTimeout(() => {
      debouncedSaveTimer = null;
      autoSaveCurrentRun(true);
    }, 350);
  }

  function renderUpgradeProgressBarHtml(taskKey, idleHtml) {
    if (typeof getActiveUpgradeProgress !== 'function') return idleHtml;
    const prog = getActiveUpgradeProgress(taskKey);
    if (!prog) return idleHtml;
    return `
      <div class="upgrade-progress-track" data-upg-progress-track="${escapeHtml(taskKey)}">
        <div class="upgrade-progress-fill" data-upg-progress-fill="${escapeHtml(taskKey)}" style="width: ${prog.pct}%;"></div>
        <span class="upgrade-progress-label" data-upg-progress-label="${escapeHtml(taskKey)}">${escapeHtml(prog.label)} ${prog.pct}%</span>
      </div>
    `;
  }

  function renderMobileCombatBottomDock(state) {
    if (typeof document === 'undefined') return;
    const dockEl = document.getElementById('mobile-combat-bottom-dock');
    const navDockEl = document.getElementById('mobile-quick-dock');
    if (!dockEl) return;

    const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
    const isCombatPhase = Boolean(
      state &&
      !state.isGameOver &&
      (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE')
    );

    if (isDesktop || !isCombatPhase) {
      dockEl.classList.add('hidden');
      dockEl.innerHTML = '';
      if (navDockEl && state && !state.isGameOver) {
        navDockEl.classList.remove('hidden');
      }
      return;
    }

    if (navDockEl) {
      navDockEl.classList.add('hidden');
    }
    dockEl.classList.remove('hidden');

    if (state.phase === 'COMBAT' && state.combatState) {
      const cmb = state.combatState;
      const foe = cmb.enemy || {};
      const curStance = cmb.stance || 'SNAP';
      const telegraph = cmb.enemyIntent || {};
      const counterAct = (cmb.stunnedRounds || 0) > 0 ? '' : (telegraph.counterAction || '');
      const lockedBoss = Boolean(foe.isBoss || foe.isMiniBoss);
      const grndCount = (state.inv && state.inv.grenades) || 0;
      const ammoSum = typeof getActiveWeaponAmmoSummary === 'function'
        ? getActiveWeaponAmmoSummary(state)
        : { hudBadge: `${(state.inv && state.inv.ammo) || 0}` };

      const stances = [
        { id: 'SNAP', label: '⚡ SNAP', sub: '0 SAT' },
        { id: 'FOCUS', label: '🎯 AIM', sub: '+16% • -4 SAT' },
        { id: 'GUARD', label: '🛡️ GUARD', sub: '-50% • -3 SAT' }
      ];

      const stanceHtml = stances.map((st) => {
        const activeCls = curStance === st.id ? 'combat-stance-active' : '';
        return `<button type="button" data-mob-cmb-act="stance:${st.id}" class="pixel-btn ${activeCls} min-h-[38px] px-1.5 py-1 text-center flex flex-col justify-center">
          <span class="font-pixel text-[9px] font-bold leading-none">${st.label}</span>
          <span class="font-mono text-[8px] text-[#cbd2d9] leading-none mt-0.5">${st.sub}</span>
        </button>`;
      }).join('');

      const extraBtns = [];
      if (grndCount > 0) {
        extraBtns.push(`<button type="button" data-mob-cmb-act="grenade" class="pixel-btn-primary ${counterAct === 'grenade' ? 'combat-counter-highlight' : ''} min-h-[42px] px-2 py-1 text-left">
          <div class="font-pixel text-[10px] font-bold text-white leading-tight">💣 GRENADE (${grndCount})</div>
          <div class="font-mono text-[8px] text-[#e4e7ec] leading-tight">AoE Blast • Wipes Waves</div>
        </button>`);
      }
      extraBtns.push(`<button type="button" data-mob-cmb-act="reload" class="pixel-btn min-h-[42px] px-2 py-1 text-left">
        <div class="font-pixel text-[10px] font-bold text-white leading-tight">🔄 RELOAD / SWAP</div>
        <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">Fullest Mag or Reserve</div>
      </button>`);

      dockEl.innerHTML = `
        <div class="flex items-center justify-between gap-1 px-0.5 font-mono text-[9px] text-[#cbd2d9]">
          <span class="truncate">⚔️ ${escapeHtml(foe.name || 'HOSTILE')} (${foe.hp ?? 0}/${foe.maxHp ?? 0} HP)</span>
          <span class="text-[#fbbf24] font-bold shrink-0">${escapeHtml(telegraph.icon || '⚠️')} ${escapeHtml(telegraph.label || 'STRIKE')}</span>
        </div>
        <div class="grid grid-cols-3 gap-1">${stanceHtml}</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-mob-cmb-act="fire" class="pixel-btn ${counterAct === 'fire' ? 'combat-counter-highlight' : ''} min-h-[44px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🔫 FIRE WEAPON</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight truncate">${escapeHtml(ammoSum.hudBadge)}</div>
          </button>
          <button type="button" data-mob-cmb-act="melee" class="pixel-btn ${counterAct === 'melee' ? 'combat-counter-highlight' : ''} min-h-[44px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">⚔️ MELEE STRIKE</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight truncate">-4 SAT • Breaks Guard</div>
          </button>
          <button type="button" data-mob-cmb-act="decoy" class="pixel-btn ${counterAct === 'decoy' ? 'combat-counter-highlight' : ''} min-h-[44px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">💥 SCRAP DECOY</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight truncate">-1 Scrp → Stun</div>
          </button>
          <button type="button" ${lockedBoss ? 'disabled' : ''} data-mob-cmb-act="evade" class="pixel-btn min-h-[44px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🏃 ${lockedBoss ? 'BOSS LOCKED' : 'FLEE (D20)'}</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight truncate">${lockedBoss ? 'Cannot Escape' : `-6 SAT • DC ${foe.speedDC || 11}`}</div>
          </button>
          ${extraBtns.join('')}
        </div>
      `;
    } else if (state.phase === 'DROP_DEFENSE' && state.dropDefenseState) {
      const grndCount = (state.inv && state.inv.grenades) || 0;
      dockEl.innerHTML = `
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-mob-drop-act="volley" class="pixel-btn-primary min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🔫 VOLLEY PERIMETER</div>
            <div class="font-mono text-[8px] text-[#e4e7ec] leading-tight">-2 Ammo → Suppress Wave</div>
          </button>
          <button type="button" data-mob-drop-act="flare_trap" class="pixel-btn min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🧨 FLARE TRAP</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">-1 Scrap → AoE Scorch</div>
          </button>
          <button type="button" data-mob-drop-act="overwatch_d20" class="pixel-btn min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🎯 OVERWATCH (D20)</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">-5 SAT • Intercept</div>
          </button>
          <button type="button" data-mob-drop-act="grab_bail" class="pixel-btn min-h-[46px] px-2 py-1 text-left border-[#ef4444]/60">
            <div class="font-pixel text-[10px] font-bold text-[#fca5a5] leading-tight">🏃 BAIL &amp; SALVAGE</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">Abort • Small Haul</div>
          </button>
          ${grndCount > 0 ? `<button type="button" data-mob-drop-act="grenade" class="col-span-2 pixel-btn-primary min-h-[42px] px-2 py-1 text-left"><div class="font-pixel text-[10px] font-bold text-white">💣 HURL GRENADE (${grndCount})</div></button>` : ''}
        </div>
      `;
    } else if (state.phase === 'INVASION' && state.invasionState) {
      const inv = state.invasionState;
      const grndCount = (state.inv && state.inv.grenades) || 0;
      const flankLabel = inv.type === 'HORDE' ? '🎯 ROOF FLANK (D20)' : '🎯 COUNTER-FLANK (D20)';
      dockEl.innerHTML = `
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-mob-inv-act="volley" class="pixel-btn-primary min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">🔫 HOLD FIRING SLITS</div>
            <div class="font-mono text-[8px] text-[#e4e7ec] leading-tight">-2 Ammo → Suppression</div>
          </button>
          <button type="button" data-mob-inv-act="trap" class="pixel-btn min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">💥 SCRAP GATE TRAP</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">-1 Scrap → Blast DMG</div>
          </button>
          <button type="button" data-mob-inv-act="flank_or_parley" class="pixel-btn min-h-[46px] px-2 py-1 text-left">
            <div class="font-pixel text-[10px] font-bold text-white leading-tight">${flankLabel}</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">-6 SAT • Tower Boosted</div>
          </button>
          <button type="button" data-mob-inv-act="fallback" class="pixel-btn min-h-[46px] px-2 py-1 text-left border-[#ef4444]/60">
            <div class="font-pixel text-[10px] font-bold text-[#fca5a5] leading-tight">🚪 FALLBACK SAFE-ROOM</div>
            <div class="font-mono text-[8px] text-[#9ca3af] leading-tight">Saves HP • Outer Exposed</div>
          </button>
          ${grndCount > 0 ? `<button type="button" data-mob-inv-act="grenade" class="col-span-2 pixel-btn-primary min-h-[42px] px-2 py-1 text-left"><div class="font-pixel text-[10px] font-bold text-white">💣 HURL GRENADE (${grndCount})</div></button>` : ''}
        </div>
      `;
    }

    if (!dockEl.__drMobCombatBound) {
      dockEl.__drMobCombatBound = true;
      dockEl.addEventListener('click', (e) => {
        const cmbBtn = e.target && e.target.closest('[data-mob-cmb-act]');
        if (cmbBtn) {
          const act = cmbBtn.getAttribute('data-mob-cmb-act') || '';
          if (act.startsWith('stance:')) {
            if (typeof setCombatStance === 'function') setCombatStance(act.split(':')[1]);
          } else if (typeof handleCombatAction === 'function') {
            handleCombatAction(act);
          }
          return;
        }
        const dropBtn = e.target && e.target.closest('[data-mob-drop-act]');
        if (dropBtn && typeof handleSupplyDropDefenseAction === 'function') {
          handleSupplyDropDefenseAction(dropBtn.getAttribute('data-mob-drop-act'));
          return;
        }
        const invBtn = e.target && e.target.closest('[data-mob-inv-act]');
        if (invBtn && typeof handleInvasionAction === 'function') {
          handleInvasionAction(invBtn.getAttribute('data-mob-inv-act'));
        }
      });
    }
  }

  /* ==================== BIOMETRIC ECG MONITOR (P-QRS-T CARDIAC COMPLEX) ==================== */
  let ecgLastTickMs = 0;
  let ecgSweepX = 0;

  function samplePqrWave(phaseNorm) {
    const gaussian = (x, mu, sigma, amp) => {
      const z = (x - mu) / sigma;
      return amp * Math.exp(-0.5 * z * z);
    };

    return (
      gaussian(phaseNorm, 0.14, 0.028, -0.18) +
      gaussian(phaseNorm, 0.245, 0.012, 0.16) +
      gaussian(phaseNorm, 0.285, 0.014, -1.0) +
      gaussian(phaseNorm, 0.325, 0.015, 0.34) +
      gaussian(phaseNorm, 0.53, 0.052, -0.28)
    );
  }

  function renderEcgFrame() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    const canvas = document.getElementById('hud-ecg-canvas');
    const bpmEl = document.getElementById('hud-ecg-bpm');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const dtSec = ecgLastTickMs ? Math.min(0.12, Math.max(0.016, (now - ecgLastTickMs) / 1000)) : 0.09;
    ecgLastTickMs = now;

    const hp = clamp(state.stats.health ?? 100, 0, 100);
    const inf = clamp(state.stats.infection ?? 0, 0, 100);
    const isCrit = hp <= 25 || inf >= 75;
    const isWarn = !isCrit && (hp <= 55 || inf >= 40);
    const bpm = clamp(Math.round(72 + (100 - hp) * 0.68 + inf * 0.25), 52, 185);
    const strokeColor = isCrit ? '#f87171' : isWarn ? '#fbbf24' : '#4ade80';

    if (bpmEl) {
      bpmEl.textContent = `${bpm} BPM`;
      bpmEl.style.color = strokeColor;
    }

    const w = canvas.width;
    const h = canvas.height;
    const midY = h * 0.56;
    const ampPx = Math.max(5, h * 0.42);

    const beatsPerSec = bpm / 60;
    const sweepSpeedPxPerSec = isCrit ? 116 : isWarn ? 98 : 84;
    ecgSweepX = (ecgSweepX + dtSec * sweepSpeedPxPerSec) % w;
    ecgPhaseOffset = (ecgPhaseOffset + dtSec * beatsPerSec) % 1;

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    const stepPx = 1;
    const pxPerBeat = Math.max(26, sweepSpeedPxPerSec / beatsPerSec);
    const gapPx = 10;

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();

    let started = false;
    for (let x = 0; x <= w; x += stepPx) {
      const distAhead = (x - ecgSweepX + w) % w;
      if (distAhead > 0 && distAhead < gapPx) {
        if (started) {
          ctx.stroke();
          ctx.beginPath();
          started = false;
        }
        continue;
      }

      const beatPhase = (((x - ecgSweepX) / pxPerBeat) + ecgPhaseOffset) % 1;
      const normPhase = beatPhase < 0 ? beatPhase + 1 : beatPhase;
      const y = clamp(midY + samplePqrWave(normPhase) * ampPx, 1, h - 1);

      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    const curY = clamp(midY + samplePqrWave(ecgPhaseOffset) * ampPx, 1, h - 1);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ecgSweepX, curY, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ==================== TELEMETRY, VITALS & EMERGENCY BAR ==================== */
  function renderTelemetryAndVitals() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    const maxAp = (typeof window !== 'undefined' && window.MAX_DAILY_AP) || 5;
    const timeStage = typeof getCurrentTimeStage === 'function'
      ? getCurrentTimeStage(state)
      : { icon: '🌅', iconUrl: './images/icons/tod_dawn.png', label: 'DAWN', clock: '06:00', isNight: false };

    document.getElementById('badge-day').textContent = `DAY ${state.day}/100`;
    const apBadge = document.getElementById('badge-daily-ap');
    if (apBadge) {
      apBadge.textContent = `AP ${state.dailyActionsRemaining ?? maxAp}/${maxAp}`;
      apBadge.style.color = (state.dailyActionsRemaining ?? maxAp) === 0 ? '#fca5a5' : '#ffffff';
    }
    const todBadge = document.getElementById('badge-time-of-day');
    if (todBadge) {
      const todFile = timeStage.id
        ? `tod_${String(timeStage.id).toLowerCase()}.png`
        : (timeStage.isNight ? 'tod_night.png' : 'tod_dawn.png');
      const todIconHtml = renderHudIconHtml(todFile, timeStage.icon || (timeStage.isNight ? '🌙' : '🌅'), 'w-3.5 h-3.5', timeStage.label || 'TOD');
      todBadge.innerHTML = `${todIconHtml}<span>${escapeHtml(timeStage.label)} ${escapeHtml(timeStage.clock)}</span>`;
      todBadge.style.color = timeStage.isNight ? '#fbbf24' : '#e4e7ec';
    }
    document.getElementById('badge-survivor').textContent = `${state.survivorName} • ${state.archetypeName}`;
    document.getElementById('day-progress-fill').style.width = `${clamp(state.day, 1, 100)}%`;

    const eraBadge = document.getElementById('badge-difficulty-phase');
    if (eraBadge) {
      const eraLabel = state.day >= 76 ? 'ERA IV' : state.day >= 41 ? 'ERA III' : state.day >= 16 ? 'ERA II' : 'ERA I';
      eraBadge.textContent = eraLabel;
    }

    const w = state.weather || { code: 'CLR', badgeClass: 'temp-temperate', label: 'Temperate Clear', tempC: 21, tempF: 70, effectText: 'TEMPERATE CLEAR (+4 SAT, +3 MOR OVERNIGHT)' };
    const tempBadge = document.getElementById('badge-temperature');
    if (tempBadge) {
      tempBadge.textContent = `${w.code || 'CLR'} ${w.tempC}°C`;
      tempBadge.className = `px-1.5 py-0.5 border text-[10px] font-bold shrink-0 ${w.badgeClass || 'temp-temperate'}`;
    }

    const tempTitleEl = document.getElementById('temp-condition-title');
    const tempValEl = document.getElementById('val-temperature');
    const tempEffEl = document.getElementById('temp-effect-label');
    if (tempTitleEl) tempTitleEl.textContent = `[${w.code || 'CLR'}] ${String(w.label || 'AMBIENT').toUpperCase()}`;
    if (tempValEl) {
      const fVal = typeof w.tempF === 'number' ? w.tempF : Math.round((w.tempC * 9) / 5 + 32);
      tempValEl.textContent = `${w.tempC}°C (${fVal}°F)`;
      tempValEl.style.color = w.tempC <= 4 ? '#7dd3fc' : w.tempC >= 30 ? '#fca5a5' : '#ffffff';
    }
    if (tempEffEl) tempEffEl.textContent = w.effectText || '';

    const portraitImg = document.getElementById('sticky-portrait-img');
    const portraitFrame = document.getElementById('sticky-portrait-frame');
    const archetypes = (typeof window !== 'undefined' && window.ARCHETYPES) || {};
    const archObj = archetypes[state.archetype] || archetypes.medic;
    if (portraitImg && archObj) {
      const primarySrc = archObj.thumbUrl || `./images/thumb/${state.archetype}-thumb.png`;
      if (portraitImg.getAttribute('data-loaded-src') !== primarySrc) {
        portraitImg.setAttribute('data-loaded-src', primarySrc);
        portraitImg.onerror = () => {
          if (archObj.fallbackThumbUrl && portraitImg.src !== archObj.fallbackThumbUrl) {
            portraitImg.src = archObj.fallbackThumbUrl;
          }
        };
        portraitImg.src = primarySrc;
      }
    }
    if (portraitFrame) {
      const isCritPortrait = state.stats.health <= 25 || state.stats.infection >= 75 || Boolean(state.flags && state.flags.bitten);
      const isInjuredPortrait = !isCritPortrait && (state.stats.health <= 55 || Boolean(state.flags && state.flags.bleeding));
      portraitFrame.style.borderColor = isCritPortrait ? '#ef4444' : isInjuredPortrait ? '#f59e0b' : '#828f78';
    }

    const injuryBadge = document.getElementById('roster-injury-badge');
    if (injuryBadge) {
      const isBitten = Boolean(state.flags && state.flags.bitten);
      const isBleeding = Boolean(state.flags && state.flags.bleeding);
      injuryBadge.classList.toggle('hidden', !isBitten && !isBleeding);
      if (isBitten) {
        injuryBadge.textContent = 'BITE';
        injuryBadge.title = 'Infected Bite (2X Infection Rate) — Tap to Inject Antiviral Vaccine';
      } else if (isBleeding) {
        injuryBadge.textContent = 'BLD';
        injuryBadge.title = 'Active Bleeding — Tap to Dress Wound (-1 Scrap)';
      }
    }

    const threat = clamp(state.threat ?? 15, 0, 100);
    const threatLabel = document.getElementById('threat-gauge-label');
    const threatBar = document.getElementById('bar-threat');
    if (threatLabel) {
      const threatIconHtml = renderHudIconHtml('hud_threat.png', '', 'w-3 h-3', 'Threat');
      threatLabel.innerHTML = `${threatIconHtml}<span>THREAT ${threat}%</span>`;
      threatLabel.style.color = threat >= 70 ? '#f87171' : threat >= 40 ? '#fbbf24' : '#4ade80';
    }
    if (threatBar) {
      threatBar.style.width = `${threat}%`;
      threatBar.className = `stat-bar-fill h-full ${threat >= 70 ? 'bg-[#ef4444]' : threat >= 40 ? 'bg-[#f59e0b]' : 'bg-[#22c55e]'}`;
    }

    const upkeepBadge = document.getElementById('overnight-forecast-badge');
    if (upkeepBadge) {
      const fHeld = state.inv.food || 0;
      const wHeld = state.inv.water || 0;
      upkeepBadge.textContent = `UPKP ${fHeld > 0 ? '-1F' : '0F!'} / ${wHeld > 0 ? '-1W' : '0W!'}`;
      upkeepBadge.style.color = (fHeld === 0 || wHeld === 0) ? '#fca5a5' : '#9ca3af';
    }

    const hp = clamp(state.stats.health ?? 100, 0, 100);
    const sat = clamp(state.stats.stamina ?? 85, 0, 100);
    const hun = clamp(state.stats.hunger ?? 85, 0, 100);
    const hyd = clamp(state.stats.hydration ?? 85, 0, 100);
    const mor = clamp(state.stats.morale ?? 85, 0, 100);
    const inf = clamp(state.stats.infection ?? 0, 0, 100);
    const mrl = clamp(state.stats.morality ?? 0, -100, 100);
    const trm = clamp(state.stats.trauma ?? 0, 0, 100);
    const prs = clamp(state.stats.pressure ?? 0, 0, 100);
    const ftg = clamp(state.stats.fatigue ?? 0, 0, 100);

    const setVitalText = (id, text, colorHex, dangerBorderHex = null) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.style.color = colorHex;
      const card = el.closest('.pixel-subpanel');
      if (card) {
        card.style.borderColor = dangerBorderHex || '#2e323b';
      }
    };

    const hpColor = hp <= 25 ? '#f87171' : hp <= 55 ? '#fbbf24' : '#4ade80';
    setVitalText('val-health', `${hp}`, hpColor, hp <= 25 ? 'rgba(239,68,68,0.85)' : hp <= 55 ? 'rgba(245,158,11,0.65)' : null);

    const satColor = sat <= 25 ? '#f87171' : sat <= 55 ? '#fbbf24' : '#7dd3fc';
    setVitalText('val-stamina', `${sat}`, satColor, sat <= 25 ? 'rgba(239,68,68,0.85)' : sat <= 55 ? 'rgba(245,158,11,0.65)' : null);

    const hunColor = hun < 30 ? '#f87171' : hun < 65 ? '#fbbf24' : '#fdba74';
    setVitalText('val-hunger', `${hun}%`, hunColor, hun < 30 ? 'rgba(239,68,68,0.85)' : hun < 65 ? 'rgba(245,158,11,0.65)' : null);

    const hydColor = hyd < 30 ? '#f87171' : hyd < 65 ? '#fbbf24' : '#67e8f9';
    setVitalText('val-hydration', `${hyd}%`, hydColor, hyd < 30 ? 'rgba(239,68,68,0.85)' : hyd < 65 ? 'rgba(245,158,11,0.65)' : null);

    const morColor = mor <= 25 ? '#f87171' : mor <= 55 ? '#fbbf24' : '#fde047';
    setVitalText('val-morale', `${mor}`, morColor, mor <= 25 ? 'rgba(239,68,68,0.85)' : mor <= 55 ? 'rgba(245,158,11,0.65)' : null);

    const infColor = inf >= 65 ? '#f87171' : inf >= 25 ? '#fbbf24' : '#4ade80';
    setVitalText('val-infection', `${inf}%`, infColor, inf >= 65 ? 'rgba(239,68,68,0.85)' : inf >= 25 ? 'rgba(245,158,11,0.65)' : null);

    const illnessBanner = document.getElementById('illness-status-banner');
    const illnessTitle = document.getElementById('illness-status-title');
    const illnessStageEl = document.getElementById('illness-status-stage');
    const illnessDescEl = document.getElementById('illness-status-desc');
    if (illnessBanner && typeof getPathogenIllnessState === 'function') {
      const ill = getPathogenIllnessState(state);
      if (ill.stage > 0) {
        illnessBanner.classList.remove('hidden');
        const illIconHtml = renderHudIconHtml(`illness_stage_${ill.stage}.png`, ill.icon, 'w-3.5 h-3.5', ill.label);
        if (illnessTitle) illnessTitle.innerHTML = `${illIconHtml}<span>${escapeHtml(ill.label)}</span>`;
        if (illnessStageEl) illnessStageEl.textContent = `STAGE ${ill.stage}`;
        if (illnessDescEl) illnessDescEl.textContent = ill.summary;
      } else {
        illnessBanner.classList.add('hidden');
      }
    }

    const hunEffEl = document.getElementById('hunger-effect-label');
    if (hunEffEl) {
      hunEffEl.textContent = hun >= 70
        ? 'WELL-FED (+4 MELEE, +5% ACC)'
        : hun >= 30
          ? 'STEADY RATIONS (0% PENALTY)'
          : 'STARVING (-4 MELEE, -8% ACC)';
      hunEffEl.style.color = hun < 30 ? '#fca5a5' : hun >= 70 ? '#4ade80' : '#9ca3af';
    }

    const hydEffEl = document.getElementById('hydration-effect-label');
    if (hydEffEl) {
      hydEffEl.textContent = hyd >= 70
        ? 'WELL-HYDRATED (+8% ACC, +2 MELEE)'
        : hyd >= 30
          ? 'ADEQUATE FLUIDS (0% PENALTY)'
          : 'DEHYDRATED (-10% ACC, -2 EVADE)';
      hydEffEl.style.color = hyd < 30 ? '#fca5a5' : hyd >= 70 ? '#38bdf8' : '#9ca3af';
    }

    setVitalText(
      'val-morality',
      mrl > 0 ? `+${mrl}` : `${mrl}`,
      mrl >= 25 ? '#4ade80' : mrl <= -25 ? '#f87171' : '#c4b5fd',
      mrl <= -40 ? 'rgba(239,68,68,0.75)' : null
    );
    const alignEl = document.getElementById('morality-alignment-label');
    if (alignEl) {
      alignEl.textContent = mrl >= 25 ? 'TRUSTED PROTECTOR' : mrl <= -25 ? 'RUTHLESS WARLORD' : 'NEUTRAL SURVIVOR';
    }
    setVitalText(
      'val-trauma',
      `${trm}%`,
      trm >= 65 ? '#f87171' : trm >= 35 ? '#fbbf24' : '#f9a8d4',
      trm >= 65 ? 'rgba(239,68,68,0.85)' : trm >= 35 ? 'rgba(245,158,11,0.65)' : null
    );

    const prsEffEl = document.getElementById('pressure-effect-label');
    setVitalText(
      'val-pressure',
      `${prs}%`,
      prs >= 80 ? '#f87171' : prs >= 55 ? '#fbbf24' : prs >= 30 ? '#facc15' : '#4ade80',
      prs >= 80 ? 'rgba(239,68,68,0.85)' : prs >= 55 ? 'rgba(245,158,11,0.65)' : null
    );
    if (prsEffEl) {
      if (prs >= 80) {
        prsEffEl.textContent = 'PANIC OVERLOAD (-18% ACC, -2 D20)';
        prsEffEl.style.color = '#f87171';
      } else if (prs >= 55) {
        prsEffEl.textContent = 'HIGH STRAIN (-11% ACC, -1 D20)';
        prsEffEl.style.color = '#fbbf24';
      } else if (prs >= 30) {
        prsEffEl.textContent = 'TENSE NERVES (-5% ACC)';
        prsEffEl.style.color = '#facc15';
      } else {
        prsEffEl.textContent = 'STEADY NERVES (0% PENALTY)';
        prsEffEl.style.color = '#4ade80';
      }
    }

    const ftgEffEl = document.getElementById('fatigue-effect-label');
    setVitalText(
      'val-fatigue',
      `${ftg}%`,
      ftg >= 80 ? '#f87171' : ftg >= 55 ? '#fbbf24' : ftg >= 30 ? '#cbd5e1' : '#4ade80',
      ftg >= 80 ? 'rgba(239,68,68,0.85)' : ftg >= 55 ? 'rgba(245,158,11,0.65)' : null
    );
    if (ftgEffEl) {
      if (ftg >= 80) {
        ftgEffEl.textContent = 'EXHAUSTED (-16% ACC, -4 MELEE)';
        ftgEffEl.style.color = '#f87171';
      } else if (ftg >= 55) {
        ftgEffEl.textContent = 'WEARY LIMBS (-10% ACC, -2 MELEE)';
        ftgEffEl.style.color = '#fbbf24';
      } else if (ftg >= 30) {
        ftgEffEl.textContent = 'LIGHT FATIGUE (-4% ACC, -1 EVADE)';
        ftgEffEl.style.color = '#cbd5e1';
      } else {
        ftgEffEl.textContent = 'WELL-RESTED (0% PENALTY)';
        ftgEffEl.style.color = '#4ade80';
      }
    }

    const netModEl = document.getElementById('net-vital-modifiers-text');
    if (netModEl && typeof getEffectiveModifiers === 'function') {
      const eff = getEffectiveModifiers(state);
      const accStr = `${eff.accuracy >= 0 ? '+' : ''}${eff.accuracy || 0}% ACC`;
      const melStr = `${eff.meleeDmg >= 0 ? '+' : ''}${eff.meleeDmg || 0} MELEE`;
      const d20Str = `${eff.stealth >= 0 ? '+' : ''}${eff.stealth || 0} D20`;
      netModEl.textContent = `${accStr} • ${melStr} • ${d20Str}`;
      netModEl.style.color = ((eff.accuracy || 0) < 0 || (eff.meleeDmg || 0) < 0) ? '#fbbf24' : '#4ade80';
    }

    const ammoSummary = typeof getActiveWeaponAmmoSummary === 'function'
      ? getActiveWeaponAmmoSummary(state)
      : { hudBadge: `${state.inv.ammo || 0}` };
    const grndCount = state.inv.grenades || 0;

    document.getElementById('inv-food').textContent = `${state.inv.food}`;
    document.getElementById('inv-water').textContent = `${state.inv.water}`;
    document.getElementById('inv-meds').textContent = `${state.inv.meds}/${state.inv.medsCap}`;
    document.getElementById('inv-ammo').textContent = ammoSummary.hudBadge;
    document.getElementById('inv-scrap').textContent = `${state.inv.scrap}`;
    const invGrndEl = document.getElementById('inv-grenades');
    if (invGrndEl) {
      invGrndEl.textContent = `${grndCount}`;
      invGrndEl.style.color = grndCount > 0 ? '#fbbf24' : '#ffffff';
    }
    document.getElementById('inv-defense').textContent = `${state.inv.defense}`;

    const mobFoodEl = document.getElementById('mob-inv-food');
    const mobWaterEl = document.getElementById('mob-inv-water');
    const mobMedsEl = document.getElementById('mob-inv-meds');
    const mobAmmoEl = document.getElementById('mob-inv-ammo');
    if (mobFoodEl) mobFoodEl.textContent = `${state.inv.food}`;
    if (mobWaterEl) mobWaterEl.textContent = `${state.inv.water}`;
    if (mobMedsEl) mobMedsEl.textContent = `${state.inv.meds}/${state.inv.medsCap}`;
    if (mobAmmoEl) mobAmmoEl.textContent = ammoSummary.hudBadge;

    const vacPill = document.getElementById('quick-res-vaccine-pill');
    if (vacPill) {
      vacPill.classList.toggle('hidden', (state.inv.vaccines || 0) <= 0);
      if ((state.inv.vaccines || 0) > 0) {
        vacPill.innerHTML = renderHudIconHtml('supply_vaccine.png', '💉', 'w-3 h-3', 'Vaccine');
      }
    }

    const quickFoodBtn = document.getElementById('quick-res-food');
    const quickWaterBtn = document.getElementById('quick-res-water');
    const quickMedsBtn = document.getElementById('quick-res-meds');
    if (quickFoodBtn) {
      quickFoodBtn.classList.toggle('upgrade-card-building', Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress('consume-food')));
    }
    if (quickWaterBtn) {
      quickWaterBtn.classList.toggle('upgrade-card-building', Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress('consume-water')));
    }
    if (quickMedsBtn) {
      quickMedsBtn.classList.toggle('upgrade-card-building', Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress('consume-meds')));
    }

    const emBar = document.getElementById('hud-quick-emergency-bar');
    const emText = document.getElementById('hud-emergency-text');
    const qBandageBtn = document.getElementById('btn-quick-bandage');
    const qEatBtn = document.getElementById('btn-quick-eat');
    const qDrinkBtn = document.getElementById('btn-quick-drink');
    const qHealBtn = document.getElementById('btn-quick-heal');
    const qVacBtn = document.getElementById('btn-quick-vaccine');

    if (emBar && emText) {
      const reasons = [];
      if (state.flags && state.flags.bitten) reasons.push('BITTEN (2X INF)');
      if (state.flags && state.flags.bleeding) reasons.push('BLEEDING');
      if (hp <= 35) reasons.push(`HP ${hp}`);
      if (hun <= 30) reasons.push(`SATIETY ${hun}%`);
      if (hyd <= 30) reasons.push(`H2O ${hyd}%`);
      if (inf >= 50) reasons.push(`INF ${inf}%`);

      if (reasons.length > 0) {
        emBar.classList.remove('hidden');
        emText.textContent = `⚠️ ${reasons.join(' • ')}`;
        if (qBandageBtn) {
          const showBandage = Boolean(state.flags && state.flags.bleeding);
          qBandageBtn.classList.toggle('hidden', !showBandage);
          qBandageBtn.disabled = (state.inv.scrap || 0) < 1;
        }
        if (qEatBtn) {
          qEatBtn.classList.toggle('hidden', !(hun <= 35 && state.inv.food > 0));
        }
        if (qDrinkBtn) {
          qDrinkBtn.classList.toggle('hidden', !(hyd <= 35 && state.inv.water > 0));
        }
        if (qHealBtn) {
          qHealBtn.classList.toggle('hidden', !((hp <= 45 || (state.flags && state.flags.bleeding)) && state.inv.meds > 0));
        }
        if (qVacBtn) {
          const showVac = (state.inv.vaccines || 0) > 0 && ((state.flags && state.flags.bitten) || inf >= 30);
          qVacBtn.classList.toggle('hidden', !showVac);
          qVacBtn.textContent = `💉 VACCINE (${state.inv.vaccines || 0})`;
        }
      } else {
        emBar.classList.add('hidden');
      }
    }

    const traitsEl = document.getElementById('active-traits-list');
    if (traitsEl) {
      const chips = [];
      if (state.flags && state.flags.bitten) {
        chips.push(`<span class="mil-badge-tag text-[#f87171]">${renderHudIconHtml('status_bite.png', '🦷', 'w-3 h-3', 'Bitten')}<span>BITTEN (2X INF)</span></span>`);
      }
      if (state.flags && state.flags.bleeding) {
        chips.push(`<span class="mil-badge-tag text-[#fca5a5]">${renderHudIconHtml('status_bleeding.png', '🩸', 'w-3 h-3', 'Bleeding')}<span>BLEEDING</span></span>`);
      }
      if (typeof getPathogenIllnessState === 'function') {
        const ill = getPathogenIllnessState(state);
        if (ill.stage > 0) {
          chips.push(`<span class="mil-badge-tag text-[#fca5a5]">${renderHudIconHtml(`illness_stage_${ill.stage}.png`, ill.icon, 'w-3 h-3', ill.label)}<span>STG-${ill.stage} ILLNESS</span></span>`);
        }
      }
      if ((state.inv.vaccines || 0) > 0) chips.push(`<span class="mil-badge-tag text-[#4ade80]">${renderHudIconHtml('supply_vaccine.png', '💉', 'w-3 h-3', 'Vaccine')}<span>VACCINE ×${state.inv.vaccines}</span></span>`);
      if ((state.inv.grenades || 0) > 0) chips.push(`<span class="mil-badge-tag text-[#fbbf24]">${renderHudIconHtml('supply_grenade.png', '💣', 'w-3 h-3', 'Grenade')}<span>GRENADE ×${state.inv.grenades}</span></span>`);
      if (typeof getActiveAllies === 'function') {
        getActiveAllies(state).forEach((a) => chips.push(`<span class="mil-badge-tag text-[#4ade80]">${renderHudIconHtml('pin_ally.png', '🤝', 'w-3 h-3', a.name)}<span>${escapeHtml(a.name.split(' ')[0].toUpperCase())}</span></span>`));
      }
      if (chips.length === 0) chips.push('<span class="mil-badge-tag">STANDARD SURVIVOR STATUS</span>');
      traitsEl.innerHTML = chips.join('');
    }

    const perksEl = document.getElementById('active-perks-list');
    const perksBadge = document.getElementById('perks-count-badge');
    const perks = state.perks || [];
    if (perksBadge) perksBadge.textContent = `${perks.length}/4 SLOTS`;
    if (perksEl) {
      if (perks.length === 0) {
        perksEl.innerHTML = '<div class="font-mono text-xs text-[#9ca3af]">Reach milestones (50+ DEF, 4+ Sectors, Day 15+) to unlock perks.</div>';
      } else {
        const perkIcon = renderHudIconHtml('hud_perk.png', '★', 'w-3 h-3', 'Perk');
        perksEl.innerHTML = perks.map((p) => `<div class="bg-[#121316] px-2.5 py-1.5 font-mono text-xs text-white">${perkIcon}<span class="font-bold"> ${escapeHtml(p.name)}</span> <span class="text-[#9ca3af]">— ${escapeHtml(p.desc)}</span></div>`).join('');
      }
    }
  }

  /* ==================== LIVING SECTOR 9 PROGRESSION-REACTIVE MAP ==================== */
  function renderMapPanel() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    const allZones = (typeof window !== 'undefined' && Array.isArray(window.SECTOR_9_MAP_ZONES)) ? window.SECTOR_9_MAP_ZONES : [];
    const zones = allZones.filter((z) => (typeof isZoneVisibleOnMap === 'function' ? isZoneVisibleOnMap(z, state) : true));
    const getZ = (id) => (window.MAP_ZONE_BY_ID && window.MAP_ZONE_BY_ID.get(id)) || zones.find((z) => z.id === id) || zones[0] || { id: 'st_mercy_clinic', name: 'St. Mercy Clinic', shortName: 'ST. MERCY', icon: 'MED', x: 22, y: 28, specialty: '', neighbors: [], desc: '', sweepLocations: [] };
    const curZone = getZ(state.currentZone);
    const rawSelZone = getZ(selectedMapZoneId || state.currentZone);
    const selZone = (typeof isZoneVisibleOnMap === 'function' && !isZoneVisibleOnMap(rawSelZone, state)) ? curZone : rawSelZone;

    const worldIntel = typeof getMapWorldState === 'function'
      ? getMapWorldState(state)
      : null;
    const zMap = (worldIntel && worldIntel.zoneIntel) || {};
    const curIntel = zMap[curZone.id] || { reconTier: 'RECONNED', isBase: true, pins: [] };
    const selIntel = zMap[selZone.id] || {
      reconTier: 'RECONNED',
      isBase: false,
      alliesHere: [],
      hasDiaryCache: false,
      hasActiveQuest: false,
      hasDrop: false,
      hasBoss: false,
      eligibleBoss: null,
      hasHordeSurge: false,
      hasExtractionBeacon: false,
      unexploredCount: 3,
      boltedCount: 0,
      overrunCount: 0,
      pins: []
    };

    const curLabel = document.getElementById('map-current-zone-label');
    if (curLabel) {
      const atBaseTag = curIntel.isBase ? ' [🏕️ HOME BASECAMP]' : '';
      curLabel.textContent = `📍 ${curZone.shortName}${atBaseTag}`;
    }
    const visBadge = document.getElementById('map-visited-badge');
    const daysToEvac = Math.max(0, 100 - (state.day || 1));
    if (visBadge && worldIntel) {
      const surgeTag = worldIntel.hordeZones.length > 0 ? ` • ☣️ ${worldIntel.hordeZones.length} SURGE` : '';
      const evacTag = (state.day || 1) >= 90 ? ` • 🚁 EVAC IN ${daysToEvac}D` : '';
      visBadge.textContent = `${worldIntel.scoutedCount}/${zones.length} SCOUTED • ${worldIntel.securedCount} SECURED${surgeTag}${evacTag}`;
    } else if (visBadge) {
      visBadge.textContent = `${state.visitedZones.length}/${zones.length} SECTORS`;
    }

    const filterBarEl = document.getElementById('map-layer-filters');
    if (filterBarEl) {
      const filters = [
        { id: 'ALL', label: '🌐 ALL INTEL' },
        { id: 'STORY', label: '📜 STORY & QUESTS' },
        { id: 'SAFE', label: '🏕️ SAFE ZONES' },
        { id: 'THREATS', label: '☠️ THREATS' }
      ];
      filterBarEl.innerHTML = filters.map((f) => {
        const isActive = activeMapLayerFilter === f.id;
        return `<button type="button" data-action="map-filter" data-filter="${f.id}" class="min-h-[36px] px-2.5 py-1 font-pixel text-[9px] uppercase ${isActive ? 'pixel-btn-primary' : 'pixel-btn'}">${f.label}</button>`;
      }).join('');
    }

    const notebookEl = document.getElementById('map-intel-notebook');
    if (notebookEl) {
      const mem = state.explorationMemory || {};
      const pinsObj = mem.discoveredPins || {};
      const diariesObj = mem.diaryCaches || {};
      const intelChips = [];
      Object.values(pinsObj).forEach((p) => {
        const zInfo = getZ(p.zoneId);
        const pinIcon = renderHudIconHtml('pin_code.png', '🔢', 'w-3 h-3', 'PIN');
        intelChips.push(`<button type="button" data-action="select-zone" data-zone-id="${escapeHtml(p.zoneId)}" class="mil-badge-tag text-[#4ade80] hover:border-white cursor-pointer">${pinIcon}<span>${escapeHtml(zInfo.shortName)}: <strong>${escapeHtml(p.pinCode)}</strong></span></button>`);
      });
      Object.entries(diariesObj).forEach(([zId, dInfo]) => {
        if (dInfo && !dInfo.claimed) {
          const zInfo = getZ(zId);
          const diaryIcon = renderHudIconHtml('pin_diary.png', '📜', 'w-3 h-3', 'Stash');
          intelChips.push(`<button type="button" data-action="select-zone" data-zone-id="${escapeHtml(zId)}" class="mil-badge-tag text-[#fbbf24] hover:border-white cursor-pointer">${diaryIcon}<span>STASH: <strong>${escapeHtml(zInfo.shortName)}</strong></span></button>`);
        }
      });
      if (intelChips.length === 0) {
        notebookEl.classList.add('hidden');
      } else {
        notebookEl.classList.remove('hidden');
        notebookEl.innerHTML = `<span class="text-[#9ca3af] font-bold">📓 RECOVERED INTEL:</span>${intelChips.join('')}`;
      }
    }

    const activeRoute = (!selZone || selZone.id === state.currentZone)
      ? null
      : (typeof findShortestZonePath === 'function' ? findShortestZonePath(state.currentZone, selZone.id) : null);

    const activeRoutePairs = new Set();
    if (activeRoute && Array.isArray(activeRoute.path) && activeRoute.path.length > 1) {
      for (let i = 1; i < activeRoute.path.length; i++) {
        activeRoutePairs.add([activeRoute.path[i - 1].id, activeRoute.path[i].id].sort().join('--'));
      }
    }

    const routesSvg = document.getElementById('sector9-map-routes');
    if (routesSvg) {
      const drawn = new Set();
      const lines = [];
      zones.forEach((z) => {
        (z.neighbors || []).forEach((nId) => {
          const pairKey = [z.id, nId].sort().join('--');
          if (drawn.has(pairKey)) return;
          drawn.add(pairKey);
          const nz = getZ(nId);
          if (!nz || (typeof isZoneVisibleOnMap === 'function' && !isZoneVisibleOnMap(nz, state))) return;
          const zA = zMap[z.id] || {};
          const zB = zMap[nz.id] || {};
          const isHighlightedRoute = activeRoutePairs.has(pairKey);
          const isSafeCorridor = zA.reconTier === 'SECURED' && zB.reconTier === 'SECURED';
          const isHostileCorridor = zA.hasBoss || zB.hasBoss || zA.hasHordeSurge || zB.hasHordeSurge;

          if (isHighlightedRoute) {
            const strokeColor = isHostileCorridor ? '#ef4444' : isSafeCorridor ? '#4ade80' : '#f59e0b';
            lines.push(`<line x1="${z.x}" y1="${z.y}" x2="${nz.x}" y2="${nz.y}" stroke="${strokeColor}" stroke-width="2.2" stroke-dasharray="2.2 1.1" />`);
          } else if (isSafeCorridor) {
            lines.push(`<line x1="${z.x}" y1="${z.y}" x2="${nz.x}" y2="${nz.y}" stroke="#22c55e" stroke-width="1.2" opacity="0.7" />`);
          } else if (isHostileCorridor) {
            lines.push(`<line x1="${z.x}" y1="${z.y}" x2="${nz.x}" y2="${nz.y}" stroke="#dc2626" stroke-width="1.1" stroke-dasharray="1.6 1.2" opacity="0.75" />`);
          } else {
            lines.push(`<line x1="${z.x}" y1="${z.y}" x2="${nz.x}" y2="${nz.y}" stroke="#6b7280" stroke-width="0.8" stroke-dasharray="1.5 1.2" />`);
          }
        });
      });
      routesSvg.innerHTML = lines.join('');
    }

    const overlaysEl = document.getElementById('sector9-map-overlays');
    if (overlaysEl) {
      overlaysEl.innerHTML = zones.map((z) => {
        const info = zMap[z.id] || { reconTier: 'FOGGED', pins: [] };
        const unlockInfo = typeof getZoneUnlockStatus === 'function'
          ? getZoneUnlockStatus(z, state)
          : { unlocked: true, progressPct: 100 };
        const isLockedZone = !unlockInfo.unlocked;
        const isCur = z.id === state.currentZone;
        const isSel = z.id === selZone.id;
        const isFogged = info.reconTier === 'FOGGED' && !isCur;
        const isSecured = info.reconTier === 'SECURED';

        let dimmedByFilter = false;
        if (activeMapLayerFilter === 'STORY') {
          dimmedByFilter = !(info.hasDiaryCache || info.hasActiveQuest || info.hasDrop || info.hasExtractionBeacon || (info.alliesHere && info.alliesHere.length > 0));
        } else if (activeMapLayerFilter === 'SAFE') {
          dimmedByFilter = !isSecured;
        } else if (activeMapLayerFilter === 'THREATS') {
          dimmedByFilter = !(info.hasBoss || info.hasHordeSurge || (info.overrunCount || 0) > 0);
        }

        const pinStr = (info.pins || []).slice(0, 2).join('');
        const labelText = isLockedZone
          ? `🔒 ${z.shortName} (${unlockInfo.progressPct}%)`
          : isFogged
            ? `${pinStr ? `${pinStr} ` : '🌫️ '}??? // ${z.shortName}`
            : `${pinStr ? `${pinStr} ` : (isCur ? '● ' : '')}${z.shortName}`;

        const stateBorder = isSecured && !isCur && !isSel ? 'border-[#22c55e] text-[#bbf7d0]' : '';
        const threatBorder = (info.hasBoss || info.hasHordeSurge) && !isCur && !isSel ? 'border-[#ef4444] text-[#fecaca]' : '';
        const lockedStyle = isLockedZone ? 'opacity-70 border-[#6b7280] text-[#9ca3af] border-dashed' : '';
        const fogStyle = !isLockedZone && isFogged && !isSel ? 'opacity-75 border-dashed' : '';
        const filterStyle = dimmedByFilter && !isCur && !isSel ? 'opacity-30' : '';

        return `<button type="button" data-action="select-zone" data-zone-id="${escapeHtml(z.id)}" style="left:${z.x}%;top:${z.y}%;" class="map-zone-node px-1.5 py-0.5 font-pixel text-[9px] ${isCur ? 'is-current' : isSel ? 'is-selected' : ''} ${stateBorder} ${threatBorder} ${lockedStyle} ${fogStyle} ${filterStyle}">${escapeHtml(labelText)}</button>`;
      }).join('');
    }

    const selUnlockInfo = typeof getZoneUnlockStatus === 'function'
      ? getZoneUnlockStatus(selZone, state)
      : { unlocked: true, progressPct: 100, statusText: 'OPEN' };
    const isLockedSel = !selUnlockInfo.unlocked;
    const isFoggedSel = selIntel.reconTier === 'FOGGED' && selZone.id !== state.currentZone;
    const reconBadgeMap = {
      SECURED: { text: '🛡️ SECURED TERRITORY', cls: 'text-[#4ade80] border-[#22c55e]' },
      RECONNED: { text: '👁️ SCOUTED SECTOR', cls: 'text-[#38bdf8] border-[#0ea5e9]' },
      FOGGED: { text: '🌫️ UNSCOUTED FOG', cls: 'text-[#9ca3af] border-[#4b5563]' }
    };
    const rBadge = isLockedSel
      ? { text: `🔒 LOCKED (${selUnlockInfo.progressPct}%)`, cls: 'text-[#fbbf24] border-[#f59e0b]' }
      : (reconBadgeMap[selIntel.reconTier] || reconBadgeMap.RECONNED);

    document.getElementById('map-inspector-title').textContent = `${isLockedSel ? '🔒 ' : selIntel.isBase ? '🏕️ ' : ''}[${selZone.icon}] ${selZone.name}`;
    const specEl = document.getElementById('map-inspector-specialty');
    if (specEl) {
      specEl.textContent = rBadge.text;
      specEl.className = `px-1.5 py-0.5 bg-[#121316] border font-mono text-[9px] shrink-0 ${rBadge.cls}`;
    }

    const descEl = document.getElementById('map-inspector-desc');
    if (descEl) {
      if (isLockedSel) {
        descEl.textContent = `${selZone.desc} — Sealed perimeter: meet the unlock condition & campaign progress rate below to breach this district.`;
      } else if (isFoggedSel) {
        descEl.textContent = `Unscouted Sector (${selZone.specialty}). Recon telemetry masked by quarantine fog—travel here or launch a Basecamp Recon Drone to uncover residential shelters and hidden caches.`;
      } else if (selIntel.isBase) {
        descEl.textContent = `${selZone.desc} (Your fortified Basecamp HQ & airtight supply cache are anchored in this sector.)`;
      } else {
        descEl.textContent = selZone.desc;
      }
    }

    const actionsEl = document.getElementById('map-inspector-actions');
    if (actionsEl) {
      const dng = typeof getDungeonForZone === 'function' ? getDungeonForZone(selZone.id) : null;
      const sweepLocs = (typeof getSweepLocationsForZone === 'function' ? getSweepLocationsForZone(selZone.id) : selZone.sweepLocations) || [];
      const isHere = selZone.id === state.currentZone;
      const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(state) : { droneUnlocked: false, droneCooldownDays: 0 };
      const knownPin = state.explorationMemory && state.explorationMemory.discoveredPins && state.explorationMemory.discoveredPins[selZone.id];

      let html = '<div class="space-y-1.5">';

      if (isLockedSel) {
        html += `
          <div class="bg-[#121316] border border-[#f59e0b]/70 p-2.5 space-y-1.5">
            <div class="flex items-center justify-between font-pixel text-[10px]">
              <span class="text-[#fbbf24] font-bold">🔒 UNLOCK REQUIREMENT</span>
              <span class="font-mono text-white font-bold">${selUnlockInfo.progressPct}%</span>
            </div>
            <div class="upgrade-progress-track">
              <div class="upgrade-progress-fill" style="width:${selUnlockInfo.progressPct}%;"></div>
              <span class="upgrade-progress-label">${escapeHtml(selUnlockInfo.statusText)}</span>
            </div>
            <div class="font-mono text-[10px] text-[#9ca3af]">${escapeHtml(selZone.unlockRuleText || '')}</div>
          </div>
        `;
        html += '</div>';
        actionsEl.innerHTML = html;
        return;
      }

      const storyBadges = [];
      if (selIntel.isBase) storyBadges.push('<span class="mil-badge-tag text-[#4ade80]">🏕️ HOME BASECAMP</span>');
      if (knownPin) storyBadges.push(`<span class="mil-badge-tag text-[#4ade80]">🔢 PIN [${escapeHtml(knownPin.pinCode)}]</span>`);
      (selIntel.alliesHere || []).forEach((a) => {
        storyBadges.push(`<span class="mil-badge-tag text-[#4ade80]">🤝 ALLY: ${escapeHtml(a.name.split(' ')[0].toUpperCase())} (-12% AMBUSH)</span>`);
      });
      if (selIntel.hasDiaryCache) storyBadges.push('<span class="mil-badge-tag text-[#4ade80]">📜 DIARY STASH COORDINATES</span>');
      if (selIntel.hasActiveQuest) storyBadges.push('<span class="mil-badge-tag text-[#38bdf8]">📋 ACTIVE CONTRACT TARGET</span>');
      if (selIntel.hasExtractionBeacon || selZone.id === 'helipad_charlie_pad') {
        const evacCountdownLabel = daysToEvac === 0
          ? '🚁 EXTRACTION CHOPPER ARRIVING TODAY (DAY 100)!'
          : `🚁 EXTRACTION DAY TIMER: ${daysToEvac} DAY${daysToEvac === 1 ? '' : 'S'} LEFT (DAY ${state.day}/100)`;
        storyBadges.push(`<span class="mil-badge-tag text-[#fbbf24] border-[#f59e0b]">${evacCountdownLabel}</span>`);
      }
      if (selIntel.hasBoss && selIntel.eligibleBoss) storyBadges.push(`<span class="mil-badge-tag text-[#f87171]">☠️ APEX BOSS: ${escapeHtml(selIntel.eligibleBoss.name.toUpperCase())}</span>`);
      if (selIntel.hasHordeSurge) storyBadges.push('<span class="mil-badge-tag text-[#fca5a5]">☣️ HORDE MIGRATION FRONT (+20% RISK)</span>');

      if (storyBadges.length > 0) {
        html += `<div class="flex flex-wrap gap-1">${storyBadges.join('')}</div>`;
      }

      if (selZone.id === 'helipad_charlie_pad') {
        const evacStagePct = clamp(Math.round((((state.day || 90) - 90) / 10) * 100), 5, 100);
        html += `
          <div class="bg-[#1a1812] border border-[#f59e0b] p-2.5 space-y-1.5">
            <div class="flex items-center justify-between font-pixel text-[10px]">
              <span class="text-[#fbbf24] font-bold">⏱️ EXTRACTION COUNTDOWN TIMER</span>
              <span class="font-mono text-white font-bold">${daysToEvac === 0 ? 'EXTRACTION IMMINENT' : `T-MINUS ${daysToEvac} DAY${daysToEvac === 1 ? '' : 'S'}`}</span>
            </div>
            <div class="upgrade-progress-track">
              <div class="upgrade-progress-fill" style="width:${evacStagePct}%;"></div>
              <span class="upgrade-progress-label">${daysToEvac === 0 ? 'DAY 100 — CHOPPER CHARLIE INBOUND' : `DAY ${state.day} OF 100 • ${daysToEvac}D UNTIL EXTRACTION`}</span>
            </div>
            <div class="font-mono text-[10px] text-[#cbd2d9]">Reach Helipad Charlie with your chosen Allies before Day 100 concludes to evacuate together.</div>
          </div>
        `;
      }

      if (!isFoggedSel) {
        html += `
          <div class="bg-[#121316] border border-[#2e323b] px-2 py-1.5 font-mono text-[10px] text-[#cbd2d9] flex items-center justify-between">
            <span>STRUCTURES: <strong class="text-white">${selIntel.unexploredCount} Unexplored</strong></span>
            <span><strong class="text-[#4ade80]">${selIntel.boltedCount} Bolted</strong> • <strong class="text-[#fca5a5]">${selIntel.overrunCount} Overrun</strong></span>
          </div>
        `;
      }

      if (selIntel.hasDrop) {
        const dropTier = state.supplyDrop.rarityTier || 'RARE';
        const dropRounds = state.supplyDrop.roundsRequired || 2;
        const dropLabel = state.supplyDrop.isMilitaryPriority
          ? `🎖️ DEPLOY TO [${dropTier}] MILITARY DROP (DEFEND ${dropRounds}W • -1 AP)`
          : `🪂 DEPLOY TO [${dropTier}] SUPPLY DROP (DEFEND ${dropRounds}W • -1 AP)`;
        html += `<button type="button" data-action="deploy-drop" class="w-full pixel-btn-primary min-h-[44px] px-3 py-1.5 font-pixel text-[11px] uppercase">${dropLabel}</button>`;
      }

      if (!isHere) {
        const route = activeRoute || { hops: 1, apCost: 1, intermediateZones: [], distanceKm: 2.5 };
        const transitProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('zone-transit') : null;
        const rapidRisk = typeof computeRouteAmbushRisk === 'function' ? computeRouteAmbushRisk(state, route, 'RAPID') : 18;
        const covertRisk = typeof computeRouteAmbushRisk === 'function' ? computeRouteAmbushRisk(state, route, 'COVERT') : 9;
        const foodHoard = typeof getCarriedFoodAmbushPenalty === 'function' ? getCarriedFoodAmbushPenalty(state) : { penalty: 0 };
        const apLeft = state.dailyActionsRemaining || 0;
        const canAffordAp = !transitProg && apLeft >= route.apCost;
        const canCovert = !transitProg && canAffordAp && (state.stats.stamina || 0) >= 4;
        const rapidColor = rapidRisk >= 55 ? 'text-[#f87171]' : rapidRisk >= 35 ? 'text-[#fbbf24]' : 'text-[#4ade80]';
        const viaHtml = route.intermediateZones && route.intermediateZones.length > 0
          ? `<div>CORRIDOR: <span class="text-white">${route.intermediateZones.map((z) => escapeHtml(z.shortName)).join(' → ')}</span></div>`
          : '<div>CORRIDOR: <span class="text-[#4ade80]">DIRECT ADJACENT LINK</span></div>';
        const foodHoardHtml = foodHoard.penalty > 0
          ? `<div class="text-[#fbbf24]">🥫 PACK RATION SCENT (+${foodHoard.penalty}% AMBUSH): Carrying ${foodHoard.foodHeld}/${foodHoard.safeLimit} safe food</div>`
          : '';

        const totalSteps = 8;
        const activeSteps = transitProg ? Math.max(1, Math.round((transitProg.pct / 100) * totalSteps)) : 0;
        const footstepsHtml = transitProg
          ? `
            <div class="bg-[#121316] border border-[#fbbf24] p-2.5 space-y-1.5 upgrade-card-building">
              <div class="flex items-center justify-between font-mono text-[10px]">
                <span class="text-[#fbbf24] font-bold" data-upg-progress-label="zone-transit">${escapeHtml(transitProg.label)} ${transitProg.pct}%</span>
                <span class="text-[#9ca3af]">${route.distanceKm} KM</span>
              </div>
              <div class="footsteps-track flex items-center justify-between gap-1 px-1 py-1 bg-[#0d0f12] border border-[#383d47]" data-footsteps-track="zone-transit">
                ${Array.from({ length: totalSteps }, (_, idx) => {
                  const isLit = idx < activeSteps;
                  const isCurrent = idx === activeSteps - 1;
                  const tiltClass = idx % 2 === 0 ? 'footstep-left' : 'footstep-right';
                  return `<span class="footstep-pip ${tiltClass} ${isLit ? 'is-stepped' : ''} ${isCurrent ? 'is-current-step' : ''}">👣</span>`;
                }).join('')}
              </div>
            </div>
          `
          : '';

        html += `
          <div class="bg-[#121316] border border-[#2e323b] p-2 font-mono text-[10px] text-[#cbd2d9] space-y-1">
            <div class="flex items-center justify-between">
              <span>DISTANCE: <strong class="text-white">${route.distanceKm} KM</strong> (${route.hops} HOP${route.hops > 1 ? 'S' : ''})</span>
              <span>COST: <strong class="${canAffordAp ? 'text-[#4ade80]' : 'text-[#f87171]'}">${route.apCost} AP</strong></span>
            </div>
            ${viaHtml}
            ${foodHoardHtml}
            <div class="flex items-center justify-between">
              <span>AMBUSH ODDS:</span>
              <span><strong class="${rapidColor}">${rapidRisk}% RAPID</strong> • <strong class="text-[#4ade80]">${covertRisk}% COVERT</strong></span>
            </div>
          </div>
          ${footstepsHtml}
          <button type="button" ${canAffordAp ? '' : 'disabled'} data-action="travel-zone" data-travel-mode="RAPID" data-zone-id="${escapeHtml(selZone.id)}" class="w-full ${canAffordAp ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[44px] px-3 py-1.5 font-pixel text-[11px] uppercase">⚡ RAPID MARCH → ${escapeHtml(selZone.shortName)} (-${route.apCost} AP)</button>
          <button type="button" ${canCovert ? '' : 'disabled'} data-action="travel-zone" data-travel-mode="COVERT" data-zone-id="${escapeHtml(selZone.id)}" class="w-full pixel-btn min-h-[42px] px-3 py-1.5 font-pixel text-[10px] uppercase flex items-center justify-between">
            <span>🤫 COVERT ALLEY BYPASS (-${route.apCost} AP, -4 SAT)</span>
            <span class="font-mono text-[9px] text-[#4ade80]">${covertRisk}% RISK</span>
          </button>
        `;

        if (bc.droneUnlocked && (bc.droneCooldownDays || 0) === 0 && (isFoggedSel || selIntel.hasBoss || selIntel.hasHordeSurge)) {
          html += `<button type="button" data-action="drone-scan-zone" data-zone-id="${escapeHtml(selZone.id)}" class="w-full pixel-btn min-h-[42px] px-3 py-1.5 font-pixel text-[10px] text-[#38bdf8] border-[#0ea5e9]/70 uppercase">🚁 REMOTE DRONE RECON SCAN (0 AP)</button>`;
        }

        if (dng && !isFoggedSel) {
          html += `<div class="px-2.5 py-2 bg-[#121316] border border-[#2e323b] font-mono text-[10px] text-[#9ca3af] flex items-center justify-between gap-2"><span>🔒 ${escapeHtml(dng.name)}</span><span class="text-[#fbbf24] shrink-0">TRAVEL HERE TO RAID</span></div>`;
        }
      } else {
        if (selIntel.isBase) {
          html += `<button type="button" data-action="goto-basecamp" class="w-full pixel-btn-primary min-h-[44px] px-3 py-1.5 font-pixel text-[10px] uppercase">🏕️ ENTER BASECAMP COMMAND & UPGRADES</button>`;
        }
        if (selIntel.hasBoss && selIntel.eligibleBoss) {
          html += `<button type="button" data-action="hunt-map-boss" class="w-full pixel-btn min-h-[44px] px-3 py-1.5 font-pixel text-[10px] text-[#fca5a5] border-[#ef4444] uppercase">☠️ INTERCEPT ${escapeHtml(selIntel.eligibleBoss.name.toUpperCase())} (-1 AP)</button>`;
        }
        html += `<div class="grid grid-cols-1 gap-1.5">`;
        sweepLocs.forEach((loc) => {
          const iconHtml = typeof renderSweepNodeIconHtml === 'function' ? renderSweepNodeIconHtml(loc, 'w-4 h-4') : escapeHtml(loc.icon);
          const panelTag = loc.hasAccessPanel ? ' • 🔢 PANEL' : '';
          const bState = (state.explorationMemory && state.explorationMemory.buildingStates && state.explorationMemory.buildingStates[loc.id]) || ((loc.isResidential ? 'RESIDENTIAL' : 'UNEXPLORED') + panelTag);
          html += `<button type="button" data-action="roam-loc" data-loc-id="${escapeHtml(loc.id)}" class="w-full pixel-btn min-h-[42px] px-2.5 py-1.5 text-left flex items-center justify-between gap-2"><span class="font-pixel text-[10px] text-white truncate inline-flex items-center gap-1.5">${iconHtml}<span>BREACH: ${escapeHtml(loc.name)}</span></span><span class="font-mono text-[9px] text-[#9ca3af] shrink-0">${escapeHtml(bState)}</span></button>`;
        });
        html += `</div>`;

        if (dng) {
          html += `<button type="button" data-action="raid-dungeon" data-dungeon-id="${escapeHtml(dng.id)}" class="w-full pixel-btn min-h-[42px] px-2.5 py-1.5 font-pixel text-[10px] uppercase flex items-center justify-between"><span>🏰 RAID: ${escapeHtml(dng.name)} (-1 AP)</span><span class="font-mono text-[9px] text-[#cbd2d9]">${escapeHtml(dng.difficultyRating)}</span></button>`;
        }
      }

      html += '</div>';
      actionsEl.innerHTML = html;
    }
  }

  function getUploadedWeaponIconPath(slotType, itemObj) {
    if (!itemObj) return null;
    if (slotType === 'armor') {
      return './images/weapons/icon_armor.png';
    }
    const hay = `${itemObj.weaponType || ''} ${itemObj.id || ''} ${itemObj.name || ''}`.toUpperCase();
    if (hay.includes('BOW') || hay.includes('QUIVER') || hay.includes('ARROW')) {
      return './images/weapons/icon_bow.png';
    }
    if (hay.includes('SHOTGUN') || hay.includes('COACH') || hay.includes('SHELL')) {
      return './images/weapons/icon_shotgun.png';
    }
    if (hay.includes('GAUSS') || hay.includes('RAIL') || hay.includes('HEAVY') || hay.includes('GRENADE') || hay.includes('BOMB')) {
      return './images/weapons/icon_heavy.png';
    }
    if (hay.includes('SMG') || hay.includes('PDW') || hay.includes('SUBMACHINE')) {
      return './images/weapons/icon_smg.png';
    }
    if (hay.includes('RIFLE') || hay.includes('CARBINE') || hay.includes('DMR') || hay.includes('SNIPER') || hay.includes('MARKSMAN')) {
      return './images/weapons/icon_rifle.png';
    }
    if (hay.includes('BATON') || hay.includes('PIPE') || hay.includes('MACHETE') || hay.includes('AXE') || hay.includes('BLADE') || hay.includes('KNIFE') || hay.includes('MELEE')) {
      return './images/weapons/icon_melee.png';
    }
    return './images/weapons/icon_pistol.png';
  }

  function renderEquipmentSilhouetteSvg(slotType, itemObj) {
    const hay = `${(itemObj && itemObj.weaponType) || ''} ${(itemObj && itemObj.name) || ''}`.toUpperCase();
    let fallbackSvg = '';
    if (slotType === 'armor') {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#cbd2d9]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 6 L6 11 L8 17 L11 16 L11 30 L25 30 L25 16 L28 17 L30 11 L25 6 L21 9 L15 9 Z" fill="rgba(130,143,120,0.18)"/></svg>`;
    } else if (hay.includes('BOW')) {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#4ade80]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5 Q26 18 12 31"/><line x1="12" y1="5" x2="12" y2="31" stroke-dasharray="2 2"/><line x1="7" y1="18" x2="29" y2="18"/></svg>`;
    } else if (hay.includes('SHOTGUN') || hay.includes('COACH')) {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#fbbf24]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 21 L12 18 L31 18 L31 20 L16 20 L14 24 L9 24 L7 27 L4 26 Z" fill="rgba(251,191,36,0.16)"/></svg>`;
    } else if (hay.includes('RIFLE') || hay.includes('CARBINE') || hay.includes('DMR') || hay.includes('SNIPER') || hay.includes('GAUSS')) {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#38bdf8]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 21 L11 17 L28 17 L33 18 L33 20 L21 20 L19 25 L16 25 L17 20 L12 20 L9 26 L5 25 Z" fill="rgba(56,189,248,0.16)"/><line x1="14" y1="14" x2="22" y2="14"/></svg>`;
    } else if (hay.includes('BATON') || hay.includes('PIPE') || hay.includes('MACHETE') || hay.includes('AXE') || hay.includes('BLADE')) {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#e4e7ec]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 28 L26 10 L29 7 L29 11 L11 29 Z" fill="rgba(228,231,236,0.18)"/><line x1="10" y1="22" x2="14" y2="26"/></svg>`;
    } else {
      fallbackSvg = `<svg viewBox="0 0 36 36" class="w-9 h-9 shrink-0 bg-[#121316] border border-[#383d47] p-1 text-[#cbd2d9]" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 14 L27 14 L27 18 L17 18 L15 26 L10 26 L12 18 L8 18 Z" fill="rgba(203,210,217,0.16)"/></svg>`;
    }

    const iconSrc = getUploadedWeaponIconPath(slotType, itemObj);
    if (!iconSrc) return fallbackSvg;

    const escapedSrc = escapeHtml(iconSrc);
    const escapedAlt = escapeHtml((itemObj && itemObj.name) || slotType || 'Equipment');
    return `
      <span class="relative w-10 h-10 shrink-0 bg-[#121316] border border-[#383d47] flex items-center justify-center overflow-hidden">
        <img src="${escapedSrc}" alt="${escapedAlt}"
          onload="this.nextElementSibling.style.display='none'"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
          class="w-full h-full object-contain p-0.5 relative z-10" />
        <span class="hidden items-center justify-center w-full h-full">${fallbackSvg}</span>
      </span>
    `;
  }

  function renderGearPanel() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    const getG = (id) => (typeof window.getGearById === 'function' ? window.getGearById(id) : (window.GEAR_BY_ID && window.GEAR_BY_ID.get(id)));
    const getRar = (t) => (typeof window.getGearRarityMeta === 'function' ? window.getGearRarityMeta(t) : { label: 'COMMON', textClass: '', badgeClass: '', cardClass: '' });

    const wpn = getG(state.equipped.weaponId) || { name: 'Unarmed', tier: 'common', perkText: '' };
    const arm = getG(state.equipped.armorId) || { name: 'Civilian Jacket', tier: 'common', perkText: '' };
    const wRar = getRar(wpn.tier);
    const aRar = getRar(arm.tier);
    const wDur = state.equipped.weaponDurability ?? 100;
    const aDur = state.equipped.armorDurability ?? 100;

    const slotWpn = document.getElementById('slot-weapon');
    if (slotWpn) {
      slotWpn.className = `pixel-subpanel p-3 ${wRar.cardClass}`;
      const modsHtml = (state.weaponAttachments || []).map((id) => {
        const m = getG(id);
        if (!m) return '';
        const mRar = getRar(m.tier);
        return `<span class="mil-badge-tag ${mRar.textClass}">${escapeHtml(m.name)}</span>`;
      }).join(' ');
      slotWpn.innerHTML = `
        <div class="flex items-start gap-2.5">
          ${renderEquipmentSilhouetteSvg('weapon', wpn)}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1.5 font-pixel text-xs">
              <span class="font-bold truncate ${wRar.textClass}">${escapeHtml(wpn.name)}</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="px-1.5 py-0.5 font-pixel text-[8px] font-bold ${wRar.badgeClass}">${wRar.label}</span>
                <span class="font-mono text-[10px] text-[#cbd2d9]">DUR ${wDur}%</span>
              </div>
            </div>
            <div class="font-mono text-[11px] text-[#9ca3af] mt-1">${escapeHtml(wpn.perkText)}</div>
            ${modsHtml ? `<div class="flex flex-wrap gap-1 mt-1.5">${modsHtml}</div>` : ''}
          </div>
        </div>
      `;
    }

    const slotArm = document.getElementById('slot-armor');
    if (slotArm) {
      slotArm.className = `pixel-subpanel p-3 ${aRar.cardClass}`;
      slotArm.innerHTML = `
        <div class="flex items-start gap-2.5">
          ${renderEquipmentSilhouetteSvg('armor', arm)}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1.5 font-pixel text-xs">
              <span class="font-bold truncate ${aRar.textClass}">${escapeHtml(arm.name)}</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="px-1.5 py-0.5 font-pixel text-[8px] font-bold ${aRar.badgeClass}">${aRar.label}</span>
                <span class="font-mono text-[10px] text-[#cbd2d9]">DUR ${aDur}%</span>
              </div>
            </div>
            <div class="font-mono text-[11px] text-[#9ca3af] mt-1">${escapeHtml(arm.perkText)}</div>
          </div>
        </div>
      `;
    }

    const pouchEl = document.getElementById('backpack-ammo-pouch');
    if (pouchEl && typeof ensureAmmoPouchState === 'function') {
      const p = ensureAmmoPouchState(state);
      const activeSum = getActiveWeaponAmmoSummary(state);
      const hasExtMag = Array.isArray(state.weaponAttachments) && state.weaponAttachments.includes('att_ext_mag');
      const extBonus = hasExtMag ? 8 : 0;
      const reloadProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('ammo-reload') : null;

      const rifleBtns = p.rifleMags.map((m, idx) => {
        const isAct = activeSum.category === 'rifle' && idx === p.activeRifleMagIdx;
        return `<button type="button" ${reloadProg ? 'disabled' : ''} data-action="select-rifle-mag" data-idx="${idx}" class="min-h-[34px] px-2.5 py-1 font-mono text-[11px] ${isAct ? 'pixel-btn-primary' : 'pixel-btn'}">MAG ${idx + 1}: ${m.rounds}/${(m.cap || 16) + extBonus}</button>`;
      }).join('');

      const pistolBtns = p.pistolClips.map((c, idx) => {
        const isAct = activeSum.category === 'pistol' && idx === p.activePistolClipIdx;
        return `<button type="button" ${reloadProg ? 'disabled' : ''} data-action="select-pistol-clip" data-idx="${idx}" class="min-h-[34px] px-2.5 py-1 font-mono text-[11px] ${isAct ? 'pixel-btn-primary' : 'pixel-btn'}">CLIP ${idx + 1}: ${c.rounds}/${(c.cap || 12) + extBonus}</button>`;
      }).join('');

      const pouchActionHtml = reloadProg
        ? `<div class="w-40"><div class="upgrade-progress-track"><div class="upgrade-progress-fill" data-upg-progress-fill="ammo-reload" style="width:${reloadProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="ammo-reload">${escapeHtml(reloadProg.label)} ${reloadProg.pct}%</span></div></div>`
        : `<button type="button" data-action="refill-ammo-pouch" class="pixel-btn-primary min-h-[30px] px-2 py-0.5 font-pixel text-[10px]">+ LOAD RESERVE</button>`;

      pouchEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 font-pixel text-xs mb-2">
          <span class="text-white">🎒 TACTICAL AMMUNITION POUCH</span>
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] text-[#cbd2d9]">LOOSE RESERVE: ${state.inv.looseAmmo || 0}/90 RDS</span>
            ${pouchActionHtml}
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          <div class="bg-[#121316] border ${activeSum.category === 'rifle' ? 'border-[#828f78]' : 'border-[#2e323b]'} p-2 space-y-1">
            <div class="flex justify-between font-pixel text-[10px] text-[#cbd2d9]">
              <span>RIFLE / SMG MAGAZINES</span>
              <span class="font-mono text-white">${p.rifleMags.length}/3 MAX</span>
            </div>
            <div class="flex flex-wrap gap-1">${rifleBtns}</div>
          </div>
          <div class="bg-[#121316] border ${activeSum.category === 'pistol' ? 'border-[#828f78]' : 'border-[#2e323b]'} p-2 space-y-1">
            <div class="flex justify-between font-pixel text-[10px] text-[#cbd2d9]">
              <span>PISTOL / SIDEARM CLIPS</span>
              <span class="font-mono text-white">${p.pistolClips.length}/6 MAX</span>
            </div>
            <div class="flex flex-wrap gap-1">${pistolBtns}</div>
          </div>
          <div class="bg-[#121316] border ${activeSum.category === 'shotgun' || activeSum.category === 'railgun' ? 'border-[#828f78]' : 'border-[#2e323b]'} p-2 flex items-center justify-between gap-2">
            <div>
              <div class="font-pixel text-[10px] text-[#cbd2d9]">SHOTGUN SHELLS &amp; RAIL CELLS</div>
              <div class="font-mono text-[11px] text-white mt-0.5">🧨 ${p.shotgunShells}/32 Shells • ⚡ ${p.railgunCells}/12 Cells</div>
            </div>
          </div>
          <div class="bg-[#121316] border ${activeSum.category === 'bow' ? 'border-[#828f78]' : 'border-[#2e323b]'} p-2 flex items-center justify-between gap-2">
            <div>
              <div class="font-pixel text-[10px] text-[#cbd2d9]">ARCHERY QUIVER (${p.quiversOwned}/1 MAX)</div>
              <div class="font-mono text-[11px] ${p.quiversOwned > 0 ? 'text-[#4ade80]' : 'text-[#9ca3af]'} mt-0.5">${p.quiversOwned > 0 ? `🏹 Quiver Equipped: ${p.quiverArrows}/18 Arrows` : 'No Quiver (Loot on Rooftops/Overpass)'}</div>
            </div>
          </div>
        </div>
      `;
    }

    const cap = typeof getBackpackCapacity === 'function' ? getBackpackCapacity(state) : 6;
    document.getElementById('backpack-cap-label').textContent = `TACTICAL PACK (${(state.backpack || []).length}/${cap} SLOTS)`;
    const listEl = document.getElementById('gear-locker-list');
    if (listEl) {
      if ((state.backpack || []).length === 0) {
        listEl.innerHTML = '<div class="font-mono text-xs text-[#9ca3af]">Tactical pack is empty.</div>';
      } else {
        listEl.innerHTML = state.backpack.map((entry, idx) => {
          const def = getG(entry.id) || { name: entry.id, tier: 'common', perkText: '' };
          const rar = getRar(def.tier);
          return `
            <div class="bg-[#121316] ${rar.cardClass} p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-pixel text-xs font-bold truncate ${rar.textClass}">${escapeHtml(def.name)}</span>
                  <span class="px-1.5 py-0.5 font-pixel text-[8px] font-bold shrink-0 ${rar.badgeClass}">${rar.label}</span>
                </div>
                <div class="font-mono text-[10px] text-[#9ca3af] truncate mt-0.5">${escapeHtml(def.perkText)}</div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${def.slot !== 'pack' ? `<button type="button" data-action="equip-pack" data-idx="${idx}" class="pixel-btn-primary min-h-[42px] px-2.5 py-1 font-pixel text-[10px]">EQUIP</button>` : ''}
                <button type="button" data-action="salvage-pack" data-idx="${idx}" class="pixel-btn min-h-[42px] px-2.5 py-1 font-pixel text-[10px]">+2 SCRP</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    const repBtn = document.getElementById('act-repair');
    const repSub = document.getElementById('act-repair-sub');
    if (repBtn && repSub) {
      const repProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('gear-repair') : null;
      const needsRepair = wDur < 100 || aDur < 100;
      const hasScrap = (state.inv.scrap || 0) >= 1;
      repBtn.disabled = Boolean(repProg) || !needsRepair || !hasScrap;
      repBtn.classList.toggle('upgrade-card-building', Boolean(repProg));
      repSub.innerHTML = repProg
        ? `<div class="upgrade-progress-track mt-1"><div class="upgrade-progress-fill" data-upg-progress-fill="gear-repair" style="width:${repProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="gear-repair">${escapeHtml(repProg.label)} ${repProg.pct}%</span></div>`
        : (!needsRepair
            ? '✔ Weapon & Armor at 100% Durability'
            : `-1 Scrp → +30% Dur (WPN ${wDur}% • ARM ${aDur}%)`);
    }

    const pickCraftBtn = document.getElementById('act-craft-lockpicks');
    const pickCraftSub = document.getElementById('act-craft-lockpicks-sub');
    if (pickCraftBtn && pickCraftSub) {
      const pickProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('craft-lockpicks') : null;
      const picksHeld = typeof state.inv.lockpicks === 'number' ? state.inv.lockpicks : 2;
      const breakPct = typeof getLockpickBreakChance === 'function' ? getLockpickBreakChance(state) : 55;
      const hasScrap = (state.inv.scrap || 0) >= 1;
      pickCraftBtn.disabled = Boolean(pickProg) || !hasScrap;
      pickCraftBtn.classList.toggle('upgrade-card-building', Boolean(pickProg));
      pickCraftSub.innerHTML = pickProg
        ? `<div class="upgrade-progress-track mt-1"><div class="upgrade-progress-fill" data-upg-progress-fill="craft-lockpicks" style="width:${pickProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="craft-lockpicks">${escapeHtml(pickProg.label)} ${pickProg.pct}%</span></div>`
        : `-1 Scrp → +2 Picks (Held: ${picksHeld} • ${breakPct}% Break Risk)`;
    }

    const traumaBtn = document.getElementById('act-trauma-care');
    const traumaTitle = document.getElementById('act-trauma-title');
    const traumaSub = document.getElementById('act-trauma-sub');
    if (traumaBtn && traumaTitle && traumaSub) {
      const traumaProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('trauma-care') : null;
      const isBitten = Boolean(state.flags && state.flags.bitten);
      const isBleeding = Boolean(state.flags && state.flags.bleeding);
      const vacCount = state.inv.vaccines || 0;
      const scrapCount = state.inv.scrap || 0;

      if (traumaProg) {
        traumaTitle.textContent = '🩹 TREATING WOUNDS...';
        traumaSub.innerHTML = `<div class="upgrade-progress-track mt-1"><div class="upgrade-progress-fill" data-upg-progress-fill="trauma-care" style="width:${traumaProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="trauma-care">${escapeHtml(traumaProg.label)} ${traumaProg.pct}%</span></div>`;
        traumaBtn.disabled = true;
        traumaBtn.className = 'pixel-btn upgrade-card-building min-h-[54px] p-2.5 text-left';
      } else if (isBitten || vacCount > 0) {
        traumaTitle.textContent = isBitten ? '💉 CURE BITE (VACCINE)' : `💉 ADMINISTER VACCINE (${vacCount})`;
        traumaSub.textContent = vacCount > 0
          ? '-1 Vaccine → Purge 100% INF & +15 HP'
          : '⚠️ Need Antiviral Vaccine (Sweep Clinics/Labs)';
        traumaBtn.disabled = vacCount < 1;
        traumaBtn.className = `${vacCount > 0 && (isBitten || (state.stats.infection || 0) > 0) ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[54px] p-2.5 text-left`;
      } else if (isBleeding) {
        traumaTitle.textContent = '🩹 DRESS BLEEDING WOUND';
        traumaSub.textContent = scrapCount > 0
          ? '-1 Scrp → Stop Bleed & +6 HP'
          : '⚠️ Need 1 Scrap to craft pressure dressing';
        traumaBtn.disabled = scrapCount < 1;
        traumaBtn.className = `${scrapCount > 0 ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[54px] p-2.5 text-left`;
      } else {
        traumaTitle.textContent = '🩹 TRAUMA & ANTIVIRAL CARE';
        traumaSub.textContent = '✔ No active bleeding or bite wounds';
        traumaBtn.disabled = true;
        traumaBtn.className = 'pixel-btn min-h-[54px] p-2.5 text-left';
      }
    }

    const restBtn = document.getElementById('act-rest');
    const restSub = document.getElementById('act-rest-sub');
    if (restBtn && restSub) {
      const restProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('field-rest') : null;
      const ftg = clamp(state.stats.fatigue || 0, 0, 100);
      const hasFood = (state.inv.food || 0) >= 1;
      restBtn.disabled = Boolean(restProg) || !hasFood;
      restBtn.classList.toggle('upgrade-card-building', Boolean(restProg));
      restSub.innerHTML = restProg
        ? `<div class="upgrade-progress-track mt-1"><div class="upgrade-progress-fill" data-upg-progress-fill="field-rest" style="width:${restProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="field-rest">${escapeHtml(restProg.label)} ${restProg.pct}%</span></div>`
        : (hasFood
            ? `-1 Food → -35% FTG (${ftg}%), +18 MOR`
            : '⚠️ Requires 1 Food Ration');
    }
  }

  function renderBasecampPanel() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    if (typeof ensureBasecampState !== 'function') return;
    const bc = ensureBasecampState(state);
    const travelInfo = typeof getBasecampTravelInfo === 'function'
      ? getBasecampTravelInfo(state)
      : { isAtBase: true, homeZoneId: 'st_mercy_clinic', apCost: 0, hops: 0, distanceKm: 0, canReturnNow: true };

    const zones = (typeof window !== 'undefined' && Array.isArray(window.SECTOR_9_MAP_ZONES)) ? window.SECTOR_9_MAP_ZONES : [];
    const getZ = (id) => (window.MAP_ZONE_BY_ID && window.MAP_ZONE_BY_ID.get(id)) || zones.find((z) => z.id === id) || { name: 'St. Mercy Triage Clinic', shortName: 'ST. MERCY CLINIC' };
    const homeZone = getZ(travelInfo.homeZoneId);
    const curZone = getZ(state.currentZone);

    const nightlyStrip = document.getElementById('basecamp-nightly-yield-strip');
    if (nightlyStrip) {
      const summary = typeof getBasecampNightlySummary === 'function'
        ? getBasecampNightlySummary(state)
        : { food: 0, water: 0, scrap: 0, ammo: 0, infPurge: 0, threatReduce: 0 };
      const yieldPills = [];
      if (summary.food > 0) yieldPills.push(`<span class="mil-badge-tag text-[#4ade80]">+${summary.food} FOOD/NIGHT</span>`);
      if (summary.water > 0) yieldPills.push(`<span class="mil-badge-tag text-[#38bdf8]">+${summary.water} H2O/NIGHT</span>`);
      if (summary.ammo > 0) yieldPills.push(`<span class="mil-badge-tag text-[#fbbf24]">+${summary.ammo} AMMO/NIGHT</span>`);
      if (summary.scrap > 0) yieldPills.push(`<span class="mil-badge-tag text-white">+${summary.scrap} SCRP/NIGHT</span>`);
      if (summary.infPurge > 0) yieldPills.push(`<span class="mil-badge-tag text-[#4ade80]">-${summary.infPurge}% INF/NIGHT</span>`);
      if (summary.threatReduce > 0) yieldPills.push(`<span class="mil-badge-tag text-[#cbd2d9]">-${summary.threatReduce}% THREAT/NIGHT</span>`);

      nightlyStrip.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 font-pixel text-xs">
          <span class="text-white font-bold">🏕️ HOME BASECAMP SECTOR: <span class="text-[#4ade80]">${escapeHtml(homeZone.shortName)}</span></span>
          <span class="px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] ${travelInfo.isAtBase ? 'text-[#4ade80]' : 'text-[#fbbf24]'}">
            ${travelInfo.isAtBase ? '● STATIONED AT BASECAMP' : `⚠ DEPLOYED AT ${escapeHtml(curZone.shortName)} (${travelInfo.distanceKm} KM AWAY)`}
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span class="font-mono text-[10px] text-[#9ca3af]">OVERNIGHT AUTO-YIELD:</span>
          ${yieldPills.length > 0 ? yieldPills.join('') : '<span class="font-mono text-[10px] text-[#9ca3af]">Upgrade Workshop or Expansions to automate nightly supplies.</span>'}
        </div>
      `;
    }

    const remoteGateEl = document.getElementById('basecamp-remote-gate-banner');
    const localWrapEl = document.getElementById('basecamp-local-features-wrap');

    if (!travelInfo.isAtBase) {
      if (remoteGateEl) {
        const apLeft = state.dailyActionsRemaining || 0;
        const transitProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('zone-transit') : null;
        const isReturningHome = Boolean(transitProg);
        const routeAmbush = typeof computeRouteAmbushRisk === 'function' && travelInfo.route
          ? computeRouteAmbushRisk(state, travelInfo.route)
          : 18;
        const campInfo = typeof getFieldCampAmbushInfo === 'function'
          ? getFieldCampAmbushInfo(state)
          : { chance: 20, allyReduction: 0, protectingAllies: [] };

        const allyWatchHtml = campInfo.protectingAllies && campInfo.protectingAllies.length > 0
          ? `<div class="font-mono text-[10px] text-[#4ade80]">🛡️ ALLIED SECTOR WATCH: ${escapeHtml(campInfo.protectingAllies.map((a) => a.name).join(' & '))} occupying ${escapeHtml(curZone.shortName)} (-${campInfo.allyReduction}% Camp Ambush Risk)</div>`
          : `<div class="font-mono text-[10px] text-[#9ca3af]">💡 Tip: Allied survivors occupying a sector reduce Field Camp ambush risk.</div>`;

        const totalSteps = 8;
        const activeSteps = transitProg ? Math.max(1, Math.round((transitProg.pct / 100) * totalSteps)) : 0;
        const footstepsReturnHtml = transitProg
          ? `
            <div class="bg-[#121316] border border-[#fbbf24] p-2.5 space-y-1.5 upgrade-card-building">
              <div class="flex items-center justify-between font-mono text-[10px]">
                <span class="text-[#fbbf24] font-bold" data-upg-progress-label="zone-transit">${escapeHtml(transitProg.label)} ${transitProg.pct}%</span>
                <span class="text-[#9ca3af]">${travelInfo.distanceKm} KM → ${escapeHtml(homeZone.shortName)}</span>
              </div>
              <div class="footsteps-track flex items-center justify-between gap-1 px-1 py-1 bg-[#0d0f12] border border-[#383d47]" data-footsteps-track="zone-transit">
                ${Array.from({ length: totalSteps }, (_, idx) => {
                  const isLit = idx < activeSteps;
                  const isCurrent = idx === activeSteps - 1;
                  const tiltClass = idx % 2 === 0 ? 'footstep-left' : 'footstep-right';
                  return `<span class="footstep-pip ${tiltClass} ${isLit ? 'is-stepped' : ''} ${isCurrent ? 'is-current-step' : ''}">👣</span>`;
                }).join('')}
              </div>
            </div>
          `
          : '';

        remoteGateEl.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2 font-pixel text-xs">
            <span class="text-[#fbbf24] font-bold">🚧 AWAY FROM BASECAMP (${escapeHtml(homeZone.name)})</span>
            <span class="font-mono text-[10px] text-white">AP AVAILABLE: ${apLeft} • RETURN COST: ${travelInfo.apCost} AP</span>
          </div>
          <p class="font-sans text-xs sm:text-sm text-[#cbd2d9] leading-relaxed">
            You must return to <strong>${escapeHtml(homeZone.shortName)}</strong> to access Basecamp HQ upgrades, expansions, fortifications, and airtight storage.
            ${travelInfo.canReturnNow
              ? `You have enough AP to march back now (${travelInfo.distanceKm} km, ${routeAmbush}% transit ambush risk).`
              : `You lack the <strong>${travelInfo.apCost} AP</strong> needed to reach Basecamp—pitch a temporary <strong>Field Camp (⛺)</strong> in ${escapeHtml(curZone.shortName)} to replenish AP!`}
          </p>
          ${allyWatchHtml}
          ${footstepsReturnHtml}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button type="button" ${travelInfo.canReturnNow && !isReturningHome ? '' : 'disabled'} data-action="return-to-basecamp"
              class="w-full ${travelInfo.canReturnNow && !isReturningHome ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[48px] px-3 py-2 font-pixel text-xs font-bold uppercase">
              ${isReturningHome ? '👣 MARCHING TO BASECAMP...' : `▶ RETURN TO BASECAMP (-${travelInfo.apCost} AP)`}
            </button>
            <button type="button" ${isReturningHome ? 'disabled' : ''} data-action="pitch-field-camp"
              class="w-full ${!travelInfo.canReturnNow ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[48px] px-3 py-2 font-pixel text-xs font-bold uppercase">
              ⛺ PITCH FIELD CAMP (+2 AP • ${campInfo.chance}% AMBUSH RISK)
            </button>
          </div>
        `;
        remoteGateEl.classList.remove('hidden');
      }
      if (localWrapEl) localWrapEl.classList.add('hidden');
      return;
    }

    if (remoteGateEl) remoteGateEl.classList.add('hidden');
    if (localWrapEl) localWrapEl.classList.remove('hidden');

    const sec = typeof getBasecampSecurityRating === 'function'
      ? getBasecampSecurityRating(state)
      : { totalSecurity: 0, vaultProtection: 0, label: 'EXPOSED' };

    const mainTierEl = document.getElementById('basecamp-main-tier-panel');
    if (mainTierEl && Array.isArray(window.BASECAMP_EXPANSION_DEFS)) {
      const baseLv = clamp(bc.basecampLevel || 1, 1, window.MAX_MAIN_BASECAMP_LEVEL || 10);
      const maxBaseLv = window.MAX_MAIN_BASECAMP_LEVEL || 10;
      const nextCost = typeof getMainBasecampUpgradeCost === 'function' ? getMainBasecampUpgradeCost(baseLv) : null;
      const canAffordMain = nextCost && typeof canAffordUpgradeCost === 'function'
        ? canAffordUpgradeCost(nextCost, state.inv)
        : false;
      const costStr = nextCost && typeof formatUpgradeCostString === 'function'
        ? formatUpgradeCostString(nextCost, state.inv)
        : '';

      const unlockChips = window.BASECAMP_EXPANSION_DEFS.map((exp) => {
        const unlocked = baseLv >= exp.unlockBasecampLevel;
        return `<span class="mil-badge-tag ${unlocked ? 'text-[#4ade80]' : 'text-[#9ca3af]'}">${exp.icon} ${escapeHtml(exp.name)}: ${unlocked ? 'UNLOCKED' : `LV.${exp.unlockBasecampLevel}`}</span>`;
      }).join(' ');

      const isMainBuilding = Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress('main-basecamp'));
      const isMainFlash = Boolean(typeof isUpgradeRecentlyCompleted === 'function' && isUpgradeRecentlyCompleted('main-basecamp'));
      mainTierEl.className = `pixel-subpanel p-3 space-y-2 border ${isMainBuilding ? 'upgrade-card-building' : 'border-[#828f78]'} ${isMainFlash ? 'upgrade-complete-flash' : ''}`;

      const mainActionHtml = baseLv >= maxBaseLv
        ? '<div class="font-pixel text-xs text-[#4ade80]">✔ BASECAMP COMMAND HQ AT MAXIMUM LEVEL 10</div>'
        : renderUpgradeProgressBarHtml(
            'main-basecamp',
            `<button type="button" data-action="upgrade-main-basecamp" class="w-full ${canAffordMain ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[44px] py-2 px-3 font-pixel text-xs font-bold uppercase">▲ UPGRADE BASECAMP HQ TO LV.${baseLv + 1}: ${escapeHtml(costStr)}</button>`
          );

      mainTierEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 font-pixel text-xs">
          <span class="text-white font-bold">🏰 BASECAMP COMMAND HQ — LEVEL ${baseLv} / ${maxBaseLv}</span>
          <span class="px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] text-[#4ade80]">EXPANSION TIER ${baseLv}</span>
        </div>
        <div class="font-mono text-[11px] text-[#cbd2d9] leading-relaxed">
          Upgrading your Basecamp Command HQ permanently adds <strong>+20 Max Walls</strong> &amp; <strong>+12 Camp Defense</strong> per level and unlocks specialized Basecamp Expansions.
        </div>
        <div class="flex flex-wrap gap-1.5">${unlockChips}</div>
        ${mainActionHtml}
      `;
    }

    const wallLabel = document.getElementById('basecamp-wall-label');
    const wallBar = document.getElementById('basecamp-wall-bar');
    const secBadge = document.getElementById('basecamp-security-badge');
    if (wallLabel) wallLabel.textContent = `WALL INTEGRITY: ${bc.wallIntegrity}/${bc.maxWallIntegrity}`;
    if (wallBar) wallBar.style.width = `${clamp(Math.round((bc.wallIntegrity / Math.max(1, bc.maxWallIntegrity)) * 100), 0, 100)}%`;
    if (secBadge) {
      secBadge.textContent = `STASH SECURITY: ${sec.vaultProtection}% (${sec.label})`;
      secBadge.style.color = sec.vaultProtection >= 70 ? '#4ade80' : sec.vaultProtection >= 40 ? '#fbbf24' : '#fca5a5';
    }

    const wallProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('wall-repair') : null;
    const fortProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('fortify-perimeter') : null;
    const patchBtn = document.getElementById('btn-repair-basecamp-walls');
    if (patchBtn) {
      patchBtn.disabled = Boolean(wallProg) || bc.wallIntegrity >= bc.maxWallIntegrity || (state.inv.scrap || 0) < 1;
      patchBtn.innerHTML = wallProg
        ? `🧱 ${escapeHtml(wallProg.label)} ${wallProg.pct}%`
        : '🧱 PATCH WALLS (-1 SCRP)';
    }
    const fortifyBtn = document.getElementById('act-fortify');
    if (fortifyBtn) {
      fortifyBtn.disabled = Boolean(fortProg) || (state.inv.scrap || 0) < 2 || (state.stats.stamina || 0) < 10;
      fortifyBtn.innerHTML = fortProg
        ? `🛡️ ${escapeHtml(fortProg.label)} ${fortProg.pct}%`
        : '🛡️ FORTIFY PERIMETER (-2 SCRP → +15 DEF) <span class="kbd-badge hidden sm:inline-flex">B</span>';
    }

    const expListEl = document.getElementById('basecamp-expansions-list');
    if (expListEl && Array.isArray(window.BASECAMP_EXPANSION_DEFS)) {
      const baseLv = clamp(bc.basecampLevel || 1, 1, window.MAX_MAIN_BASECAMP_LEVEL || 10);
      expListEl.innerHTML = window.BASECAMP_EXPANSION_DEFS.map((exp) => {
        const isUnlocked = baseLv >= exp.unlockBasecampLevel;
        const curLv = (bc.expansions && bc.expansions[exp.id]) || 0;
        const isMax = curLv >= exp.maxLevel;
        const desc = exp.descByLevel[curLv] || exp.descByLevel[0];
        const costInfo = typeof getUpgradeNextCost === 'function' ? getUpgradeNextCost(exp, curLv) : null;
        const canAfford = isUnlocked && costInfo && typeof canAffordUpgradeCost === 'function'
          ? canAffordUpgradeCost(costInfo, state.inv)
          : false;
        const costStr = costInfo && typeof formatUpgradeCostString === 'function'
          ? formatUpgradeCostString(costInfo, state.inv)
          : '';
        const taskKey = `exp-${exp.id}`;
        const isBuilding = Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress(taskKey));
        const isFlash = Boolean(typeof isUpgradeRecentlyCompleted === 'function' && isUpgradeRecentlyCompleted(taskKey));

        let actionHtml = '';
        if (!isUnlocked) {
          actionHtml = `<div class="px-2 py-1.5 bg-[#181a1f] border border-[#2e323b] font-mono text-[10px] text-[#fbbf24]">🔒 REQUIRES BASECAMP HQ LV.${exp.unlockBasecampLevel} (CURRENT: LV.${baseLv})</div>`;
        } else if (isMax) {
          actionHtml = '<div class="font-pixel text-[10px] text-[#4ade80]">✔ MAX EXPANSION LEVEL 10</div>';
        } else {
          const verb = curLv === 0 ? 'CONSTRUCT LV.1' : `UPGRADE TO LV.${curLv + 1}`;
          actionHtml = renderUpgradeProgressBarHtml(
            taskKey,
            `<button type="button" data-action="upgrade-expansion" data-expansion-id="${escapeHtml(exp.id)}" class="w-full ${canAfford ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[42px] py-1.5 px-2 font-pixel text-[10px] uppercase">▲ ${verb}: ${escapeHtml(costStr)}</button>`
          );
        }

        return `
          <div class="bg-[#121316] border ${isBuilding ? 'upgrade-card-building' : isUnlocked ? 'border-[#383d47]' : 'border-[#262a33] opacity-80'} ${isFlash ? 'upgrade-complete-flash' : ''} p-2.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2 font-pixel text-[11px]">
              <span class="text-white font-bold">${exp.icon} ${escapeHtml(exp.name)}</span>
              <span class="font-mono ${isUnlocked ? 'text-[#4ade80]' : 'text-[#9ca3af]'}">${isUnlocked ? `LV ${curLv}/${exp.maxLevel}` : `LOCKED (HQ LV.${exp.unlockBasecampLevel})`}</span>
            </div>
            <div class="font-mono text-[10px] text-[#9ca3af] leading-snug">${escapeHtml(desc)}</div>
            ${actionHtml}
          </div>
        `;
      }).join('');
    }

    const droneStatusBadge = document.getElementById('basecamp-drone-status-badge');
    const droneReportText = document.getElementById('basecamp-drone-report-text');
    const droneActionSlot = document.getElementById('basecamp-drone-action-slot');
    if (droneStatusBadge && droneReportText && droneActionSlot) {
      const readyToBuild = typeof isBasecampDroneProgressionReady === 'function'
        ? isBasecampDroneProgressionReady(state)
        : (state.day >= 18);

      if (!bc.droneUnlocked) {
        droneStatusBadge.textContent = readyToBuild ? 'READY (4 SCRP + 1 RELAY + 1 LITHIUM)' : 'LOCKED (DAY 18+ OR WATCHTOWER LV.2)';
        droneStatusBadge.className = `px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] ${readyToBuild ? 'text-[#fbbf24]' : 'text-[#9ca3af]'}`;
        droneReportText.textContent = readyToBuild
          ? `Engineering telemetry unlocked! Assemble the Basecamp Recon Drone Bay (4 Scrap + 1 Optic Relay [${state.inv.opticRelays || 0}/1] + 1 Lithium Cell [${state.inv.lithiumCells || 0}/1]) to scout ahead for Horde or Raider invasions.`
          : 'Late-progression recon bay: unlocks once you reach Day 18+ or upgrade Watchtower & Floodlights to Level 2+.';
        droneActionSlot.innerHTML = readyToBuild
          ? renderUpgradeProgressBarHtml(
              'drone-bay',
              '<button type="button" data-action="unlock-drone" class="w-full pixel-btn-primary min-h-[44px] px-3 py-1.5 font-pixel text-[11px] uppercase">🚁 ASSEMBLE RECON DRONE BAY (4 SCRAP + 1 RELAY + 1 LITHIUM)</button>'
            )
          : '';
      } else {
        const cd = bc.droneCooldownDays || 0;
        const earlyWarnActive = (bc.droneEarlyWarningUntilDay || 0) >= (state.day || 1);
        droneStatusBadge.textContent = cd > 0
          ? `RECHARGING (${cd} DAY${cd > 1 ? 'S' : ''} LEFT)`
          : 'ONLINE // READY TO LAUNCH';
        droneStatusBadge.className = `px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] ${cd > 0 ? 'text-[#fbbf24]' : 'text-[#4ade80]'}`;
        droneReportText.textContent = (bc.lastDroneReport && bc.lastDroneReport.summary)
          ? bc.lastDroneReport.summary
          : 'Recon Drone charged and awaiting launch orders to scan surrounding avenues for incoming raids.';
        droneActionSlot.innerHTML = cd > 0
          ? `<div class="px-2.5 py-1.5 bg-[#121316] border border-[#2e323b] font-mono text-[10px] text-[#cbd2d9]">${earlyWarnActive ? `🛡️ Early-Warning Perimeter Lock active through Day ${bc.droneEarlyWarningUntilDay} • ` : ''}Battery recharging (${cd} day(s) remaining).</div>`
          : '<button type="button" data-action="deploy-drone" class="w-full pixel-btn-primary min-h-[44px] px-3 py-1.5 font-pixel text-[11px] font-bold uppercase">🚁 LAUNCH BASECAMP RECON DRONE</button>';
      }
    }

    const storageEl = document.getElementById('basecamp-storage-grid');
    if (storageEl) {
      const hoardInfo = typeof getStorageHoardingInvasionBonus === 'function'
        ? getStorageHoardingInvasionBonus(state)
        : { totalBonus: 0, reasons: [] };
      const hoardBanner = hoardInfo.totalBonus > 0
        ? `<div class="sm:col-span-2 lg:col-span-3 bg-[#241b14] border border-[#f59e0b]/70 px-2.5 py-1.5 font-mono text-[10px] text-[#fbbf24]">⚠️ STASH HOARDING HEAT (+${hoardInfo.totalBonus}% OVERNIGHT INVASION RISK): ${escapeHtml(hoardInfo.reasons.join(' • '))} — Upgrade Storage Locker to raise safe capacity!</div>`
        : '';
      const totalPackAmmo = typeof getTotalAmmo === 'function' ? getTotalAmmo(state) : (state.inv.ammo || 0);
      const items = [
        { key: 'food', label: '🥫 FOOD', stashed: bc.storage.food || 0, pack: state.inv.food || 0, step: 1, bulk: 5 },
        { key: 'water', label: '💧 H2O', stashed: bc.storage.water || 0, pack: state.inv.water || 0, step: 1, bulk: 5 },
        { key: 'meds', label: '💊 MEDS', stashed: bc.storage.meds || 0, pack: state.inv.meds || 0, step: 1, bulk: 3 },
        { key: 'ammo', label: '🔫 AMMO', stashed: bc.storage.ammo || 0, pack: totalPackAmmo, step: 4, bulk: 12 },
        { key: 'scrap', label: '🔩 SCRP', stashed: bc.storage.scrap || 0, pack: state.inv.scrap || 0, step: 1, bulk: 5 }
      ];
      storageEl.innerHTML = hoardBanner + items.map((it) => `
        <div class="bg-[#121316] border border-[#2e323b] p-2.5 space-y-2">
          <div class="flex items-center justify-between gap-1">
            <span class="font-pixel text-[10px] text-[#cbd2d9]">${it.label}</span>
            <span class="font-mono text-[10px] text-[#9ca3af]">PACK: <strong class="text-white">${it.pack}</strong></span>
          </div>
          <div class="font-mono text-xs font-bold text-white">${it.stashed} STASHED</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-action="storage-xfer" data-res-key="${it.key}" data-dir="deposit" data-qty="${it.step}" class="pixel-btn-primary min-h-[38px] px-1.5 py-0.5 font-pixel text-[9px]">+${it.step} STASH</button>
            <button type="button" data-action="storage-xfer" data-res-key="${it.key}" data-dir="withdraw" data-qty="${it.step}" class="pixel-btn min-h-[38px] px-1.5 py-0.5 font-pixel text-[9px]">-${it.step} TAKE</button>
            <button type="button" data-action="storage-xfer" data-res-key="${it.key}" data-dir="deposit" data-qty="9999" class="pixel-btn min-h-[36px] px-1.5 py-0.5 font-pixel text-[9px] text-[#4ade80]">STASH ALL</button>
            <button type="button" data-action="storage-xfer" data-res-key="${it.key}" data-dir="withdraw" data-qty="9999" class="pixel-btn min-h-[36px] px-1.5 py-0.5 font-pixel text-[9px] text-[#38bdf8]">TAKE ALL</button>
          </div>
          <div class="flex items-center gap-1.5 pt-1 border-t border-[#262a33]">
            <input id="storage-qty-${it.key}" type="number" min="1" max="999" value="${it.bulk}" aria-label="Custom ${it.key} quantity"
              class="w-16 min-h-[40px] bg-[#181a1f] border border-[#383d47] px-1.5 py-0.5 font-mono text-sm sm:text-xs text-white text-center focus:outline-none focus:border-[#828f78]" />
            <button type="button" data-action="storage-xfer-custom" data-res-key="${it.key}" data-dir="deposit" class="flex-1 pixel-btn-primary min-h-[40px] px-1.5 py-0.5 font-pixel text-[9px]">STASH X</button>
            <button type="button" data-action="storage-xfer-custom" data-res-key="${it.key}" data-dir="withdraw" class="flex-1 pixel-btn min-h-[40px] px-1.5 py-0.5 font-pixel text-[9px]">TAKE X</button>
          </div>
        </div>
      `).join('');
    }

    const upgEl = document.getElementById('basecamp-upgrades-list');
    if (upgEl && Array.isArray(window.BASECAMP_UPGRADE_DEFS)) {
      const matDefs = Array.isArray(window.BASECAMP_MATERIAL_DEFS) ? window.BASECAMP_MATERIAL_DEFS : [];
      const sortedMats = [...matDefs].sort((a, b) => (state.inv[b.id] || 0) - (state.inv[a.id] || 0));
      const matBarHtml = sortedMats.length > 0
        ? `<div class="md:col-span-2 bg-[#121316] border border-[#2e323b] p-2 space-y-1.5">
            <div class="flex items-center justify-between font-pixel text-[10px] text-[#9ca3af]">
              <span>SPECIALIZED SALVAGE PARTS (14 TYPES):</span>
              <span>SWEEP BUILDINGS &amp; DUNGEONS</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${sortedMats.map((m) => {
                const cnt = state.inv[m.id] || 0;
                return `<span title="${escapeHtml(m.name)} — ${escapeHtml(m.usedFor)}" class="mil-badge-tag ${cnt > 0 ? 'text-[#4ade80] border-[#828f78]' : 'text-[#6b7280] opacity-75'}">${m.icon} ${escapeHtml(m.shortLabel)}: <strong>${cnt}</strong></span>`;
              }).join('')}
            </div>
          </div>`
        : '';

      upgEl.innerHTML = matBarHtml + window.BASECAMP_UPGRADE_DEFS.map((u) => {
        const lv = bc.upgrades[u.id] || 0;
        const isMax = lv >= u.maxLevel;
        const costInfo = typeof getUpgradeNextCost === 'function'
          ? getUpgradeNextCost(u, lv)
          : { scrapCost: u.scrapCosts[lv] || 0, materials: [] };
        const desc = u.descByLevel[lv] || u.descByLevel[0];
        const canAfford = typeof canAffordUpgradeCost === 'function'
          ? canAffordUpgradeCost(costInfo, state.inv)
          : (state.inv.scrap || 0) >= costInfo.scrapCost;
        const costLabel = typeof formatUpgradeCostString === 'function'
          ? formatUpgradeCostString(costInfo, state.inv)
          : `${costInfo.scrapCost} SCRAP`;
        const taskKey = `fac-${u.id}`;
        const isBuilding = Boolean(typeof getActiveUpgradeProgress === 'function' && getActiveUpgradeProgress(taskKey));
        const isFlash = Boolean(typeof isUpgradeRecentlyCompleted === 'function' && isUpgradeRecentlyCompleted(taskKey));

        const actionBtnHtml = isMax
          ? '<div class="font-pixel text-[10px] text-[#4ade80]">✔ MAX LEVEL REACHED</div>'
          : renderUpgradeProgressBarHtml(
              taskKey,
              `<button type="button" data-action="upgrade-base" data-upgrade-id="${escapeHtml(u.id)}" class="w-full ${canAfford ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[42px] py-1.5 px-2 font-pixel text-[10px] uppercase">▲ LV.${lv + 1}: ${escapeHtml(costLabel)}</button>`
            );

        const facIconImg = u.iconUrl
          ? `<img src="${escapeHtml(u.iconUrl)}" alt="${escapeHtml(u.name)}" onerror="this.style.display='none'" class="w-5 h-5 object-contain bg-[#181a1f] border border-[#2e323b] p-0.5 shrink-0" />`
          : '';

        return `
          <div class="bg-[#121316] border ${isBuilding ? 'upgrade-card-building' : 'border-[#2e323b]'} ${isFlash ? 'upgrade-complete-flash' : ''} p-2.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2 font-pixel text-[11px]">
              <span class="text-white font-bold inline-flex items-center gap-1.5">${facIconImg}<span>${u.icon} ${escapeHtml(u.name)}</span></span>
              <span class="font-mono text-[#cbd2d9]">LV ${lv}/${u.maxLevel}</span>
            </div>
            <div class="font-mono text-[10px] text-[#9ca3af] leading-snug">${escapeHtml(desc)}</div>
            ${actionBtnHtml}
          </div>
        `;
      }).join('');
    }
  }

  function formatLootLogEntryHtml(entry) {
    if (!entry) return '';
    if (typeof entry === 'string') {
      return `<div class="border-b border-[#2e323b] pb-1">${escapeHtml(entry)}</div>`;
    }
    const getRar = (t) => (typeof window.getGearRarityMeta === 'function' ? window.getGearRarityMeta(t) : { textClass: '' });
    const rar = entry.tier ? getRar(entry.tier) : null;
    const textCls = rar ? rar.textClass : '';
    return `<div class="border-b border-[#2e323b] pb-1 ${textCls}">${escapeHtml(entry.text)}</div>`;
  }

  function renderContactsAndLogs(renderFullUnitTab = false) {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;

    const floatingLootBody = document.getElementById('floating-loot-log-body');
    const headerLootCountEl = document.getElementById('header-loot-count');
    const floatingLootCountEl = document.getElementById('floating-loot-count');
    const lootTotalStr = String((state.lootLog || []).length);
    if (headerLootCountEl) headerLootCountEl.textContent = lootTotalStr;
    if (floatingLootCountEl) floatingLootCountEl.textContent = lootTotalStr;

    const lootItemsHtml = (state.lootLog || []).slice(0, 25).map(formatLootLogEntryHtml).join('') || '<div class="text-[#9ca3af] italic">No supplies logged yet.</div>';
    if (floatingLootBody) {
      floatingLootBody.innerHTML = lootItemsHtml;
    }
    syncFloatingLootWindowVisibility();

    const badgeEl = document.getElementById('hud-contacts-badge');
    if (state.recurringCast && badgeEl) {
      const metCount = Object.values(state.recurringCast).filter((c) => c && c.met).length;
      badgeEl.textContent = `(${metCount})`;
    }

    if (!renderFullUnitTab) return;

    if (typeof ensureQuestAndOverseerState === 'function') {
      ensureQuestAndOverseerState(state);
    }

    if (state.overseer) {
      const rep = state.overseer.rep || 0;
      const rank = rep >= 60 ? 'VANGUARD' : rep >= 30 ? 'OPERATIVE' : 'RECRUIT';
      document.getElementById('overseer-rep-badge').textContent = `STANDING: ${rep} • ${rank}`;
      document.getElementById('overseer-dialogue-text').textContent = state.overseer.lastQuote;
    }

    const qListEl = document.getElementById('quest-board-list');
    const qCountBadge = document.getElementById('quest-board-count-badge');
    const qCooldownBanner = document.getElementById('quest-board-cooldown-banner');
    if (qListEl && state.quests) {
      const boardCd = state.quests.boardRefreshCooldownDays || 0;
      const cdMap = state.quests.cooldowns || {};
      const cdEntries = Object.entries(cdMap).filter(([, d]) => d > 0);
      qCountBadge.textContent = boardCd > 0
        ? `${state.quests.active.length}/2 ACTIVE • CD ${boardCd}D`
        : `${state.quests.active.length}/2 ACTIVE`;

      if (qCooldownBanner) {
        if (boardCd > 0 || cdEntries.length > 0) {
          const parts = [];
          if (boardCd > 0) parts.push(`Board Dispatch Cooldown: ${boardCd} day(s) until next contract acceptance`);
          if (cdEntries.length > 0) parts.push(`${cdEntries.length} completed contract(s) in 3-day rotation cooldown`);
          qCooldownBanner.textContent = `⏳ ${parts.join(' • ')}`;
          qCooldownBanner.classList.remove('hidden');
        } else {
          qCooldownBanner.classList.add('hidden');
        }
      }

      const activeHtml = (state.quests.active || []).map((q) => `
        <div class="bg-[#121316] p-2.5 space-y-1.5">
          <div class="flex items-center justify-between gap-1 font-pixel text-[11px]">
            <span class="text-white font-bold">[ACTIVE] ${escapeHtml(q.title)}</span>
            <span class="font-mono text-[#cbd2d9]">${q.progress}/${q.target}</span>
          </div>
          <div class="font-mono text-[10px] text-[#9ca3af]">${escapeHtml(q.desc)}</div>
          ${q.completed
            ? `<button type="button" data-action="claim-quest" data-quest-id="${escapeHtml(q.id)}" class="w-full pixel-btn-primary min-h-[42px] py-1.5 px-2 font-pixel text-[10px] uppercase">★ CLAIM REWARD (${escapeHtml(q.rewardText)})</button>`
            : `<div class="font-mono text-[9px] text-[#cbd2d9]">REWARD: ${escapeHtml(q.rewardText)}</div>`}
        </div>
      `).join('');

      const availHtml = (state.quests.available || []).map((q) => {
        const qCd = cdMap[q.id] || 0;
        const isLocked = boardCd > 0 || qCd > 0;
        const btnText = qCd > 0 ? `⏳ CD ${qCd}D` : boardCd > 0 ? `⏳ BOARD ${qCd}D` : '+ ACCEPT';
        return `
          <div class="bg-[#121316] p-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-pixel text-[11px] text-white truncate">${escapeHtml(q.title)}</div>
              <div class="font-mono text-[9px] text-[#9ca3af] truncate">${escapeHtml(q.rewardText)}</div>
            </div>
            <button type="button" ${isLocked ? 'disabled' : ''} data-action="accept-quest" data-quest-id="${escapeHtml(q.id)}" class="quest-accept-btn min-h-[42px] px-2.5 py-1.5 font-pixel text-[10px] uppercase shrink-0">${btnText}</button>
          </div>
        `;
      }).join('');

      qListEl.innerHTML = activeHtml + availHtml;
    }

    const contactsEl = document.getElementById('recurring-contacts-list');
    if (contactsEl && state.recurringCast) {
      const allNpcs = Object.values(state.recurringCast);
      const metNpcs = allNpcs.filter((c) => c && c.met);
      if (metNpcs.length === 0) {
        contactsEl.innerHTML = '<div class="font-mono text-xs text-[#9ca3af]">No recurring survivors contacted yet. Explore or Hunt in Sector 9 to cross paths.</div>';
      } else {
        contactsEl.innerHTML = metNpcs.map((c) => {
          const isAlly = c.status === 'ALLIED' || c.arcChosen === 'ALLY_PACT';
          const hasSig = Boolean(c.signatureRewardClaimed);
          const rescueReady = isAlly && (c.trust || 0) >= 65 && !(state.flags && state.flags.alliedRescueUsed);
          return `
            <div class="bg-[#121316] p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-pixel text-[11px] text-white truncate">[${escapeHtml(c.icon)}] ${escapeHtml(c.name)} • ${escapeHtml(c.status)}${hasSig ? ' ★' : ''}${rescueReady ? ' ❤️‍🩹' : ''}</div>
                <div class="font-mono text-[10px] text-[#9ca3af] truncate">Trust: ${c.trust}/100 • ${escapeHtml(isAlly ? c.allyPerkLabel : c.role)}</div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${isAlly
                  ? `<button type="button" data-action="ally-expedition" data-npc-id="${escapeHtml(c.id)}" class="pixel-btn-primary min-h-[42px] px-2.5 py-1 font-pixel text-[10px]">EXPEDITION</button>`
                  : `<button type="button" data-action="hail-npc" data-npc-id="${escapeHtml(c.id)}" class="pixel-btn min-h-[42px] px-2.5 py-1 font-pixel text-[10px]">HAIL</button>`}
              </div>
            </div>
          `;
        }).join('');
      }
    }
  }

  /* ==================== 4-ERA PROGRESSION-ADAPTIVE OPS BRIEFING ==================== */
  function renderBriefingPanel(state, zone, timeStage, maxAp) {
    const ctx = typeof getOpsProgressionContext === 'function'
      ? getOpsProgressionContext(state)
      : {
          eraId: 'ERA_1',
          eraBadge: 'ERA I // FOOTHOLD',
          eraColorClass: 'text-[#4ade80] border-[#828f78]',
          eraObjective: 'Allocate your remaining Action Points.',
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

    const apLeft = state.dailyActionsRemaining || 0;
    const w = state.weather || { label: 'Temperate Clear', tempC: 21 };
    const apPips = Array.from({ length: maxAp }, (_, i) => (i < apLeft ? '●' : '○')).join(' ');

    document.getElementById('event-category').textContent = `${ctx.eraBadge} • DAY ${state.day}`;

    const apBadge = document.getElementById('briefing-ap-badge');
    if (apBadge) {
      apBadge.textContent = `${apPips} (${apLeft}/${maxAp} AP) • ${timeStage.icon} ${timeStage.label}`;
    }

    const briefTitle = document.getElementById('briefing-title');
    if (briefTitle) {
      const locTag = ctx.isAtBase ? '🏕️ HOME BASECAMP' : `📍 ${zone.specialty || 'FORWARD SECTOR'}`;
      briefTitle.textContent = `Day ${state.day} — ${zone.name} [${locTag}]`;
    }

    const briefSub = document.getElementById('briefing-subtitle');
    if (briefSub) {
      const daysUntilEvac = Math.max(0, 100 - (state.day || 1));
      const evacPrefix = (state.day || 1) >= 90
        ? `🚁 EXTRACTION TIMER: ${daysUntilEvac === 0 ? 'TODAY (DAY 100)' : `${daysUntilEvac} DAY${daysUntilEvac === 1 ? '' : 'S'} REMAINING`} — `
        : '';
      briefSub.textContent = `${evacPrefix}${ctx.eraObjective} (${w.label} ${w.tempC}°C • ${timeStage.clock})`;
    }

    const nightWatchEl = document.getElementById('briefing-night-watch-report');
    if (nightWatchEl) {
      if (state.lastNightWatchReport && state.day > 1) {
        nightWatchEl.classList.remove('hidden');
        nightWatchEl.textContent = `🌅 NIGHT WATCH REPORT (DAY ${state.day}): ${state.lastNightWatchReport}`;
      } else {
        nightWatchEl.classList.add('hidden');
      }
    }

    const milTracker = document.getElementById('briefing-military-directive');
    if (milTracker) {
      const met = typeof isMilitaryDropConditionMet === 'function' ? isMilitaryDropConditionMet(state) : false;
      const isMilDone = !state.militaryDropQuest || met || Boolean(state.militaryDropSpawned) || Boolean(state.militaryDropClaimed);
      const alertLines = [];

      if (ctx.urgentAlerts && ctx.urgentAlerts.length > 0) {
        alertLines.push(`<div class="text-[#fbbf24] font-bold">⚡ SITUATION ALERT: ${escapeHtml(ctx.urgentAlerts.join(' • '))}</div>`);
      }
      if (!isMilDone) {
        const pct = typeof getMilitaryDropTriggerChance === 'function' ? getMilitaryDropTriggerChance(state) : 45;
        alertLines.push(`<div><span class="text-white font-bold">🎖️ PRIORITY DROP (${pct}% ODDS):</span> ${escapeHtml(state.militaryDropQuest.title)} — ${escapeHtml(state.militaryDropQuest.desc)}</div>`);
      }

      if (alertLines.length === 0) {
        milTracker.classList.add('hidden');
      } else {
        milTracker.classList.remove('hidden');
        milTracker.innerHTML = alertLines.join('');
      }
    }

    const opExploreBtn = document.getElementById('brief-op-explore');
    if (opExploreBtn) {
      opExploreBtn.disabled = apLeft < 1;
      const titleHtml = ctx.hasDiaryCacheHere
        ? '<span class="kbd-badge hidden sm:inline-flex mr-1.5">1</span>📜 UNCOVER DIARY STASH CACHE & EXPLORE HOMES'
        : `<span class="kbd-badge hidden sm:inline-flex mr-1.5">1</span>🧭 EXPLORE UNKNOWN BUILDINGS & HOMES (${ctx.unexploredCount} UNEXPLORED)`;
      const subText = ctx.hasDiaryCacheHere
        ? 'Diary coordinates active in this district! Breach buildings to claim hidden stash'
        : `Breach residential homes & landmarks room-by-room • ${ctx.boltedCount} Bolted Shelter(s) here`;
      opExploreBtn.className = `w-full ${ctx.hasDiaryCacheHere && apLeft >= 1 ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[58px] p-3 text-left flex items-center justify-between gap-2`;
      opExploreBtn.innerHTML = `
        <div>
          <div class="font-pixel text-xs sm:text-sm font-bold text-white">${titleHtml}</div>
          <div class="font-mono text-[11px] text-[#9ca3af] mt-0.5">${escapeHtml(subText)}</div>
        </div>
        <span class="mil-badge-tag shrink-0">1 AP</span>
      `;
    }

    const opHuntBtn = document.getElementById('brief-op-hunt');
    if (opHuntBtn) {
      opHuntBtn.disabled = apLeft < 1;
      const boss = ctx.eligibleBoss;
      const titleHtml = boss
        ? `<span class="kbd-badge hidden sm:inline-flex mr-1.5">2</span>☠️ INTERCEPT APEX THREAT: ${escapeHtml(boss.name.toUpperCase())}`
        : timeStage.isNight
          ? '<span class="kbd-badge hidden sm:inline-flex mr-1.5">2</span>🌙 NIGHT HUNT & HOSTILE PATROL (HIGH DANGER)'
          : '<span class="kbd-badge hidden sm:inline-flex mr-1.5">2</span>🎯 HUNT & PATROL SECTOR HOSTILES';
      const subText = boss
        ? `${boss.tier} sighted in Sector 9! Track & engage for guaranteed trophy gear`
        : timeStage.isNight
          ? 'Nightfall increases ambush & horde swarm odds — higher salvage & ammo drops'
          : 'Track roaming infected/raiders or engage multi-wave horde packs';
      opHuntBtn.className = `w-full pixel-btn ${boss ? 'border-[#ef4444]/80' : ''} min-h-[58px] p-3 text-left flex items-center justify-between gap-2`;
      opHuntBtn.innerHTML = `
        <div>
          <div class="font-pixel text-xs sm:text-sm font-bold ${boss ? 'text-[#fca5a5]' : 'text-white'}">${titleHtml}</div>
          <div class="font-mono text-[11px] text-[#9ca3af] mt-0.5">${escapeHtml(subText)}</div>
        </div>
        <span class="mil-badge-tag shrink-0">1 AP</span>
      `;
    }

    const opEssBtn = document.getElementById('brief-op-essentials');
    if (opEssBtn) {
      opEssBtn.disabled = apLeft < 1;
      const specMap = {
        st_mercy_clinic: { title: '💊 SCAVENGE MEDICAL & TRIAGE SUPPLIES', sub: 'Forage trauma kits, purified H2O & medical salvage around St. Mercy' },
        rooftop_skyline: { title: '💧 HARVEST ROOFTOP RAINWATER & RATIONS', sub: 'Collect clean cistern water, MREs & optic relays above the fog' },
        neon_arcade: { title: '🥫 FORAGE DINER RATIONS & ALLEY SALVAGE', sub: 'Scavenge preserved food, water & electronics in Neon Alley' },
        overpass_9: { title: '🚛 SALVAGE CONVOY RATIONS & HARDWARE', sub: 'Strip MREs, water jugs & vehicle parts along Overpass 9' },
        subway_concourse: { title: '🚰 TAP AQUIFER WATER & RELIEF RATIONS', sub: 'Draw clean sub-platform water & FEMA relief packs' },
        iron_fab_bay: { title: '🔩 SALVAGE FOUNDRY ALLOY & ESSENTIALS', sub: 'Gather industrial scrap, purified water & worker rations' },
        pier4_checkpoint: { title: '⚓ SCAVENGE HARBOR RATIONS & ORDNANCE', sub: 'Recover marine MREs, water & drydock hardware near Pier 4' },
        bio_research_lab: { title: '💉 HARVEST BSL-4 ANTIVIRALS & BIO-SEALANT', sub: 'Scavenge antiviral vaccines, sterile water & lab supplies' },
        black_site_bunker: { title: '⚡ SALVAGE BLACK-SITE ORDNANCE & CELLS', sub: 'Recover military rations, lithium cells & prototype munitions' },
        helipad_charlie_pad: { title: '🚁 SECURE EVACUATION FLARES & FUEL RATIONS', sub: 'Scavenge helipad emergency kits, rations & boarding gear' }
      };
      const spec = specMap[zone.id] || {
        title: '🥫💧 GATHER SURVIVAL ESSENTIALS',
        sub: 'Forage rations, purify clean water & scavenge medical/salvage supplies'
      };
      opEssBtn.innerHTML = `
        <div>
          <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">3</span>${spec.title}</div>
          <div class="font-mono text-[11px] text-[#9ca3af] mt-0.5">${spec.sub}</div>
        </div>
        <span class="mil-badge-tag shrink-0">1 AP</span>
      `;
    }

    const opSlot4Btn = document.getElementById('brief-op-reinforce');
    if (opSlot4Btn) {
      if (ctx.slot4Mode === 'FIELD_CAMP') {
        const campInfo = typeof getFieldCampAmbushInfo === 'function' ? getFieldCampAmbushInfo(state) : { chance: 20 };
        opSlot4Btn.disabled = false;
        opSlot4Btn.className = `w-full ${apLeft === 0 ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[58px] p-3 text-left flex items-center justify-between gap-2`;
        opSlot4Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">4</span>⛺ PITCH FIELD CAMP &amp; REGROUP (+2 AP)</div>
            <div class="font-mono text-[11px] text-[#cbd2d9] mt-0.5">Deployed away from Basecamp • Replenishes +2 AP &amp; recovers Fatigue (${campInfo.chance}% Ambush Risk)</div>
          </div>
          <span class="mil-badge-tag shrink-0">0 AP</span>
        `;
      } else {
        const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(state) : { wallIntegrity: 100, maxWallIntegrity: 100 };
        opSlot4Btn.disabled = apLeft < 1;
        opSlot4Btn.className = 'w-full pixel-btn min-h-[58px] p-3 text-left flex items-center justify-between gap-2';
        opSlot4Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">4</span>🛡️ REINFORCE BASE CAMP PERIMETER</div>
            <div class="font-mono text-[11px] text-[#9ca3af] mt-0.5">Walls ${bc.wallIntegrity}/${bc.maxWallIntegrity} • DEF ${state.inv.defense || 20} → Harden barricades (+DEF, +25 Walls, -8% Threat)</div>
          </div>
          <span class="mil-badge-tag shrink-0">1 AP</span>
        `;
      }
    }

    const opSlot5Btn = document.getElementById('brief-op-quest');
    if (opSlot5Btn) {
      if (ctx.slot5Mode === 'CLAIM_QUEST' && ctx.slot5Payload) {
        opSlot5Btn.disabled = false;
        opSlot5Btn.className = 'w-full pixel-btn-primary min-h-[58px] p-3 text-left flex items-center justify-between gap-2';
        opSlot5Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">5</span>★ CLAIM COMPLETED CONTRACT: ${escapeHtml(ctx.slot5Payload.title.toUpperCase())}</div>
            <div class="font-mono text-[11px] text-[#e4e7ec] mt-0.5">Payout Ready: ${escapeHtml(ctx.slot5Payload.rewardText)}</div>
          </div>
          <span class="mil-badge-tag shrink-0">0 AP</span>
        `;
      } else if (ctx.slot5Mode === 'LAUNCH_DRONE') {
        opSlot5Btn.disabled = false;
        opSlot5Btn.className = 'w-full pixel-btn-primary min-h-[58px] p-3 text-left flex items-center justify-between gap-2';
        opSlot5Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">5</span>🚁 LAUNCH BASECAMP RECON DRONE</div>
            <div class="font-mono text-[11px] text-[#e4e7ec] mt-0.5">Drone charged &amp; ready! Scan incoming raids (+10 DEF, -8% Threat, +2 Invasion D20)</div>
          </div>
          <span class="mil-badge-tag shrink-0">0 AP</span>
        `;
      } else if (ctx.slot5Mode === 'ALLY_EXPEDITION' && ctx.slot5Payload) {
        const ally = ctx.slot5Payload;
        opSlot5Btn.disabled = apLeft < 1;
        opSlot5Btn.className = 'w-full pixel-btn min-h-[58px] p-3 text-left flex items-center justify-between gap-2 border-[#828f78]';
        opSlot5Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-[#4ade80]"><span class="kbd-badge hidden sm:inline-flex mr-1.5">5</span>🤝 JOINT EXPEDITION WITH ${escapeHtml(ally.name.toUpperCase())}</div>
            <div class="font-mono text-[11px] text-[#9ca3af] mt-0.5">Deploy alongside your ally (${ally.trust}/100 Trust) for high-yield loot &amp; +Trust</div>
          </div>
          <span class="mil-badge-tag shrink-0">1 AP</span>
        `;
      } else {
        const activeQ = ctx.slot5Payload;
        opSlot5Btn.disabled = apLeft < 1;
        opSlot5Btn.className = 'w-full pixel-btn min-h-[58px] p-3 text-left flex items-center justify-between gap-2';
        opSlot5Btn.innerHTML = `
          <div>
            <div class="font-pixel text-xs sm:text-sm font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">5</span>📋 PURSUE CONTRACT / FIELD SCENARIO</div>
            <div id="briefing-quest-sub" class="font-mono text-[11px] text-[#9ca3af] mt-0.5">${activeQ ? `Active Contract: ${escapeHtml(activeQ.title)} (${activeQ.progress}/${activeQ.target}) or Sector Dilemma` : 'Engage Sector 9 moral dilemmas, recon signals & recurring survivor arcs'}</div>
          </div>
          <span class="mil-badge-tag shrink-0">1 AP</span>
        `;
      }
    }

    const endDayBtn = document.getElementById('btn-briefing-end-day');
    if (endDayBtn) {
      const foodOk = (state.inv.food || 0) >= 1;
      const waterOk = (state.inv.water || 0) >= 1;
      const upkeepTag = (!foodOk || !waterOk)
        ? `⚠️ LOW UPKEEP (${!foodOk ? '0 FOOD ' : ''}${!waterOk ? '0 H2O' : ''})`
        : '✔ UPKEEP READY';
      endDayBtn.textContent = state.day >= 100
        ? '🚁 DEPLOY TO HELIPAD CHARLIE FOR FINAL EXTRACTION'
        : `🌙 END DAY ${state.day} & ENTER NIGHT WATCH → DAY ${state.day + 1} [${upkeepTag}]`;
    }
  }

  /* ==================== FOG-OF-WAR MULTI-ROOM & RESIDENTIAL EXPLORATION UI ==================== */
  function renderRoamingPanel(state, zone, rs) {
    const mem = typeof ensureExplorationMemory === 'function' ? ensureExplorationMemory(state) : { buildingStates: {} };
    const zoneTypeEl = document.getElementById('roam-zone-type');
    const movesEl = document.getElementById('roam-moves-left');
    const titleEl = document.getElementById('roam-location-title');
    const logEl = document.getElementById('roam-log-text');
    const actionsEl = document.getElementById('roam-actions');

    if (rs.mode === 'INSIDE_BUILDING') {
      const noise = clamp(rs.noise || 0, 0, 100);
      const noiseLabel = noise >= 70 ? 'SWARMING' : noise >= 40 ? 'STIRRING' : 'QUIET';
      const noiseColor = noise >= 70 ? 'text-[#f87171] border-[#ef4444]' : noise >= 40 ? 'text-[#fbbf24] border-[#f59e0b]' : 'text-[#4ade80] border-[#828f78]';
      const step = rs.roomStep || {};
      const isFinalRoom = rs.roomIdx >= rs.totalRooms - 1;
      const sweepLocs = (typeof getSweepLocationsForZone === 'function' ? getSweepLocationsForZone(rs.zoneId) : zone.sweepLocations) || [];
      const loc = sweepLocs.find((l) => l.id === rs.locId) || {};

      document.getElementById('event-category').textContent = rs.isResidential
        ? '🏠 RESIDENTIAL INTERIOR // FOG-OF-WAR'
        : '🏚️ UNKNOWN STRUCTURE // FOG-OF-WAR';

      if (zoneTypeEl) {
        zoneTypeEl.textContent = `ROOM ${(rs.roomIdx || 0) + 1} / ${rs.totalRooms || 3}: ${(step.roomName || 'INTERIOR').toUpperCase()}`;
      }
      if (movesEl) {
        movesEl.textContent = `🔊 NOISE: ${noise}% [${noiseLabel}]`;
        movesEl.className = `px-2 py-0.5 bg-[#121316] border font-mono text-[10px] font-bold ${noiseColor}`;
      }
      if (titleEl) {
        titleEl.textContent = `${rs.locIcon || '🏚️'} ${rs.locName}`;
      }
      if (logEl) {
        logEl.textContent = rs.logText;
      }

      if (actionsEl) {
        let html = '';

        if (step.hasMoralChoice) {
          html += `
            <button type="button" data-action="roam-room-act" data-room-act="moral_share" class="w-full pixel-btn-primary min-h-[56px] p-3 text-left flex items-center justify-between gap-2">
              <div>
                <div class="font-pixel text-xs font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">1</span>🤝 TAKE ONLY 1 RATION &amp; PATCH THEIR HIDDEN DOOR</div>
                <div class="font-mono text-[10px] text-[#e4e7ec] mt-0.5">-1 Scrap • +1 Food, +1 H2O, +10 Morality (Triggers delayed gratitude later!)</div>
              </div>
              <span class="mil-badge-tag shrink-0">MERCY</span>
            </button>
            <button type="button" data-action="roam-room-act" data-room-act="moral_steal" class="w-full pixel-btn min-h-[56px] p-3 text-left flex items-center justify-between gap-2 border-[#ef4444]/60">
              <div>
                <div class="font-pixel text-xs font-bold text-[#fca5a5]"><span class="kbd-badge hidden sm:inline-flex mr-1.5">2</span>⚠️ STRIP THE ENTIRE FAMILY CACHE</div>
                <div class="font-mono text-[10px] text-[#9ca3af] mt-0.5">+3 Food, +2 Meds, +1 H2O • -12 Morality &amp; +20% Noise (Risks survivor retaliation!)</div>
              </div>
              <span class="mil-badge-tag shrink-0">RUTHLESS</span>
            </button>
          `;
        } else {
          html += `
            <button type="button" data-action="roam-room-act" data-room-act="creep_search" class="w-full pixel-btn min-h-[56px] p-3 text-left flex items-center justify-between gap-2">
              <div>
                <div class="font-pixel text-xs font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">1</span>🤫 CREEP &amp; SEARCH CAREFULLY</div>
                <div class="font-mono text-[10px] text-[#4ade80] mt-0.5">+10% Noise • Stealth D20 check, uncovers residential notes/PINs &amp; avoids floor collapses</div>
              </div>
              <span class="mil-badge-tag shrink-0">CAUTIOUS</span>
            </button>
            <button type="button" data-action="roam-room-act" data-room-act="breach_fast" class="w-full pixel-btn min-h-[56px] p-3 text-left flex items-center justify-between gap-2">
              <div>
                <div class="font-pixel text-xs font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">2</span>⚡ BREACH &amp; LOOT FAST</div>
                <div class="font-mono text-[10px] text-[#fbbf24] mt-0.5">+35% Noise, -3 SAT • Grabs 1.5× loose supplies immediately, risks fragile floors</div>
              </div>
              <span class="mil-badge-tag shrink-0">AGGRESSIVE</span>
            </button>
          `;
        }

        if (step.hasAccessPanel) {
          const knownPinObj = mem.discoveredPins && mem.discoveredPins[zone.id];
          html += `
            <button type="button" data-action="roam-room-act" data-room-act="manual_access_panel" class="w-full pixel-btn-primary min-h-[54px] p-3 text-left flex items-center justify-between gap-2">
              <div>
                <div class="font-pixel text-xs font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">3</span>🔢 ACCESS PANEL: ${escapeHtml(loc.accessPanelName || 'SECURITY KEYPAD')}</div>
                <div class="font-mono text-[10px] text-[#e4e7ec] mt-0.5">${knownPinObj ? `✔ PIN [${escapeHtml(knownPinObj.pinCode)}] ON FILE — Enter code to unlock restricted cache!` : 'Enter 4-digit PIN code (found on local enemies/homes) or splice with Scrap'}</div>
              </div>
              <span class="mil-badge-tag shrink-0">${knownPinObj ? `PIN ${escapeHtml(knownPinObj.pinCode)}` : 'KEYPAD'}</span>
            </button>
          `;
        }

        if (step.hasSealedCache) {
          const vaultInjPct = state.archetype === 'engineer' ? 28 : 48;
          html += `
            <button type="button" data-action="roam-room-act" data-room-act="manual_vault_puzzle" class="w-full pixel-btn-primary min-h-[54px] p-3 text-left flex items-center justify-between gap-2">
              <div>
                <div class="font-pixel text-xs font-bold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">3</span>🔐 RARE VAULT DISCOVERED: DIAL COMBINATION / SEARCH CLUES</div>
                <div class="font-mono text-[10px] text-[#e4e7ec] mt-0.5">+0% Noise • Grab &amp; turn the 00–39 rotary vault knob or search drawers for combination clues!</div>
              </div>
              <span class="mil-badge-tag shrink-0">VAULT DIAL</span>
            </button>
            <button type="button" data-action="roam-room-act" data-room-act="pry_safe" class="w-full pixel-btn min-h-[52px] p-3 text-left flex items-center justify-between gap-2 border-[#ef4444]/60">
              <div>
                <div class="font-pixel text-xs font-bold text-[#fca5a5]"><span class="kbd-badge hidden sm:inline-flex mr-1.5">4</span>💥 FORCE OPEN VAULT (-1 SCRP, -6 SAT)</div>
                <div class="font-mono text-[10px] text-[#fbbf24] mt-0.5">+30% Noise • ${vaultInjPct}% Physical Injury &amp; Bleeding Risk</div>
              </div>
              <span class="mil-badge-tag shrink-0">-1 SCRP</span>
            </button>
          `;
        }

        if (step.hasLockedDoor) {
          const picksHeld = (state.inv && typeof state.inv.lockpicks === 'number') ? state.inv.lockpicks : 2;
          const breakPct = typeof getLockpickBreakChance === 'function' ? getLockpickBreakChance(state) : 55;
          const lockInjPct = state.archetype === 'engineer' ? 24 : 42;
          html += `
            <button type="button" data-action="roam-room-act" data-room-act="manual_lockpick_puzzle" class="w-full pixel-btn min-h-[52px] p-3 text-left flex items-center justify-between gap-2 border-[#fbbf24]/60">
              <div>
                <div class="font-pixel text-xs font-bold text-[#fbbf24]">🔑 LOCKED ROOM FOUND: SIMULATE LOCKPICKING (PICK: ${picksHeld})</div>
                <div class="font-mono text-[10px] text-[#cbd2d9] mt-0.5">+0% Noise • Pick Break Risk: ${breakPct}% (${state.archetype === 'scavenger' || state.archetype === 'engineer' ? 'Archetype Protected' : 'Standard'})</div>
              </div>
              <span class="mil-badge-tag shrink-0">LOCKPICK</span>
            </button>
            <button type="button" data-action="roam-room-act" data-room-act="break_lock_force" class="w-full pixel-btn min-h-[50px] p-3 text-left flex items-center justify-between gap-2 border-[#ef4444]/60">
              <div>
                <div class="font-pixel text-xs font-bold text-[#fca5a5]">💥 BREAK ROOM LOCK BY FORCE (-4 SAT)</div>
                <div class="font-mono text-[10px] text-[#fbbf24] mt-0.5">+25% Noise • ${lockInjPct}% Physical Injury &amp; Bleeding Risk</div>
              </div>
              <span class="mil-badge-tag shrink-0">FORCE</span>
            </button>
          `;
        }

        html += `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button type="button" data-action="roam-room-act" data-room-act="bolt_exit" class="w-full pixel-btn min-h-[48px] p-2.5 text-left">
              <div class="font-pixel text-[11px] font-bold text-[#4ade80]">🔒 BOLT ENTRY DOOR &amp; EXIT (-1 SCRP)</div>
              <div class="font-mono text-[10px] text-[#9ca3af] mt-0.5">Turns into [BOLTED SHELTER] (-6% Threat)</div>
            </button>
            <button type="button" data-action="roam-room-act" data-room-act="leave_early" class="w-full pixel-btn min-h-[48px] p-2.5 text-left">
              <div class="font-pixel text-[11px] font-bold text-white">🚪 SLIP OUT WITH CURRENT HAUL</div>
              <div class="font-mono text-[10px] text-[#9ca3af] mt-0.5">${isFinalRoom ? 'Conclude expedition quietly' : 'Abort deeper rooms & keep found loot'}</div>
            </button>
          </div>
        `;
        actionsEl.innerHTML = html;
      }
      return;
    }

    document.getElementById('event-category').textContent = 'FOG-OF-WAR RECON // SECTOR STRUCTURES';
    if (zoneTypeEl) zoneTypeEl.textContent = 'SENSORY RECONNAISSANCE // UNKNOWN INTERIORS';
    if (movesEl) {
      movesEl.textContent = 'SELECT BUILDING TO BREACH';
      movesEl.className = 'px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] text-[#cbd2d9]';
    }
    if (titleEl) titleEl.textContent = rs.zoneName;
    if (logEl) logEl.textContent = rs.logText;

    const locs = (typeof getSweepLocationsForZone === 'function' ? getSweepLocationsForZone(rs.zoneId) : zone.sweepLocations) || [];
    if (actionsEl) {
      actionsEl.innerHTML = locs.map((loc, idx) => {
        const persisted = mem.buildingStates[loc.id];
        const statusTag = persisted || (loc.homeStateTag || 'UNEXPLORED');
        const tagColor = statusTag === 'BOLTED SHELTER' || statusTag === 'SPARED STASH' || statusTag === 'PANEL UNLOCKED'
          ? 'text-[#4ade80] border-[#828f78]'
          : statusTag === 'OVERRUN NEST' || statusTag === 'RANSACKED'
            ? 'text-[#fca5a5] border-[#ef4444]/70'
            : loc.isResidential
              ? 'text-[#fbbf24] border-[#f59e0b]/60'
              : 'text-[#cbd2d9] border-[#383d47]';
        const iconHtml = typeof renderSweepNodeIconHtml === 'function' ? renderSweepNodeIconHtml(loc, 'w-4 h-4') : escapeHtml(loc.icon);
        const clueText = loc.sensoryClue || 'Darkened doorway with faint scuff marks leading inside.';
        const panelBadge = loc.hasAccessPanel ? '<span class="px-1.5 py-0.5 bg-[#121316] border border-[#38bdf8]/70 font-mono text-[9px] text-[#38bdf8]">🔢 ACCESS PANEL</span>' : '';
        return `
          <button type="button" data-action="roam-loc" data-loc-id="${escapeHtml(loc.id)}" class="w-full pixel-btn min-h-[64px] p-3 text-left flex items-start justify-between gap-2.5">
            <div class="min-w-0">
              <div class="font-pixel text-xs text-white flex items-center gap-1.5 flex-wrap">
                <span class="kbd-badge hidden sm:inline-flex">${idx + 1}</span>
                ${iconHtml}
                <span>${escapeHtml(loc.name)}</span>
                ${panelBadge}
              </div>
              <div class="font-sans text-[11px] text-[#cbd2d9] italic mt-1 leading-snug">"${escapeHtml(clueText)}"</div>
            </div>
            <span class="px-1.5 py-0.5 bg-[#121316] border font-mono text-[9px] font-bold shrink-0 ${tagColor}">${escapeHtml(statusTag)}</span>
          </button>
        `;
      }).join('');
    }
  }

  function renderCombatPanel(state, cmb) {
    const foe = cmb.enemy;
    const catStyle = typeof getEnemyCategoryStyle === 'function'
      ? getEnemyCategoryStyle(foe)
      : { cardClass: 'enemy-card-infected', textClass: 'enemy-text-infected', hpClass: 'enemy-hp-infected' };
    const cardEl = document.getElementById('combat-enemy-card');
    const portraitFrame = document.getElementById('combat-enemy-portrait-frame');
    const portraitImg = document.getElementById('combat-enemy-portrait-img');
    const tierEl = document.getElementById('combat-enemy-tier');
    const waveBadgeEl = document.getElementById('combat-wave-badge');
    const rangeBadgeEl = document.getElementById('combat-range-badge');
    const nameEl = document.getElementById('combat-enemy-name');
    const hpTextEl = document.getElementById('combat-enemy-hp');
    const hpBarEl = document.getElementById('combat-enemy-hp-bar');

    document.getElementById('event-category').textContent = `COMBAT // ${foe.category || 'HOSTILE'}`;
    if (cardEl) cardEl.className = `pixel-subpanel p-3.5 ${catStyle.cardClass}`;
    if (portraitFrame && portraitImg) {
      const enemySrc = foe.imageUrl || `./images/enemies/${foe.id || 'default_hostile'}.png`;
      if (portraitImg.getAttribute('data-loaded-src') !== enemySrc) {
        portraitImg.setAttribute('data-loaded-src', enemySrc);
        portraitImg.onerror = () => {
          if (enemySrc !== './images/enemies/default_hostile.png') {
            portraitImg.onerror = () => portraitFrame.classList.add('hidden');
            portraitImg.src = './images/enemies/default_hostile.png';
          } else {
            portraitFrame.classList.add('hidden');
          }
        };
        portraitImg.onload = () => portraitFrame.classList.remove('hidden');
        portraitImg.src = enemySrc;
      }
    }
    if (tierEl) {
      tierEl.className = `${catStyle.textClass} font-bold`;
      tierEl.textContent = `${foe.tier || 'HOSTILE'} • ROUND ${cmb.round}`;
    }
    if (waveBadgeEl) {
      const wTotal = cmb.waveTotal || 1;
      waveBadgeEl.classList.toggle('hidden', wTotal <= 1);
      if (wTotal > 1) {
        const pips = Array.from({ length: wTotal }, (_, i) => (i < (cmb.waveCurrent || 1) ? '●' : '○')).join('');
        waveBadgeEl.textContent = `WAVE ${cmb.waveCurrent || 1}/${wTotal} ${pips}`;
      }
    }
    if (rangeBadgeEl) {
      const isClose = (cmb.rangeBand || 'CLOSE') === 'CLOSE';
      rangeBadgeEl.textContent = isClose ? '📏 CLOSE 0–5M' : '📏 MID 15M';
      rangeBadgeEl.className = `px-1.5 py-0.5 bg-[#121316] border font-mono text-[10px] ${isClose ? 'border-[#f59e0b]/70 text-[#fbbf24]' : 'border-[#38bdf8]/70 text-[#7dd3fc]'}`;
    }
    if (nameEl) {
      nameEl.className = `font-pixel text-sm sm:text-base font-bold ${catStyle.textClass} mb-1.5`;
      nameEl.textContent = foe.name;
    }
    if (hpTextEl) {
      hpTextEl.className = `${catStyle.textClass} font-bold`;
      hpTextEl.textContent = `${foe.hp} / ${foe.maxHp} HP`;
    }
    if (hpBarEl) {
      hpBarEl.className = `stat-bar-fill h-full ${catStyle.hpClass}`;
      hpBarEl.style.width = `${clamp(Math.round((foe.hp / Math.max(1, foe.maxHp)) * 100), 0, 100)}%`;
    }

    const intentBanner = document.getElementById('combat-telegraph-banner');
    const intentTitle = document.getElementById('combat-telegraph-title');
    const intentHint = document.getElementById('combat-telegraph-hint');
    const telegraph = cmb.enemyIntent || { id: 'LUNGE_BITE', icon: '🦷', label: 'LUNGE & BITE WIND-UP', hint: 'Watch your flanks!' };
    if (intentBanner && intentTitle && intentHint) {
      if ((cmb.stunnedRounds || 0) > 0) {
        intentBanner.className = 'mb-2 px-2.5 py-1.5 bg-[#121316] border border-[#4ade80] flex flex-wrap items-center justify-between gap-1.5';
        intentTitle.className = 'font-pixel text-[10px] font-bold text-[#4ade80] uppercase';
        intentTitle.textContent = '💫 HOSTILE STUNNED — FREE STRIKE WINDOW!';
        intentHint.textContent = 'Enemy loses its next turn & cannot dodge!';
      } else {
        intentBanner.className = 'mb-2 px-2.5 py-1.5 bg-[#121316] border border-[#f59e0b]/80 flex flex-wrap items-center justify-between gap-1.5';
        intentTitle.className = 'font-pixel text-[10px] font-bold text-[#fbbf24] uppercase';
        const teleIconHtml = renderHudIconHtml(`telegraph_${String(telegraph.id || 'bite').toLowerCase()}.png`, telegraph.icon || '⚠️', 'w-3.5 h-3.5', telegraph.label);
        intentTitle.innerHTML = `<span>⚠️ NEXT TELEGRAPH: </span>${teleIconHtml}<span> ${escapeHtml(telegraph.label)}</span>`;
        intentHint.textContent = telegraph.hint || '';
      }
    }

    const pLogEl = document.getElementById('combat-player-log');
    const eLogEl = document.getElementById('combat-enemy-log');
    const legacyLogEl = document.getElementById('combat-log-text');
    if (pLogEl && eLogEl) {
      const pTxt = cmb.playerLog || cmb.logText || 'Hostile contact!';
      const eTxt = cmb.enemyLog || '';
      pLogEl.textContent = `▶ ${pTxt}`;
      eLogEl.classList.toggle('hidden', !eTxt);
      if (eTxt) eLogEl.textContent = `◀ ${eTxt}`;
    } else if (legacyLogEl) {
      legacyLogEl.textContent = cmb.logText;
    }

    const cmbMagEl = document.getElementById('combat-magazine-selector');
    if (cmbMagEl && typeof ensureAmmoPouchState === 'function') {
      const p = ensureAmmoPouchState(state);
      const ammoSum = getActiveWeaponAmmoSummary(state);
      const reloadProg = typeof getActiveUpgradeProgress === 'function' ? getActiveUpgradeProgress('ammo-reload') : null;
      const maxPips = Math.min(18, ammoSum.activeCap || 12);
      const filledPips = Math.min(maxPips, Math.round(((ammoSum.activeRounds || 0) / Math.max(1, ammoSum.activeCap || 12)) * maxPips));
      const pipsHtml = `<div class="flex items-center gap-0.5" title="${escapeHtml(ammoSum.hudBadge)}">${Array.from({ length: maxPips }, (_, i) => `<span class="${i < filledPips ? 'ammo-pip-filled' : 'ammo-pip-empty'}"></span>`).join('')}</div>`;
      const lowAmmoWarn = (ammoSum.activeRounds || 0) <= 2 ? '<span class="font-mono text-[9px] font-bold text-[#f87171] animate-pulse">LOW AMMO!</span>' : '';

      let carrierBtns = `<span class="mil-badge-tag">${escapeHtml(ammoSum.hudBadge)}</span>`;
      if (reloadProg) {
        carrierBtns = `<div class="w-36"><div class="upgrade-progress-track"><div class="upgrade-progress-fill" data-upg-progress-fill="ammo-reload" style="width:${reloadProg.pct}%;"></div><span class="upgrade-progress-label" data-upg-progress-label="ammo-reload">${escapeHtml(reloadProg.label)} ${reloadProg.pct}%</span></div></div>`;
      } else if (ammoSum.category === 'rifle') {
        carrierBtns = p.rifleMags.map((m, idx) => `<button type="button" data-action="select-rifle-mag" data-idx="${idx}" class="px-2 py-0.5 font-mono text-[10px] ${idx === p.activeRifleMagIdx ? 'pixel-btn-primary' : 'pixel-btn'}">M${idx + 1}: ${m.rounds}/${m.cap}</button>`).join('');
      } else if (ammoSum.category === 'pistol') {
        carrierBtns = p.pistolClips.map((c, idx) => `<button type="button" data-action="select-pistol-clip" data-idx="${idx}" class="px-2 py-0.5 font-mono text-[10px] ${idx === p.activePistolClipIdx ? 'pixel-btn-primary' : 'pixel-btn'}">C${idx + 1}: ${c.rounds}/${c.cap}</button>`).join('');
      }
      cmbMagEl.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2">${pipsHtml}<div class="flex flex-wrap items-center gap-1">${lowAmmoWarn}${carrierBtns}</div></div>`;
    }

    const vitHpEl = document.getElementById('cmb-vital-hp');
    const vitSatEl = document.getElementById('cmb-vital-sat');
    const vitPrsEl = document.getElementById('cmb-vital-prs');
    const vitStatusEl = document.getElementById('cmb-vital-status');
    const medBtn = document.getElementById('cmb-quick-meds');
    if (vitHpEl) {
      vitHpEl.textContent = `❤️ ${state.stats.health} HP`;
      vitHpEl.style.color = state.stats.health <= 30 ? '#f87171' : '#4ade80';
    }
    if (vitSatEl) vitSatEl.textContent = `⚡ ${state.stats.stamina} SAT`;
    if (vitPrsEl) {
      const prs = state.stats.pressure || 0;
      vitPrsEl.textContent = `🧠 ${prs}% PRS`;
      vitPrsEl.style.color = prs >= 60 ? '#fbbf24' : '#cbd2d9';
    }
    if (vitStatusEl) {
      const isBitten = Boolean(state.flags && state.flags.bitten);
      const isBleeding = Boolean(state.flags && state.flags.bleeding);
      vitStatusEl.classList.toggle('hidden', !isBitten && !isBleeding);
      vitStatusEl.textContent = isBitten ? '🦷 BITTEN (2X INF)' : isBleeding ? '🩸 BLEEDING' : '';
    }
    if (medBtn) {
      const isBitten = Boolean(state.flags && state.flags.bitten);
      const isBleeding = Boolean(state.flags && state.flags.bleeding);
      const vacs = state.inv.vaccines || 0;
      const meds = state.inv.meds || 0;
      const scrp = state.inv.scrap || 0;
      if (isBitten && vacs > 0) {
        medBtn.disabled = false;
        medBtn.textContent = `💉 CURE BITE (${vacs})`;
        medBtn.className = 'pixel-btn-primary min-h-[40px] px-3 py-1 font-pixel text-[10px] shrink-0';
      } else if (meds > 0) {
        medBtn.disabled = false;
        medBtn.textContent = `💊 MEDKIT (${meds})`;
        medBtn.className = `${state.stats.health <= 45 || isBleeding ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[40px] px-3 py-1 font-pixel text-[10px] shrink-0`;
      } else if (isBleeding && scrp > 0) {
        medBtn.disabled = false;
        medBtn.textContent = `🩹 BANDAGE (-1 SCRP)`;
        medBtn.className = 'pixel-btn-primary min-h-[40px] px-3 py-1 font-pixel text-[10px] shrink-0';
      } else {
        medBtn.disabled = true;
        medBtn.textContent = `💊 NO MEDS (0)`;
        medBtn.className = 'pixel-btn min-h-[40px] px-3 py-1 font-pixel text-[10px] shrink-0';
      }
    }

    const curStance = cmb.stance || 'SNAP';
    ['SNAP', 'FOCUS', 'GUARD'].forEach((st) => {
      const sBtn = document.getElementById(`cmb-stance-${st.toLowerCase()}`);
      if (sBtn) sBtn.classList.toggle('combat-stance-active', curStance === st);
    });

    const counterAct = (cmb.stunnedRounds || 0) > 0 ? '' : (telegraph.counterAction || '');
    const fireBtn = document.getElementById('cmb-fire');
    const meleeBtn = document.getElementById('cmb-melee');
    const decoyBtn = document.getElementById('cmb-decoy');
    const grndBtn = document.getElementById('cmb-grenade');

    if (fireBtn) fireBtn.classList.toggle('combat-counter-highlight', counterAct === 'fire');
    if (meleeBtn) meleeBtn.classList.toggle('combat-counter-highlight', counterAct === 'melee');
    if (decoyBtn) decoyBtn.classList.toggle('combat-counter-highlight', counterAct === 'decoy');
    if (grndBtn) grndBtn.classList.toggle('combat-counter-highlight', counterAct === 'grenade');

    const getG = (id) => (typeof window.getGearById === 'function' ? window.getGearById(id) : (window.GEAR_BY_ID && window.GEAR_BY_ID.get(id)));
    const wpn = getG(state.equipped && state.equipped.weaponId) || { rangedDmg: 22, meleeDmg: 20 };
    const mods = typeof getEffectiveModifiers === 'function' ? getEffectiveModifiers(state) : {};

    const fireDescEl = document.getElementById('cmb-fire-desc');
    if (fireDescEl && typeof computeRangedHitChance === 'function') {
      const hitEval = computeRangedHitChance(state, foe);
      const ammoSum = getActiveWeaponAmmoSummary(state);
      const w = state.weather || {};
      const estDmg = (wpn.rangedDmg || 22) + (mods.rangedDmg || 0);
      const jamNote = (ammoSum.category !== 'bow' && (w.wpnJamChance || 0) > 0) ? ` • ${w.wpnJamChance}% JAM` : '';
      const counterTag = counterAct === 'fire' ? ' • ★ SUPPRESSES AIM' : '';
      fireDescEl.textContent = `${ammoSum.hudBadge} • ~${estDmg} DMG • ${hitEval.chance}% HIT${jamNote}${counterTag}`;
      fireDescEl.style.color = hitEval.chance <= 55 ? '#fca5a5' : hitEval.chance <= 72 ? '#fbbf24' : '#9ca3af';
    }

    const meleeDescEl = document.getElementById('cmb-melee-desc');
    if (meleeDescEl && typeof computeHostileSurvivorDodgeChance === 'function') {
      const meleeDodge = computeHostileSurvivorDodgeChance(state, foe, 'melee');
      const estMelee = (wpn.meleeDmg || 20) + (mods.meleeDmg || 0);
      if (counterAct === 'melee') {
        meleeDescEl.textContent = `-4 SAT • ~${estMelee} DMG • ★ BREAKS COVER & STUNS`;
        meleeDescEl.style.color = '#fbbf24';
      } else if (meleeDodge > 0) {
        meleeDescEl.textContent = `-4 SAT • ~${estMelee} DMG • ⚠️ ${meleeDodge}% Raider Dodge`;
        meleeDescEl.style.color = '#fbbf24';
      } else {
        meleeDescEl.textContent = `-4 SAT • ~${estMelee} DMG • Quiet Strike`;
        meleeDescEl.style.color = '#9ca3af';
      }
    }

    const decoyDescEl = document.getElementById('cmb-decoy-desc');
    if (decoyDescEl) {
      decoyDescEl.textContent = counterAct === 'decoy'
        ? '-1 Scrp → 30 DMG & Stun (★ COUNTERS LUNGE)'
        : '-1 Scrp → 24 Blast DMG & Stun 1 Turn';
      decoyDescEl.style.color = counterAct === 'decoy' ? '#fbbf24' : '#9ca3af';
    }

    const grndCnt = document.getElementById('cmb-grenade-count');
    if (grndBtn) {
      const gCount = (state.inv && state.inv.grenades) || 0;
      grndBtn.classList.toggle('hidden', gCount <= 0);
      if (grndCnt) grndCnt.textContent = String(gCount);
    }

    const evadeBtn = document.getElementById('cmb-evade');
    const evadeDesc = document.getElementById('cmb-evade-desc');
    if (evadeBtn && evadeDesc) {
      const lockedBoss = Boolean(foe.isBoss || foe.isMiniBoss);
      evadeBtn.disabled = lockedBoss;
      evadeDesc.textContent = lockedBoss ? 'BOSS LOCKED // Cannot Flee' : `-6 SAT • Roll vs DC ${foe.speedDC || 11}`;
    }
  }

  function renderSceneViewport() {
    const state = getActiveState();
    if (typeof document === 'undefined' || !state) return;
    if (typeof renderSupplyDropBanner === 'function') {
      renderSupplyDropBanner();
    }

    const zones = (typeof window !== 'undefined' && Array.isArray(window.SECTOR_9_MAP_ZONES)) ? window.SECTOR_9_MAP_ZONES : [];
    const zone = (window.MAP_ZONE_BY_ID && window.MAP_ZONE_BY_ID.get(state.currentZone)) || zones[0] || { id: 'st_mercy_clinic', name: 'St. Mercy Clinic', shortName: 'ST. MERCY', sweepLocations: [] };
    const timeStage = typeof getCurrentTimeStage === 'function'
      ? getCurrentTimeStage(state)
      : { icon: '🌅', label: 'DAWN', clock: '06:00', isNight: false, desc: '' };
    const maxAp = (typeof window !== 'undefined' && window.MAX_DAILY_AP) || 5;
    const isCombatPhase = Boolean(state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE');
    if (isCombatPhase && activeCenterView !== 'ops' && activeCenterView !== 'vitals') {
      activeCenterView = 'ops';
    }
    const isLockedBattle = activeCenterView === 'ops' && isCombatPhase;
    const isDesktopViewport = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

    const gameScreen = document.getElementById('screen-game');
    if (gameScreen) {
      gameScreen.classList.toggle('is-combat-locked', isLockedBattle);
    }

    const centerTablist = document.getElementById('center-stage-tablist');
    if (centerTablist) {
      centerTablist.classList.toggle('hidden', !isDesktopViewport || isLockedBattle);
    }
    const mobileDock = document.getElementById('mobile-quick-dock');
    if (mobileDock && !state.isGameOver) {
      mobileDock.classList.toggle('hidden', isLockedBattle || isCombatPhase);
    }
    const mobileQuickSupplies = document.getElementById('mobile-ops-quick-supplies');
    if (mobileQuickSupplies) {
      mobileQuickSupplies.classList.toggle('hidden', isLockedBattle || isCombatPhase);
    }
    renderMobileCombatBottomDock(state);

    const opsView = document.getElementById('center-view-ops');
    const mapView = document.getElementById('hud-panel-map');
    const gearView = document.getElementById('hud-panel-gear');
    const baseView = document.getElementById('hud-panel-basecamp');
    const radioView = document.getElementById('hud-panel-radio');
    const unitView = document.getElementById('hud-panel-contacts');

    [opsView, mapView, gearView, baseView, radioView, unitView].forEach((el) => {
      if (el) el.classList.add('hidden');
    });

    const backOpsBtn = document.getElementById('btn-back-to-ops');
    if (backOpsBtn) backOpsBtn.classList.toggle('hidden', activeCenterView === 'ops' || isLockedBattle);

    if (activeCenterView === 'map') {
      if (mapView) mapView.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'LIVING SECTOR 9 CAMPAIGN CARTOGRAPHY';
      renderMapPanel();
      return;
    }
    if (activeCenterView === 'gear') {
      if (gearView) gearView.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'ARMORY, AMMO POUCH & FIELD MAINTENANCE';
      renderGearPanel();
      return;
    }
    if (activeCenterView === 'basecamp') {
      if (baseView) baseView.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'BASECAMP FORTIFICATIONS & SUPPLY STORAGE';
      renderBasecampPanel();
      return;
    }
    if (activeCenterView === 'radio') {
      if (radioView) radioView.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'TACTICAL COMMUNICATION RADIO TRANSCEIVER';
      if (typeof renderRadioPanel === 'function') renderRadioPanel();
      return;
    }
    if (activeCenterView === 'contacts') {
      if (unitView) unitView.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'OVERSEER COMMAND, QUEST BOARD & UNIT';
      renderContactsAndLogs(true);
      return;
    }

    if (opsView) opsView.classList.remove('hidden');

    const sceneContainer = document.getElementById('event-scene-container');
    const sceneImg = document.getElementById('event-scene-image');
    const sceneCap = document.getElementById('event-scene-zone-caption');
    const showZoneBanner = state.phase !== 'COMBAT' && state.phase !== 'INVASION' && state.phase !== 'DROP_DEFENSE';
    if (sceneContainer && sceneImg) {
      if (showZoneBanner && zone && zone.id) {
        const targetZoneSrc = `./images/zones/insertion_${zone.id}.png`;
        if (sceneImg.getAttribute('data-loaded-src') !== targetZoneSrc) {
          sceneImg.setAttribute('data-loaded-src', targetZoneSrc);
          sceneContainer.classList.remove('hidden');
          sceneImg.onerror = () => sceneContainer.classList.add('hidden');
          sceneImg.onload = () => sceneContainer.classList.remove('hidden');
          sceneImg.src = targetZoneSrc;
        }
        sceneImg.style.filter = timeStage.isNight
          ? 'brightness(0.62) contrast(1.2) saturate(0.85)'
          : 'brightness(0.88) contrast(1.1)';
        const weatherFxEl = document.getElementById('event-scene-weather-fx');
        if (weatherFxEl) {
          const wProf = (state.weather && state.weather.profileId) || 'temperate';
          const fxClass = wProf === 'freezing' || wProf === 'chilly'
            ? 'weather-overlay-frost'
            : wProf === 'heatwave' || wProf === 'hot'
              ? 'weather-overlay-heat'
              : (state.threat || 15) >= 60
                ? 'weather-overlay-spore'
                : 'weather-overlay-rain';
          weatherFxEl.className = `absolute inset-0 pointer-events-none ${fxClass}`;
        }
        if (sceneCap) {
          sceneCap.textContent = `${zone.shortName} • ${timeStage.label} (${timeStage.clock})`;
        }
      } else {
        sceneContainer.classList.add('hidden');
      }
    }

    const briefPanel = document.getElementById('daily-briefing-panel');
    const evViewport = document.getElementById('event-main-viewport');
    const roamPanel = document.getElementById('roaming-panel');
    const dngPanel = document.getElementById('dungeon-panel');
    const merchPanel = document.getElementById('merchant-panel');
    const cmbPanel = document.getElementById('combat-panel');
    const dropDefPanel = document.getElementById('drop-defense-panel');
    const invPanel = document.getElementById('invasion-panel');
    const outPanel = document.getElementById('outcome-panel');

    [briefPanel, evViewport, roamPanel, dngPanel, merchPanel, cmbPanel, dropDefPanel, invPanel, outPanel].forEach((el) => {
      if (el) el.classList.add('hidden');
    });

    if (state.phase === 'DROP_DEFENSE' && state.dropDefenseState) {
      if (dropDefPanel) dropDefPanel.classList.remove('hidden');
      const dd = state.dropDefenseState;
      const foe = dd.attacker || { name: 'Drop Claimers', faction: 'HOSTILE SURVIVORS', hp: 50, maxHp: 50 };
      document.getElementById('event-category').textContent = `SUPPLY DROP DEFENSE // ${dd.rarityTier}`;
      document.getElementById('drop-def-rarity-badge').textContent = `🪂 ${dd.rarityLabel}`;
      document.getElementById('drop-def-wave-badge').textContent = `WAVE ${dd.waveCurrent}/${dd.waveTotal}`;
      document.getElementById('drop-def-crate-badge').textContent = `CRATE: ${dd.crateIntegrity}%`;
      document.getElementById('drop-def-title').textContent = `${foe.name} (${foe.faction})`;
      document.getElementById('drop-def-faction-label').textContent = `${foe.faction} WAVE HP`;
      document.getElementById('drop-def-hp-text').textContent = `${foe.hp} / ${foe.maxHp} HP`;
      document.getElementById('drop-def-hp-bar').style.width = `${clamp(Math.round((foe.hp / Math.max(1, foe.maxHp)) * 100), 0, 100)}%`;
      document.getElementById('drop-def-log-text').textContent = dd.logText;

      const dGrndBtn = document.getElementById('drop-act-grenade');
      const dGrndCnt = document.getElementById('drop-grenade-count');
      if (dGrndBtn) {
        const gCount = (state.inv && state.inv.grenades) || 0;
        dGrndBtn.classList.toggle('hidden', gCount <= 0);
        if (dGrndCnt) dGrndCnt.textContent = String(gCount);
      }
    } else if (state.phase === 'INVASION' && state.invasionState) {
      if (invPanel) invPanel.classList.remove('hidden');
      const inv = state.invasionState;
      const bc = typeof ensureBasecampState === 'function' ? ensureBasecampState(state) : { wallIntegrity: 100, maxWallIntegrity: 100 };
      document.getElementById('event-category').textContent = inv.type === 'HORDE' ? '🚨 HORDE SIEGE // BASECAMP' : '🚨 RAIDER INVASION // BASECAMP';
      document.getElementById('invasion-enemy-badge').textContent = inv.type === 'HORDE' ? 'ZOMBIE HORDE' : 'HOSTILE RAIDERS';
      const invWaveEl = document.getElementById('invasion-wave-badge');
      if (invWaveEl) invWaveEl.textContent = `WAVE ${inv.waveCurrent || 1}/${inv.waveTotal || 1}`;
      document.getElementById('invasion-wall-badge').textContent = `WALLS: ${bc.wallIntegrity}/${bc.maxWallIntegrity}`;
      document.getElementById('invasion-title').textContent = inv.title;
      document.getElementById('invasion-strength-text').textContent = `${inv.enemyStrength} / ${inv.maxEnemyStrength}`;
      document.getElementById('invasion-strength-bar').style.width = `${clamp(Math.round((inv.enemyStrength / Math.max(1, inv.maxEnemyStrength)) * 100), 0, 100)}%`;
      document.getElementById('invasion-desc').textContent = inv.introDesc;
      document.getElementById('invasion-log-text').textContent = inv.logText;

      const invGrndBtn = document.getElementById('inv-act-grenade');
      const invGrndCnt = document.getElementById('inv-grenade-count');
      if (invGrndBtn) {
        const gCount = (state.inv && state.inv.grenades) || 0;
        invGrndBtn.classList.toggle('hidden', gCount <= 0);
        if (invGrndCnt) invGrndCnt.textContent = String(gCount);
      }

      const flankTitle = document.getElementById('inv-flank-title');
      if (flankTitle) {
        flankTitle.textContent = inv.type === 'HORDE' ? 'ROOFTOP LURE & FLANK (D20)' : 'COUNTER-FLANK WARBAND (D20)';
      }
    } else if (state.phase === 'BRIEFING') {
      if (briefPanel) briefPanel.classList.remove('hidden');
      renderBriefingPanel(state, zone, timeStage, maxAp);
    } else if (state.phase === 'EVENT' && state.currentEvent) {
      evViewport.classList.remove('hidden');
      document.getElementById('event-category').textContent = state.currentEvent.category || 'SCAVENGE';
      document.getElementById('event-title').textContent = state.currentEvent.title;
      document.getElementById('event-desc').textContent = state.currentEvent.desc;

      const choicesEl = document.getElementById('event-choices');
      choicesEl.innerHTML = (state.currentEvent.choices || []).map((ch, idx) => {
        const disabled = typeof ch.req === 'function' && !ch.req(state);
        return `
          <button type="button" ${disabled ? 'disabled' : ''} data-action="choose-event" data-idx="${idx}"
            class="w-full pixel-btn min-h-[56px] p-3 text-left flex items-start justify-between gap-2">
            <div>
              <div class="font-sans text-xs sm:text-sm font-semibold text-white"><span class="kbd-badge hidden sm:inline-flex mr-1.5">${idx + 1}</span>${escapeHtml(ch.text)}</div>
              ${disabled && ch.reqText ? `<div class="font-mono text-[10px] text-[#fca5a5] mt-1">${escapeHtml(ch.reqText)}</div>` : ''}
            </div>
            <span class="mil-badge-tag shrink-0">${escapeHtml(ch.tag || 'ACT')}</span>
          </button>
        `;
      }).join('');
    } else if (state.phase === 'ROAMING' && state.roamState) {
      roamPanel.classList.remove('hidden');
      renderRoamingPanel(state, zone, state.roamState);
    } else if (state.phase === 'DUNGEON' && state.dungeonState) {
      dngPanel.classList.remove('hidden');
      const ds = state.dungeonState;
      const floor = ds.floor || 1;
      const plan = (ds.floorPlan && ds.floorPlan[floor]) || { lockedWings: [], unlockedWings: [] };
      const keysHeld = ds.keys || 0;
      const knownPinObj = state.explorationMemory && state.explorationMemory.discoveredPins && state.explorationMemory.discoveredPins[state.currentZone];

      document.getElementById('event-category').textContent = `SUBLEVEL DUNGEON RAID // ${ds.structureType || 'FACILITY'}`;
      document.getElementById('dungeon-floor-badge').textContent = `🏰 SUBLEVEL ${floor} / ${ds.maxFloors}`;
      document.getElementById('dungeon-hazard-badge').textContent = `🔑 KEYS: ${keysHeld} • ${ds.hazard}`;
      document.getElementById('dungeon-title').textContent = ds.name;
      document.getElementById('dungeon-log-text').textContent = ds.logText;

      const wings = [
        { idx: 0, baseLabel: 'Breach East Corridor (Supplies, Keycard Search & Mags/Mats)' },
        { idx: 1, baseLabel: 'Search Security Wing (Tactical Gear, Keycards & Salvage)' },
        { idx: 2, baseLabel: 'Breach Sealed Sublevel Vault (High-Tier Cache & Guardian Risk)' }
      ];
      document.getElementById('dungeon-wings-list').innerHTML = wings.map((w) => {
        const done = ds.clearedWings.includes(`${floor}-${w.idx}`);
        const isLocked = Array.isArray(plan.lockedWings) &&
          plan.lockedWings.includes(w.idx) &&
          !(Array.isArray(plan.unlockedWings) && plan.unlockedWings.includes(w.idx));
        const lockPrefix = isLocked
          ? (keysHeld > 0 ? '🔓 [USE KEY] ' : knownPinObj ? `🔢 [ACCESS PANEL PIN ${knownPinObj.pinCode}] ` : '🔢 [ACCESS PANEL / KEY] ')
          : '';
        const tagText = done ? 'CLEARED' : isLocked ? (keysHeld > 0 ? 'UNLOCK' : 'ACCESS PANEL') : 'BREACH';

        return `<button type="button" ${done ? 'disabled' : ''} data-action="dungeon-wing" data-idx="${w.idx}" class="w-full ${isLocked && !done ? 'pixel-btn-primary' : 'pixel-btn'} min-h-[50px] p-2.5 text-left flex items-center justify-between gap-2"><span class="font-pixel text-xs text-white">${done ? '✔ ' : lockPrefix}${w.baseLabel}</span><span class="mil-badge-tag shrink-0">${tagText}</span></button>`;
      }).join('');
    } else if (state.phase === 'MERCHANT') {
      merchPanel.classList.remove('hidden');
      document.getElementById('event-category').textContent = 'BLACK-MARKET ARMORY';
      const totalAmmo = typeof getTotalAmmo === 'function' ? getTotalAmmo(state) : (state.inv.ammo || 0);
      document.getElementById('merchant-wallet-badge').textContent = `AMMO: ${totalAmmo} • SCRP: ${state.inv.scrap}`;
      document.getElementById('merchant-offers-list').innerHTML = `
        <button type="button" data-action="buy-offer" data-offer-id="ammo_box" class="w-full pixel-btn min-h-[50px] p-3 text-left flex items-center justify-between"><span class="font-pixel text-xs text-white">12x Military Cartridges</span><span class="mil-badge-tag">2 SCRAP</span></button>
        <button type="button" data-action="buy-offer" data-offer-id="med_pack" class="w-full pixel-btn min-h-[50px] p-3 text-left flex items-center justify-between"><span class="font-pixel text-xs text-white">Sterile Field Trauma Kit</span><span class="mil-badge-tag">2 SCRAP</span></button>
        <button type="button" data-action="buy-offer" data-offer-id="weapon_mod" class="w-full pixel-btn min-h-[50px] p-3 text-left flex items-center justify-between"><span class="font-pixel text-xs rarity-rare">Tactical Rail Weapon Accessory</span><span class="mil-badge-tag">3 SCRAP</span></button>
      `;
    } else if (state.phase === 'COMBAT' && state.combatState) {
      cmbPanel.classList.remove('hidden');
      renderCombatPanel(state, state.combatState);
    } else if (state.phase === 'OUTCOME' && state.lastOutcome) {
      outPanel.classList.remove('hidden');
      const out = state.lastOutcome;
      document.getElementById('event-category').textContent = `AFTER-ACTION REPORT // ${timeStage.label}`;
      document.getElementById('outcome-badge').textContent = out.status || 'RESOLVED';
      document.getElementById('outcome-text').textContent = out.narrative;

      const diceBanner = document.getElementById('outcome-dice-banner');
      if (diceBanner) {
        if (out.diceCheck) {
          diceBanner.classList.remove('hidden');
          const d = out.diceCheck;
          diceBanner.textContent = `🎲 ${d.label}: Rolled ${d.roll} (${d.bonus >= 0 ? '+' : ''}${d.bonus}) = ${d.total} vs DC ${d.dc} → ${d.success ? 'PASSED' : 'FAILED'}`;
        } else {
          diceBanner.classList.add('hidden');
        }
      }

      const deltasEl = document.getElementById('outcome-deltas');
      if (deltasEl) {
        const badges = [];
        Object.entries(out.delta || {}).forEach(([k, v]) => {
          if (typeof v === 'number' && v !== 0) {
            badges.push(`<span class="mil-badge-tag">${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}</span>`);
          }
        });
        deltasEl.innerHTML = badges.join('');
      }

      const sameDayBtn = document.getElementById('btn-next-event-sameday');
      const nextDayBtn = document.getElementById('btn-next-day');
      if (sameDayBtn) {
        const hasAp = (state.dailyActionsRemaining || 0) > 0;
        sameDayBtn.classList.toggle('hidden', !hasAp);
        document.getElementById('btn-next-event-label').textContent = `PLAN NEXT ACTION (${timeStage.label} • ${state.dailyActionsRemaining} AP LEFT)`;
      }
      if (nextDayBtn) {
        document.getElementById('btn-next-day-label').textContent = state.day >= 100 ? 'DEPLOY TO HELIPAD CHARLIE FOR FINAL EXTRACTION' : `END DAY ${state.day} & PROCEED TO DAY ${state.day + 1}`;
      }
    }
  }

  function renderUI() {
    const state = getActiveState();
    if (!state) return;
    applyHudIconAssets();
    renderTelemetryAndVitals();
    renderContactsAndLogs(activeCenterView === 'contacts');
    renderSceneViewport();
    scheduleDebouncedSave();
  }

  function syncFloatingLootWindowVisibility() {
    const state = getActiveState();
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const winEl = document.getElementById('desktop-floating-loot-window');
    const toggleBtn = document.getElementById('btn-toggle-floating-loot');
    const isDesktop = window.innerWidth >= 1024;
    const inActiveRun = Boolean(state && !state.isGameOver);
    const shouldShow = isDesktop && inActiveRun && floatingLootOpen;

    if (winEl) {
      winEl.classList.toggle('hidden', !shouldShow);
      if (shouldShow && floatingLootPos.left === null && floatingLootPos.top === null) {
        winEl.style.right = '20px';
        winEl.style.bottom = '20px';
        winEl.style.left = 'auto';
        winEl.style.top = 'auto';
      }
    }
    if (toggleBtn) {
      const showToggleBtn = isDesktop && inActiveRun;
      toggleBtn.classList.toggle('hidden', !showToggleBtn);
      toggleBtn.classList.toggle('lg:inline-flex', showToggleBtn);
      toggleBtn.classList.toggle('pixel-btn-primary', floatingLootOpen && showToggleBtn);
    }
  }

  function toggleFloatingLootWindow(forceState = null) {
    floatingLootOpen = typeof forceState === 'boolean' ? forceState : !floatingLootOpen;
    syncFloatingLootWindowVisibility();
    if (typeof showToast === 'function') {
      showToast(floatingLootOpen ? 'Supply & Loot Log window opened (Drag header to move).' : 'Supply & Loot Log window hidden [L].', true);
    }
  }

  function resetFloatingLootWindowPosition() {
    floatingLootPos = { left: null, top: null };
    const winEl = document.getElementById('desktop-floating-loot-window');
    if (winEl) {
      winEl.style.left = 'auto';
      winEl.style.top = 'auto';
      winEl.style.right = '20px';
      winEl.style.bottom = '20px';
    }
  }

  function initDraggableFloatingLootWindow() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const winEl = document.getElementById('desktop-floating-loot-window');
    const handleEl = document.getElementById('floating-loot-drag-handle');
    if (!winEl || !handleEl || handleEl.__drDragBound) return;
    handleEl.__drDragBound = true;

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    handleEl.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest('button')) return;
      isDragging = true;
      const rect = winEl.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      winEl.style.right = 'auto';
      winEl.style.bottom = 'auto';
      winEl.style.left = `${rect.left}px`;
      winEl.style.top = `${rect.top}px`;
      winEl.classList.add('is-dragging');
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const maxLeft = Math.max(8, window.innerWidth - winEl.offsetWidth - 8);
      const maxTop = Math.max(48, window.innerHeight - winEl.offsetHeight - 8);
      const nextLeft = clamp(e.clientX - offsetX, 8, maxLeft);
      const nextTop = clamp(e.clientY - offsetY, 48, maxTop);
      floatingLootPos = { left: nextLeft, top: nextTop };
      winEl.style.left = `${nextLeft}px`;
      winEl.style.top = `${nextTop}px`;
    });

    window.addEventListener('mouseup', () => {
      if (!isDragging) return;
      isDragging = false;
      winEl.classList.remove('is-dragging');
    });

    window.addEventListener('resize', syncFloatingLootWindowVisibility);
  }

  function switchCenterView(viewName) {
    const state = getActiveState();
    if (state && (state.phase === 'COMBAT' || state.phase === 'INVASION' || state.phase === 'DROP_DEFENSE') && viewName !== 'ops' && viewName !== 'vitals') {
      if (typeof showToast === 'function') showToast('Resolve active combat/defense before switching workspace tabs!', false);
      return;
    }

    activeCenterView = viewName || 'ops';
    activeMobileTab = activeCenterView;
    triggerMobileHaptic(10);
    if (typeof document === 'undefined') return;

    const screen = document.getElementById('screen-game');
    if (screen) {
      screen.setAttribute('data-mobile-view', viewName === 'vitals' ? 'hud' : 'scene');
    }

    ['ops', 'map', 'gear', 'basecamp', 'radio', 'contacts'].forEach((v) => {
      const btn = document.getElementById(`center-tab-btn-${v}`);
      if (btn) btn.classList.toggle('center-tab-active', v === activeCenterView);
    });

    document.querySelectorAll('.mob-dock-btn').forEach((btn) => {
      btn.classList.toggle('mob-dock-active', btn.getAttribute('data-mob-tab') === viewName);
    });

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (activeCenterView === 'radio' && typeof hideRadioTabDistressBubble === 'function') {
      hideRadioTabDistressBubble();
    }

    renderSceneViewport();
  }

  function setMobileView(viewName) {
    if (viewName === 'vitals') {
      activeMobileTab = 'vitals';
      triggerMobileHaptic(10);
      if (typeof document !== 'undefined') {
        const screen = document.getElementById('screen-game');
        if (screen) screen.setAttribute('data-mobile-view', 'hud');
        document.querySelectorAll('.mob-dock-btn').forEach((btn) => {
          btn.classList.toggle('mob-dock-active', btn.getAttribute('data-mob-tab') === 'vitals');
        });
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      return;
    }
    switchCenterView(viewName === 'scene' ? 'ops' : viewName);
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.HUD_ICON_ROOT = HUD_ICON_ROOT;
  root.__drMarkHudIconFailed = markHudIconFailed;
  root.renderHudIconHtml = renderHudIconHtml;
  root.applyHudIconAssets = applyHudIconAssets;
  root.triggerMobileHaptic = triggerMobileHaptic;
  root.renderEcgFrame = renderEcgFrame;
  root.renderTelemetryAndVitals = renderTelemetryAndVitals;
  root.renderMapPanel = renderMapPanel;
  root.renderGearPanel = renderGearPanel;
  root.renderBasecampPanel = renderBasecampPanel;
  root.renderContactsAndLogs = renderContactsAndLogs;
  root.renderBriefingPanel = renderBriefingPanel;
  root.renderRoamingPanel = renderRoamingPanel;
  root.renderCombatPanel = renderCombatPanel;
  root.renderSceneViewport = renderSceneViewport;
  root.renderUI = renderUI;
  root.syncFloatingLootWindowVisibility = syncFloatingLootWindowVisibility;
  root.toggleFloatingLootWindow = toggleFloatingLootWindow;
  root.resetFloatingLootWindowPosition = resetFloatingLootWindowPosition;
  root.initDraggableFloatingLootWindow = initDraggableFloatingLootWindow;
  root.switchCenterView = switchCenterView;
  root.getActiveCenterView = () => activeCenterView;
  root.getActiveMobileTab = () => activeMobileTab;
  root.setMobileView = setMobileView;
  root.__setMapLayerFilter = (filterId) => {
    activeMapLayerFilter = filterId || 'ALL';
    renderMapPanel();
  };
  root.__selectMapZone = (zId) => {
    selectedMapZoneId = zId;
    renderMapPanel();
  };
})();