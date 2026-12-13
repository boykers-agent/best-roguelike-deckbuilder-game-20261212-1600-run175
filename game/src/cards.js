// cards.js — the Sungrain Caravan card pool, caravan charms (relics) and
// waterskins (potions). Every card is plain data; main.js interprets the
// effect fields. `up` is merged over the base card when it is upgraded at a
// camp. Signature system: HEAT — attacks stoke it, at 5 Heat a Solar Flare
// erupts, and several cards spend Heat for bigger payoffs.
export const CARDS = {
  // ---- starter deck ----
  scimitar: { name:'Sun Scimitar', cost:1, type:'Attack', icon:'🗡️', rarity:'starter', dmg:7, heat:1, text:'Deal 7 damage. +1 Heat.', up:{dmg:10,text:'Deal 9 damage. +1 Heat.'} },
  duneGuard: { name:'Dune Guard', cost:1, type:'Skill', icon:'🛡️', rarity:'starter', block:6, text:'Gain 6 Block.', up:{block:9,text:'Gain 9 Block.'} },
  // ---- common attacks ----
  sandLash: { name:'Sand Lash', cost:1, type:'Attack', icon:'🌪️', rarity:'common', dmg:4, hits:2, heat:1, text:'Deal 4 damage twice. +1 Heat.', up:{dmg:6,text:'Deal 6 damage twice. +1 Heat.'} },
  emberArrow: { name:'Ember Arrow', cost:0, type:'Attack', icon:'🏹', rarity:'common', dmg:3, heat:1, text:'Deal 3 damage. +1 Heat.', up:{dmg:5,text:'Deal 5 damage. +1 Heat.'} },
  camelKick: { name:'Camel Kick', cost:1, type:'Attack', icon:'🐪', rarity:'common', dmg:8, weak:1, text:'Deal 8 damage. Apply 1 Weak.', up:{dmg:11,text:'Deal 11 damage. Apply 1 Weak.'} },
  glassShard: { name:'Glass Shard', cost:1, type:'Attack', icon:'💎', rarity:'common', dmg:7, vuln:1, text:'Deal 7 damage. Apply 1 Vulnerable.', up:{dmg:9,vuln:2,text:'Deal 9 damage. Apply 2 Vulnerable.'} },
  scorpionSting: { name:'Scorpion Sting', cost:1, type:'Attack', icon:'🦂', rarity:'common', dmg:4, poison:4, text:'Deal 4 damage. Apply 4 Poison.', up:{dmg:6,poison:6,text:'Deal 6 damage. Apply 6 Poison.'} },
  dustDevil: { name:'Dust Devil', cost:1, type:'Attack', icon:'🌀', rarity:'common', dmg:5, aoe:true, heat:1, text:'Deal 5 damage to ALL enemies. +1 Heat.', up:{dmg:8,text:'Deal 8 damage to ALL enemies. +1 Heat.'} },
  oasisSpear: { name:'Oasis Spear', cost:2, type:'Attack', icon:'🔱', rarity:'common', dmg:14, text:'Deal 14 damage.', up:{dmg:19,text:'Deal 19 damage.'} },
  mirageBlade: { name:'Mirage Blade', cost:1, type:'Attack', icon:'✨', rarity:'common', dmg:5, draw:1, text:'Deal 5 damage. Draw 1 card.', up:{dmg:8,text:'Deal 8 damage. Draw 1 card.'} },
  // ---- common skills ----
  caravanWall: { name:'Caravan Wall', cost:2, type:'Skill', icon:'🧱', rarity:'common', block:12, text:'Gain 12 Block.', up:{block:17,text:'Gain 17 Block.'} },
  shadeCloak: { name:'Shade Cloak', cost:1, type:'Skill', icon:'🧥', rarity:'common', block:6, draw:1, text:'Gain 6 Block. Draw 1 card.', up:{block:9,text:'Gain 9 Block. Draw 1 card.'} },
  waterskin: { name:'Waterskin Sip', cost:1, type:'Skill', icon:'💧', rarity:'common', heal:4, exhaust:true, text:'Heal 4 HP. Exhaust.', up:{heal:7,text:'Heal 7 HP. Exhaust.'} },
  kindle: { name:'Kindle', cost:0, type:'Skill', icon:'🔥', rarity:'common', heat:2, text:'Gain 2 Heat.', up:{heat:3,text:'Gain 3 Heat.'} },
  readWinds: { name:'Read the Winds', cost:0, type:'Skill', icon:'🍃', rarity:'common', draw:2, exhaust:true, text:'Draw 2 cards. Exhaust.', up:{cost:0,draw:3,text:'Draw 3 cards. Exhaust.'} },
  spiceBomb: { name:'Spice Bomb', cost:1, type:'Skill', icon:'🌶️', rarity:'common', weakAll:2, text:'Apply 2 Weak to ALL enemies.', up:{weakAll:3,text:'Apply 3 Weak to ALL enemies.'} },
  cactusArmor: { name:'Cactus Armor', cost:1, type:'Skill', icon:'🌵', rarity:'common', block:7, thornsTurn:3, text:'Gain 7 Block and 3 Thorns this turn.', up:{block:10,thornsTurn:5,text:'Gain 10 Block and 5 Thorns this turn.'} },
  // ---- uncommon ----
  solarLance: { name:'Solar Lance', cost:2, type:'Attack', icon:'☀️', rarity:'uncommon', dmg:10, spendHeatDmg:3, heat:1, text:'Deal 10 damage, +3 per Heat (spends all Heat).', up:{dmg:14,spendHeatDmg:4,text:'Deal 14 damage, +4 per Heat (spends all Heat).'} },
  viperVenom: { name:'Viper Venom', cost:1, type:'Skill', icon:'🐍', rarity:'uncommon', poison:7, text:'Apply 7 Poison.', up:{poison:11,text:'Apply 11 Poison.'} },
  venomBloom: { name:'Venom Bloom', cost:1, type:'Skill', icon:'🌸', rarity:'uncommon', poisonDouble:true, exhaust:true, text:'Double an enemy\'s Poison. Exhaust.', up:{exhaust:false,text:'Double an enemy\'s Poison.'} },
  executioner: { name:'Dawn Execution', cost:2, type:'Attack', icon:'🌅', rarity:'uncommon', dmg:12, executeVuln:8, text:'Deal 12 damage. +8 if target is Vulnerable.', up:{dmg:16,executeVuln:12,text:'Deal 16 damage. +12 if target is Vulnerable.'} },
  twinFangs: { name:'Twin Fangs', cost:2, type:'Attack', icon:'🦷', rarity:'uncommon', dmg:6, hits:3, text:'Deal 6 damage 3 times.', up:{dmg:8,text:'Deal 8 damage 3 times.'} },
  sandstormCall: { name:'Call Sandstorm', cost:2, type:'Attack', icon:'🏜️', rarity:'uncommon', dmg:9, aoe:true, weakAll:1, text:'Deal 9 damage and 1 Weak to ALL enemies.', up:{dmg:13,text:'Deal 13 damage and 1 Weak to ALL enemies.'} },
  secondWind: { name:'Second Wind', cost:1, type:'Skill', icon:'🌬️', rarity:'uncommon', energy:2, exhaust:true, text:'Gain 2 Energy. Exhaust.', up:{energy:3,text:'Gain 3 Energy. Exhaust.'} },
  merchantTrick: { name:'Merchant\'s Trick', cost:0, type:'Skill', icon:'🪙', rarity:'uncommon', draw:1, energy:1, exhaust:true, text:'Draw 1 card. Gain 1 Energy. Exhaust.', up:{draw:2,text:'Draw 2 cards. Gain 1 Energy. Exhaust.'} },
  sunSalve: { name:'Sun Salve', cost:1, type:'Skill', icon:'🧴', rarity:'uncommon', heal:8, block:4, exhaust:true, text:'Heal 8 HP. Gain 4 Block. Exhaust.', up:{heal:12,block:7,text:'Heal 12 HP. Gain 7 Block. Exhaust.'} },
  battleDrums: { name:'Battle Drums', cost:1, type:'Power', icon:'🥁', rarity:'uncommon', power:'strength', amount:2, text:'Power: gain 2 Strength.', up:{amount:3,text:'Power: gain 3 Strength.'} },
  silkVeil: { name:'Silk Veil', cost:1, type:'Power', icon:'🎐', rarity:'uncommon', power:'dexterity', amount:2, text:'Power: gain 2 Dexterity (Block cards +2).', up:{amount:3,text:'Power: gain 3 Dexterity (Block cards +3).'} },
  thornHarness: { name:'Thorn Harness', cost:1, type:'Power', icon:'🌵', rarity:'uncommon', power:'thorns', amount:3, text:'Power: gain 3 Thorns.', up:{amount:5,text:'Power: gain 5 Thorns.'} },
  // ---- rare ----
  eclipseEdge: { name:'Eclipse Edge', cost:3, type:'Attack', icon:'🌑', rarity:'rare', dmg:26, vuln:2, text:'Deal 26 damage. Apply 2 Vulnerable.', up:{dmg:34,text:'Deal 34 damage. Apply 2 Vulnerable.'} },
  flareNova: { name:'Flare Nova', cost:2, type:'Attack', icon:'💥', rarity:'rare', dmg:16, aoe:true, heat:2, text:'Deal 16 damage to ALL enemies. +2 Heat.', up:{dmg:22,text:'Deal 22 damage to ALL enemies. +2 Heat.'} },
  phoenixHeart: { name:'Phoenix Heart', cost:2, type:'Power', icon:'🦅', rarity:'rare', power:'regen', amount:3, text:'Power: heal 3 HP at the start of each turn.', up:{amount:5,text:'Power: heal 5 HP at the start of each turn.'} },
  sunDial: { name:'Brass Sun Dial', cost:2, type:'Power', icon:'🧭', rarity:'rare', power:'energyTurn', amount:1, text:'Power: gain 1 extra Energy every turn.', up:{cost:1,text:'Power: gain 1 extra Energy every turn.'} },
  astrologer: { name:'Court Astrologer', cost:1, type:'Power', icon:'🔭', rarity:'rare', power:'drawTurn', amount:1, text:'Power: draw 1 extra card every turn.', up:{cost:0,text:'Power: draw 1 extra card every turn.'} },
  venomAura: { name:'Scorpion Aura', cost:1, type:'Power', icon:'☣️', rarity:'rare', power:'poisonAura', amount:2, text:'Power: ALL enemies gain 2 Poison each turn.', up:{amount:3,text:'Power: ALL enemies gain 3 Poison each turn.'} },
  lastOasis: { name:'The Last Oasis', cost:3, type:'Skill', icon:'🏝️', rarity:'rare', heal:16, block:12, exhaust:true, text:'Heal 16 HP. Gain 12 Block. Exhaust.', up:{heal:22,block:18,text:'Heal 22 HP. Gain 18 Block. Exhaust.'} },
  heatSink: { name:'Heat Sink', cost:1, type:'Skill', icon:'♨️', rarity:'rare', blockPerHeat:4, text:'Gain 4 Block per Heat (spends all Heat).', up:{blockPerHeat:6,text:'Gain 6 Block per Heat (spends all Heat).'} },
  // ---- curses / status (event & enemy gifts) ----
  sunstroke: { name:'Sunstroke', cost:99, type:'Curse', icon:'🥵', rarity:'curse', unplayable:true, text:'Unplayable. The desert is in your head.' },
};
export const DRAFT_POOL = Object.keys(CARDS).filter(id => !['starter','curse'].includes(CARDS[id].rarity));
export const STARTER_DECK = ['scimitar','scimitar','scimitar','scimitar','scimitar','duneGuard','duneGuard','duneGuard','duneGuard','kindle'];

export const CHARMS = { // relics
  brassCompass:{ name:'Brass Compass', icon:'🧭', text:'Draw 1 extra card on turn 1 of each battle.' },
  sunstone:{ name:'Sunstone', icon:'🌞', text:'Start each battle with 2 Heat.' },
  camelBell:{ name:'Camel Bell', icon:'🔔', text:'+1 Energy on turn 1 of each battle.' },
  silkSaddle:{ name:'Silk Saddle', icon:'🐫', text:'+12 Max HP. Heal 12 now.' },
  spicePouch:{ name:'Spice Pouch', icon:'🧂', text:'Enemies start each battle with 1 Weak.' },
  scorpionCharm:{ name:'Scorpion Charm', icon:'🦂', text:'Enemies start each battle with 3 Poison.' },
  oasisFlask:{ name:'Oasis Flask', icon:'🍶', text:'Heal 5 HP after every battle.' },
  merchantSeal:{ name:'Merchant Seal', icon:'🏺', text:'Shop prices are 25% cheaper.' },
  eclipseLens:{ name:'Eclipse Lens', icon:'🔍', text:'Solar Flare deals +6 damage.' },
  caravanBanner:{ name:'Caravan Banner', icon:'🚩', text:'Gain 1 Strength at the start of each battle.' },
  mirageMirror:{ name:'Mirage Mirror', icon:'🪞', text:'Start each battle with 8 Block.' },
  djinnLamp:{ name:'Djinn Lamp', icon:'🪔', text:'+1 Energy every turn.' },
};
export const POTIONS = {
  fireOil:{ name:'Fire Oil', icon:'🧪', text:'Deal 14 damage to a chosen enemy (click, then click enemy).', target:true },
  healingTea:{ name:'Healing Tea', icon:'🍵', text:'Heal 14 HP.' },
  swiftTonic:{ name:'Swift Tonic', icon:'⚡', text:'Gain 2 Energy and draw 2 cards.' },
  stoneSkin:{ name:'Stoneskin Draught', icon:'🪨', text:'Gain 14 Block.' },
  venomFlask:{ name:'Venom Flask', icon:'☠️', text:'Apply 9 Poison to a chosen enemy (click, then click enemy).', target:true },
};
export function cardDef(inst){ const b=CARDS[inst.id]; return inst.up && b.up ? {...b,...b.up,name:b.name+'+'} : b; }
export function needsTarget(def){ return !def.unplayable && !def.aoe && !def.weakAll && (def.dmg||def.poison||def.poisonDouble||def.vuln||def.weak); }
