/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — SAVE & RESUME SYSTEM (v1.0.0)
 * Manages Save Slot 1 persistence in localStorage, auto-saving, resume banner
 * rendering, overwrite confirmation hooks, and full state cloning/hydration.
 * ============================================================================
 */
(function () {
  const SAVE_SLOT_KEY = 'dead_reckoning_save_slot_1_v1';

  function getSavedSlotData() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(SAVE_SLOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.stats || !parsed.inv) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function autoSaveCurrentRun(silent = true) {
    try {
      if (typeof localStorage === 'undefined') return false;
      const s = typeof window !== 'undefined' ? window.state : null;
      if (!s || s.isGameOver) return false;

      const snapshot = JSON.parse(JSON.stringify(s));
      snapshot.activePuzzle = null;
      snapshot.savedAt = Date.now();
      localStorage.setItem(SAVE_SLOT_KEY, JSON.stringify(snapshot));

      if (!silent && typeof refreshResumeBannerUI === 'function') {
        refreshResumeBannerUI();
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearSavedSlot() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(SAVE_SLOT_KEY);
    } catch (_) {}
  }

  function loadSavedSlotToState() {
    const saved = getSavedSlotData();
    if (!saved) return null;
    try {
      const cloned = JSON.parse(JSON.stringify(saved));
      cloned.isGameOver = false;
      cloned.activePuzzle = null;
      return cloned;
    } catch (_) {
      return null;
    }
  }

  function refreshResumeBannerUI() {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById('resume-save-banner');
    const saved = getSavedSlotData();
    const hasSave = Boolean(saved && !saved.isGameOver);

    const statusBadge = document.getElementById('gate-save-status-badge');
    const timeBadge = document.getElementById('gate-save-time-badge');
    const summaryText = document.getElementById('gate-save-summary-text');
    const loadBtn = document.getElementById('btn-gate-load-save');
    const eraseBtn = document.getElementById('btn-gate-erase-save');

    if (hasSave) {
      let timeLabel = 'AUTO-SAVED';
      if (saved.savedAt) {
        try {
          const d = new Date(saved.savedAt);
          timeLabel = `SAVED ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        } catch (_) {}
      }
      const hp = (saved.stats && saved.stats.health) ?? 100;
      const ap = saved.dailyActionsRemaining ?? 5;
      const summary = `${saved.survivorName || 'Mercer'} • ${saved.archetypeName || 'Survivor'} — Day ${saved.day || 1}/100 • HP ${hp} • AP ${ap}/5`;

      if (statusBadge) {
        statusBadge.textContent = 'SLOT 1 // SAVE AVAILABLE';
        statusBadge.className = 'px-2 py-0.5 bg-[#293327] border border-[#828f78] font-mono text-[10px] font-bold text-[#4ade80] uppercase';
      }
      if (timeBadge) timeBadge.textContent = timeLabel;
      if (summaryText) {
        summaryText.textContent = summary;
        summaryText.className = 'font-mono text-xs sm:text-sm text-white font-semibold leading-relaxed';
      }
      if (loadBtn) {
        loadBtn.disabled = false;
        loadBtn.className = 'pixel-btn-primary min-h-[44px] px-3 py-2 font-pixel text-xs font-bold uppercase cursor-pointer';
      }
      if (eraseBtn) {
        eraseBtn.disabled = false;
        eraseBtn.className = 'pixel-btn min-h-[44px] px-3 py-2 font-pixel text-xs uppercase cursor-pointer';
      }
    } else {
      if (statusBadge) {
        statusBadge.textContent = 'SLOT 1 // NO SAVE FOUND';
        statusBadge.className = 'px-2 py-0.5 bg-[#121316] border border-[#383d47] font-mono text-[10px] font-bold text-[#9ca3af] uppercase';
      }
      if (timeBadge) timeBadge.textContent = 'LOCAL STORAGE';
      if (summaryText) {
        summaryText.textContent = 'No active expedition is currently saved in Save Slot 1. Select New Game to begin your 100-day survival run.';
        summaryText.className = 'font-sans text-xs sm:text-sm text-[#9ca3af] leading-relaxed';
      }
      if (loadBtn) {
        loadBtn.disabled = true;
        loadBtn.className = 'pixel-btn min-h-[44px] px-3 py-2 font-pixel text-xs font-bold uppercase opacity-50 cursor-not-allowed';
      }
      if (eraseBtn) {
        eraseBtn.disabled = true;
        eraseBtn.className = 'pixel-btn min-h-[44px] px-3 py-2 font-pixel text-xs uppercase opacity-50 cursor-not-allowed';
      }
    }

    if (banner) banner.classList.add('hidden');
  }

  function bindSaveSystemHooks(onConfirmNewRunCallback) {
    if (typeof document === 'undefined') return;
    const bindBtn = (id, handler) => {
      const el = document.getElementById(id);
      if (el && !el.__drSaveBound) {
        el.__drSaveBound = true;
        el.addEventListener('click', handler);
      }
    };

    bindBtn('btn-save-run', () => {
      if (autoSaveCurrentRun(false) && typeof showToast === 'function') {
        showToast('💾 Expedition saved to Slot 1!', true);
      }
    });

    const handleResume = () => {
      if (typeof resumeSavedRun === 'function') resumeSavedRun();
    };
    const handleDiscard = () => {
      clearSavedSlot();
      refreshResumeBannerUI();
      if (typeof showToast === 'function') showToast('🗑️ Erased Save Slot 1.', true);
    };

    bindBtn('btn-resume-save', handleResume);
    bindBtn('btn-gate-load-save', handleResume);
    bindBtn('btn-discard-save', handleDiscard);
    bindBtn('btn-gate-erase-save', handleDiscard);

    bindBtn('btn-overwrite-cancel', () => {
      const m = document.getElementById('modal-overwrite-save');
      if (m) m.classList.add('hidden');
    });

    bindBtn('btn-overwrite-resume', () => {
      const m = document.getElementById('modal-overwrite-save');
      if (m) m.classList.add('hidden');
      if (typeof resumeSavedRun === 'function') resumeSavedRun();
    });

    bindBtn('btn-overwrite-confirm', () => {
      const m = document.getElementById('modal-overwrite-save');
      if (m) m.classList.add('hidden');
      clearSavedSlot();
      if (typeof onConfirmNewRunCallback === 'function') onConfirmNewRunCallback();
    });

    const checkOverwriteAndProceed = () => {
      const existing = getSavedSlotData();
      const overwriteModal = document.getElementById('modal-overwrite-save');
      if (existing && !existing.isGameOver && overwriteModal) {
        const descEl = document.getElementById('overwrite-save-desc');
        if (descEl) {
          descEl.textContent = `Save Slot 1 currently holds ${existing.survivorName || 'Mercer'} (${existing.archetypeName || 'Survivor'} • Day ${existing.day || 1}/100). Starting a new expedition will overwrite it.`;
        }
        overwriteModal.classList.remove('hidden');
        return;
      }
      if (typeof onConfirmNewRunCallback === 'function') onConfirmNewRunCallback();
    };

    bindBtn('btn-start-run', checkOverwriteAndProceed);
    bindBtn('btn-mobile-start-run', checkOverwriteAndProceed);
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.getSavedSlotData = getSavedSlotData;
  root.loadSavedSlotToState = loadSavedSlotToState;
  root.autoSaveCurrentRun = autoSaveCurrentRun;
  root.clearSavedSlot = clearSavedSlot;
  root.refreshResumeBannerUI = refreshResumeBannerUI;
  root.bindSaveSystemHooks = bindSaveSystemHooks;
})();