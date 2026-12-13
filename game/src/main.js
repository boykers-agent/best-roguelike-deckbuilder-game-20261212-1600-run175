// main.js — Sungrain Caravan: run state, screens and the combat engine.
// You lead a spice caravan across ten rows of branching dune stops. Draft
// cards, collect caravan charms, read every enemy intent, stoke HEAT until
// a Solar Flare erupts, heed the sandstorm forecast, and kill THE ECLIPSE
// DJINN on the last row. Keyboard: 1–9 play/select, E end turn, H help,
// M mute, Esc cancel. ?seed=N shares a run; ?shot=… stages screenshots;
// ?bot=N autoplays a whole run headlessly (balance testing).
import { CARDS, DRAFT_POOL, STARTER_DECK, CHARMS, POTIONS, cardDef, needsTarget } from './cards.js';
import { FOES, NORMAL_PACKS, ELITE_PACKS, intentLabel } from './enemies.js';
import { buildMap, nodeById, NODE_META } from './map.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
let rng = mulberry32(1);
const ri = (lo,hi)=> lo + Math.floor(rng()*(hi-lo+1));
const pick = arr => arr[Math.floor(rng()*arr.length)];
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const esc = s => String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let G=null, suppressRender=false;
function newRun(seed){
  rng = mulberry32(seed>>>0 || 1);
  G = { seed, screen:'title', hp:88, maxHp:88, gold:99,
    deck: STARTER_DECK.map(id=>({id,up:false})), charms:[], potions:['healingTea'],
    rows: buildMap(rng), pos:null, combat:null, reward:null, shop:null,
    event:null, sel:null, selPotion:null, log:'', kills:0, cardsPlayed:0, flares:0 };
  return G;
}
const hasCharm = id => G.charms.includes(id);
function availableNodes(){
  if(!G.pos) return [G.rows[0][0]];
  const cur=nodeById(G.rows,G.pos);
  return cur.next.map(id=>nodeById(G.rows,id)).filter(Boolean);
}
function randomCharm(){ const left=Object.keys(CHARMS).filter(id=>!hasCharm(id)); return left.length?pick(left):null; }
function grantCharm(id){ if(!id) return null; G.charms.push(id);
  if(id==='silkSaddle'){ G.maxHp+=12; G.hp=Math.min(G.maxHp,G.hp+12); } return id; }
function draftChoices(n=3){
  const bag=[]; for(const id of DRAFT_POOL){ const r=CARDS[id].rarity;
    bag.push(...Array(r==='common'?6:r==='uncommon'?3:1).fill(id)); }
  const out=new Set(); let guard=0;
  while(out.size<n && guard++<200) out.add(pick(bag));
  return [...out];
}
function toast(msg){ const t=$('#toast'); if(!t) return; t.textContent=msg; t.hidden=false;
  clearTimeout(t._h); t._h=setTimeout(()=>t.hidden=true,2600); }

/* ================= combat engine ================= */
function makeFoe(id,row){
  const f=FOES[id], scale=f.boss?1:f.elite?1+row*0.012:1+row*0.035, hp=Math.round(ri(f.hp[0],f.hp[1])*scale);
  return { id, name:f.name, icon:f.icon, hp, maxHp:hp, block:0, strength:0,
    weak:0, vuln:0, poison:0, boss:!!f.boss, elite:!!f.elite,
    moves:f.moves, moveIdx:ri(0,f.moves.length-1) };
}
function startCombat(kind,row){
  let pack;
  if(kind==='boss') pack=['eclipseDjinn'];
  else if(kind==='elite') pack=pick(ELITE_PACKS);
  else pack=pick(NORMAL_PACKS);
  const C = G.combat = { kind, row, turn:0, energy:3, heat:0, hand:[],
    drawPile: shuffle(G.deck.map(c=>({...c}))), discard:[], exhaust:[],
    foes: pack.map(id=>makeFoe(id,row)),
    p:{ block:0, strength:0, dex:0, thorns:0, thornsTurn:0, weak:0, vuln:0,
        poison:0, regen:0, energyTurn:0, drawTurn:0, poisonAura:0 },
    over:false };
  if(hasCharm('sunstone')) C.heat=2;
  if(hasCharm('caravanBanner')) C.p.strength+=1;
  if(hasCharm('mirageMirror')) C.p.block+=8;
  for(const f of C.foes){ if(hasCharm('spicePouch')) f.weak+=1;
    if(hasCharm('scorpionCharm')) f.poison+=3; }
  G.screen='combat'; G.sel=null; G.selPotion=null;
  G.log = kind==='boss' ? '🌑 THE ECLIPSE DJINN blots out the sun. End this.'
    : kind==='elite' ? '👑 An elite blocks the road — a caravan charm is the prize.'
    : '⚔️ Ambush on the dune road! Read the intents, then play your hand.';
  startTurn();
}
function drawCards(n){
  const C=G.combat;
  for(let i=0;i<n;i++){
    if(!C.drawPile.length){ if(!C.discard.length) break;
      C.drawPile=shuffle(C.discard); C.discard=[]; }
    if(C.hand.length<10) C.hand.push(C.drawPile.pop());
  }
}
function startTurn(){
  const C=G.combat; C.turn++;
  C.p.block = C.turn===1 ? C.p.block : 0;
  C.p.thornsTurn=0;
  C.energy = 3 + C.p.energyTurn + (hasCharm('djinnLamp')?1:0)
    + (C.turn===1 && hasCharm('camelBell')?1:0);
  if(C.p.regen) healPlayer(C.p.regen);
  if(C.p.poisonAura) for(const f of aliveFoes()) f.poison+=C.p.poisonAura;
  if(C.p.poison>0){ damagePlayer(C.p.poison,true); C.p.poison--; if(checkCombatEnd()) return; }
  if(C.turn>1 && C.turn%3===0){ // sandstorm forecast comes due
    sfx.storm(); G.log='🌪️ SANDSTORM! 4 damage to everyone — Block helps.';
    for(const f of aliveFoes()) hurtFoe(f,4,true);
    damagePlayer(4); if(checkCombatEnd()) return;
  }
  drawCards(5 + C.p.drawTurn + (C.turn===1 && hasCharm('brassCompass')?1:0));
  render();
}
const aliveFoes = () => G.combat.foes.filter(f=>f.hp>0);
function healPlayer(n){ G.hp=Math.min(G.maxHp,G.hp+n); floater('hero','+'+n+' HP','good'); }
function floater(who,text,cls=''){
  if(suppressRender) return;
  const el=document.getElementById('fighter-'+who); if(!el) return;
  const s=document.createElement('div'); s.className='floater '+cls; s.textContent=text;
  el.appendChild(s); setTimeout(()=>s.remove(),1050);
}
function hurtFoe(f,amount,ignoreVuln=false){
  if(f.hp<=0) return 0;
  let dmg=amount; if(!ignoreVuln && f.vuln>0) dmg=Math.floor(dmg*1.5);
  const blocked=Math.min(f.block,dmg); f.block-=blocked; dmg-=blocked;
  f.hp-=dmg; floater(f.uid, dmg>0?'-'+dmg:'Blocked');
  const el=document.getElementById('fighter-'+f.uid);
  if(el){ el.classList.add('hit'); setTimeout(()=>el.classList.remove('hit'),180); }
  if(f.hp<=0){ G.kills++; G.log=`💀 ${f.name} collapses into the sand!`; }
  return dmg;
}
function damagePlayer(amount,unblockable=false){
  const C=G.combat; let dmg=amount;
  if(C && C.p.vuln>0 && !unblockable) dmg=Math.floor(dmg*1.5);
  if(C && !unblockable){ const b=Math.min(C.p.block,dmg); C.p.block-=b; dmg-=b; }
  G.hp-=dmg; if(dmg>0){ floater('hero','-'+dmg); sfx.hurt(); }
  return dmg;
}
function gainHeat(n){
  const C=G.combat; C.heat+=n;
  while(C.heat>=5 && aliveFoes().length){
    C.heat-=5; G.flares++; sfx.flare();
    const dmg=10+(hasCharm('eclipseLens')?6:0);
    G.log=`☀️ SOLAR FLARE! ${dmg} damage to ALL enemies!`;
    toast(`☀️ SOLAR FLARE — ${dmg} to all enemies!`);
    for(const f of [...aliveFoes()]) hurtFoe(f,dmg,true);
  }
}
function playCard(handIdx,target){
  const C=G.combat; if(!C||C.over) return false;
  const inst=C.hand[handIdx]; if(!inst) return false;
  const def=cardDef(inst);
  if(def.unplayable || def.cost>C.energy) return false;
  if(needsTarget(def) && (!target || target.hp<=0)) return false;
  C.hand.splice(handIdx,1); C.energy-=def.cost; G.cardsPlayed++; G.sel=null;
  sfx.card();
  const p=C.p;
  if(def.power){ p[def.power]+=def.amount; G.log=`${def.icon} ${def.name}: ${def.text}`; }
  if(def.energy) C.energy+=def.energy;
  if(def.block) p.block+=def.block+p.dex;
  if(def.blockPerHeat){ p.block+=def.blockPerHeat*C.heat+p.dex; C.heat=0; }
  if(def.thornsTurn) p.thornsTurn+=def.thornsTurn;
  if(def.heal) healPlayer(def.heal);
  if(def.draw) drawCards(def.draw);
  if(def.weakAll) for(const f of aliveFoes()) f.weak+=def.weakAll;
  if(def.dmg){
    let base=def.dmg+p.strength;
    if(def.spendHeatDmg){ base+=def.spendHeatDmg*C.heat; C.heat=0; }
    if(p.weak>0) base=Math.floor(base*0.75);
    const targets=def.aoe?[...aliveFoes()]:[target];
    for(const f of targets){
      const hits=def.hits||1;
      for(let h=0;h<hits && f.hp>0;h++){
        let d=base; if(def.executeVuln && f.vuln>0) d+=def.executeVuln;
        hurtFoe(f,d); sfx.hit();
      }
      if(def.vuln) f.vuln+=def.vuln;
      if(def.weak) f.weak+=def.weak;
      if(def.poison) f.poison+=def.poison;
    }
    G.log=`${def.icon} ${def.name} hits for ${base}${def.hits?'×'+def.hits:''}${def.aoe?' (all)':''}.`;
  } else {
    if(target && def.poison) target.poison+=def.poison;
    if(target && def.poisonDouble) target.poison*=2;
    if(!def.power) G.log=`${def.icon} ${def.name}: ${def.text}`;
  }
  if(def.heat) gainHeat(def.heat);
  (def.exhaust?C.exhaust:C.discard).push(inst);
  if(!checkCombatEnd()) render();
  return true;
}
function usePotion(idx,target){
  const C=G.combat; if(!C||C.over) return false;
  const id=G.potions[idx]; if(!id) return false;
  const def=POTIONS[id];
  if(def.target && (!target||target.hp<=0)) return false;
  G.potions.splice(idx,1); G.selPotion=null; sfx.potion();
  if(id==='fireOil') hurtFoe(target,14,true);
  if(id==='venomFlask') target.poison+=9;
  if(id==='healingTea') healPlayer(14);
  if(id==='swiftTonic'){ C.energy+=2; drawCards(2); }
  if(id==='stoneSkin') C.p.block+=14;
  G.log=`${def.icon} ${def.name} used.`;
  if(!checkCombatEnd()) render();
  return true;
}
function endTurn(){
  const C=G.combat; if(!C||C.over) return;
  C.discard.push(...C.hand); C.hand=[]; G.sel=null; G.selPotion=null;
  // poison ticks, then each foe performs its telegraphed intent
  for(const f of [...aliveFoes()]){
    if(f.poison>0){ hurtFoe(f,f.poison,true); f.poison--; }
  }
  if(checkCombatEnd()) return;
  for(const f of [...aliveFoes()]){
    if(G.hp<=0) break;
    const move=f.moves[f.moveIdx%f.moves.length]; f.moveIdx++;
    f.block=0;
    if(move.k==='atk'){
      for(let h=0;h<(move.h||1);h++){
        let d=move.d+f.strength; if(f.weak>0) d=Math.floor(d*0.75);
        const before=G.hp; damagePlayer(Math.max(0,d));
        const th=C.p.thorns+C.p.thornsTurn;
        if(th && G.hp<before+999) hurtFoe(f,th,true);
        if(G.hp<=0||f.hp<=0) break;
      }
      G.log=`${f.icon} ${f.name} attacks!`;
    }
    else if(move.k==='guard'){ f.block+=move.b; G.log=`${f.icon} ${f.name} guards (${move.b} Block).`; }
    else if(move.k==='buff'){ f.strength+=move.s; G.log=`${f.icon} ${f.name} gains ${move.s} Strength!`; }
    else if(move.k==='debuff'){ if(move.w)C.p.weak+=move.w; if(move.v)C.p.vuln+=move.v;
      G.log=`${f.icon} ${f.name} curses you: ${move.w?move.w+' Weak ':''}${move.v?move.v+' Vulnerable':''}.`; }
    else if(move.k==='poison'){ C.p.poison+=move.p; G.log=`${f.icon} ${f.name} poisons you (${move.p}).`; }
    else if(move.k==='curse'){ C.discard.push({id:'sunstroke',up:false});
      G.log=`${f.icon} ${f.name} gives you Sunstroke 🥵 (into your discard).`; }
    else if(move.k==='summon' && aliveFoes().length<3){
      const nf=makeFoe(move.foe,C.row); nf.uid='f'+Math.floor(rng()*1e9);
      C.foes.push(nf); G.log=`${f.icon} ${f.name} summons a ${nf.name}!`; }
    if(f.weak>0)f.weak--; if(f.vuln>0)f.vuln--;
    if(checkCombatEnd()) return;
  }
  if(C.p.weak>0)C.p.weak--; if(C.p.vuln>0)C.p.vuln--;
  sfx.turn(); startTurn();
}
function checkCombatEnd(){
  const C=G.combat; if(!C||C.over) return true;
  if(G.hp<=0){ C.over=true; G.hp=0; G.screen='defeat'; sfx.lose(); render(); return true; }
  if(aliveFoes().length===0){
    C.over=true;
    if(C.kind==='boss'){ G.screen='victory'; sfx.win(); render(); return true; }
    healPlayer(4+(hasCharm('oasisFlask')?5:0)); // caravan catches its breath
    const gold = C.kind==='elite'?ri(38,55):ri(14,26);
    G.gold+=gold;
    const charm = C.kind==='elite'?grantCharm(randomCharm()):null;
    let potion=null;
    if(rng()<0.4 && G.potions.length<3){ potion=pick(Object.keys(POTIONS)); G.potions.push(potion); }
    G.reward={ gold, charm, potion, cards:draftChoices(3), kind:C.kind };
    G.screen='reward'; sfx.coin(); render(); return true;
  }
  return false;
}

/* ================= map travel & stops ================= */
function travelTo(node){
  node.done=true; G.pos=node.id;
  const row=node.row;
  if(node.kind==='battle'||node.kind==='elite'||node.kind==='boss') startCombat(node.kind,row);
  else if(node.kind==='camp'){ G.screen='camp'; render(); }
  else if(node.kind==='shop'){ openShop(); }
  else if(node.kind==='mirage'){ openMirage(); }
  else if(node.kind==='cache'){
    const gold=ri(35,60); G.gold+=gold;
    const charm=grantCharm(randomCharm());
    let potion=null; if(G.potions.length<3){ potion=pick(Object.keys(POTIONS)); G.potions.push(potion); }
    G.reward={ gold, charm, potion, cards:draftChoices(3), kind:'cache' };
    G.screen='reward'; sfx.coin(); render();
  }
}
function openShop(){
  const priceMul=hasCharm('merchantSeal')?0.75:1;
  const price=base=>Math.round(base*priceMul);
  G.shop={ cards:draftChoices(3).map(id=>({id,price:price(CARDS[id].rarity==='rare'?150:CARDS[id].rarity==='uncommon'?95:60),sold:false})),
    charm:(()=>{const id=randomCharm();return id?{id,price:price(140),sold:false}:null;})(),
    potion:{id:pick(Object.keys(POTIONS)),price:price(45),sold:false},
    removePrice:price(75), removed:false };
  G.screen='shop'; render();
}
const MIRAGES=[
  { icon:'🌴', title:'The Singing Oasis', text:'Water that hums in hijaz. Drink deep, or bottle the song to sell?',
    choices:[{label:'Drink: heal 18 HP',fn:()=>{healPlayer(18);return 'Cool, sweet, endless. +18 HP.';}},
             {label:'Bottle it: gain 70 gold, take Sunstroke',fn:()=>{G.gold+=70;G.deck.push({id:'sunstroke',up:false});return '+70 gold. Your head pounds.';}}]},
  { icon:'🗿', title:'The Buried Sphinx', text:'One eye is a ruby. The other is watching you decide.',
    choices:[{label:'Pry the ruby: gain a charm, lose 9 HP',fn:()=>{G.hp-=9;const c=grantCharm(randomCharm());return c?`You gain ${CHARMS[c].icon} ${CHARMS[c].name}. It cost blood.`:'Nothing but dust.';}},
             {label:'Bow and pass: heal 8 HP',fn:()=>{healPlayer(8);return 'The sphinx approves. +8 HP.';}}]},
  { icon:'🧞', title:'A Djinn of Small Wishes', text:'"One wish. Small. I am union, after all."',
    choices:[{label:'Wish for strength: upgrade a random card',fn:()=>{const c=pick(G.deck.filter(c=>!c.up&&CARDS[c.id].up));if(c)c.up=true;return c?`${CARDS[c.id].name} is upgraded!`:'Nothing to upgrade.';}},
             {label:'Wish for gold: gain 55 gold',fn:()=>{G.gold+=55;return 'Coins rain, briefly. +55 gold.';}}]},
  { icon:'🏜️', title:'The Glass Dune', text:'Lightning fused this dune into a mirror that shows a stronger you.',
    choices:[{label:'Shatter it: draft a rare card, lose 6 HP',fn:()=>{G.hp-=6;const rares=DRAFT_POOL.filter(id=>CARDS[id].rarity==='rare');const id=pick(rares);G.deck.push({id,up:false});return `You take ${CARDS[id].icon} ${CARDS[id].name}.`;}},
             {label:'Rest in its shade: heal 12 HP',fn:()=>{healPlayer(12);return 'Shade is wealth here. +12 HP.';}}]},
];
function openMirage(){ G.event={...pick(MIRAGES),result:null}; G.screen='mirage'; render(); }

/* ================= rendering ================= */
function cardHTML(inst,opts={}){
  const def=cardDef(inst);
  const cls=['card',def.type.toLowerCase()];
  if(opts.playable) cls.push('playable');
  if(opts.selected) cls.push('selected');
  if(opts.unaffordable) cls.push('unaffordable');
  return `<div class="${cls.join(' ')}" ${opts.attrs||''} title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.cost>9?'✕':def.cost}</div>
    ${opts.key?`<div class="key">${opts.key}</div>`:''}
    <div class="cname">${esc(def.name)}</div><div class="cicon">${def.icon}</div>
    <div class="ctype">${def.type}</div><div class="ctext">${esc(def.text)}</div>
    <div class="rarity">${def.rarity}${inst.up?' · upgraded':''}</div></div>`;
}
function badgesHTML(o,isPlayer){
  const b=[];
  if(o.block>0)b.push(`<span class="badge">🛡️ ${o.block}</span>`);
  if(o.strength)b.push(`<span class="badge">💪 ${o.strength} Str</span>`);
  if(isPlayer&&o.dex)b.push(`<span class="badge">🎐 ${o.dex} Dex</span>`);
  if(isPlayer&&(o.thorns+o.thornsTurn))b.push(`<span class="badge">🌵 ${o.thorns+o.thornsTurn} Thorns</span>`);
  if(o.poison>0)b.push(`<span class="badge">☠️ ${o.poison} Poison</span>`);
  if(o.vuln>0)b.push(`<span class="badge">💥 ${o.vuln} Vuln</span>`);
  if(o.weak>0)b.push(`<span class="badge">🌀 ${o.weak} Weak</span>`);
  if(isPlayer&&o.regen)b.push(`<span class="badge">🦅 Regen ${o.regen}</span>`);
  return b.join('');
}
function renderTop(){
  $('#deckcount').textContent=G.deck.length;
  const row=G.pos?nodeById(G.rows,G.pos).row+1:0;
  $('#runstats').innerHTML=
    `<span class="pill">❤️ <b>${G.hp}/${G.maxHp}</b> HP</span>
     <span class="pill">🪙 <b>${G.gold}</b> gold</span>
     <span class="pill">🗺️ Row <b>${row}/10</b></span>
     <span class="pill">🌞 Charms <b>${G.charms.length}</b></span>
     <span class="pill">🧪 Waterskins <b>${G.potions.length}/3</b></span>
     <span class="pill">🎲 Seed <b>${G.seed}</b></span>`;
}
function charmsHTML(clickablePotions){
  const cs=G.charms.map(id=>`<span class="charm" title="${esc(CHARMS[id].name)}: ${esc(CHARMS[id].text)}">${CHARMS[id].icon} ${esc(CHARMS[id].name)}</span>`).join('');
  const ps=G.potions.map((id,i)=>`<span class="charm ${clickablePotions?'potion':''}" data-potion="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}">${POTIONS[id].icon} ${esc(POTIONS[id].name)}</span>`).join('');
  return `<div id="charms">${cs}${ps}</div>`;
}
function render(){
  if(suppressRender||!G) return;
  renderTop();
  const st=$('#stage');
  if(G.screen==='title') st.innerHTML=`
    <div class="panel"><h1>☀️ SUNGRAIN CARAVAN</h1>
    <p><b>A roguelike deckbuilder of the solar dunes.</b> Lead your spice caravan across
    <b>10 rows</b> of branching stops — battles, elites, camps, oasis shops and mirages —
    draft a deck from <b>${DRAFT_POOL.length} cards</b>, collect caravan charms, and kill
    <b>🌑 THE ECLIPSE DJINN</b> before the sun goes out.</p>
    <p>🔥 <b>HEAT:</b> attacks stoke Heat; at <b>5 Heat</b> a <b>Solar Flare</b> erupts for
    10 damage to ALL enemies. Some cards spend Heat for huge payoffs.<br>
    🌪️ <b>Sandstorm forecast:</b> every 3rd turn a storm hits everyone for 4 — plan Block around it.<br>
    ⚔️ Every enemy <b>telegraphs its intent</b> above its head. No guesses, only plans.</p>
    <p>Click cards (or keys <span class="kbd">1–9</span>), click a target, <span class="kbd">E</span> ends the turn,
    <span class="kbd">H</span> help, <span class="kbd">M</span> mute.</p>
    <button class="bigbtn" id="start">🐪 Lead the caravan</button>
    <button class="smallbtn" id="title-help">How to play</button></div>`;
  else if(G.screen==='map') st.innerHTML=mapHTML();
  else if(G.screen==='combat') st.innerHTML=combatHTML();
  else if(G.screen==='reward') st.innerHTML=rewardHTML();
  else if(G.screen==='shop') st.innerHTML=shopHTML();
  else if(G.screen==='camp') st.innerHTML=campHTML();
  else if(G.screen==='mirage') st.innerHTML=mirageHTML();
  else if(G.screen==='victory') st.innerHTML=`
    <div class="panel"><h1>🌅 THE SUN RETURNS</h1>
    <p>The Eclipse Djinn unravels into ribbons of dawn. Your caravan crosses the last
    dune with <b>${G.hp} HP</b>, <b>${G.gold} gold</b>, a deck of <b>${G.deck.length} cards</b>,
    <b>${G.charms.length} charms</b>, <b>${G.kills} kills</b> and <b>${G.flares} Solar Flares</b>.</p>
    <p>Seed ${G.seed} — share it: <span class="kbd">?seed=${G.seed}</span></p>
    <button class="bigbtn" id="again">↻ New caravan</button></div>`;
  else if(G.screen==='defeat') st.innerHTML=`
    <div class="panel"><h1>🏜️ BURIED IN SAND</h1>
    <p>The caravan stops at row <b>${G.pos?nodeById(G.rows,G.pos).row+1:1}/10</b> with
    <b>${G.kills} kills</b>, <b>${G.cardsPlayed} cards played</b> and <b>${G.flares} Solar Flares</b>.
    The dunes keep the rest.</p>
    <button class="bigbtn" id="again">↻ New caravan</button></div>`;
  bind();
}
function mapHTML(){
  const avail=new Set(availableNodes().map(n=>n.id));
  const W=980,H=560; let lines='',nodes='';
  const xy=n=>[90+(n.cols===1?0.5:n.col/(n.cols-1))*800, H-46-n.row*(H-92)/9];
  for(const row of G.rows) for(const n of row) for(const nx of n.next){
    const m=nodeById(G.rows,nx),[x1,y1]=xy(n),[x2,y2]=xy(m);
    lines+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${avail.has(nx)&&n.id===G.pos?'#fff3b0':'rgba(90,44,0,.55)'}" stroke-width="${avail.has(nx)&&n.id===G.pos?5:3}" stroke-dasharray="7 6"/>`;
  }
  for(const row of G.rows) for(const n of row){
    const [x,y]=xy(n), meta=NODE_META[n.kind];
    nodes+=`<div class="node ${n.kind} ${avail.has(n.id)?'avail':''} ${n.done?'done':''} ${n.id===G.pos?'current':''}"
      style="left:${x/W*100}%;top:${y/H*100}%" data-node="${n.id}" title="Row ${n.row+1}: ${meta.label}">${meta.icon}<small>${n.kind==='boss'?'BOSS':meta.label}</small></div>`;
  }
  return `<div id="mapwrap"><h2>🗺️ The Dune Road — choose your next stop</h2>
    <div style="font-weight:bold">⚔️ Battle · 👑 Elite (charm!) · 🏕️ Camp (heal/upgrade) · 🏺 Oasis Shop · 🌴 Mirage · 💰 Cache · 🌑 Boss on row 10</div>
    ${charmsHTML(false)}
    <div id="map"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>${nodes}</div></div>`;
}
function combatHTML(){
  const C=G.combat;
  C.foes.forEach((f,i)=>{ if(!f.uid) f.uid='f'+i; });
  const stormIn = 3-((C.turn-1)%3);
  const forecast = C.turn%3===0 ? '🌪️ SANDSTORM THIS TURN — 4 dmg to all!'
    : `🌪️ Sandstorm forecast: in ${stormIn} turn${stormIn>1?'s':''} (4 dmg to all)`;
  const foes=aliveFoes().map(f=>{
    const move=f.moves[f.moveIdx%f.moves.length];
    const intent=intentLabel(move,f);
    const cls=move.k==='guard'?'guard':(move.k==='buff'||move.k==='debuff')?'buff':'';
    const targetable=(G.sel!==null||G.selPotion!==null)?'targetable':'';
    return `<div class="fighter ${f.boss?'boss':''} ${targetable}" id="fighter-${f.uid}" data-foe="${f.uid}">
      <div class="intent ${cls}" title="Intent: next move">${intent}</div>
      <div class="sprite">${f.icon}</div>
      <div class="fname">${f.elite?'👑 ':''}${esc(f.name)}</div>
      <div class="hpbar"><i style="width:${Math.max(0,f.hp/f.maxHp*100)}%"></i><span>${f.hp}/${f.maxHp} HP</span></div>
      <div class="badges">${badgesHTML(f,false)}</div></div>`;
  }).join('');
  const hand=C.hand.map((inst,i)=>{
    const def=cardDef(inst), afford=!def.unplayable&&def.cost<=C.energy;
    const rot=(i-(C.hand.length-1)/2)*3.2, lift=Math.abs(i-(C.hand.length-1)/2)*7;
    return `<div style="transform:rotate(${rot}deg) translateY(${lift}px)">${cardHTML(inst,{
      playable:afford, unaffordable:!afford, selected:G.sel===i, key:i+1,
      attrs:`data-hand="${i}"`})}</div>`;
  }).join('');
  const heatPips='🔥'.repeat(Math.min(5,C.heat))+'·'.repeat(Math.max(0,5-C.heat));
  return `<div id="combat">
    <div id="battlehead"><span>${C.kind==='boss'?'🌑 BOSS':C.kind==='elite'?'👑 ELITE':'⚔️ BATTLE'} · Row ${C.row+1}/10 · Turn ${C.turn}</span>
      <span class="forecast">${forecast}</span>
      <span>☀️ Flare at 5 Heat: 10 dmg to ALL</span></div>
    ${charmsHTML(true)}
    <div id="arena">
      <div id="hero"><div class="fighter" id="fighter-hero">
        <div class="intent buff">🧕 You</div><div class="sprite">🧕</div>
        <div class="fname">Caravan Leader</div>
        <div class="hpbar hero"><i style="width:${Math.max(0,G.hp/G.maxHp*100)}%"></i><span>${G.hp}/${G.maxHp} HP</span></div>
        <div class="badges">${badgesHTML(C.p,true)}</div></div></div>
      <div id="foes">${foes}</div>
    </div>
    <div id="log">${esc(G.log)}</div>
    <div id="handbar">
      <div class="pile"><div class="stack">🂠</div>Draw<br>${C.drawPile.length}</div>
      <div id="energy"><div class="orb">${C.energy}</div><div class="elabel">Energy</div></div>
      <div id="heat"><div class="pips">${heatPips}</div><div class="elabel">Heat ${C.heat}/5</div></div>
      <div id="hand">${hand||'<div style="font-weight:bold;font-size:18px">Hand empty — end the turn (E)</div>'}</div>
      <div class="pile"><div class="stack">♻️</div>Discard<br>${C.discard.length}</div>
      <button id="endturn">End Turn ⏭<br><small>(E)</small></button>
    </div></div>`;
}
function rewardHTML(){
  const R=G.reward;
  const extras=[`🪙 +${R.gold} gold`,
    R.charm?`${CHARMS[R.charm].icon} Charm: <b>${esc(CHARMS[R.charm].name)}</b> — ${esc(CHARMS[R.charm].text)}`:'',
    R.potion?`${POTIONS[R.potion].icon} Waterskin: <b>${esc(POTIONS[R.potion].name)}</b>`:''].filter(Boolean).join('<br>');
  return `<div class="panel"><h2>${R.kind==='cache'?'💰 Buried cache!':R.kind==='elite'?'👑 Elite defeated!':'⚔️ Victory!'}</h2>
    <p>${extras}</p><p><b>Draft 1 card</b> into your deck (${G.deck.length} cards), or skip:</p>
    <div class="cardrow">${R.cards.map((id,i)=>cardHTML({id,up:false},{playable:true,attrs:`data-draft="${i}"`})).join('')}</div>
    <button class="smallbtn" id="skip-draft">Skip draft (+8 gold)</button></div>`;
}
function shopHTML(){
  const S=G.shop;
  return `<div class="panel" style="max-width:1020px"><h2>🏺 Oasis Shop</h2>
    <p>🪙 You have <b>${G.gold} gold</b>${hasCharm('merchantSeal')?' · Merchant Seal: −25%':''}. Deck: ${G.deck.length} cards.</p>
    <div class="shopgrid">${S.cards.map((c,i)=>`<div>${cardHTML({id:c.id,up:false},{playable:!c.sold&&G.gold>=c.price,attrs:`data-shop-card="${i}"`})}
      <div class="price">${c.sold?'SOLD':'🪙 '+c.price}</div></div>`).join('')}
      ${S.charm?`<div style="width:150px"><div style="font-size:56px">${CHARMS[S.charm.id].icon}</div>
        <b>${esc(CHARMS[S.charm.id].name)}</b><br><small>${esc(CHARMS[S.charm.id].text)}</small>
        <div class="price">${S.charm.sold?'SOLD':'🪙 '+S.charm.price}</div>
        <button class="smallbtn" id="buy-charm" ${S.charm.sold||G.gold<S.charm.price?'disabled':''}>Buy charm</button></div>`:''}
      <div style="width:150px"><div style="font-size:56px">${POTIONS[S.potion.id].icon}</div>
        <b>${esc(POTIONS[S.potion.id].name)}</b><br><small>${esc(POTIONS[S.potion.id].text)}</small>
        <div class="price">${S.potion.sold?'SOLD':'🪙 '+S.potion.price}</div>
        <button class="smallbtn" id="buy-potion" ${S.potion.sold||G.gold<S.potion.price||G.potions.length>=3?'disabled':''}>Buy waterskin</button></div>
    </div>
    <button class="smallbtn" id="shop-remove" ${S.removed||G.gold<S.removePrice?'disabled':''}>✂️ Remove a card from deck — 🪙 ${S.removePrice}</button>
    <button class="bigbtn" id="leave-shop">🐪 Back to the road</button>
    <div id="shop-remove-list"></div></div>`;
}
function campHTML(){
  const healAmt=Math.round(G.maxHp*0.3);
  return `<div class="panel" style="max-width:1020px"><h2>🏕️ Caravan Camp</h2>
    <p>❤️ ${G.hp}/${G.maxHp} HP · Deck ${G.deck.length} cards. Rest, or hone one card forever:</p>
    <button class="bigbtn" id="camp-heal">🌙 Rest: heal ${healAmt} HP</button>
    <div class="cardrow" style="max-height:46vh;overflow:auto;padding:14px 4px">
    ${G.deck.map((c,i)=>CARDS[c.id].up&&!c.up?cardHTML(c,{playable:true,attrs:`data-upgrade="${i}"`}):'').join('')||'<p>No upgradable cards.</p>'}
    </div></div>`;
}
function mirageHTML(){
  const E=G.event;
  return `<div class="panel"><div style="font-size:72px">${E.icon}</div><h2>${esc(E.title)}</h2>
    <p>${esc(E.text)}</p>
    ${E.result?`<p><b>${esc(E.result)}</b></p><button class="bigbtn" id="mirage-leave">🐪 Back to the road</button>`
      :E.choices.map((c,i)=>`<button class="bigbtn" data-mirage="${i}" style="font-size:17px">${esc(c.label)}</button>`).join('')}
    </div>`;
}
function showHelp(){
  const o=$('#overlay'); o.hidden=false;
  o.innerHTML=`<div class="panel" style="text-align:left"><h2>☀️ How to play Sungrain Caravan</h2>
  <div class="listbox">
  <p><b>Goal:</b> cross 10 rows of branching stops and kill 🌑 THE ECLIPSE DJINN. Death is permanent; every seed is a new road (<span class="kbd">?seed=42</span>).</p>
  <p><b>Combat:</b> you have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card (or press <span class="kbd">1–9</span>), then click a target if asked. <span class="kbd">E</span> ends the turn. Block absorbs damage and resets each turn. <b>Vulnerable</b> = +50% damage taken, <b>Weak</b> = −25% damage dealt, <b>Poison</b> ticks down each enemy phase, <b>Strength/Dexterity</b> buff attacks/Block.</p>
  <p><b>🔥 Heat &amp; Solar Flare:</b> attacks and Kindle stoke Heat. At <b>5 Heat</b> a flare deals 10 to ALL enemies. Solar Lance and Heat Sink spend Heat instead — choose your moment.</p>
  <p><b>🌪️ Sandstorm:</b> every 3rd turn, 4 damage to everyone (Block helps). The forecast banner counts it down.</p>
  <p><b>Intents:</b> the badge above each enemy is its next move, damage already counting Strength and Weak. Guard, buff, debuff, poison, summon and Sunstroke curses are all telegraphed.</p>
  <p><b>Road:</b> ⚔️ battle (draft 1 of 3) · 👑 elite (draft + charm) · 🏕️ camp (heal 30% or upgrade a card) · 🏺 shop (cards/charm/waterskin/card removal) · 🌴 mirage (gamble) · 💰 cache · 🌑 boss. Charms are permanent; waterskins are clickable in battle.</p>
  <p><b>Keys:</b> <span class="kbd">1–9</span> card · <span class="kbd">E</span> end turn · <span class="kbd">H</span> help · <span class="kbd">M</span> mute · <span class="kbd">Esc</span> cancel/close.</p>
  </div><div style="text-align:center"><button class="bigbtn" id="close-overlay">Close</button></div></div>`;
  $('#close-overlay').onclick=()=>o.hidden=true;
}
function showDeck(){
  const o=$('#overlay'); o.hidden=false;
  const sorted=[...G.deck].sort((a,b)=>CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  o.innerHTML=`<div class="panel"><h2>🂠 Your deck (${G.deck.length} cards)</h2>
    <div class="cardrow" style="max-height:62vh;overflow:auto;padding:14px 4px">${sorted.map(c=>cardHTML(c)).join('')}</div>
    <p>${G.charms.length?'Charms: '+G.charms.map(id=>CHARMS[id].icon+' '+esc(CHARMS[id].name)).join(' · '):'No charms yet — beat an elite 👑'}</p>
    <button class="bigbtn" id="close-overlay">Close</button></div>`;
  $('#close-overlay').onclick=()=>o.hidden=true;
}

/* ================= input ================= */
function tryPlayHand(i){
  const C=G.combat; if(!C) return;
  const inst=C.hand[i]; if(!inst) return;
  const def=cardDef(inst);
  if(def.unplayable){ toast('🥵 Sunstroke is unplayable'); return; }
  if(def.cost>C.energy){ toast('☀️ Not enough Energy'); return; }
  if(needsTarget(def)){
    const foes=aliveFoes();
    if(foes.length===1) playCard(i,foes[0]);
    else { G.sel=G.sel===i?null:i; G.selPotion=null; G.log=`🎯 Choose a target for ${def.name}`; render(); }
  } else playCard(i,null);
}
function bind(){
  const on=(sel,fn)=>{ const el=$(sel); if(el) el.onclick=fn; };
  on('#start',()=>{ sfx.draft(); G.screen='map'; render(); });
  on('#title-help',showHelp);
  on('#again',()=>{ newRun(ri(1,999999)); G.screen='map'; render(); });
  on('#endturn',()=>endTurn());
  on('#skip-draft',()=>{ G.gold+=8; G.screen='map'; render(); });
  on('#leave-shop',()=>{ G.screen='map'; render(); });
  on('#mirage-leave',()=>{ if(G.hp<=0){G.screen='defeat';} else G.screen='map'; render(); });
  on('#camp-heal',()=>{ healPlayer(Math.round(G.maxHp*0.3)); sfx.potion(); G.screen='map'; render(); });
  on('#buy-charm',()=>{ const s=G.shop.charm; if(s&&!s.sold&&G.gold>=s.price){ G.gold-=s.price; s.sold=true; grantCharm(s.id); sfx.coin(); render(); } });
  on('#buy-potion',()=>{ const s=G.shop.potion; if(!s.sold&&G.gold>=s.price&&G.potions.length<3){ G.gold-=s.price; s.sold=true; G.potions.push(s.id); sfx.coin(); render(); } });
  on('#shop-remove',()=>{
    $('#shop-remove-list').innerHTML='<p><b>Click a card to remove it forever:</b></p><div class="cardrow" style="max-height:40vh;overflow:auto;padding:12px 4px">'
      +G.deck.map((c,i)=>cardHTML(c,{playable:true,attrs:`data-remove="${i}"`})).join('')+'</div>';
    document.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{
      G.deck.splice(+el.dataset.remove,1); G.gold-=G.shop.removePrice; G.shop.removed=true; sfx.coin(); render(); });
  });
  document.querySelectorAll('[data-node]').forEach(el=>el.onclick=()=>{
    const node=nodeById(G.rows,el.dataset.node);
    if(availableNodes().some(n=>n.id===node.id)){ sfx.click(); travelTo(node); }
  });
  document.querySelectorAll('[data-hand]').forEach(el=>el.onclick=()=>tryPlayHand(+el.dataset.hand));
  document.querySelectorAll('[data-foe]').forEach(el=>el.onclick=()=>{
    const foe=G.combat.foes.find(f=>f.uid===el.dataset.foe);
    if(G.sel!==null) playCard(G.sel,foe);
    else if(G.selPotion!==null) usePotion(G.selPotion,foe);
  });
  document.querySelectorAll('[data-potion]').forEach(el=>el.onclick=()=>{
    if(G.screen!=='combat') return;
    const i=+el.dataset.potion, def=POTIONS[G.potions[i]];
    if(def.target){ const foes=aliveFoes();
      if(foes.length===1) usePotion(i,foes[0]);
      else { G.selPotion=i; G.sel=null; G.log=`🎯 Choose a target for ${def.name}`; render(); } }
    else usePotion(i,null);
  });
  document.querySelectorAll('[data-draft]').forEach(el=>el.onclick=()=>{
    const id=G.reward.cards[+el.dataset.draft]; G.deck.push({id,up:false});
    sfx.draft(); toast(`${CARDS[id].icon} ${CARDS[id].name} added to your deck`); G.screen='map'; render();
  });
  document.querySelectorAll('[data-shop-card]').forEach(el=>el.onclick=()=>{
    const c=G.shop.cards[+el.dataset.shopCard];
    if(!c.sold&&G.gold>=c.price){ G.gold-=c.price; c.sold=true; G.deck.push({id:c.id,up:false}); sfx.coin(); render(); }
  });
  document.querySelectorAll('[data-upgrade]').forEach(el=>el.onclick=()=>{
    const c=G.deck[+el.dataset.upgrade]; c.up=true; sfx.draft();
    toast(`⬆️ ${CARDS[c.id].name}+ upgraded`); G.screen='map'; render();
  });
  document.querySelectorAll('[data-mirage]').forEach(el=>el.onclick=()=>{
    const ch=G.event.choices[+el.dataset.mirage]; G.event.result=ch.fn(); sfx.coin();
    if(G.hp<=0){ G.hp=0; G.screen='defeat'; } render();
  });
}
document.addEventListener('keydown',e=>{
  if(!G) return;
  const k=e.key.toLowerCase();
  if(k==='m'){ $('#btn-mute').textContent=toggleMute()?'🔇':'🔊'; return; }
  if(k==='h'){ showHelp(); return; }
  if(k==='escape'){ $('#overlay').hidden=true; G.sel=null; G.selPotion=null; render(); return; }
  if(G.screen==='combat'){
    if(k==='e') endTurn();
    else if(/^[1-9]$/.test(k)) tryPlayHand(+k-1);
  }
});
$('#btn-help').onclick=showHelp;
$('#btn-deck').onclick=showDeck;
$('#btn-mute').onclick=()=>{ $('#btn-mute').textContent=toggleMute()?'🔇':'🔊'; };
$('#btn-new').onclick=()=>{ newRun(ri(1,999999)); G.screen='map'; render(); };
$('#overlay').addEventListener('click',e=>{ if(e.target.id==='overlay') e.target.hidden=true; });

/* ================= screenshot staging & bot ================= */
function stageShot(name,seed){
  newRun(seed);
  // a mid-run caravan: grown deck, charms, waterskins, gold
  G.deck.push({id:'solarLance',up:true},{id:'dustDevil',up:false},{id:'battleDrums',up:false},
    {id:'shadeCloak',up:true},{id:'scorpionSting',up:false},{id:'flareNova',up:false});
  ['sunstone','brassCompass','oasisFlask','caravanBanner'].forEach(grantCharm);
  G.potions=['fireOil','healingTea','swiftTonic']; G.gold=187; G.hp=63;
  if(name==='map'){
    G.rows[0][0].done=true; G.pos=G.rows[0][0].id;
    // walk a plausible path so the road shows progress + choices
    for(let r=1;r<=4;r++){ const avail=availableNodes();
      const nxt=avail[Math.min(1,avail.length-1)]; nxt.done=true; G.pos=nxt.id; }
    G.screen='map';
  } else if(name==='reward'){
    G.pos=G.rows[5][0].id; G.reward={ gold:24, charm:'eclipseLens', potion:'venomFlask',
      cards:['solarLance','phoenixHeart','sandstormCall'], kind:'elite' };
    grantCharm('eclipseLens'); G.screen='reward';
  } else if(name==='boss'){
    G.pos=G.rows[9][0].id; G.rows[9][0].done=true;
    startCombat('boss',9);
    const C=G.combat;
    C.foes.push(makeFoe('sunCultist',9)); C.foes[1].uid='f1';
    C.foes[0].hp=121; C.foes[0].vuln=2; C.foes[0].poison=4; C.foes[0].moveIdx=1; // telegraphs 11×2
    C.turn=4; C.heat=4; C.energy=3; C.p.block=9; C.p.strength=2;
    C.hand=[{id:'eclipseEdge',up:false},{id:'solarLance',up:true},{id:'caravanWall',up:false},
      {id:'kindle',up:false},{id:'twinFangs',up:false},{id:'sunSalve',up:false}];
    G.log='🌑 The Djinn telegraphs 11×2 — Heat 4/5: one more attack triggers a Solar Flare!';
  } else { // combat cover: dense, readable, mid-fight
    G.pos=G.rows[5][0].id;
    startCombat('battle',5);
    const C=G.combat;
    C.foes=[makeFoe('cactusBrute',5),makeFoe('sunCultist',5),makeFoe('sandScorpion',5)];
    C.foes.forEach((f,i)=>f.uid='f'+i);
    C.foes[0].hp=31; C.foes[0].vuln=2; C.foes[0].moveIdx=0;
    C.foes[1].hp=22; C.foes[1].strength=3; C.foes[1].moveIdx=1;
    C.foes[2].hp=18; C.foes[2].poison=5; C.foes[2].moveIdx=1;
    C.turn=3; C.heat=4; C.energy=3; C.p.block=8; C.p.strength=2; C.p.thorns=3;
    C.hand=[{id:'flareNova',up:false},{id:'solarLance',up:true},{id:'shadeCloak',up:true},
      {id:'scorpionSting',up:false},{id:'kindle',up:false},{id:'dustDevil',up:false}];
    G.log='☀️ Heat 4/5 — Kindle or any attack erupts a Solar Flare (10 to ALL)! Intents: 11 · 12 · 8';
  }
  render();
}
function botRun(seed){
  newRun(seed); suppressRender=true; G.screen='map';
  let steps=0;
  const cardScore=id=>{ const d=CARDS[id];
    return (d.dmg||0)*(d.hits||1)+(d.aoe?12:0)+(d.block||0)*0.8+(d.poison||0)*1.2
      +(d.power?10:0)+(d.heal||0)*0.7+(d.draw||0)*4+(d.energy||0)*5-(d.cost*2); };
  while(steps++<600 && G.screen!=='victory' && G.screen!=='defeat'){
    if(G.screen==='map'){
      const avail=availableNodes(); if(!avail.length) break;
      const hpFrac=G.hp/G.maxHp;
      const pref=n=> n.kind==='boss'?100 : n.kind==='camp'?(hpFrac<0.62?90:20)
        : n.kind==='elite'?(hpFrac>0.55?70:5) : n.kind==='cache'?60
        : n.kind==='shop'?(G.gold>90?55:15) : n.kind==='mirage'?40 : 50;
      travelTo([...avail].sort((a,b)=>pref(b)-pref(a))[0]);
    } else if(G.screen==='combat'){
      let guard=0;
      while(G.screen==='combat' && guard++<40){
        const C=G.combat;
        // drink healing tea when hurt
        const tea=G.potions.indexOf('healingTea');
        if(tea>=0 && G.hp<G.maxHp*0.4){ usePotion(tea,null); continue; }
        const oil=G.potions.findIndex(id=>POTIONS[id].target);
        if(oil>=0 && aliveFoes().some(f=>f.hp>40)){ usePotion(oil,[...aliveFoes()].sort((a,b)=>b.hp-a.hp)[0]); continue; }
        const tonic=G.potions.indexOf('swiftTonic');
        if(tonic>=0 && C.hand.length<=3){ usePotion(tonic,null); continue; }
        let best=-1,bestScore=-1e9;
        C.hand.forEach((inst,i)=>{ const d=cardDef(inst);
          if(d.unplayable||d.cost>C.energy) return;
          let s=cardScore(inst.id);
          const incoming=aliveFoes().reduce((t,f)=>{const mv=f.moves[f.moveIdx%f.moves.length];return t+(mv.k==='atk'?mv.d*(mv.h||1):0);},0);
          if(d.block) s+= incoming>12?8: incoming>0?2:-6;
          if(s>bestScore){bestScore=s;best=i;} });
        if(best<0) break;
        const def=cardDef(C.hand[best]);
        const target=needsTarget(def)?[...aliveFoes()].sort((a,b)=>a.hp-b.hp)[0]:null;
        if(!playCard(best,target)) break;
      }
      if(G.screen==='combat') endTurn();
    } else if(G.screen==='reward'){
      const best=[...G.reward.cards].sort((a,b)=>cardScore(b)-cardScore(a))[0];
      if(best && cardScore(best)>2) G.deck.push({id:best,up:false}); else G.gold+=8;
      G.screen='map';
    } else if(G.screen==='shop'){
      const S=G.shop;
      const affordable=S.cards.filter(c=>!c.sold&&G.gold>=c.price)
        .sort((a,b)=>cardScore(b.id)-cardScore(a.id))[0];
      if(affordable && cardScore(affordable.id)>8){ G.gold-=affordable.price; affordable.sold=true; G.deck.push({id:affordable.id,up:false}); }
      if(S.charm&&!S.charm.sold&&G.gold>=S.charm.price){ G.gold-=S.charm.price; S.charm.sold=true; grantCharm(S.charm.id); }
      if(!S.removed&&G.gold>=S.removePrice+40){
        const curses=G.deck.findIndex(c=>CARDS[c.id].rarity==='curse');
        const idx=curses>=0?curses:G.deck.findIndex(c=>c.id==='duneGuard'&&!c.up);
        if(idx>=0){ G.deck.splice(idx,1); G.gold-=S.removePrice; S.removed=true; }
      }
      G.screen='map';
    } else if(G.screen==='camp'){
      if(G.hp<G.maxHp*0.66) healPlayer(Math.round(G.maxHp*0.3));
      else { const c=G.deck.find(c=>!c.up&&CARDS[c.id].up); if(c)c.up=true; }
      G.screen='map';
    } else if(G.screen==='mirage'){
      const res=G.event.choices[0].fn(); G.event.result=res;
      G.screen=G.hp<=0?'defeat':'map';
    } else break;
  }
  suppressRender=false;
  const row=G.pos?nodeById(G.rows,G.pos).row+1:0;
  const result={seed,outcome:G.screen,row,hp:G.hp,deck:G.deck.length,charms:G.charms.length,kills:G.kills,flares:G.flares,steps};
  document.title='BOT '+JSON.stringify(result);
  document.body.dataset.bot=JSON.stringify(result);
  render();
  return result;
}

/* ================= boot ================= */
const seedParam=parseInt(params.get('seed')||'',10);
if(params.get('bot')){ botRun(parseInt(params.get('bot'),10)||1); }
else if(params.get('shot')){ stageShot(params.get('shot'), seedParam||7); }
else { newRun(Number.isFinite(seedParam)?seedParam:ri(1,999999)); render(); }
window.SUNGRAIN={ get state(){return G;}, newRun, botRun, stageShot, playCard, endTurn, travelTo };
