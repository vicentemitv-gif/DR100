/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — TACTICAL SOUND FX ENGINE (v1.0.0)
 * Zero-dependency Web Audio API synthesizer providing distinct audible feedback
 * for combat actions, critical hits, lockpicking, vault dials, D20 rolls,
 * supply drop beacons, basecamp invasions, pathogen hallucinations & UI alerts.
 * ============================================================================
 */
(function () {
  const SFX_STORAGE_KEY = 'dr_sfx_enabled_v1';
  let audioCtx = null;
  let sfxEnabled = true;

  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(SFX_STORAGE_KEY) : null;
    if (saved === 'false') sfxEnabled = false;
  } catch (_) {}

  function getAudioContext() {
    if (!sfxEnabled || typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playNoiseBurst(ctx, durationSec, filterFreq, filterType = 'bandpass', gainPeak = 0.18) {
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + durationSec + 0.01);
  }

  function playTone(ctx, freqStart, freqEnd, durationSec, type = 'sine', gainPeak = 0.14, delaySec = 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delaySec;

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + durationSec);
    }

    gain.gain.setValueAtTime(gainPeak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.01);
  }

  function playSfx(eventType = 'ui_click') {
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      switch (eventType) {
        case 'fire':
          playNoiseBurst(ctx, 0.16, 950, 'lowpass', 0.24);
          playTone(ctx, 180, 45, 0.14, 'sawtooth', 0.18);
          break;

        case 'melee':
          playNoiseBurst(ctx, 0.11, 520, 'bandpass', 0.15);
          playTone(ctx, 220, 75, 0.1, 'triangle', 0.14);
          break;

        case 'crit':
          playNoiseBurst(ctx, 0.18, 1200, 'lowpass', 0.26);
          playTone(ctx, 520, 980, 0.14, 'triangle', 0.16);
          playTone(ctx, 780, 1180, 0.18, 'sine', 0.15, 0.06);
          break;

        case 'explosion':
          playNoiseBurst(ctx, 0.48, 320, 'lowpass', 0.34);
          playTone(ctx, 110, 28, 0.45, 'sawtooth', 0.24);
          break;

        case 'damage':
          playTone(ctx, 150, 52, 0.18, 'sawtooth', 0.2);
          playNoiseBurst(ctx, 0.12, 420, 'lowpass', 0.16);
          break;

        case 'bite':
          playTone(ctx, 290, 68, 0.22, 'sawtooth', 0.22);
          playTone(ctx, 190, 48, 0.26, 'square', 0.14, 0.05);
          break;

        case 'victory':
          playTone(ctx, 392, 392, 0.12, 'triangle', 0.14, 0);
          playTone(ctx, 493.88, 493.88, 0.12, 'triangle', 0.14, 0.11);
          playTone(ctx, 587.33, 587.33, 0.24, 'triangle', 0.16, 0.22);
          break;

        case 'lock_click':
          playTone(ctx, 640, 820, 0.055, 'triangle', 0.13);
          break;

        case 'lock_snap':
          playNoiseBurst(ctx, 0.12, 1800, 'highpass', 0.2);
          playTone(ctx, 420, 110, 0.15, 'sawtooth', 0.18);
          break;

        case 'vault_tick':
          playTone(ctx, 360, 290, 0.04, 'sine', 0.08);
          break;

        case 'unlock':
          playTone(ctx, 523.25, 523.25, 0.1, 'sine', 0.14, 0);
          playTone(ctx, 659.25, 659.25, 0.12, 'sine', 0.14, 0.09);
          playTone(ctx, 783.99, 1046.5, 0.22, 'triangle', 0.15, 0.18);
          break;

        case 'dice':
          playTone(ctx, 310, 420, 0.05, 'triangle', 0.1, 0);
          playTone(ctx, 370, 510, 0.05, 'triangle', 0.1, 0.06);
          playTone(ctx, 440, 620, 0.08, 'triangle', 0.12, 0.12);
          break;

        case 'drop_beacon':
          playTone(ctx, 880, 880, 0.11, 'sine', 0.14, 0);
          playTone(ctx, 1174.66, 1174.66, 0.18, 'sine', 0.14, 0.14);
          break;

        case 'invasion_alarm':
          playTone(ctx, 440, 660, 0.24, 'sawtooth', 0.16, 0);
          playTone(ctx, 440, 660, 0.24, 'sawtooth', 0.16, 0.28);
          break;

        case 'hallucination':
          playTone(ctx, 195, 138, 0.42, 'sine', 0.13, 0);
          playTone(ctx, 203, 131, 0.45, 'triangle', 0.1, 0.04);
          break;

        case 'heal':
          playTone(ctx, 440, 587.33, 0.14, 'sine', 0.12, 0);
          playTone(ctx, 587.33, 783.99, 0.18, 'sine', 0.12, 0.12);
          break;

        case 'upgrade':
          playNoiseBurst(ctx, 0.08, 1400, 'bandpass', 0.12);
          playTone(ctx, 330, 495, 0.16, 'triangle', 0.14, 0.04);
          break;

        case 'toast_good':
          playTone(ctx, 587.33, 783.99, 0.11, 'sine', 0.09);
          break;

        case 'toast_warn':
        case 'alert':
          playTone(ctx, 311.13, 233.08, 0.16, 'triangle', 0.12);
          break;

        case 'ui_click':
        default:
          playTone(ctx, 480, 540, 0.035, 'sine', 0.06);
          break;
      }
    } catch (_) {}
  }

  function updateSoundToggleButtonUI() {
    if (typeof document === 'undefined') return;
    const iconEl = document.getElementById('sound-icon');
    const labelEl = document.getElementById('sound-label');
    if (iconEl) iconEl.textContent = sfxEnabled ? '🔊' : '🔇';
    if (labelEl) labelEl.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
  }

  function toggleSoundEffects() {
    sfxEnabled = !sfxEnabled;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SFX_STORAGE_KEY, String(sfxEnabled));
      }
    } catch (_) {}
    updateSoundToggleButtonUI();
    if (sfxEnabled) {
      playSfx('unlock');
    }
    if (typeof showToast === 'function') {
      showToast(sfxEnabled ? '🔊 Tactical Sound Effects enabled.' : '🔇 Tactical Sound Effects muted.', true);
    }
    return sfxEnabled;
  }

  function bindSoundToggleButton() {
    if (typeof document === 'undefined') return;
    updateSoundToggleButtonUI();
    const btn = document.getElementById('btn-sound-toggle');
    if (btn && !btn.__drSfxBound) {
      btn.__drSfxBound = true;
      btn.addEventListener('click', toggleSoundEffects);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindSoundToggleButton);
    } else {
      bindSoundToggleButton();
    }
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.playSfx = playSfx;
  root.toggleSoundEffects = toggleSoundEffects;
  root.isSoundEffectsEnabled = () => sfxEnabled;
})();