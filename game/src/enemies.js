// enemies.js — desert foes of the Sungrain road. Each foe has a readable
// intent pattern: a cycle of moves main.js telegraphs above its head before
// it lands (attack damage already counts Strength and Weak). Move kinds:
// atk (dmg×hits), guard (block), buff (strength), debuff (weak/vuln on you),
// poison (on you), summon, curse (Sunstroke into your discard), heal.
export const FOES = {
  duneJackal:{ name:'Dune Jackal', icon:'🐺', hp:[24,30], moves:[{k:'atk',d:7},{k:'atk',d:5,h:2},{k:'buff',s:2}] },
  sandScorpion:{ name:'Sand Scorpion', icon:'🦂', hp:[26,33], moves:[{k:'poison',p:3},{k:'atk',d:8},{k:'guard',b:9}] },
  cactusBrute:{ name:'Cactus Brute', icon:'🌵', hp:[38,46], moves:[{k:'atk',d:11},{k:'guard',b:12},{k:'atk',d:7,h:2}] },
  mirageWraith:{ name:'Mirage Wraith', icon:'👻', hp:[28,35], moves:[{k:'debuff',w:2},{k:'atk',d:10},{k:'curse'}] },
  spiceBandit:{ name:'Spice Bandit', icon:'🥷', hp:[30,37], moves:[{k:'atk',d:6,h:2},{k:'atk',d:12},{k:'guard',b:10}] },
  sunCultist:{ name:'Sun Cultist', icon:'🧙', hp:[27,34], moves:[{k:'buff',s:3},{k:'atk',d:9},{k:'atk',d:6,h:2}] },
  glassSerpent:{ name:'Glass Serpent', icon:'🐍', hp:[32,40], moves:[{k:'poison',p:4},{k:'atk',d:9},{k:'debuff',v:2}] },
  tombGuardian:{ name:'Tomb Guardian', icon:'🗿', hp:[44,54], moves:[{k:'guard',b:14},{k:'atk',d:14},{k:'buff',s:2}] },
  // elites
  scarabKing:{ name:'Scarab King', icon:'🪲', hp:[78,88], elite:true, moves:[{k:'summon',foe:'duneJackal'},{k:'atk',d:10,h:2},{k:'guard',b:16},{k:'buff',s:3}] },
  sandDjinn:{ name:'Sand Djinn', icon:'🧞', hp:[72,82], elite:true, moves:[{k:'debuff',w:2,v:1},{k:'atk',d:16},{k:'curse'},{k:'atk',d:8,h:3}] },
  obsidianSphinx:{ name:'Obsidian Sphinx', icon:'🦁', hp:[86,96], elite:true, moves:[{k:'atk',d:18},{k:'guard',b:20},{k:'poison',p:5},{k:'buff',s:3}] },
  // boss
  eclipseDjinn:{ name:'THE ECLIPSE DJINN', icon:'🌑', hp:[138,138], boss:true, moves:[
    {k:'debuff',w:2,v:2},{k:'atk',d:11,h:2},{k:'summon',foe:'sunCultist'},
    {k:'atk',d:20},{k:'guard',b:18},{k:'buff',s:3},{k:'atk',d:8,h:3}] },
};
export const NORMAL_PACKS = [
  ['duneJackal'],['sandScorpion'],['duneJackal','duneJackal'],['spiceBandit'],
  ['cactusBrute'],['mirageWraith','duneJackal'],['sunCultist','spiceBandit'],
  ['glassSerpent'],['tombGuardian'],['sandScorpion','sunCultist'],
  ['cactusBrute','duneJackal'],['mirageWraith','glassSerpent'],
  ['spiceBandit','spiceBandit'],['tombGuardian','sunCultist'],
];
export const ELITE_PACKS = [['scarabKing'],['sandDjinn'],['obsidianSphinx']];
export function intentLabel(move, foe){
  const str = foe.strength||0, weakMul = (foe.weak>0)?0.75:1;
  const dmg = d => Math.max(0, Math.floor((d+str)*weakMul));
  switch(move.k){
    case 'atk': return `⚔️ ${dmg(move.d)}${move.h>1?'×'+move.h:''}`;
    case 'guard': return `🛡️ Guard ${move.b}`;
    case 'buff': return `💪 +${move.s} Str`;
    case 'debuff': return `🌀 ${move.w?move.w+' Weak ':''}${move.v?move.v+' Vuln':''}`.trim();
    case 'poison': return `☠️ Poison ${move.p}`;
    case 'summon': return '📣 Summon';
    case 'curse': return '🥵 Sunstroke';
    case 'heal': return `💚 Heal ${move.h}`;
    default: return '?';
  }
}
