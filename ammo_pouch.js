/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — AMMUNITION POUCH MODULE (v3.1.0)
 * Extracted from game.js for modular maintainability:
 *   - Weapon-class carrier caps:
 *       * Rifles & SMGs: Max 3 Magazines
 *       * Pistols / Sidearms: Max 6 Clips
 *       * Shotguns: Max 32 12-Gauge Shells
 *       * Railguns: Max 12 Gauss Cells
 *       * Bows: Max 1 Archery Quiver (stores 18 Arrows)
 *   - Zone-specific magazine, clip, shell, cell, and quiver loot drops
 * ============================================================================
 */
(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getActiveState() {
    return typeof window !== 'undefined' ? window.state : null;
  }

  function resolveGear(gearId) {
    if (!gearId) return null;
    const map = typeof window !== 'undefined' ? window.GEAR_BY_ID : null;
    return (map && map.get(gearId)) || null;
  }

  function ensureAmmoPouchState(s = getActiveState()) {
    if (!s) return null;
    if (!s.ammoPouch) {
      const legacyMags = Array.isArray(s.magazines) ? s.magazines : [];
      const legacyRounds = legacyMags.reduce((acc, m) => acc + (m.rounds || 0), 0);
      s.ammoPouch = {
        rifleMags: [
          { cap: 16, rounds: Math.min(16, legacyRounds || 16) }
        ],
        activeRifleMagIdx: 0,
        pistolClips: [
          { cap: 12, rounds: Math.min(12, legacyRounds || 12) },
          { cap: 12, rounds: Math.max(0, Math.min(12, (legacyRounds || 12) - 12)) }
        ],
        activePistolClipIdx: 0,
        shotgunShells: 8,
        railgunCells: 4,
        quiversOwned: 0,
        quiverArrows: 0
      };
    }
    const p = s.ammoPouch;
    if (!Array.isArray(p.rifleMags) || p.rifleMags.length === 0) {
      p.rifleMags = [{ cap: 16, rounds: 0 }];
    }
    if (!Array.isArray(p.pistolClips) || p.pistolClips.length === 0) {
      p.pistolClips = [{ cap: 12, rounds: 0 }];
    }
    if (p.rifleMags.length > 3) p.rifleMags.length = 3;
    if (p.pistolClips.length > 6) p.pistolClips.length = 6;
    p.activeRifleMagIdx = clamp(p.activeRifleMagIdx || 0, 0, p.rifleMags.length - 1);
    p.activePistolClipIdx = clamp(p.activePistolClipIdx || 0, 0, p.pistolClips.length - 1);
    p.shotgunShells = clamp(p.shotgunShells || 0, 0, 32);
    p.railgunCells = clamp(p.railgunCells || 0, 0, 12);
    p.quiversOwned = clamp(p.quiversOwned || 0, 0, 1);
    p.quiverArrows = p.quiversOwned > 0 ? clamp(p.quiverArrows || 0, 0, 18) : 0;

    const wpn = resolveGear(s.equipped && s.equipped.weaponId);
    const cat = typeof resolveWeaponAmmoCategory === 'function' ? resolveWeaponAmmoCategory(wpn) : 'pistol';
    if (cat === 'rifle') {
      s.magazines = p.rifleMags;
      s.activeMagIndex = p.activeRifleMagIdx;
    } else if (cat === 'pistol') {
      s.magazines = p.pistolClips;
      s.activeMagIndex = p.activePistolClipIdx;
    }
    return p;
  }

  function getActiveWeaponAmmoSummary(s = getActiveState()) {
    if (!s) {
      return {
        category: 'pistol',
        activeRounds: 0,
        activeCap: 12,
        totalAvailable: 0,
        hudBadge: 'C1: 0/12',
        carrierCount: 1,
        carrierMax: 6,
        carrierLabel: 'Clips'
      };
    }
    const p = ensureAmmoPouchState(s);
    const wpn = resolveGear(s.equipped && s.equipped.weaponId);
    const cat = typeof resolveWeaponAmmoCategory === 'function' ? resolveWeaponAmmoCategory(wpn) : 'pistol';
    const hasExtMag = Array.isArray(s.weaponAttachments) && s.weaponAttachments.includes('att_ext_mag');
    const extBonus = hasExtMag ? 8 : 0;

    if (cat === 'rifle') {
      const idx = p.activeRifleMagIdx;
      const mag = p.rifleMags[idx] || { rounds: 0, cap: 16 };
      const cap = (mag.cap || 16) + extBonus;
      const totalInMags = p.rifleMags.reduce((sum, m) => sum + (m.rounds || 0), 0);
      return {
        category: 'rifle',
        activeRounds: mag.rounds || 0,
        activeCap: cap,
        totalAvailable: totalInMags,
        hudBadge: `M${idx + 1}: ${mag.rounds || 0}/${cap}`,
        carrierCount: p.rifleMags.length,
        carrierMax: 3,
        carrierLabel: 'Magazines'
      };
    }

    if (cat === 'pistol') {
      const idx = p.activePistolClipIdx;
      const clip = p.pistolClips[idx] || { rounds: 0, cap: 12 };
      const cap = (clip.cap || 12) + extBonus;
      const totalInClips = p.pistolClips.reduce((sum, c) => sum + (c.rounds || 0), 0);
      return {
        category: 'pistol',
        activeRounds: clip.rounds || 0,
        activeCap: cap,
        totalAvailable: totalInClips,
        hudBadge: `C${idx + 1}: ${clip.rounds || 0}/${cap}`,
        carrierCount: p.pistolClips.length,
        carrierMax: 6,
        carrierLabel: 'Clips'
      };
    }

    if (cat === 'shotgun') {
      return {
        category: 'shotgun',
        activeRounds: p.shotgunShells || 0,
        activeCap: 32,
        totalAvailable: p.shotgunShells || 0,
        hudBadge: `SHL: ${p.shotgunShells || 0}/32`,
        carrierCount: p.shotgunShells || 0,
        carrierMax: 32,
        carrierLabel: 'Shells'
      };
    }

    if (cat === 'railgun') {
      return {
        category: 'railgun',
        activeRounds: p.railgunCells || 0,
        activeCap: 12,
        totalAvailable: p.railgunCells || 0,
        hudBadge: `CEL: ${p.railgunCells || 0}/12`,
        carrierCount: p.railgunCells || 0,
        carrierMax: 12,
        carrierLabel: 'Rail Cells'
      };
    }

    return {
      category: 'bow',
      activeRounds: p.quiversOwned > 0 ? (p.quiverArrows || 0) : 0,
      activeCap: 18,
      totalAvailable: p.quiversOwned > 0 ? (p.quiverArrows || 0) : 0,
      hudBadge: p.quiversOwned > 0 ? `QVR: ${p.quiverArrows || 0}/18` : 'NO QUIVER',
      carrierCount: p.quiversOwned || 0,
      carrierMax: 1,
      carrierLabel: 'Quiver'
    };
  }

  function getTotalAmmo(s = getActiveState()) {
    if (!s) return 0;
    return getActiveWeaponAmmoSummary(s).totalAvailable;
  }

  function hasAnyUsableAmmo(s = getActiveState()) {
    if (!s) return false;
    const summary = getActiveWeaponAmmoSummary(s);
    if (summary.category === 'rifle' || summary.category === 'pistol') {
      return summary.activeRounds > 0 || summary.totalAvailable > 0;
    }
    return summary.activeRounds > 0;
  }

  function consumeAmmoRounds(s, count = 1) {
    if (!s) return 0;
    const p = ensureAmmoPouchState(s);
    const summary = getActiveWeaponAmmoSummary(s);
    let needed = count;

    if (summary.category === 'rifle') {
      const mag = p.rifleMags[p.activeRifleMagIdx];
      if (mag && mag.rounds > 0) {
        const take = Math.min(mag.rounds, needed);
        mag.rounds -= take;
        needed -= take;
      }
      if (needed > 0) {
        for (let i = 0; i < p.rifleMags.length && needed > 0; i++) {
          if (p.rifleMags[i].rounds > 0) {
            const take = Math.min(p.rifleMags[i].rounds, needed);
            p.rifleMags[i].rounds -= take;
            p.activeRifleMagIdx = i;
            needed -= take;
          }
        }
      }
    } else if (summary.category === 'pistol') {
      const clip = p.pistolClips[p.activePistolClipIdx];
      if (clip && clip.rounds > 0) {
        const take = Math.min(clip.rounds, needed);
        clip.rounds -= take;
        needed -= take;
      }
      if (needed > 0) {
        for (let i = 0; i < p.pistolClips.length && needed > 0; i++) {
          if (p.pistolClips[i].rounds > 0) {
            const take = Math.min(p.pistolClips[i].rounds, needed);
            p.pistolClips[i].rounds -= take;
            p.activePistolClipIdx = i;
            needed -= take;
          }
        }
      }
    } else if (summary.category === 'shotgun') {
      const take = Math.min(p.shotgunShells || 0, needed);
      p.shotgunShells -= take;
      needed -= take;
    } else if (summary.category === 'railgun') {
      const take = Math.min(p.railgunCells || 0, needed);
      p.railgunCells -= take;
      needed -= take;
    } else if (summary.category === 'bow') {
      if (p.quiversOwned > 0 && (p.quiverArrows || 0) > 0) {
        const take = Math.min(p.quiverArrows, needed);
        p.quiverArrows -= take;
        needed -= take;
      }
    }

    s.inv.ammo = getTotalAmmo(s);
    return count - needed;
  }

  function addAmmoRounds(s, count = 1) {
    if (!s || count <= 0) return;
    const p = ensureAmmoPouchState(s);
    const summary = getActiveWeaponAmmoSummary(s);
    let rem = count;
    const hasExtMag = Array.isArray(s.weaponAttachments) && s.weaponAttachments.includes('att_ext_mag');
    const extBonus = hasExtMag ? 8 : 0;

    if (summary.category === 'rifle') {
      for (let i = 0; i < p.rifleMags.length && rem > 0; i++) {
        const cap = (p.rifleMags[i].cap || 16) + extBonus;
        const space = cap - (p.rifleMags[i].rounds || 0);
        if (space > 0) {
          const add = Math.min(space, rem);
          p.rifleMags[i].rounds += add;
          rem -= add;
        }
      }
    } else if (summary.category === 'pistol') {
      for (let i = 0; i < p.pistolClips.length && rem > 0; i++) {
        const cap = (p.pistolClips[i].cap || 12) + extBonus;
        const space = cap - (p.pistolClips[i].rounds || 0);
        if (space > 0) {
          const add = Math.min(space, rem);
          p.pistolClips[i].rounds += add;
          rem -= add;
        }
      }
    } else if (summary.category === 'shotgun') {
      const add = Math.min(32 - (p.shotgunShells || 0), rem);
      p.shotgunShells = (p.shotgunShells || 0) + Math.max(0, add);
      rem -= Math.max(0, add);
    } else if (summary.category === 'railgun') {
      const add = Math.min(12 - (p.railgunCells || 0), rem);
      p.railgunCells = (p.railgunCells || 0) + Math.max(0, add);
      rem -= Math.max(0, add);
    } else if (summary.category === 'bow') {
      if (p.quiversOwned > 0) {
        const add = Math.min(18 - (p.quiverArrows || 0), rem);
        p.quiverArrows = (p.quiverArrows || 0) + Math.max(0, add);
        rem -= Math.max(0, add);
      }
    }

    if (rem > 0) {
      s.inv.looseAmmo = clamp((s.inv.looseAmmo || 0) + rem, 0, 90);
    }
    s.inv.ammo = getTotalAmmo(s);
  }

  function refillActiveCarriersFromLoose(s = getActiveState()) {
    if (!s) return false;
    const p = ensureAmmoPouchState(s);
    const summary = getActiveWeaponAmmoSummary(s);
    if ((s.inv.looseAmmo || 0) <= 0) {
      if (typeof showToast === 'function') showToast('No loose reserve rounds in pouch to load!', false);
      return false;
    }
    if (summary.category === 'bow' && p.quiversOwned <= 0) {
      if (typeof showToast === 'function') showToast('You need to loot an Archery Quiver (stores 18 arrows) first!', false);
      return false;
    }
    const beforeLoose = s.inv.looseAmmo || 0;
    s.inv.looseAmmo = 0;
    addAmmoRounds(s, beforeLoose);
    const loaded = beforeLoose - (s.inv.looseAmmo || 0);
    if (loaded > 0) {
      if (typeof showToast === 'function') showToast(`Loaded +${loaded} rounds from loose reserve into your ${summary.carrierLabel}!`, true);
      if (typeof renderUI === 'function') renderUI();
      return true;
    }
    if (typeof showToast === 'function') showToast(`All carried ${summary.carrierLabel} are already at max capacity!`, false);
    return false;
  }

  function swapToFullestMagazine(s = getActiveState()) {
    if (!s) return false;
    const p = ensureAmmoPouchState(s);
    const summary = getActiveWeaponAmmoSummary(s);

    if (summary.category === 'rifle') {
      let bestIdx = p.activeRifleMagIdx;
      let bestRounds = p.rifleMags[bestIdx] ? p.rifleMags[bestIdx].rounds : 0;
      p.rifleMags.forEach((m, idx) => {
        if ((m.rounds || 0) > bestRounds) {
          bestRounds = m.rounds || 0;
          bestIdx = idx;
        }
      });
      if (bestIdx !== p.activeRifleMagIdx) {
        p.activeRifleMagIdx = bestIdx;
        s.activeMagIndex = bestIdx;
        if (typeof showToast === 'function') showToast(`Swapped to Rifle Magazine #${bestIdx + 1}/${p.rifleMags.length} (${bestRounds} rds).`, true);
        if (typeof renderUI === 'function') renderUI();
        return true;
      }
      return refillActiveCarriersFromLoose(s);
    }

    if (summary.category === 'pistol') {
      let bestIdx = p.activePistolClipIdx;
      let bestRounds = p.pistolClips[bestIdx] ? p.pistolClips[bestIdx].rounds : 0;
      p.pistolClips.forEach((c, idx) => {
        if ((c.rounds || 0) > bestRounds) {
          bestRounds = c.rounds || 0;
          bestIdx = idx;
        }
      });
      if (bestIdx !== p.activePistolClipIdx) {
        p.activePistolClipIdx = bestIdx;
        s.activeMagIndex = bestIdx;
        if (typeof showToast === 'function') showToast(`Slapped in Pistol Clip #${bestIdx + 1}/${p.pistolClips.length} (${bestRounds} rds).`, true);
        if (typeof renderUI === 'function') renderUI();
        return true;
      }
      return refillActiveCarriersFromLoose(s);
    }

    return refillActiveCarriersFromLoose(s);
  }

  function rollZoneAmmoCarrierLoot(s, sourceType = 'SWEEP') {
    if (!s) return null;
    const p = ensureAmmoPouchState(s);
    const zoneId = s.currentZone || 'st_mercy_clinic';
    const chance = sourceType === 'DUNGEON' ? 68 : sourceType === 'SWEEP' ? 48 : 32;
    if (rInt(1, 100) > chance) return null;

    if (['rooftop_skyline', 'overpass_9', 'subway_concourse'].includes(zoneId)) {
      if (p.quiversOwned < 1 && rInt(1, 100) <= 38) {
        p.quiversOwned = 1;
        p.quiverArrows = clamp(rInt(10, 18), 1, 18);
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Looted Archery Quiver (${p.quiverArrows}/18 Arrows • Max 1 Quiver)`, s, 'uncommon');
        }
        if (typeof showToast === 'function') showToast(`🏹 Looted Archery Quiver (${p.quiverArrows}/18 Arrows)!`, true);
        return { label: `Archery Quiver (${p.quiverArrows}/18 Arrows)` };
      }
      if (p.quiversOwned === 1 && p.quiverArrows < 18 && rInt(1, 100) <= 45) {
        const foundArrows = Math.min(18 - p.quiverArrows, rInt(4, 8));
        p.quiverArrows += foundArrows;
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Recovered +${foundArrows} Carbon Arrows (${p.quiverArrows}/18 in Quiver)`, s);
        }
        if (typeof showToast === 'function') showToast(`🏹 Recovered +${foundArrows} Arrows (${p.quiverArrows}/18 in Quiver)!`, true);
        return { label: `+${foundArrows} Arrows` };
      }
    }

    if (['overpass_9', 'pier4_checkpoint', 'iron_fab_bay'].includes(zoneId)) {
      if (zoneId === 'pier4_checkpoint' && p.railgunCells < 12 && rInt(1, 100) <= 28) {
        const cells = Math.min(12 - p.railgunCells, rInt(2, 4));
        p.railgunCells += cells;
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Scavenged +${cells} Gauss Railgun Cells (${p.railgunCells}/12)`, s, 'rare');
        }
        if (typeof showToast === 'function') showToast(`⚡ Scavenged +${cells} Gauss Railgun Cells (${p.railgunCells}/12)!`, true);
        return { label: `+${cells} Railgun Cells` };
      }
      if (p.rifleMags.length < 3) {
        const roundsInMag = rInt(8, 16);
        p.rifleMags.push({ cap: 16, rounds: roundsInMag });
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Looted Rifle/SMG Magazine (${p.rifleMags.length}/3 Mags • ${roundsInMag}/16 rds)`, s, 'uncommon');
        }
        if (typeof showToast === 'function') showToast(`🔫 Looted Rifle/SMG Magazine (${p.rifleMags.length}/3 Carried • ${roundsInMag} rds)!`, true);
        return { label: `Rifle/SMG Magazine (${p.rifleMags.length}/3)` };
      }
      const loose = rInt(5, 10);
      s.inv.looseAmmo = clamp((s.inv.looseAmmo || 0) + loose, 0, 90);
      if (typeof addLootLogEntry === 'function') {
        addLootLogEntry(`Day ${s.day}: Stripped +${loose} 5.56/.308 rounds (3/3 Rifle Mags cap reached)`, s);
      }
      if (typeof showToast === 'function') showToast(`🔫 Rifle Mags full (3/3) — stripped +${loose} loose rounds!`, true);
      return { label: `+${loose} Loose Rounds` };
    }

    if (['neon_arcade', 'subway_concourse', 'st_mercy_clinic'].includes(zoneId)) {
      if (rInt(1, 100) <= 42 && p.shotgunShells < 32) {
        const shells = Math.min(32 - p.shotgunShells, rInt(4, 8));
        p.shotgunShells += shells;
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Looted +${shells} 12-Gauge Shotgun Shells (${p.shotgunShells}/32)`, s);
        }
        if (typeof showToast === 'function') showToast(`🧨 Looted +${shells} 12-Gauge Shotgun Shells (${p.shotgunShells}/32)!`, true);
        return { label: `+${shells} Shotgun Shells` };
      }
      if (p.pistolClips.length < 6) {
        const roundsInClip = rInt(6, 12);
        p.pistolClips.push({ cap: 12, rounds: roundsInClip });
        if (typeof addLootLogEntry === 'function') {
          addLootLogEntry(`Day ${s.day}: Looted 9mm Pistol Clip (${p.pistolClips.length}/6 Clips • ${roundsInClip}/12 rds)`, s, 'uncommon');
        }
        if (typeof showToast === 'function') showToast(`🔫 Looted Pistol Clip (${p.pistolClips.length}/6 Carried • ${roundsInClip} rds)!`, true);
        return { label: `Pistol Clip (${p.pistolClips.length}/6)` };
      }
      const loose = rInt(4, 8);
      s.inv.looseAmmo = clamp((s.inv.looseAmmo || 0) + loose, 0, 90);
      if (typeof addLootLogEntry === 'function') {
        addLootLogEntry(`Day ${s.day}: Stripped +${loose} 9mm rounds (6/6 Pistol Clips cap reached)`, s);
      }
      if (typeof showToast === 'function') showToast(`🔫 Pistol Clips full (6/6) — stripped +${loose} loose rounds!`, true);
      return { label: `+${loose} Loose Rounds` };
    }

    return null;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ensureAmmoPouchState = ensureAmmoPouchState;
  root.getActiveWeaponAmmoSummary = getActiveWeaponAmmoSummary;
  root.getTotalAmmo = getTotalAmmo;
  root.hasAnyUsableAmmo = hasAnyUsableAmmo;
  root.consumeAmmoRounds = consumeAmmoRounds;
  root.addAmmoRounds = addAmmoRounds;
  root.refillActiveCarriersFromLoose = refillActiveCarriersFromLoose;
  root.swapToFullestMagazine = swapToFullestMagazine;
  root.rollZoneAmmoCarrierLoot = rollZoneAmmoCarrierLoot;
})();
