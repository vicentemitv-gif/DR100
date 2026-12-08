/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — LOOT & DROP TABLES MODULE (v2.6.2)
 * ============================================================================
 */
(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const ENEMY_ACCESSORY_DROP_RULES = [
    {
      match: (foe, hay) => Boolean(foe.isBoss) || hay.includes('warden') || hay.includes('boss') || hay.includes('tyrant'),
      chance: 85,
      poolIds: ['att_laser_module', 'att_suppressor', 'att_ext_mag']
    },
    {
      match: (foe, hay) => hay.includes('sniper') || hay.includes('marksman') || hay.includes('recon'),
      chance: 55,
      poolIds: ['att_holo_optic', 'att_suppressor', 'att_laser_module']
    },
    {
      match: (foe, hay) =>
        hay.includes('hostile') ||
        hay.includes('raider') ||
        hay.includes('corsair') ||
        hay.includes('reaver') ||
        hay.includes('soldier') ||
        hay.includes('guard') ||
        hay.includes('swat'),
      chance: 42,
      poolIds: ['att_holo_optic', 'att_angled_grip', 'att_ext_mag', 'att_suppressor']
    },
    {
      match: (foe, hay) => hay.includes('special') || hay.includes('guardian') || hay.includes('hunter') || hay.includes('stalker'),
      chance: 32,
      poolIds: ['att_laser_module', 'att_angled_grip', 'att_ext_mag']
    }
  ];

  function rollEnemyWeaponAccessoryDrop(foe) {
    if (!foe) return null;
    const catalog = (typeof window !== 'undefined' && window.WEAPON_ACCESSORIES_CATALOG) || [];
    if (catalog.length === 0) return null;

    const hay = `${foe.id || ''} ${foe.name || ''} ${foe.category || ''} ${foe.tier || ''}`.toLowerCase();
    const rule = ENEMY_ACCESSORY_DROP_RULES.find((r) => r.match(foe, hay));
    if (!rule || randInt(1, 100) > rule.chance) return null;

    const chosenId = rule.poolIds[randInt(0, rule.poolIds.length - 1)];
    return catalog.find((a) => a.id === chosenId) || null;
  }

  function rollCacheWeaponAccessory(chancePct = 50) {
    const catalog = (typeof window !== 'undefined' && window.WEAPON_ACCESSORIES_CATALOG) || [];
    if (catalog.length === 0 || randInt(1, 100) > chancePct) return null;
    return catalog[randInt(0, catalog.length - 1)] || null;
  }

  function rollTieredGearFromCatalog(tiers) {
    const catalog = (typeof window !== 'undefined' && window.GEAR_CATALOG) || [];
    const pool = catalog.filter((g) => tiers.includes(g.tier) && g.slot !== 'attachment');
    if (pool.length === 0) return null;
    return pool[randInt(0, pool.length - 1)] || null;
  }

  function rollEasterEggGear(chancePct = 20) {
    const eeCatalog = (typeof window !== 'undefined' && window.EASTER_EGG_GEAR_CATALOG) || [];
    if (eeCatalog.length === 0 || randInt(1, 100) > chancePct) return null;
    return eeCatalog[randInt(0, eeCatalog.length - 1)] || null;
  }

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.ENEMY_ACCESSORY_DROP_RULES = ENEMY_ACCESSORY_DROP_RULES;
  root.rollEnemyWeaponAccessoryDrop = rollEnemyWeaponAccessoryDrop;
  root.rollCacheWeaponAccessory = rollCacheWeaponAccessory;
  root.rollTieredGearFromCatalog = rollTieredGearFromCatalog;
  root.rollEasterEggGear = rollEasterEggGear;
})();