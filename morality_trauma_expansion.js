/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — MORALITY & TRAUMA EXPANSION
 * ============================================================================
 */

(function () {
  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const HANDCRAFTED_MORALITY_EVENTS = [
    {
      id: 'mt_001_ration_thief_child',
      category: 'MORAL DILEMMA // MERCY',
      title: 'The Starving Pickpocket',
      desc: 'You catch a gaunt teenager slipping a tin of corned beef out of your pack near an alleyway. They freeze, trembling with a rusted pocketknife.',
      compassionateText: 'Let them keep the tin and share a bottle of water (+Morality, -Trauma)',
      compassionateReq: (s) => s.inv.food >= 1,
      compassionateReqText: 'Requires 1 Food',
      ruthlessText: 'Beat them back, reclaim your food, and take their boots (+Scrap, -Morality, +Trauma)',
      cautiousText: 'Take your food back firmly and send them away unharmed',
      compDelta: { food: -1, morale: +12, morality: +12, trauma: -6 },
      ruthDelta: { scrap: +2, morale: -6, morality: -14, trauma: +10 },
      neutDelta: { morale: +2, morality: +2, trauma: -1 }
    },
    {
      id: 'mt_002_infected_squadmate',
      category: 'TRAUMA // MERCY KILL',
      title: 'Bite Beneath the Collarbone',
      desc: 'A wounded militia scout you banded with earlier reveals a dark, spreading bite mark. "Don’t let me turn into one of those things... please."',
      compassionateText: 'Stay by their side until the end and grant a swift, dignified mercy (+Morality, +Trauma)',
      ruthlessText: 'Strip their pack immediately and lock them in the stairwell (-Morality, +Trauma)',
      cautiousText: 'Leave a clean bandage and canteen beside them and walk away quietly',
      compDelta: { morale: -4, morality: +14, trauma: +12 },
      ruthDelta: { scrap: +3, morality: -16, trauma: +14 },
      neutDelta: { morality: +3, trauma: +6 }
    },
    {
      id: 'mt_003_burning_bus_cries',
      category: 'TRAUMA // TRIAGE',
      title: 'Screams Inside the Overturned Bus',
      desc: 'A jackknifed transit bus catches fire as a dozen walkers press against the windows. One passenger is pinned beneath a steel seat frame.',
      compassionateText: 'Risk burns and bites to pry the seat free and pull them out (+Morality, -Trauma)',
      ruthlessText: 'Use the screaming distraction to loot the unguarded grocery across the street (-Morality, +Trauma)',
      cautiousText: 'Clear the walkers outside the emergency hatch so they have a fighting chance',
      compDelta: { health: -12, stamina: -12, morale: +16, morality: +16, trauma: -8 },
      ruthDelta: { scrap: +3, food: +2, morale: -10, morality: -18, trauma: +15 },
      neutDelta: { stamina: -6, morality: +4, trauma: +5 }
    },
    {
      id: 'mt_004_hoarder_bunker',
      category: 'MORAL DILEMMA // JUSTICE',
      title: 'The Lockdown Pharmacist',
      desc: 'Through a reinforced supply slot, a well-fed man demands 2 Scrap for a ration pack while a feverish mother weeps outside.',
      compassionateText: 'Pay 2 Scrap from your pack and hand the rations to the mother (+Morality, -Trauma)',
      compassionateReq: (s) => s.inv.scrap >= 2,
      compassionateReqText: 'Requires 2 Scrap',
      ruthlessText: 'Breach the side vent, subdue the hoarder, and seize his entire pantry (-Morality, +Trauma)',
      cautiousText: 'Threaten him through the bars until he tosses out one free ration',
      compDelta: { scrap: -2, morale: +15, morality: +15, trauma: -6 },
      ruthDelta: { scrap: +3, food: +3, health: -8, morality: -12, trauma: +9 },
      neutDelta: { morale: +6, morality: +5, trauma: -2 }
    },
    {
      id: 'mt_005_wedding_ring_ashes',
      category: 'PSYCHOLOGICAL // MEMORY',
      title: 'Ashes of the Evacuation Center',
      desc: 'Searching a burned-out FEMA gymnasium, you find rows of personal effects—photos, teddy bears, and tarnished wedding bands.',
      compassionateText: 'Gather the dog-tags and letters into a waterproof tin so families might someday know (+Morality, -Trauma)',
      ruthlessText: 'Pocket the gold rings and silver watches to barter with raiders (-Morality, +Trauma)',
      cautiousText: 'Bow your head for a quiet minute, then focus on survival',
      compDelta: { stamina: -6, morale: +10, morality: +10, trauma: -8 },
      ruthDelta: { scrap: +3, morale: -4, morality: -10, trauma: +6 },
      neutDelta: { morale: +4, trauma: -3 }
    },
    {
      id: 'mt_006_captive_raider',
      category: 'MORAL DILEMMA // VENGEANCE',
      title: 'The Wounded Reaver Scout',
      desc: 'You find an Iron Reaver scout pinned under collapsed scaffolding, begging for water—wearing the jacket of a peaceful trader you knew.',
      compassionateText: 'Free him, treat his leg with 1 Medkit & 1 Food, and tell him to abandon the Reavers (+Morality, -Trauma)',
      compassionateReq: (s) => s.inv.meds >= 1 && s.inv.food >= 1,
      compassionateReqText: 'Requires 1 Meds & 1 Food',
      ruthlessText: 'Execute him coldly and loot his weapons and rations (-Morality, +Trauma)',
      cautiousText: 'Confiscate his gear and leave him a canteen within reach',
      compDelta: { meds: -1, food: -1, morale: +12, morality: +16, trauma: -7 },
      ruthDelta: { scrap: +3, food: +2, morale: -6, morality: -16, trauma: +12 },
      neutDelta: { scrap: +1, morality: +3, trauma: +2 }
    },
    {
      id: 'mt_007_schoolhouse_chalkboard',
      category: 'TRAUMA // HAUNTING',
      title: 'Kindergarten Attendance Board',
      desc: 'Inside an eerily intact classroom, tiny backpacks hang in neat rows beneath colorful paper stars. A music box still plays three slow notes.',
      compassionateText: 'Close the blinds, wind down the music box, and preserve their drawings (+Morality, -Trauma)',
      ruthlessText: 'Tear down the wooden desks and cubbies for firewood and scrap (-Morality, +Trauma)',
      cautiousText: 'Step back out quietly before the silence overwhelms you',
      compDelta: { morale: +8, morality: +8, trauma: -10 },
      ruthDelta: { scrap: +3, morale: -8, morality: -8, trauma: +9 },
      neutDelta: { trauma: +3 }
    },
    {
      id: 'mt_008_blind_elder_apartment',
      category: 'MORAL DILEMMA // CARE',
      title: 'The Pianist on Floor 6',
      desc: 'A blind elderly concert pianist still plays Chopin softly in his barricaded flat, unaware the evacuation convoys left weeks ago.',
      compassionateText: 'Leave 2 Food & 1 Scrap to reinforce his door, and gently explain how to signal patrols (+Morality, -Trauma)',
      compassionateReq: (s) => s.inv.food >= 2 && s.inv.scrap >= 1,
      compassionateReqText: 'Requires 2 Food & 1 Scrap',
      ruthlessText: 'Quietly empty his pantry while he plays, leaving him nothing (-Morality, +Trauma)',
      cautiousText: 'Listen for five minutes in peace, then slip away unseen',
      compDelta: { food: -2, scrap: -1, morale: +18, morality: +15, trauma: -10 },
      ruthDelta: { food: +3, scrap: +2, morale: -10, morality: -18, trauma: +13 },
      neutDelta: { morale: +10, trauma: -5 }
    },
    {
      id: 'mt_009_dog_trapped_rebar',
      category: 'MORAL DILEMMA // COMPASSION',
      title: 'Whimpering Beneath the Concrete',
      desc: 'A scarred shepherd mix is pinned by a fallen beam in a courtyard swarming with nearby lurkers.',
      compassionateText: 'Risk making noise to lever the beam off and treat the dog’s paw with 1 Medkit (+Morality, -Trauma)',
      compassionateReq: (s) => s.inv.meds >= 1,
      compassionateReqText: 'Requires 1 Meds',
      ruthlessText: 'Use the dog’s barking as live bait while you raid the adjacent warehouse (-Morality, +Trauma)',
      cautiousText: 'Lever the beam free quietly and guide the dog out through the alley',
      compDelta: { meds: -1, stamina: -10, morale: +16, morality: +14, trauma: -9 },
      ruthDelta: { food: +3, scrap: +3, morale: -12, morality: -17, trauma: +14 },
      neutDelta: { stamina: -6, morale: +8, morality: +6, trauma: -4 }
    },
    {
      id: 'mt_010_amputation_decision',
      category: 'TRAUMA // SURGICAL CRISIS',
      title: 'Black Veins on the Forearm',
      desc: 'A trapped scavenger’s hand was bitten two minutes ago. Only immediate, brutal field surgery—or a rare antiviral—can stop the spread.',
      compassionateText: 'Spend 2 Medkits and your endurance to perform a life-saving tourniquet & suture (+Morality, +Trauma)',
      compassionateReq: (s) => s.inv.meds >= 2,
      compassionateReqText: 'Requires 2 Meds',
      ruthlessText: 'Refuse aid and bar the door so they can’t follow you back to camp (-Morality, +Trauma)',
      cautiousText: 'Give them clean cloth wraps and a radio channel before parting',
      compDelta: { meds: -2, stamina: -14, morale: +12, morality: +18, trauma: +8 },
      ruthDelta: { morale: -8, morality: -15, trauma: +12 },
      neutDelta: { morality: +5, trauma: +4 }
    }
  ];

  const THEMES = [
    {
      code: 'mercy_aid',
      cat: 'MORAL DILEMMA // AID',
      titles: [
        'Stranded Nurse at the Overpass', 'Dehydrated Siblings in the Subway', 'Wounded Courier’s Last Request', 'Elderly Couple Out of Insulin',
        'Lost Boy with a Broken Radio', 'Starving Artist in the Gallery', 'Trapped Janitor in the Boiler Room', 'Feverish Mother at the Checkpoint',
        'Blind Veteran on the Rooftop', 'Exhausted Firefighter by the Hydrant', 'Crying Infant in an Abandoned Van', 'Injured Cyclist on the Greenway',
        'Shivering Refugees in the Church', 'Desperate Mechanic Under a Bus', 'Stranded Teacher Guarding Students', 'Frightened Twins in the Laundromat',
        'Wounded Paramedic in the Alley', 'Hungry Musicians at the Bandstand', 'Lost Dog & Elderly Owner', 'Collapsed Runner at the Gate'
      ],
      descs: [
        'Exhausted survivors beg for a share of your clean water and rations before nightfall.',
        'Helpless civilians huddle behind a toppled vending machine as shamblers close in.',
        'A bleeding stranger offers a hand-drawn map of safe caches if you spare a bandage.',
        'Two desperate travelers hold up empty canteens through a rusted chain-link fence.',
        'Voices whisper for help from behind a jammed stairwell fire door.'
      ],
      compDelta: { morale: +14, morality: +12, trauma: -6, stamina: -6 },
      ruthDelta: { scrap: +2, food: +1, morale: -6, morality: -13, trauma: +10 },
      neutDelta: { morale: +3, morality: +2, trauma: -1 }
    },
    {
      code: 'ruthless_triage',
      cat: 'MORAL DILEMMA // SCARCITY',
      titles: [
        'The Last Antibiotic Vial', 'One Seat on the Raft', 'Locked Pantry vs. Begging Crowd', 'Sniper’s Bargain at Dusk',
        'Stolen Medkit Trail', 'Ration Cache Dispute', 'The Quarantine Gatekeeper', 'Ambush at the Water Cistern',
        'Desperate Barter at Gunpoint', 'The Collapsed Triage Tent', 'Fuel Canister Standoff', 'Bridge Toll Extortion',
        'Looted Relief Convoy', 'The Hoarder’s Basement', 'Canteen Theft in the Dark', 'Unmarked Mass Grave',
        'Famine Riot Remnants', 'Abandoned Field Hospital', 'The Broken Pact', 'Last Bullet Dilemma'
      ],
      descs: [
        'Supplies are razor-thin, and another desperate survivor stands between you and critical resources.',
        'A moral crossroads forces you to choose between sharing scarce supplies or taking everything by force.',
        'Survival instincts clash with your conscience as hungry eyes watch your backpack.'
      ],
      compDelta: { morale: +11, morality: +11, trauma: -5, stamina: -5 },
      ruthDelta: { food: +2, scrap: +2, morale: -5, morality: -14, trauma: +11 },
      neutDelta: { stamina: -4, morality: +1, trauma: +1 }
    },
    {
      code: 'nightmare_trauma',
      cat: 'TRAUMA // FLASHBACK',
      titles: [
        'Echoes of Day Zero', 'Phantom Sirens in the Fog', 'The Morgue Drawer Hallway', 'Faces in the Rainwater',
        'Bloodstained Lullaby', 'Sleepless Watch at 0400', 'The Shattered Mirror', 'Shadows on the Ceiling',
        'Smoke Over the Harbor', 'Cold Sweat & Tremors', 'The Unanswered Voicemail', 'Whispering Wind in the Vents',
        'Graveyard Shift Memories', 'Ash Falling Like Snow', 'The Empty Dinner Table', 'Footsteps Behind You',
        'Broken Watch at 3:14 AM', 'The Red Cross Stencil', 'Torn Family Photograph', 'Silent Boulevard Dread'
      ],
      descs: [
        'Weeks of relentless bloodshed and loss catch up to your mind in the dead of night.',
        'A grim reminder of the world before the collapse triggers vivid, heart-pounding flashbacks.',
        'Isolation and grief weigh heavily on your chest as the wind howls through shattered windows.'
      ],
      compDelta: { morale: +12, morality: +6, trauma: -10 },
      ruthDelta: { morale: -4, morality: -6, trauma: +12 },
      neutDelta: { stamina: -4, trauma: +4 }
    },
    {
      code: 'battle_hardened',
      cat: 'TRAUMA // CRUCIBLE',
      titles: [
        'Point-Blank Horde Breach', 'Close-Quarters Stairwell Slaughter', 'Burning Barricade Stand', 'Ambush in the Meat Locker',
        'Surrounded in the Subway Car', 'Midnight Raider Execution', 'Acid Rain & Mutants', 'The Crimson Nest',
        'Crossfire on 4th Street', 'Trapped in the Elevator Shaft', 'Bayonet Charge in the Smoke', 'Last Stand at the Tollbooth',
        'Feral Pack in the Dark', 'Collapsing Roof Skirmish', 'The Butcher’s Abattoir', 'No-Man’s-Land Sprint',
        'Shattered Riot Shield', 'Sewer Tunnel Chokepoint', 'Flaming Wreckage Ambush', 'Blood on the Cobblestones'
      ],
      descs: [
        'Brutal, visceral violence leaves your hands shaking and your coat soaked in ash and blood.',
        'Surviving a harrowing brush with death tests the limits of your sanity and resolve.',
        'You are forced to make split-second lethal decisions with zero margin for error.'
      ],
      compDelta: { stamina: -8, morale: +10, morality: +8, trauma: +6 },
      ruthDelta: { scrap: +3, morale: +4, morality: -10, trauma: +13 },
      neutDelta: { stamina: -5, trauma: +7 }
    },
    {
      code: 'solidarity_hope',
      cat: 'MORALITY // SOLIDARITY',
      titles: [
        'Mural of the Fallen', 'Shared Soup Over a Barrel Fire', 'Repairing the Neighborhood Well', 'Planting Seeds in the Courtyard',
        'Teaching First Aid to Scouts', 'Leaving Chalk Maps for Travelers', 'Burying the Unnamed Dead', 'Fixing a Child’s Bicycle',
        'Restoring the Library Shelves', 'Solar Lanterns on the Bridge', 'Clean Water Cache for Strangers', 'The Survivors’ Covenant',
        'Candlelight Vigil at Dusk', 'Harmonica in the Ruins', 'Mending Torn Coats Together', 'The Safe-House Guestbook',
        'Rebuilding the Greenhouse', 'Sharing Coffee at Sunrise', 'A Promise Kept', 'Beacon on the Water Tower'
      ],
      descs: [
        'Despite the ruins, a small act of humanity offers a rare chance to rebuild trust and hope.',
        'Helping strangers leave the sector safer than you found it heals a piece of your fractured spirit.',
        'A moment of genuine kindness cuts through the bleakness of Sector 9.'
      ],
      compDelta: { morale: +16, morality: +13, trauma: -9, stamina: -5 },
      ruthDelta: { scrap: +2, morale: -8, morality: -12, trauma: +8 },
      neutDelta: { morale: +6, morality: +3, trauma: -3 }
    },
    {
      code: 'betrayal_paranoia',
      cat: 'TRAUMA // PARANOIA',
      titles: [
        'Poisoned Canteen Trap', 'False Distress Beacon', 'The Smiling Looter', 'Tripwire at the Sanctuary Door',
        'Stolen Boots in the Night', 'Rigged Supply Crate', 'Double-Cross at the Pier', 'The Empty Promise',
        'Sniper Bait in the Square', 'Tampered Medkit Box', 'Footprints Inside Your Camp', 'The Judas Signal',
        'Caged Walker Ambush', 'Fake Militia Checkpoint', 'The Sabotaged Generator', 'Whispered Threat on 104.8',
        'Blood Trail to Nowhere', 'The Locked Escape Hatch', 'Missing Ammo Clip', 'Eyes in the Ventilation Shaft'
      ],
      descs: [
        'Someone tried to exploit your mercy—leaving you hyper-alert and questioning every shadow.',
        'A treacherous ambush makes it harder to trust anyone you meet in the ruins.',
        'Deception in the wasteland sharpens your survival instincts while deepening your psychological scars.'
      ],
      compDelta: { morale: +6, morality: +9, trauma: +5 },
      ruthDelta: { scrap: +3, morale: -4, morality: -11, trauma: +12 },
      neutDelta: { stamina: -4, trauma: +6 }
    },
    {
      code: 'redemption_choice',
      cat: 'MORAL DILEMMA // REDEMPTION',
      titles: [
        'Confession of a Former Raider', 'Returning Stolen Heirlooms', 'The Forgiven Deserter', 'Atonement at Mercy Clinic',
        'Protecting the Defenseless', 'Laying Down the Crowbar', 'The Truce Flag at Noon', 'Second Chance at the Gate',
        'Saving an Enemy Scout', 'The Unpaid Debt', 'Releasing the Captives', 'Choosing Mercy Over Vengeance',
        'The Healer’s Oath', 'Restoring the Memorial', 'Walking Away from Bloodshed', 'Shelter in the Storm',
        'The Honest Trade', 'Guiding Lost Travelers', 'Keeping the Light Burning', 'Humanity Before Survival'
      ],
      descs: [
        'A defining moment allows you to prove that surviving 100 days does not mean losing your soul.',
        'You face a choice between cold self-interest and doing what is right when nobody is watching.',
        'Your actions here will shape the kind of person you become by Day 100.'
      ],
      compDelta: { morale: +15, morality: +14, trauma: -8, stamina: -5 },
      ruthDelta: { food: +2, scrap: +2, morale: -6, morality: -15, trauma: +11 },
      neutDelta: { morale: +4, morality: +2, trauma: -2 }
    }
  ];

  const GENERATED_MORALITY_EVENTS = [];
  THEMES.forEach((theme) => {
    for (let i = 0; i < 20; i++) {
      const idx = String(i + 1).padStart(2, '0');
      const title = theme.titles[i];
      const desc = theme.descs[i % theme.descs.length];
      GENERATED_MORALITY_EVENTS.push({
        id: `mt_${theme.code}_${idx}`,
        category: theme.cat,
        title,
        desc,
        choices: [
          {
            text: 'Act with compassion and protect human dignity (+Morality, -Trauma)',
            tag: 'COMPASSIONATE',
            resolve: () => ({
              status: 'SUCCESS',
              narrative: `Choosing empathy during "${title}" strengthens your humanity and eases the psychological weight of Sector 9.`,
              delta: { ...theme.compDelta }
            })
          },
          {
            text: 'Put survival above all else and take what you need (-Morality, +Trauma)',
            tag: 'RUTHLESS',
            resolve: () => ({
              status: 'PARTIAL',
              narrative: `You make a cold, ruthless calculation at "${title}"—securing tangible gains at the cost of your conscience.`,
              delta: { ...theme.ruthDelta }
            })
          },
          {
            text: 'Maintain emotional distance and keep moving',
            tag: 'DETACHED',
            resolve: () => ({
              status: 'PARTIAL',
              narrative: `You steel your nerves, keep your guard up, and move past "${title}" without lingering.`,
              delta: { ...theme.neutDelta }
            })
          }
        ]
      });
    }
  });

  const FULL_HANDCRAFTED = HANDCRAFTED_MORALITY_EVENTS.map((ev) => ({
    id: ev.id,
    category: ev.category,
    title: ev.title,
    desc: ev.desc,
    choices: [
      {
        text: ev.compassionateText,
        tag: 'COMPASSIONATE',
        req: ev.compassionateReq,
        reqText: ev.compassionateReqText,
        resolve: () => ({
          status: 'SUCCESS',
          narrative: `Your compassion during "${ev.title}" leaves a lasting mark of hope in the ruins.`,
          delta: { ...ev.compDelta }
        })
      },
      {
        text: ev.ruthlessText,
        tag: 'RUTHLESS',
        resolve: () => ({
          status: 'PARTIAL',
          narrative: `You harden your heart during "${ev.title}", prioritizing cold survival over mercy.`,
          delta: { ...ev.ruthDelta }
        })
      },
      {
        text: ev.cautiousText,
        tag: 'PRAGMATIC',
        resolve: () => ({
          status: 'PARTIAL',
          narrative: `You handle "${ev.title}" with measured restraint and move onward.`,
          delta: { ...ev.neutDelta }
        })
      }
    ]
  }));

  const ALL_150_MORALITY_TRAUMA = [...FULL_HANDCRAFTED, ...GENERATED_MORALITY_EVENTS];
  window.MORALITY_TRAUMA_EVENTS = ALL_150_MORALITY_TRAUMA;

  if (typeof registerExpansionEvents === 'function') {
    registerExpansionEvents(ALL_150_MORALITY_TRAUMA);
  } else if (typeof RANDOM_EVENTS !== 'undefined' && Array.isArray(RANDOM_EVENTS)) {
    const existing = new Set(RANDOM_EVENTS.map((e) => e.id));
    ALL_150_MORALITY_TRAUMA.forEach((e) => {
      if (!existing.has(e.id)) {
        RANDOM_EVENTS.push(e);
        existing.add(e.id);
      }
    });
  }
})();