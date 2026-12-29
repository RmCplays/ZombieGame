const fs=require('fs'), path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
// 1) mapas: tudo alcançável com as portas abertas
LEVELS.forEach((L,i)=>{ const g=parseMap(L);
  if(L.map.some(r=>r.length!==g.W)) console.log('LARGURA',i+1);
  Object.keys(g.doors).forEach(k=>g.doors[k]=true);
  const d=bfs(g,g.start);
  const bad=g.cells.map((c,j)=>!c.block&&d[j]===Infinity?[c.x,c.y,c.room]:null).filter(Boolean);
  const objs=[...L.obj,...(L.supply||[])].filter(([x,y])=>!g.cells[y*g.W+x].room);
  if(bad.length||g.exit<0||objs.length) console.log('fase',i+1,'inacessível',JSON.stringify(bad),'saida',g.exit,'obj fora de sala',JSON.stringify(objs));
});
// 2) robô: joga partidas para achar erros e medir dificuldade
function bot(g){
  let guard=0;
  while(!g.over && guard++<4000){
    const s=activeOf(g); if(!s){ console.log("sem ativo"); break; }
    if(s.pend.length){ apply(g,{t:'discard',s:s.i,i:-1}); continue; }
    const p=pendingSkill(s); if(p){ apply(g,{t:'skill',s:s.i,k:p.opts[0]}); continue; }
    let ok=false;
    if(!doorTool(s)){ const i=s.inv.findIndex((k,j)=>j>=HANDS&&j<ARMOR&&k&&ITEMS[k].door); if(i>0) ok=apply(g,{t:'swap',s:s.i,i,j:1}); if(ok) continue; }
    for(let sl=0;sl<2&&!ok;sl++){ const W=weapon(s,sl); if(!W) continue; const t=targetsFor(g,s,sl).filter(c=>!sIn(g,c).length||c===s.c&&W.k==='melee'); if(t.length) ok=apply(g,{t:W.k,s:s.i,slot:sl,c:t[0]}); }
    if(!ok) ok=apply(g,{t:'take',s:s.i});
    const m=molotovSlots(s); if(!ok&&m){ const t=targetsFor(g,s,m[0]).filter(c=>c!==s.c&&zIn(g,c).some(z=>z.t==='a')&&!sIn(g,c).length); if(t.length) ok=apply(g,{t:'throw',s:s.i,slot:m[0],c:t[0]}); }
    if(!ok && rnd({seed:guard*7+g.turn})<.3) ok=apply(g,{t:'search',s:s.i});
    if(!ok){ // andar em direção ao objetivo mais próximo
      const full={...g,doors:Object.fromEntries(Object.keys(g.doors).map(k=>[k,true]))};
      const d=bfs(full,s.c); let goals=g.objs.filter(o=>!o.taken).map(o=>o.c);
      const need=goalState(g).some(x=>!x.ok); if(!need) goals=[g.exit]; else if(!goals.length) goals=g.zombies.map(z=>z.c);
      goals.sort((a,b)=>d[a]-d[b]); const goal=goals[0];
      if(goal!==undefined && goal!==s.c){ const dg=bfs(full,goal);
        const n=around(g.W,g.H,s.c).find(n=>open(full,s.c,n)&&dg[n]===dg[s.c]-1);
        if(n!==undefined) ok = open(g,s.c,n)?apply(g,{t:'move',s:s.i,c:n}):apply(g,{t:'door',s:s.i,c:n}); }
    }
    if(!ok) apply(g,{t:'end',s:s.i});
  }
  return g;
}
for(let l=0;l<10;l++){ let w=0,lose=0,stall=0,turns=0,kills=0; const N=+process.env.N||50;
  for(let i=0;i<N;i++){ const g=bot(newGame({level:l,seed:i*977+l,regra:+(process.env.REGRA||4),team:[0,1,2,5].map(c=>({char:c}))}));
    g.over==='win'?w++:g.over==='lose'?lose++:stall++; turns+=g.turn; kills+=g.kills; }
  console.log('fase',l+1,'vit',w,'der',lose,'travou',stall,'turnos',(turns/N).toFixed(1),'mortes-z',(kills/N).toFixed(0)); }
`);
