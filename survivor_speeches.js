/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — SURVIVOR SPEECHES MODULE (v4.5.0)
 * Renders comic-book style speech callouts anchored near the active survivor
 * portrait or radio badge for combat events, weather shifts, vital alerts,
 * milestones, and easter-egg scenarios.
 * ============================================================================
 */
(function () {
  const SPEECH_BANKS = {
    GAME_START: {
      tag: '📡 DEPLOYMENT COMMS',
      color: '#4ade80',
      lines: [
        '"Boots on the ground in Sector 9. Keep rations stashed and watch every alley."',
        '"Quarantine perimeter sealed. One day at a time—stay sharp out there."',
        '"Radio check clear. Let’s build a foothold before nightfall sets in."'
      ]
    },
    FIELD_CAMP_PITCHED: {
      tag: '⛺ FIELD CAMP',
      color: '#fbbf24',
      lines: [
        '"Tripwires set and sightlines checked. Catching a quick breather to regain AP."',
        '"Laying low in cover—recharging energy before pushing toward camp."'
      ]
    },
    RETURN_TO_BASECAMP: {
      tag: '🏕️ HOME BASECAMP',
      color: '#4ade80',
      lines: [
        '"Back inside the perimeter. Time to sort salvage, patch walls, and check storage."',
        '"Home turf secured. Let’s reinforce defenses and restock before the next run."'
      ]
    },
    STRANDED_NO_AP: {
      tag: '⚠️ LOW AP ALERT',
      color: '#f87171',
      lines: [
        '"Out of Action Points this far out... I can pitch a Field Camp to recover AP."',
        '"Legs are lead and daylight is fading. A Field Camp could buy the AP I need."'
      ]
    },
    INFECTED_BITTEN: {
      tag: '🦷 BITE WARNING',
      color: '#f87171',
      lines: [
        '"That bite broke skin—infection is going to climb twice as fast without a Vaccine!"',
        '"Dammit, I’m bitten! Need an Antiviral Vaccine before this fever spirals."'
      ]
    },
    INJURED_BLEEDING: {
      tag: '🩸 BLEEDING ALERT',
      color: '#fca5a5',
      lines: [
        '"Taking on blood—need a pressure bandage or medkit before it slows my aim."',
        '"Wound won’t clot on its own. Wrap it tight with scrap or trauma meds."'
      ]
    },
    LOW_HEALTH: {
      tag: '❤️ CRITICAL VITALS',
      color: '#f87171',
      lines: [
        '"Vision’s blurring... one more hard hit could end this run."',
        '"Running on fumes here. Need medical aid or cover immediately."'
      ]
    },
    HUNGRY: {
      tag: '🥫 HUNGER CALLOUT',
      color: '#fdba74',
      lines: [
        '"Stomach’s hollow—need to eat a ration before my swing loses punch."',
        '"Low satiety is dragging down my focus. Time to crack open some food."'
      ]
    },
    THIRSTY: {
      tag: '💧 DEHYDRATION CALLOUT',
      color: '#67e8f9',
      lines: [
        '"Mouth’s dry as ash—need clean water to keep my sights steady."',
        '"Dehydration’s cutting into my accuracy. Drink up when safe."'
      ]
    },
    SATIETY_FULL: {
      tag: '🍽️ WELL-FED',
      color: '#4ade80',
      lines: [
        '"Topped off and steady. Ready to hit the streets with full strength."',
        '"Rations squared away—muscles feel loose and ready for action."'
      ]
    },
    USE_MEDKIT: {
      tag: '💊 TRAUMA CARE',
      color: '#4ade80',
      lines: [
        '"Patching the trauma and flushing what I can. Back in the fight."',
        '"Medkit applied—pain’s dulling and bleeding’s under control."'
      ]
    },
    USE_VACCINE: {
      tag: '💉 ANTIVIRAL',
      color: '#4ade80',
      lines: [
        '"Antiviral dose administered. Pathogen levels dropping fast!"',
        '"That shot burned going in, but the fever’s finally breaking."'
      ]
    },
    HIGH_QUALITY_GEAR: {
      tag: '✨ RARE SALVAGE',
      color: '#fbbf24',
      lines: [
        '"Now that’s serious hardware. This could turn a bad ambush around."',
        '"Clean find out here in the ruins—worth holding onto."'
      ]
    },
    CRITICAL_HIT: {
      tag: '🎯 CRITICAL STRIKE',
      color: '#fde047',
      lines: [
        '"Direct hit! Dropped ’em clean!"',
        '"Right on target—that’s how you clear a lane!"'
      ]
    },
    KILL_HOSTILE_SURVIVOR: {
      tag: '⚔️ RAIDER DOWN',
      color: '#fde047',
      lines: [
        '"Hostile gunman neutralized. Checking for ammo and scrap."',
        '"Threat eliminated. Keep ears open for backup."'
      ]
    },
    KILL_MONSTER: {
      tag: '☣️ HOSTILE DROPPED',
      color: '#bef264',
      lines: [
        '"Infected target down. Don’t linger—more might hear the noise."',
        '"Cleared that threat. Stay mobile."'
      ]
    },
    NEMESIS_ENGAGED: {
      tag: '☠️ APEX CONTACT',
      color: '#fca5a5',
      lines: [
        '"Heavy apex contact! Watch telegraphs and keep your guard ready!"',
        '"This isn’t a stray runner—pace shots and counter every wind-up!"'
      ]
    },
    ZOMBIE_EASTER_EGG: {
      tag: '⚡ ANOMALY CONTACT',
      color: '#f472b6',
      lines: [
        '"What the hell is that in Sector 9?! Stay sharp and hit hard!"',
        '"Unlogged anomaly spotted—don’t blink!"'
      ]
    },
    EASTER_EGG_SCENARIO: {
      tag: '📻 ODD SIGNAL',
      color: '#fbbf24',
      lines: [
        '"Weirdest thing I’ve seen all quarantine..."',
        '"Log that under things nobody at Command would believe."'
      ]
    },
    TEMP_TEMPERATE: {
      tag: '🌤️ CLEAR WEATHER',
      color: '#86efac',
      lines: [
        '"Clear skies over Sector 9. Good visibility for scouting and travel."',
        '"Calm air today—make the most of the daylight."'
      ]
    }
  };

  let hideBubbleTimer = null;

  function pickLine(bucketKey, state) {
    const bank = SPEECH_BANKS[bucketKey] || SPEECH_BANKS.GAME_START;
    const list = bank.lines || ['"Staying sharp in Sector 9."'];
    const callsign = (state && state.survivorName) ? String(state.survivorName).toUpperCase() : 'SURVIVOR';
    const rawLine = list[Math.floor(Math.random() * list.length)];
    return {
      tag: `💬 ${callsign} // ${bank.tag.replace(/^[^\s]+\s*/, '')}`,
      color: bank.color || '#4ade80',
      text: rawLine
    };
  }

  function positionBubbleNearPortrait() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const bubble = document.getElementById('roster-speech-bubble');
    const portrait = document.getElementById('sticky-portrait-frame');
    if (!bubble || !portrait) return;

    const rect = portrait.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0 && rect.bottom > 0) {
      const topPx = Math.min(window.innerHeight - 110, Math.max(58, Math.round(rect.bottom + 8)));
      const leftPx = Math.max(10, Math.min(window.innerWidth - 362, Math.round(rect.left)));
      bubble.style.top = `${topPx}px`;
      bubble.style.left = `${leftPx}px`;
    } else {
      bubble.style.top = '104px';
      bubble.style.left = '12px';
    }
  }

  function triggerRosterSpeechBubble(bucketKey = 'GAME_START', state = null, customText = null) {
    if (typeof document === 'undefined') return '';
    const activeState = state || (typeof window !== 'undefined' ? window.state : null);
    if (activeState && activeState.isGameOver) return '';

    const bubble = document.getElementById('roster-speech-bubble');
    const tagEl = document.getElementById('roster-speech-tag');
    const textEl = document.getElementById('roster-speech-text');
    if (!bubble || !tagEl || !textEl) return '';

    const picked = pickLine(bucketKey, activeState);
    const finalText = customText ? `"${String(customText).replace(/^"+|"+$/g, '')}"` : picked.text;

    tagEl.textContent = picked.tag;
    tagEl.style.color = picked.color;
    textEl.textContent = finalText;

    positionBubbleNearPortrait();
    bubble.classList.remove('hidden');

    if (hideBubbleTimer) {
      clearTimeout(hideBubbleTimer);
    }
    hideBubbleTimer = setTimeout(() => {
      bubble.classList.add('hidden');
      hideBubbleTimer = null;
    }, 3800);

    return finalText;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SPEECH_BANKS = SPEECH_BANKS;
  root.triggerRosterSpeechBubble = triggerRosterSpeechBubble;
})();