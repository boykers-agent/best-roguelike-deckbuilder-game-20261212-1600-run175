// map.js — the branching dune road: 10 rows of caravan stops. Row 0 is the
// first fight, row 9 is the Eclipse Djinn. Each node links to 1–2 nodes in
// the next row, so every run is a route-planning decision (elite charm vs
// safe camp vs oasis shop). Node kinds: battle, elite, camp (rest/upgrade),
// shop, mirage (event), cache (treasure), boss.
export const NODE_META = {
  battle:{ icon:'⚔️', label:'Battle' }, elite:{ icon:'👑', label:'Elite' },
  camp:{ icon:'🏕️', label:'Camp' }, shop:{ icon:'🏺', label:'Oasis Shop' },
  mirage:{ icon:'🌴', label:'Mirage' }, cache:{ icon:'💰', label:'Cache' },
  boss:{ icon:'🌑', label:'THE ECLIPSE DJINN' },
};
export function buildMap(rng){
  const rows = [];
  const kindsFor = r => {
    if (r===0) return ['battle'];
    if (r===9) return ['boss'];
    if (r===8) return ['camp','camp','shop'];
    const pool = ['battle','battle','battle','elite','camp','shop','mirage','cache','battle','mirage'];
    const n = 3 + Math.floor(rng()*2); // 3–4 stops per row
    const out = [];
    for (let i=0;i<n;i++) out.push(pool[Math.floor(rng()*pool.length)]);
    if (!out.includes('battle')) out[0]='battle';
    return out;
  };
  for (let r=0;r<10;r++){
    const kinds = kindsFor(r);
    rows.push(kinds.map((kind,i)=>({ id:`${r}-${i}`, row:r, col:i, cols:kinds.length, kind, next:[], done:false })));
  }
  for (let r=0;r<9;r++){
    const cur=rows[r], nxt=rows[r+1];
    cur.forEach((node,i)=>{
      const frac = cur.length===1?0.5:i/(cur.length-1);
      const near = nxt.map((m,j)=>({m,d:Math.abs((nxt.length===1?0.5:j/(nxt.length-1))-frac)})).sort((a,b)=>a.d-b.d);
      node.next.push(near[0].m.id);
      if (near[1] && rng()<0.55) node.next.push(near[1].m.id);
    });
    // guarantee every next-row node is reachable from somewhere
    nxt.forEach(m=>{ if(!cur.some(n=>n.next.includes(m.id))){
      const src=cur[Math.floor(rng()*cur.length)]; src.next.push(m.id); } });
  }
  return rows;
}
export function nodeById(rows,id){ for(const row of rows) for(const n of row) if(n.id===id) return n; return null; }
