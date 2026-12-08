/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — EXPANSION PACK & EASTER EGGS
 * ============================================================================
 */

(function () {
  function rInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ==================== ICONIC ZOMBIE GAME EASTER EGG SCENARIOS ==================== */
  const EASTER_EGG_SCENARIOS = [
    {
      id: 'ee_re_spencer_piano_crest',
      category: 'EASTER EGG // RESIDENT EVIL',
      zoneId: 'st_mercy_clinic',
      title: 'The Moonlight Sonata & Stone Crest',
      desc: 'Behind a mahogany bookcase in an old estate annex sits a dust-covered grand piano beside a stone relief missing a Moon Emblem—and a typewriter resting beside an ink ribbon.',
      choices: [
        {
          text: 'Play the Moonlight Sonata notes on the piano to slide open the secret alcove (D20 vs DC 11)',
          tag: 'PUZZLE',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function' ? performStealthDiceCheck(s, 11) : { success: true, roll: 15, bonus: 0, total: 15, dc: 11 };
            if (check.success) {
              if (typeof triggerRosterSpeechBubble === 'function') {
                triggerRosterSpeechBubble('ZOMBIE_EASTER_EGG', s, 'Wait a second... you were almost a Jill sandwich back there!');
              }
              if (typeof awardOrPromptGear === 'function') {
                awardOrPromptGear(s, 'ee_wpn_samurai_edge', 'Recovered S.T.A.R.S. Easter Egg sidearm from the secret alcove:');
              }
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'The stone wall grinds open! Inside rests a green-and-red herb pouch, magnum cartridges, and the S.T.A.R.S. "Samurai Edge" custom sidearm!',
                delta: { meds: +2, ammo: +6, morale: +14 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'A wrong chord triggers a descending ceiling grate—you dive clear just before becoming a "Jill sandwich"!',
              delta: { stamina: -10, morale: +6 }
            };
          }
        },
        {
          text: '[Use 1 Scrap] Wedge a steel bar under the descending ceiling trap & grab the Green Herb',
          tag: 'SALVAGE',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'You brace the ceiling mechanism with heavy steel and harvest potent medicinal herbs.',
            delta: { scrap: -1, meds: +2, infection: -10, morale: +10 }
          })
        }
      ]
    },
    {
      id: 'ee_re_merchant_trenchcoat',
      category: 'EASTER EGG // RESIDENT EVIL 4',
      zoneId: 'neon_arcade',
      title: '"Whaddya Buyin’?" — Blue Torch Peddler',
      desc: 'Beneath a flickering blue flame in a rain-slicked Neon-Alley alcove, a raspy-voiced stranger parts a heavy trench coat lined with gleaming brass shells and first-aid sprays: "Got some rare things on sale, stranger!"',
      choices: [
        {
          text: 'Trade 2 Scrap for First-Aid Spray & Heavy Shells ("Heh heh heh... thank you!")',
          tag: 'BARTER',
          req: (s) => s.inv.scrap >= 2,
          reqText: 'Requires 2 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: '"Come back anytime!" The mysterious peddler pockets your scrap and hands over military shells and a sterile trauma spray.',
            delta: { scrap: -2, ammo: +8, meds: +1, morale: +12 }
          })
        },
        {
          text: 'Tip your hat and move quietly past the blue torch',
          tag: 'CAUTIOUS',
          resolve: () => ({
            status: 'PARTIAL',
            narrative: 'You leave the enigmatic arms dealer to the shadows of Neon-Alley.',
            delta: { morale: +3 }
          })
        }
      ]
    },
    {
      id: 'ee_hotd_curien_magician',
      category: 'EASTER EGG // HOUSE OF THE DEAD',
      zoneId: 'st_mercy_clinic',
      title: 'Curien’s Bio-Mansion: "Suffer Like G Did!"',
      desc: 'In a shattered conservatory atrium, an AMS agent’s bloodstained field manual lies beside a cryo-pod labeled "TYPE-00: MAGICIAN" and a high-capacity 9mm service case.',
      choices: [
        {
          text: 'Aim for the glowing weak-point core on the Type-00 prototype (TACTICAL COMBAT)',
          tag: 'COMBAT',
          resolve: (s) => {
            const foe = {
              id: 'ee_hotd_magician_proto',
              name: 'Type-00 Bio-Pyro Prototype',
              category: 'SPECIAL INFECTED',
              hp: 64,
              maxHp: 64,
              dmg: 15,
              infRisk: 8,
              speedDC: 13,
              loot: { ammo: 8, scrap: 3, meds: 1, morale: 16, threat: -6 }
            };
            if (typeof startTacticalCombat === 'function') {
              startTacticalCombat(s, foe, 'Red embers swirl around the Type-00 bio-mutant—strike its exposed chest core!');
              return null;
            }
            return { status: 'SUCCESS', narrative: 'You shatter the prototype core.', delta: { ammo: +8, scrap: +3 } };
          }
        },
        {
          text: 'Grab the AMS Agent’s spare ammunition case and slip out the conservatory doors (D20 vs DC 11)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function' ? performStealthDiceCheck(s, 11) : { success: true, roll: 14, bonus: 0, total: 14, dc: 11 };
            return {
              status: check.success ? 'SUCCESS' : 'PARTIAL',
              diceCheck: check,
              narrative: check.success
                ? 'You secure the AMS reload belt before the cryo-pod sparks to life.'
                : 'Alarms blare across the atrium as you sprint out with half a box of rounds!',
              delta: check.success ? { ammo: +7, morale: +10 } : { ammo: +3, stamina: -8 }
            };
          }
        }
      ]
    },
    {
      id: 'ee_tlou_clicker_brick_bottle',
      category: 'EASTER EGG // THE LAST OF US',
      zoneId: 'subway_concourse',
      title: 'Spore Tunnel: A Brick, a Bottle & Clicking in the Dark',
      desc: 'Fungal cordyceps growths blanket the Silver-Line Subway concourse. Ahead in the spore haze, two blind, clicking infected twitch at every sound—while a red clay brick and glass bottle rest at your feet.',
      choices: [
        {
          text: 'Hurl the glass bottle across the platform to lure them away & loot the Firefly cache (D20 vs DC 11)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function' ? performStealthDiceCheck(s, 11) : { success: true, roll: 15, bonus: 0, total: 15, dc: 11 };
            if (check.success) {
              if (typeof triggerRosterSpeechBubble === 'function') {
                triggerRosterSpeechBubble('ZOMBIE_EASTER_EGG', s, 'Endure and survive... keep a brick and a bottle handy.');
              }
              if (typeof awardOrPromptGear === 'function') {
                awardOrPromptGear(s, 'ee_wpn_brick_bottle', 'Recovered Firefly Brick & Glass Bottle Rig:');
              }
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'The bottle shatters against a vending machine—both Clickers lunge toward the noise while you quietly strip a Firefly supply locker!',
                delta: { meds: +1, scrap: +3, food: +1, morale: +12 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'Your boot crunches broken tile! You smash the brick across a Clicker’s skull and sprint out of the spores.',
              delta: { health: -10, infection: +8, scrap: +1 }
            };
          }
        },
        {
          text: '[Use 1 Scrap] Craft a shiv & quietly eliminate the Clicker blocking the supply room',
          tag: 'SALVAGE',
          req: (s) => s.inv.scrap >= 1,
          reqText: 'Requires 1 Scrap',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'Your reinforced shiv snaps cleanly on impact, dropping the Clicker silently and opening the supply closet.',
            delta: { scrap: -1, food: +2, meds: +1, morale: +10 }
          })
        }
      ]
    },
    {
      id: 'ee_l4d_saferoom_witch',
      category: 'EASTER EGG // LEFT 4 DEAD',
      zoneId: 'overpass_9',
      title: 'Red Safe-Room Door & Weeping in the Fog',
      desc: 'A heavy crimson steel safe-room door covered in desperate sharpie warnings ("NO ZOMBIE IS SAFE FROM ROB") stands beside a red gas can—while eerie, hollow weeping echoes from a crouched figure nearby. "Switch off your flashlight..."',
      choices: [
        {
          text: 'Kill your flashlight, tiptoe past the weeping figure & bolt the Safe-Room door (D20 vs DC 12)',
          tag: 'STEALTH LOOT',
          resolve: (s) => {
            const check = typeof performStealthDiceCheck === 'function' ? performStealthDiceCheck(s, 12) : { success: true, roll: 15, bonus: 0, total: 15, dc: 12 };
            if (check.success) {
              if (typeof triggerRosterSpeechBubble === 'function') {
                triggerRosterSpeechBubble('ZOMBIE_EASTER_EGG', s, 'Grabbing pills! Never leave a first-aid cabinet unchecked.');
              }
              if (typeof awardOrPromptGear === 'function') {
                awardOrPromptGear(s, 'ee_arm_ceda_hazmat', 'Recovered CEDA Quarantine Bio-Hazard Suit inside the safe-room:');
              }
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: 'You slip into the red safe-room without startling her—finding a wall med-cabinet, pain pills, a CEDA Bio-Hazard Suit, and stacked ammo!',
                delta: { meds: +2, ammo: +6, health: +8, morale: +15 }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: 'You startled the Witch! Screaming claws tear at your jacket as you slam the heavy red steel door shut behind you!',
              delta: { health: -16, stamina: -10, meds: +1 }
            };
          }
        },
        {
          text: '[Use 1 Ammo] Shoot the red gas can beside the street swarm to blast a clear path into the safe-room',
          tag: 'RANGED BREACH',
          req: (s) => typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(s) : s.inv.ammo >= 1,
          reqText: 'Requires 1 Ammo',
          resolve: () => ({
            status: 'SUCCESS',
            narrative: 'BOOM! The crimson fuel can incinerates the street swarm, letting you barricade inside the safe-room and stock up on pills and shells.',
            delta: { ammo: +5, meds: +1, morale: +12, threat: +8 }
          })
        }
      ]
    }
  ];

  const SEED_SCENARIOS = [
    {
      id: 'exp_01_penthouse_greenhouse',
      category: 'SCAVENGE // HIGH-RISE',
      title: 'The 42nd-Floor Hydroponic Penthouse',
      desc: 'Solar panels still hum on a shattered luxury tower roof, feeding a glass atrium bursting with heirloom tomatoes and medicinal herbs.',
      riskType: 'stealth',
      winText: 'You harvest fresh produce and dried medicinal leaves without disturbing the infected locked inside the master suite.',
      failText: 'A glass planter shatters, drawing two sprinters out of the stairwell before you scramble down the fire escape.',
      winDelta: { food: +3, meds: +1, health: +6, morale: +10, stamina: -10 },
      failDelta: { food: +1, health: -14, stamina: -12 }
    },
    {
      id: 'exp_02_subway_derailment',
      category: 'SUBTERRANEAN',
      title: 'Derailed Silver-Line Express',
      desc: 'A commuter train lies jackknifed across Tunnel 4. Emergency strobes flash over abandoned luggage and a locked transit police locker.',
      riskType: 'scrap',
      winText: 'Prying open the transit locker yields emergency rations and heavy copper wiring.',
      failText: 'The rusted locker door snaps loudly, echoing down the tunnel and drawing crawlers from the dark.',
      winDelta: { food: +2, scrap: +3, stamina: -10 },
      failDelta: { health: -15, infection: +10, stamina: -14 }
    },
    {
      id: 'exp_03_clocktower_sniper',
      category: 'ENCOUNTER // HOSTILE',
      title: 'Laser Dot from St. Jude’s Bell Tower',
      desc: 'A crimson laser sweeps across the cobblestones inches from your boots. A hoarse voice crackles over a loudspeaker: "Drop half your scrap or lose a kneecap!"',
      riskType: 'combat',
      winText: 'You spot the glare of their scope behind a stone gargoyle and return suppressing fire, forcing the sniper to abandon their nest.',
      failText: 'Ricocheting concrete peppers your shoulder as you sprint behind an overturned delivery van.',
      winDelta: { scrap: +3, morale: +14 },
      failDelta: { health: -18, scrap: -2, morale: -10 }
    },
    {
      id: 'exp_04_flooded_aquarium',
      category: 'SCAVENGE // HAZARD',
      title: 'Shattered Oceanarium Dome',
      desc: 'Ankle-deep seawater floods the main rotunda beneath a cracked acrylic shark tunnel. Floating emergency dry-bags bob near the gift shop.',
      riskType: 'stealth',
      winText: 'Wading carefully around submerged debris, you snag waterproof ration tins and salvageable brass.',
      failText: 'Your boot slips on wet tile; foul brackish water soaks a fresh scrape on your calf.',
      winDelta: { food: +3, scrap: +2, stamina: -8 },
      failDelta: { infection: +14, morale: -6, stamina: -10 }
    },
    {
      id: 'exp_05_veterinary_clinic',
      category: 'SCAVENGE // MEDICAL',
      title: 'Oakridge Animal Hospital',
      desc: 'Human pharmacies were picked clean weeks ago, but this suburban vet clinic still has canned provisions and stainless surgical scrap.',
      riskType: 'stealth',
      winText: 'You unlock the supply cabinet and pack high-protein cans and salvageable steel.',
      failText: 'A feral mastiff bursts from a kennel, forcing you to fend it off before grabbing a single ration.',
      winDelta: { food: +2, scrap: +2, morale: +8, stamina: -6 },
      failDelta: { food: +1, health: -12, stamina: -10 }
    },
    {
      id: 'exp_06_broadcast_van',
      category: 'MYSTERY // SIGNAL',
      title: 'Channel 7 Live-Truck',
      desc: 'A news van sits wedged into a newspaper kiosk with its satellite dish still tracking a geostationary relay.',
      riskType: 'scrap',
      winText: 'Downloading cached emergency broadcasts reveals safe-zone drops and yields heavy-duty lithium batteries.',
      failText: 'Short-circuiting the mast sparks an electrical fire that blackens your gloves and ruins half the components.',
      winDelta: { scrap: +4, morale: +12, defense: +6 },
      failDelta: { health: -8, morale: -6, stamina: -8 }
    },
    {
      id: 'exp_07_armored_bank_car',
      category: 'HIGH VALUE EVENT',
      title: 'Overturned Brinks Transport',
      desc: 'Bullet-pocked steel doors hang half-open on a bridge ramp. Inside lie welded lockboxes and ballistic steel plating.',
      riskType: 'combat',
      winText: 'After dropping the undead guards still buckled in their seats, you salvage scrap and kevlar plates.',
      failText: 'Reinforced glass jams as walkers swarm the bridge; you escape with a few scraps and bruised ribs.',
      winDelta: { scrap: +4, defense: +8, stamina: -12 },
      failDelta: { scrap: +1, health: -16, stamina: -15 }
    },
    {
      id: 'exp_08_botanical_conservatory',
      category: 'RESPITE',
      title: 'The Glass Conservatory at Dusk',
      desc: 'Humid air smells of damp earth and jasmine inside an intact Victorian greenhouse. Thick iron doors bar the courtyard.',
      riskType: 'rest',
      winText: 'You collect condensation water, eat wild figs, and sleep soundly beneath towering ferns.',
      failText: 'A sudden hailstorm cracks a skylight overhead, cutting your rest short.',
      winDelta: { health: +10, stamina: +16, morale: +15, infection: -6 },
      failDelta: { stamina: +6, morale: -4 }
    },
    {
      id: 'exp_09_fire_station_9',
      category: 'SCAVENGE // GEAR',
      title: 'Engine Company 9 Bay',
      desc: 'The rollup garage door is jammed halfway up. Inside gleam turnout coats, Halligan bars, and emergency MRE pallets.',
      riskType: 'scrap',
      winText: 'Using a hydraulic jack, you lift the door and haul out heavy fire-retardant gear and rations.',
      failText: 'The jack slips, slamming the steel door onto your forearm before you yank yourself free.',
      winDelta: { scrap: +3, food: +2, defense: +10, stamina: -10 },
      failDelta: { health: -15, stamina: -10 }
    },
    {
      id: 'exp_10_bridge_tollbooth',
      category: 'MORAL CHOICE',
      title: 'The Tollbooth Family',
      desc: 'A father and his eight-year-old son huddle inside a bullet-scarred tollbooth, out of water and surrounded by three sluggish lurkers.',
      riskType: 'combat',
      winText: 'You dispatch the walkers and share a ration pack. Tearfully grateful, the father hands you salvaged hardware.',
      failText: 'You draw the walkers away so they can flee, taking a nasty scratch across your shoulder in the process.',
      winDelta: { scrap: +2, morale: +18, food: -1 },
      failDelta: { health: -14, infection: +10, morale: +10 }
    },
    {
      id: 'exp_11_fema_triage_tent',
      category: 'QUARANTINE ZONE',
      title: 'Collapsed FEMA Triage Dome',
      desc: 'Yellow biohazard tarps flap violently in the wind over rows of overturned gurneys and sealed supply cases.',
      riskType: 'stealth',
      winText: 'Holding your breath through a filtered cloth, you scrub off spores and salvage clean rations.',
      failText: 'A torn hazmat suit snags your boot, exposing you to lingering spore dust.',
      winDelta: { food: +2, infection: -12, morale: +8, stamina: -8 },
      failDelta: { infection: +18, health: -8 }
    },
    {
      id: 'exp_12_howitzer_battery',
      category: 'MILITARY WRECK',
      title: 'Overrun Artillery Emplacement',
      desc: 'Sandbagged berms encircle a silent 105mm howitzer. Brass casings crunch underfoot beside locked wooden crates.',
      riskType: 'scrap',
      winText: 'You pry open a waterproof crate filled with rations and gun-cleaning tools.',
      failText: 'An unexploded trip-flare ignites, blinding you momentarily and drawing nearby walkers.',
      winDelta: { food: +2, scrap: +3, morale: +8 },
      failDelta: { health: -14, morale: -8, stamina: -10 }
    },
    {
      id: 'exp_13_mobile_command_bus',
      category: 'MILITARY WRECK',
      title: 'National Guard C4I Command Bus',
      desc: 'Antenna masts tower above a reinforced coach bus parked outside City Hall. Radio static pulses from the cab.',
      riskType: 'scrap',
      winText: 'You harvest encrypted transceiver boards, topographic sector maps, and field rations.',
      failText: 'The rear hatch triggers a pneumatic lock; forcing it open strains your back and alerts patrol walkers.',
      winDelta: { scrap: +4, food: +2, defense: +8, morale: +10 },
      failDelta: { stamina: -16, health: -8 }
    },
    {
      id: 'exp_14_decon_shower_trailer',
      category: 'QUARANTINE ZONE',
      title: 'Chemical Decontamination Trailer',
      desc: 'Pressurized tanks of antiseptic wash still hold a partial charge beside a fenced quarantine checkpoint.',
      riskType: 'rest',
      winText: 'Scrubbing off weeks of grime and dried ichor drastically lowers your infection risk and lifts your spirits.',
      failText: 'The pump sputters out halfway through, leaving you shivering in damp clothes.',
      winDelta: { infection: -20, health: +8, morale: +14 },
      failDelta: { infection: -6, stamina: -8 }
    },
    {
      id: 'exp_15_drone_crash_rooftop',
      category: 'HIGH VALUE EVENT',
      title: 'Downed MQ-9 Recon Drone',
      desc: 'A carbon-fiber military UAV lies tangled in rooftop HVAC ducts, its optical turret still whirring softly.',
      riskType: 'scrap',
      winText: 'You unbolt titanium actuators, high-capacity cells, and a thermal lens that upgrades your camp watch.',
      failText: 'A fuel cell leaks corrosive hydrazine onto your hands as you cut the wiring harness.',
      winDelta: { scrap: +5, defense: +12, morale: +10 },
      failDelta: { health: -12, scrap: +2 }
    },
    {
      id: 'exp_16_checkpoint_wall_breach',
      category: 'CAMP THREAT',
      title: 'Concrete Barrier Collapse',
      desc: 'Heavy rain undermines a nearby quarantine wall, spilling rubble and a dozen disoriented walkers into your street.',
      riskType: 'combat',
      winText: 'You funnel the shamblers through a narrow alley choke-point and put them down methodically.',
      failText: 'Loose rebar trips you during the skirmish, letting a walker tear through your sleeve.',
      winDelta: { scrap: +2, morale: +10, stamina: -10 },
      failDelta: { health: -18, infection: +14, defense: -8 }
    },
    {
      id: 'exp_17_field_kitchen_truck',
      category: 'SCAVENGE',
      title: 'Abandoned Army Mess Trailer',
      desc: 'Jackknifed beside a highway off-ramp, this olive-drab kitchen rig still smells faintly of dehydrated beef stew.',
      riskType: 'stealth',
      winText: 'You load your pack with sealed ration pouches, instant coffee packets, and propane canisters.',
      failText: 'A rusted propane valve hisses loudly, forcing you to bolt with only two ration packs.',
      winDelta: { food: +4, morale: +12, stamina: +6 },
      failDelta: { food: +2, stamina: -10 }
    },
    {
      id: 'exp_18_biolab_cold_storage',
      category: 'QUARANTINE ZONE',
      title: 'Cryo-Vault Sub-Basement',
      desc: 'Emergency diesel generators keep a basement pathology lab at freezing temperatures. Frost coats glass specimen doors.',
      riskType: 'stealth',
      winText: 'Inside a staff break locker you find insulated thermal layers and salvageable steel.',
      failText: 'Sub-zero air numbs your fingers; you drop a crate and flee before the cryo-alarm draws every crawler upstairs.',
      winDelta: { scrap: +3, defense: +6, morale: +8 },
      failDelta: { health: -10, stamina: -14 }
    },
    {
      id: 'exp_19_armory_cage',
      category: 'HIGH VALUE EVENT',
      title: 'Precinct 14 Evidence Cage',
      desc: 'Behind a collapsed brick wall in the police basement stands a heavy steel-mesh locker.',
      riskType: 'scrap',
      winText: 'Leveraging a steel pipe, you snap the padlock hasp and claim armor plates and tactical scrap.',
      failText: 'The mesh holds stubbornly; you bend your pry-bar and salvage only loose scrap.',
      winDelta: { scrap: +4, defense: +8, morale: +14 },
      failDelta: { scrap: +1, stamina: -14 }
    },
    {
      id: 'exp_20_helipad_fuel_bladders',
      category: 'SCAVENGE',
      title: 'Rooftop Aviation Depot',
      desc: 'Rubberized JP-8 fuel bladders and aluminum tool chests sit beside a windsock torn to ribbons.',
      riskType: 'scrap',
      winText: 'You siphon fuel for lanterns and collect aircraft-grade aluminum sheets for camp reinforcement.',
      failText: 'Static sparks ignite vapor fumes; you dive behind a concrete parapet singed but alive.',
      winDelta: { scrap: +4, defense: +10, morale: +8 },
      failDelta: { health: -14, morale: -6 }
    },
    {
      id: 'exp_21_blind_watchmaker',
      category: 'ENCOUNTER',
      title: 'The Blind Watchmaker of 5th Ave',
      desc: 'An elderly horologist sits behind reinforced jeweler’s glass, offering to tune weapons and armor in exchange for food.',
      riskType: 'rest',
      winText: 'For 1 Ration, he finely calibrates your gear mechanisms and shares a cup of warm chamomile tea.',
      failText: 'His generator sputters out mid-repair, though he still thanks you for the company.',
      winDelta: { food: -1, defense: +10, morale: +14, stamina: +8 },
      failDelta: { morale: +6 }
    },
    {
      id: 'exp_22_raider_toll_bridge',
      category: 'ENCOUNTER // HOSTILE',
      title: 'The Scrapyard Chain-Gang',
      desc: 'Four leather-clad raiders stretch spiked chains across an industrial canal bridge, demanding your boots and backpack.',
      riskType: 'combat',
      winText: 'You ambush their flank from behind rusted shipping containers, routing the gang and claiming their stash.',
      failText: 'Outnumbered, you fight your way back across the catwalk with grazing wounds.',
      winDelta: { ammo: +2, scrap: +4, food: +2, morale: +15 },
      failDelta: { health: -20, stamina: -15, morale: -10 }
    },
    {
      id: 'exp_23_orphaned_twins_attic',
      category: 'MORAL CHOICE',
      title: 'Chalk Marks on the Attic Hatch',
      desc: 'Tiny handprints in white chalk lead up to a boarded attic where two shivering kids guard a single half-empty jar of peanut butter.',
      riskType: 'rest',
      winText: 'You leave a ration and reinforce their barricade. Their older sister returns from scouting and rewards you with salvaged scrap.',
      failText: 'Startled by your footsteps, they bolt onto the roof; you leave food on the landing and slip away.',
      winDelta: { food: -1, scrap: +3, morale: +20 },
      failDelta: { food: -1, morale: +8 }
    },
    {
      id: 'exp_24_bitten_courier',
      category: 'MORAL CHOICE',
      title: 'The Feverish Despatch Rider',
      desc: 'A motorcycle courier leans against a wrecked Triumph, clutching a blackened forearm. "I’m turning... take my saddlebags to the North Wall, just end it quick."',
      riskType: 'stealth',
      winText: 'You grant him mercy, bury him beneath rubble, and recover rations and fuel-grade scrap from his bike.',
      failText: 'He spasms violently before you can act, forcing a messy close-quarters struggle.',
      winDelta: { food: +2, scrap: +3, morale: +6 },
      failDelta: { health: -12, infection: +10, morale: -8 }
    },
    {
      id: 'exp_25_cannibal_farmhouse',
      category: 'MORAL CHOICE',
      title: 'Too-Clean Suburban Colonial',
      desc: 'Freshly painted shutters and smoke curling from a chimney look idyllic—until you spot bolted cellar doors and mismatched shoes piled behind the shed.',
      riskType: 'combat',
      winText: 'You free two captive travelers from the cellar and raid the pantry before the hosts return.',
      failText: 'A floorboards alarm bell rings! You sprint through the backyard hedge under buckshot fire.',
      winDelta: { food: +4, scrap: +2, morale: +18 },
      failDelta: { health: -18, stamina: -16, morale: -10 }
    },
    {
      id: 'exp_26_priest_confessional',
      category: 'RESPITE',
      title: 'Candlelight in St. Dominic’s',
      desc: 'Stained glass casts ruby and cobalt patterns across empty oak pews. An elderly pastor tends bees on the rectory roof.',
      riskType: 'rest',
      winText: 'A jar of raw honey soothes your throat and boosts your energy, while quiet conversation restores your sanity.',
      failText: 'Distant sirens echo through the bell tower, keeping you on edge through the night.',
      winDelta: { food: +2, health: +8, morale: +18, stamina: +12 },
      failDelta: { morale: +8, stamina: +6 }
    },
    {
      id: 'exp_27_deserter_squad',
      category: 'ENCOUNTER',
      title: 'Three AWOL Marines at a Campfire',
      desc: 'Exhausted soldiers in torn MARPAT fatigues sit around a smokeless hexamine stove, debating whether to head for the coast.',
      riskType: 'rest',
      winText: 'Trading stories and a spare ration earns their respect; they toss you salvaged armor plating and scrap.',
      failText: 'Paranoid after weeks in the dark, they wave you off at rifle-point without firing.',
      winDelta: { food: -1, scrap: +3, defense: +6, morale: +12 },
      failDelta: { morale: -4 }
    },
    {
      id: 'exp_28_trapped_scavenger_well',
      category: 'MORAL CHOICE',
      title: 'Echoes from the Dry Cistern',
      desc: 'A rope snapped inside a park maintenance shaft, leaving a scavenger stranded twenty feet down with a sprained ankle.',
      riskType: 'scrap',
      winText: 'Rigging a sturdy hoist from salvage cable, you haul her up. Grateful, she splits her rations and scrap evenly.',
      failText: 'Hauling her out strains your muscles and tears your gloves, though she thanks you profusely.',
      winDelta: { scrap: +3, food: +2, morale: +16 },
      failDelta: { stamina: -16, morale: +10 }
    },
    {
      id: 'exp_29_night_market_ferry',
      category: 'ENCOUNTER',
      title: 'The River Barge Bazaar',
      desc: 'Anchored mid-river out of reach of walkers, a flat-bottomed barge glows with shielded lanterns and barter tables.',
      riskType: 'rest',
      winText: 'You swap excess scrap for vacuum-sealed rations and hear rumors of extraction patrols.',
      failText: 'Rowing back against the current leaves your arms aching in the cold fog.',
      winDelta: { scrap: -1, food: +2, morale: +14 },
      failDelta: { stamina: -10, morale: +4 }
    },
    {
      id: 'exp_30_hound_pack_ambush',
      category: 'CAMP THREAT',
      title: 'Feral Pack in the Alley',
      desc: 'Emaciated, wild-eyed stray dogs corner you between a brick wall and a rusted dumpster.',
      riskType: 'combat',
      winText: 'Standing your ground with loud strikes and decisive blows scatters the alpha and clears the alley.',
      failText: 'Snapping jaws tear at your calves before you clamber onto the dumpster roof.',
      winDelta: { stamina: -8, morale: +8 },
      failDelta: { health: -16, infection: +12, stamina: -10 }
    },
    {
      id: 'exp_31_flash_flood_cellar',
      category: 'SURVIVAL HARDSHIP',
      title: 'Burst Water Main at Midnight',
      desc: 'A ruptured street main sends freezing muddy water pouring down your basement steps, threatening your dry stores.',
      riskType: 'scrap',
      winText: 'You stack sandbags and haul crates to the second floor just in time, salvaging copper pipe fittings.',
      failText: 'Half your lower shelving gets soaked before you plug the breach.',
      winDelta: { scrap: +2, defense: +6, stamina: -14 },
      failDelta: { food: -1, stamina: -16, morale: -8 }
    },
    {
      id: 'exp_32_lightning_fire_block',
      category: 'SURVIVAL HARDSHIP',
      title: 'Dry Lightning on Oak Street',
      desc: 'A midnight thunderbolt splits an old transformer, igniting a row of wooden tenements upwind of your hideout.',
      riskType: 'scrap',
      winText: 'You douse your roof tarps and clear burning embers, rescuing intact hardware from a scorched workshop.',
      failText: 'Thick smoke burns your eyes and lungs as you beat back sparks through the night.',
      winDelta: { scrap: +3, defense: +5, stamina: -12 },
      failDelta: { health: -12, stamina: -14, morale: -8 }
    },
    {
      id: 'exp_33_dense_harbor_fog',
      category: 'STEALTH // WEATHER',
      title: 'Zero-Visibility Pea-Soup Fog',
      desc: 'A thick marine inversion blankets Sector 9. You can barely see six feet ahead, muffling footsteps and hiding silhouettes.',
      riskType: 'stealth',
      winText: 'Using the fog as natural cover, you slip right past a sluggish horde and loot an unguarded supply van.',
      failText: 'You walk straight into a shambler in the mist, barely wrestling free before its teeth lock on.',
      winDelta: { scrap: +2, food: +2, morale: +8 },
      failDelta: { health: -14, infection: +12, stamina: -10 }
    },
    {
      id: 'exp_34_sinkhole_avenue',
      category: 'SCAVENGE // HAZARD',
      title: 'Collapsed Asphalt Sinkhole',
      desc: 'Half of 12th Avenue has caved into an old brick sewer vault, exposing an armored utility truck tilted precariously on the lip.',
      riskType: 'stealth',
      winText: 'Balancing across steel beams, you extract heavy toolboxes and emergency rations before the truck slides.',
      failText: 'Asphalt crumbles beneath your heel; you catch a pipe at the last second, scraping your palms raw.',
      winDelta: { scrap: +4, food: +2, stamina: -10 },
      failDelta: { health: -12, stamina: -14 }
    },
    {
      id: 'exp_35_pollen_spore_bloom',
      category: 'QUARANTINE ZONE',
      title: 'Crimson Mold Outbreak',
      desc: 'Strange, rust-colored fungal tendrils coat the damp walls of an underground parking structure, puffing clouds of spores when disturbed.',
      riskType: 'stealth',
      winText: 'Wrapping a damp cloth over your nose, you navigate the upper deck and recover pristine car batteries and tools.',
      failText: 'Inhaling a burst of spores triggers violent coughing fits and feverish chills.',
      winDelta: { scrap: +3, defense: +6, stamina: -8 },
      failDelta: { health: -10, infection: +16, stamina: -12 }
    },
    {
      id: 'exp_36_heatwave_mirage',
      category: 'SURVIVAL HARDSHIP',
      title: '104°F Asphalt Bake',
      desc: 'Stagnant, blistering heat turns concrete buildings into ovens and accelerates the stench of decay across the city.',
      riskType: 'rest',
      winText: 'You ration electrolyte tablets, stay in cool basement shade, and conserve energy until sundown.',
      failText: 'Heat exhaustion leaves you dizzy and dehydrated during an afternoon supply check.',
      winDelta: { stamina: +10, morale: +6 },
      failDelta: { stamina: -18, health: -8 }
    },
    {
      id: 'exp_37_blizzard_squall',
      category: 'SURVIVAL HARDSHIP',
      title: 'Freak Early-Season Hail & Sleet',
      desc: 'Golf-ball hailstones hammer tin roofs like gunfire, masking the sound of approaching infected.',
      riskType: 'combat',
      winText: 'Using the deafening storm to mask your movements, you clear walkers huddled under your awning.',
      failText: 'Freezing sleet soaks through your coat while you patch a shattered skylight.',
      winDelta: { morale: +10, scrap: +2 },
      failDelta: { health: -12, stamina: -14, morale: -8 }
    },
    {
      id: 'exp_38_hallucination_radio',
      category: 'PSYCHOLOGICAL',
      title: 'Voices in the Static',
      desc: 'Sleep deprivation makes the hum of fluorescent tubes sound like whispered names from before the outbreak.',
      riskType: 'rest',
      winText: 'You brew strong tea, write down your memories in your journal, and anchor your mind.',
      failText: 'You waste hours pacing the perimeter with a drawn weapon, exhausting yourself.',
      winDelta: { morale: +18, stamina: +10 },
      failDelta: { morale: -14, stamina: -12 }
    },
    {
      id: 'exp_39_swarm_of_hornets',
      category: 'SCAVENGE // HAZARD',
      title: 'Overgrown Orchard Shed',
      desc: 'Behind a collapsed fence, apple trees sag with ripe fruit—guarded by a massive paper-wasp nest under the shed eaves.',
      riskType: 'stealth',
      winText: 'Using a smoky rag, you calm the hive and fill your pack with crisp apples and garden tools.',
      failText: 'Angry stings force you into a sprint, dropping half the fruit you picked.',
      winDelta: { food: +3, scrap: +1, morale: +10 },
      failDelta: { health: -10, food: +1, stamina: -8 }
    },
    {
      id: 'exp_40_gas_leak_basement',
      category: 'SURVIVAL HARDSHIP',
      title: 'Hissing Mercaptan Odor',
      desc: 'The rotten-egg smell of natural gas seeps up from a cracked municipal line beneath your block.',
      riskType: 'scrap',
      winText: 'Equipped with a non-sparking brass wrench, you shut off the street main and salvage heavy valves.',
      failText: 'Dizziness overwhelms you in the crawlspace before you finally crank the rusted valve shut.',
      winDelta: { scrap: +3, defense: +8, morale: +8 },
      failDelta: { health: -12, stamina: -14 }
    },
    {
      id: 'exp_41_harbor_container_yard',
      category: 'SCAVENGE // INDUSTRIAL',
      title: 'Pier 6 Manifest Containers',
      desc: 'Rows of rust-streaked cargo containers tower like canyons beside the black river. One box bears Red Cross relief markings.',
      riskType: 'scrap',
      winText: 'You cut the bolt seal and uncover pallets of powdered milk, tools, and tarpaulins.',
      failText: 'Inside the container lurked three trapped dockworkers—you barely slam the doors shut in time.',
      winDelta: { food: +3, scrap: +3, morale: +12 },
      failDelta: { health: -14, stamina: -14 }
    },
    {
      id: 'exp_42_coast_guard_cutter',
      category: 'HIGH VALUE EVENT',
      title: 'Grounded Cutter *USCGC Sentinel*',
      desc: 'A white-and-orange Coast Guard patrol boat rests tilted on a mudflat, its deck hatch ajar.',
      riskType: 'combat',
      winText: 'Clearing the galley yields marine rations, steel tools, and waterproof dry-bags.',
      failText: 'Slanted, slick steel decks throw off your footing during a skirmish in the companionway.',
      winDelta: { food: +3, scrap: +3, defense: +6, morale: +14 },
      failDelta: { health: -16, stamina: -12 }
    },
    {
      id: 'exp_43_brewery_copper_vats',
      category: 'SCAVENGE // INDUSTRIAL',
      title: 'Ironworks Craft Brewery',
      desc: 'Gleaming stainless-steel fermentation tanks hold thousands of gallons of clean filtered water and high-proof sanitizer.',
      riskType: 'stealth',
      winText: 'You fill canteens, sterilize wounds, and grab bags of roasted barley.',
      failText: 'A catwalk grate gives way; you bruise your ribs catching a copper pipe.',
      winDelta: { food: +2, water: +2, scrap: +2, infection: -10, morale: +10 },
      failDelta: { health: -12, stamina: -10 }
    },
    {
      id: 'exp_44_locomotive_caboose',
      category: 'SCAVENGE',
      title: 'Railyard Switch-Engine #408',
      desc: 'Idling batteries still power the cab gauges of a freight locomotive stopped on Track 3.',
      riskType: 'scrap',
      winText: 'You strip heavy battery banks and the conductor’s emergency ration box.',
      failText: 'Crawlers emerge from beneath the flatcars, forcing you to vault a coupler in haste.',
      winDelta: { scrap: +4, food: +2, morale: +8 },
      failDelta: { stamina: -14, morale: -6 }
    },
    {
      id: 'exp_45_auto_body_garage',
      category: 'SCAVENGE // GEAR',
      title: 'Vinnie’s Performance & Fabrication',
      desc: 'Hydraulic lifts hold half-stripped muscle cars above benches cluttered with arc welders, sheet steel, and pneumatic tools.',
      riskType: 'scrap',
      winText: 'You fabricate reinforced door plates and pocket high-tensile bolts and scrap.',
      failText: 'A car hood slams shut like a gunshot, bringing shamblers down the driveway.',
      winDelta: { scrap: +5, defense: +12, morale: +10 },
      failDelta: { scrap: +2, stamina: -12 }
    },
    {
      id: 'exp_46_water_treatment_plant',
      category: 'QUARANTINE ZONE',
      title: 'Municipal Filtration Basin',
      desc: 'Catwalks span murky settling pools where chlorine drums sit stacked beside a maintenance shack.',
      riskType: 'stealth',
      winText: 'You recover water-purification tablets, chemical masks, and clean bottled reserves.',
      failText: 'Fumes from a leaking chlorine cylinder sting your eyes before you retreat upwind.',
      winDelta: { food: +2, water: +2, scrap: +2, infection: -10, morale: +8 },
      failDelta: { health: -10, stamina: -12 }
    },
    {
      id: 'exp_47_lumber_yard_fort',
      category: 'SCAVENGE // INDUSTRIAL',
      title: 'Timberline Building Supply',
      desc: 'Stacks of pressure-treated plywood, boxes of framing nails, and cordless saws sit beneath an open warehouse roof.',
      riskType: 'scrap',
      winText: 'You haul back enough timber, nails, and steel brackets to dramatically harden your shelter.',
      failText: 'A stack of drywall topples over, pinning your leg briefly until you lever it free.',
      winDelta: { scrap: +4, defense: +15, stamina: -12 },
      failDelta: { health: -12, defense: +6, stamina: -14 }
    },
    {
      id: 'exp_48_ambulance_pileup',
      category: 'SCAVENGE // MEDICAL',
      title: 'Overpass Multi-Car Pileup',
      desc: 'Two city ambulances lie wedged between jackknifed semis, their rear compartments still strapped shut.',
      riskType: 'combat',
      winText: 'After dispatching the trapped EMT walkers, you recover surgical steel and emergency rations.',
      failText: 'Airbags and twisted metal snag your pack while walkers close in between the bumpers.',
      winDelta: { food: +2, scrap: +3, morale: +10 },
      failDelta: { health: -15, infection: +10 }
    },
    {
      id: 'exp_49_chemical_tanker_rail',
      category: 'SCAVENGE // HAZARD',
      title: 'Derailed Tanker Car #19',
      desc: 'Hazmat placards warn of industrial solvents, while an adjacent boxcar spills crates of canned peaches across the ballast.',
      riskType: 'stealth',
      winText: 'Staying upwind of the tanker, you gather a dozen intact cans and steel strapping.',
      failText: 'A sudden gust blows solvent mist into your face, burning your sinuses.',
      winDelta: { food: +4, scrap: +2, morale: +8 },
      failDelta: { health: -12, food: +1 }
    },
    {
      id: 'exp_50_solar_microgrid_shed',
      category: 'HIGH VALUE EVENT',
      title: 'Municipal Solar Battery Bank',
      desc: 'Behind a chain-link fence hums an automated microgrid inverter charging rows of lithium-iron cells.',
      riskType: 'scrap',
      winText: 'You rewire a portable charge pack and fortify your camp’s perimeter lighting and alarms.',
      failText: 'An arc flash scorches your wrench, leaving you with minor burns.',
      winDelta: { scrap: +4, defense: +12, morale: +12 },
      failDelta: { health: -10, scrap: +1 }
    }
  ];

  const GENERATED_TEMPLATES = [
    {
      prefix: 'rooftop_billboard',
      cat: 'SCAVENGE // HIGH-RISE',
      titles: [
        'Neon Billboard Catwalk', 'Shattered Skybridge', 'Observatory Roof Deck', 'Cell Tower Relay Shack', 'Hotel Rooftop Pool',
        'Clock-Shop Loft', 'Newspaper Printing Press', 'University Astronomy Dome', 'Cinema Projection Booth', 'Museum Restoration Wing'
      ],
      descs: [
        'High above the street-level groans, wind whistles through steel scaffolding hiding a forgotten sniper blind.',
        'Shattered safety glass bridges two office towers where abandoned briefcases and emergency kits lie scattered.',
        'Brass telescopes and weather instruments sit untouched beside a locked janitor’s supply closet.',
        'Backup diesel batteries hum softly inside a fenced rooftop communications shed.',
        'Drained rainwater fills a tiled rooftop basin next to cabanas stocked with bottled water and towels.',
        'Hundreds of stopped pendulum clocks tick silently around an old safe behind the counter.',
        'Rolls of heavy newsprint barricade a breakroom stocked with vending snacks and first-aid boxes.',
        'Beneath a cracked copper dome, researchers left behind camp stoves, freeze-dried meals, and radios.',
        'Film reels litter the floor outside a locked manager’s office smelling faintly of stale popcorn.',
        'Medieval armor stands and crates of preservation chemicals line a quiet back gallery.'
      ],
      risk: 'stealth',
      winDelta: { food: +2, scrap: +2, morale: +10, stamina: -8 },
      failDelta: { health: -12, stamina: -12, morale: -6 }
    },
    {
      prefix: 'street_ambush',
      cat: 'CAMP THREAT',
      titles: [
        'Barricade Probe at Dawn', 'Alleyway Sprinter Ambush', 'Sewer Grate Eruption', 'Car Alarm Chain-Reaction', 'Riot-Shield Walker Pack',
        'Roof-Jumper Stalker', 'Courtyard Horde Funnel', 'Stairwell Bottleneck', 'Broken Skylight Intrusion', 'Midnight Perimeter Test'
      ],
      descs: [
        'A dozen bloodied hands pry at the lower planks of your ground-floor shutters as sunrise breaks.',
        'Three hyper-aggressive sprinters burst from behind a burning bus with terrifying speed.',
        'Cast-iron manhole covers rattle violently before pale arms claw upward into the street.',
        'A falling branch triggers a parked SUV’s horn, echoing off concrete walls for blocks.',
        'Infected wearing cracked riot helmets and Kevlar vests lumber relentlessly toward your doorway.',
        'Heavy thuds on the tin roof above signal an agile infected dropping down the fire escape.',
        'A wandering pack gets wedged inside your narrow courtyard, frantic and snapping.',
        'Footsteps echo up the pitch-black stairwell just outside your apartment deadbolt.',
        'Shattered glass rains onto the hallway floor as a shambler tumbles through a transom window.',
        'Motion-activated tin cans rattle along your outer wire perimeter under a moonless sky.'
      ],
      risk: 'combat',
      winDelta: { scrap: +2, morale: +12, stamina: -8 },
      failDelta: { health: -16, infection: +12, defense: -6 }
    },
    {
      prefix: 'survivor_signal',
      cat: 'MORAL CHOICE',
      titles: [
        'Flare Over Mercy Hospital', 'Chalk Arrows on the Overpass', 'Walkie-Talkie Child’s Voice', 'Wounded Scout at the Gate', 'Barter Offer in the Rain',
        'Stranded Rooftop Signal Mirror', 'Escort Across Sniper Alley', 'Shared Campfire Truce', 'Medicine for Ammunition', 'Last Battery Trade'
      ],
      descs: [
        'A green magnesium flare arcs above the hospital helipad, followed by three short whistle blasts.',
        'Fresh yellow chalk arrows point toward a cellar door marked "SAFE — KNOCK TWICE".',
        'Your handheld transceiver crackles: "Is anyone out there? My battery is almost dead..."',
        'A breathless scout leans against your fence, nursing a twisted ankle and clutching a map.',
        'Two soaked travelers hold up empty canteens and a bundle of salvaged copper wire.',
        'Bright flashes of reflected sunlight blink SOS from a third-story apartment window.',
        'An elderly pharmacist offers antibiotics if you help her cross a walker-infested avenue.',
        'A lone traveler waves a white rag near a barrel fire, offering to split roasted chestnuts.',
        'A weary militia runner offers spare rifle cartridges in exchange for sterile bandages.',
        'A scavenger taps on your shutter, holding up high-grade steel plates for barter.'
      ],
      risk: 'rest',
      winDelta: { morale: +15, food: +1, meds: +1, stamina: +6 },
      failDelta: { stamina: -10, morale: -6 }
    },
    {
      prefix: 'industrial_cache',
      cat: 'SCAVENGE // INDUSTRIAL',
      titles: [
        'Substation Transformer Vault', 'Abandoned Bakery Ovens', 'Hardware Store Aisle 7', 'Post Office Sorting Bay', 'Tire Depot Barricade',
        'Cold-Storage Meat Locker', 'Textile Mill Bolts', 'Bus Depot Fuel Island', 'Canned Goods Distribution Hub', 'Welding Supply Warehouse'
      ],
      descs: [
        'Heavy copper busbars and insulated toolkits rest behind a locked utility substation gate.',
        'Sacks of flour, sugar, and yeast sit stacked high on wooden pallets away from damp floors.',
        'Rows of crowbars, duct tape, framing hammers, and boxes of screws gleam under emergency lights.',
        'Canvas mail sacks and undelivered parcel boxes fill a cavernous sorting room.',
        'Towers of heavy truck tires and steel rims offer prime materials for outer wall reinforcement.',
        'Thick insulated doors seal a butcher’s dry-aging room still cool in the dark.',
        'Rolls of heavy canvas and Kevlar webbing line the cutting tables of an empty garment factory.',
        'Manual hand-pumps and tool lockers stand beside rows of silent city transit buses.',
        'Forklifts sit frozen mid-aisle beneath towering racks of dented #10 food tins.',
        'Argon cylinders, grinding discs, and heavy leather aprons hang neatly along a metal shop wall.'
      ],
      risk: 'scrap',
      winDelta: { scrap: +3, food: +2, defense: +8, morale: +8 },
      failDelta: { stamina: -12, health: -10 }
    },
    {
      prefix: 'wilderness_respite',
      cat: 'RESPITE',
      titles: [
        'Quiet Rain on Tin Roofs', 'Overgrown Cemetery Sanctuary', 'Dawn Chorus in the Park', 'Clean Cistern Discovery', 'Intact Library Reading Room',
        'Greenhouse Herb Harvest', 'Stillness Before Sunrise', 'Abandoned Cabin Fireplace', 'Rain-Barrel Filter Upgrade', 'Starry Blackout Sky'
      ],
      descs: [
        'Steady rain washes ash from the streets, drowning out every sound except water drumming on steel.',
        'High stone walls and wrought-iron gates keep an old botanical cemetery peaceful and undisturbed.',
        'Birds nest in the oak trees of Memorial Park, a rare sign of life returning to the ruins.',
        'A covered concrete rainwater cistern yields crystal-clear drinking water.',
        'Rows of leather-bound books insulate a quiet second-floor study from the wind.',
        'Wild mint, chamomile, and yarrow thrive inside a cracked backyard cold-frame.',
        'A pink-and-gold sunrise breaks over the skyline without a single groan or gunshot in earshot.',
        'A brick hearth in a park ranger’s cottage draws smoke cleanly up a hidden chimney.',
        'Gravel, sand, and charcoal layers filter murky runoff into clean hydration.',
        'With the city power grid dead, the Milky Way blazes vividly above the dark silhouettes of towers.'
      ],
      risk: 'rest',
      winDelta: { health: +8, stamina: +14, morale: +16, infection: -6 },
      failDelta: { stamina: +6, morale: +4 }
    }
  ];

  const GENERATED_SCENARIOS = [];
  GENERATED_TEMPLATES.forEach((tpl) => {
    for (let i = 0; i < 10; i++) {
      const idxNum = String(i + 1).padStart(2, '0');
      const title = tpl.titles[i];
      const desc = tpl.descs[i];
      const secondChoice = tpl.risk === 'combat'
        ? {
            text: '[Use 1 Ammo] Fire a clearing shot from cover to scatter the pack',
            tag: 'RANGED BREACH',
            req: (s) => typeof hasAnyUsableAmmo === 'function' ? hasAnyUsableAmmo(s) : s.inv.ammo >= 1,
            reqText: 'Requires 1 Ammo',
            resolve: () => ({
              status: 'SUCCESS',
              narrative: `A well-placed round drops the lead threat at ${title}, letting you grab priority rations and scrap.`,
              delta: { ammo: -1, food: +2, scrap: +2, morale: +8, threat: +6 }
            })
          }
        : {
            text: '[Use 1 Scrap] Rig a makeshift pry-lever or barricade brace to tilt the odds',
            tag: 'SALVAGE',
            req: (s) => s.inv.scrap >= 1,
            reqText: 'Requires 1 Scrap',
            resolve: () => ({
              status: 'SUCCESS',
              narrative: `Using salvaged scrap to bypass locks and reinforce your footing at ${title}, you secure clean supplies.`,
              delta: { scrap: -1, food: +2, defense: +4, morale: +8 }
            })
          };

      GENERATED_SCENARIOS.push({
        id: `exp_${tpl.prefix}_${idxNum}`,
        category: tpl.cat,
        title,
        desc,
        choices: [
          {
            text: tpl.risk === 'combat'
              ? 'Engage decisively and secure the perimeter'
              : tpl.risk === 'scrap'
                ? 'Methodically salvage tools, parts, and supplies'
                : tpl.risk === 'rest'
                  ? 'Take time to recover, connect, and regroup'
                  : 'Move quietly and sweep the area for valuables',
            tag: tpl.risk === 'combat' ? 'COMBAT' : tpl.risk === 'scrap' ? 'SALVAGE' : tpl.risk === 'rest' ? 'RECOVERY' : 'STEALTH LOOT',
            stealthDC: tpl.risk === 'stealth' ? 11 : undefined,
            resolve: (s) => {
              if (tpl.risk === 'stealth' && typeof performStealthDiceCheck === 'function') {
                const check = performStealthDiceCheck(s, 11);
                if (check.success) {
                  return {
                    status: 'SUCCESS',
                    diceCheck: check,
                    narrative: `${check.isCrit ? 'Natural 20! ' : ''}Moving silently through ${title}, you slip past every threat and secure valuable supplies.`,
                    delta: { ...tpl.winDelta }
                  };
                }
                return {
                  status: 'PARTIAL',
                  diceCheck: check,
                  narrative: `${check.isFumble ? 'Natural 1! ' : ''}A loose scrap clatters at ${title}, blowing your cover and forcing a hasty withdrawal.`,
                  delta: { ...tpl.failDelta }
                };
              }
              const archBonus =
                (tpl.risk === 'combat' && s.archetype === 'veteran') ||
                (tpl.risk === 'scrap' && s.archetype === 'engineer') ||
                (tpl.risk === 'rest' && s.archetype === 'medic')
                  ? 18
                  : 0;
              const success = rInt(1, 100) + archBonus >= 34;
              if (success) {
                return {
                  status: 'SUCCESS',
                  narrative: `Your approach at ${title} pays off cleanly—you secure valuable supplies and strengthen your position.`,
                  delta: { ...tpl.winDelta }
                };
              }
              return {
                status: 'PARTIAL',
                narrative: `Things get tense at ${title}, forcing a hasty withdrawal before you can finish sweeping the area.`,
                delta: { ...tpl.failDelta }
              };
            }
          },
          secondChoice,
          {
            text: 'Play it safe, conserve energy, and move on',
            tag: 'CAUTIOUS',
            resolve: () => ({
              status: 'PARTIAL',
              narrative: `You bypass ${title} without taking unnecessary risks, preserving your strength for the days ahead.`,
              delta: { stamina: -3, morale: +2 }
            })
          }
        ]
      });
    }
  });

  const FULL_SEED_SCENARIOS = SEED_SCENARIOS.map((item) => ({
    id: item.id,
    category: item.category,
    title: item.title,
    desc: item.desc,
    choices: [
      {
        text: item.riskType === 'combat'
          ? 'Confront the threat head-on and claim the area'
          : item.riskType === 'scrap'
            ? 'Use tools and leverage to breach and salvage'
            : item.riskType === 'rest'
              ? 'Take shelter, share aid, and recover strength'
              : 'Infiltrate silently and scavenge the cache',
        tag: item.riskType === 'combat' ? 'COMBAT' : item.riskType === 'scrap' ? 'SALVAGE' : item.riskType === 'rest' ? 'RECOVERY' : 'STEALTH LOOT',
        stealthDC: item.riskType === 'stealth' ? 11 : undefined,
        resolve: (s) => {
          if (item.riskType === 'stealth' && typeof performStealthDiceCheck === 'function') {
            const check = performStealthDiceCheck(s, 11);
            if (check.success) {
              return {
                status: 'SUCCESS',
                diceCheck: check,
                narrative: `${check.isCrit ? 'Natural 20! ' : ''}${item.winText}`,
                delta: { ...item.winDelta }
              };
            }
            return {
              status: 'PARTIAL',
              diceCheck: check,
              narrative: `${check.isFumble ? 'Natural 1! ' : ''}${item.failText}`,
              delta: { ...item.failDelta }
            };
          }
          const bonus =
            (item.riskType === 'combat' && s.archetype === 'veteran') ||
            (item.riskType === 'scrap' && s.archetype === 'engineer') ||
            (item.riskType === 'rest' && s.archetype === 'medic')
              ? 20
              : 0;
          if (rInt(1, 100) + bonus >= 35) {
            return {
              status: 'SUCCESS',
              narrative: item.winText,
              delta: { ...item.winDelta }
            };
          }
          return {
            status: 'PARTIAL',
            narrative: item.failText,
            delta: { ...item.failDelta }
          };
        }
      },
      {
        text: '[Use 1 Scrap] Rig a quick distraction or makeshift tool to tilt the odds',
        tag: 'TACTICAL',
        req: (s) => s.inv.scrap >= 1,
        reqText: 'Requires 1 Scrap',
        resolve: () => ({
          status: 'SUCCESS',
          narrative: `Using salvaged scrap to outsmart the hazard, you safely extract rations and hardware from ${item.title}.`,
          delta: { scrap: -1, food: +2, defense: +4, morale: +10 }
        })
      },
      {
        text: 'Keep a low profile and move along the perimeter',
        tag: 'CAUTIOUS',
        resolve: () => ({
          status: 'PARTIAL',
          narrative: `You observe ${item.title} from cover and slip away untouched.`,
          delta: { stamina: -4, morale: +2 }
        })
      }
    ]
  }));

  const ALL_EXPANSION_SCENARIOS = [...EASTER_EGG_SCENARIOS, ...FULL_SEED_SCENARIOS, ...GENERATED_SCENARIOS];

  window.EASTER_EGG_SCENARIOS = EASTER_EGG_SCENARIOS;
  window.EXPANSION_EVENTS = ALL_EXPANSION_SCENARIOS;
  if (typeof registerExpansionEvents === 'function') {
    registerExpansionEvents(ALL_EXPANSION_SCENARIOS);
  } else if (typeof RANDOM_EVENTS !== 'undefined' && Array.isArray(RANDOM_EVENTS)) {
    const existing = new Set(RANDOM_EVENTS.map((e) => e.id));
    ALL_EXPANSION_SCENARIOS.forEach((e) => {
      if (!existing.has(e.id)) {
        RANDOM_EVENTS.push(e);
        existing.add(e.id);
      }
    });
  }
})();