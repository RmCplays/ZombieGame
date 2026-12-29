// joga milhares de partidas com ações aleatórias e confere as regras que nunca podem quebrar
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
const falhas={}; const falha=(m,info)=>{ if(!falhas[m]) falhas[m]={n:0,info}; falhas[m].n++; };
let rs=12345; const r=n=>(rs=(rs*1103515245+12345)%2147483648, (rs>>8)%n);
function acoes(g){ const l=[]; if(g.fase) l.push({t:'phase'});
  for(const s of alive(g)){ const p=pendingSkill(s); if(p) p.opts.forEach(k=>l.push({t:'skill',s:s.i,k}));
    if(s.pend.length){ l.push({t:'discard',s:s.i,i:-1},{t:'discard',s:s.i,i:r(SLOTS)}); } }
  const s=activeOf(g); if(!s||s.pend.length) return l; const i=s.i;
  for(const c of neighbors(g,s.c)) l.push({t:'move',s:i,c},{t:'move',s:i,c});
  for(const c of closedDoors(g,s.c)) l.push({t:'door',s:i,c},{t:'door',s:i,c});
  l.push({t:'search',s:i},{t:'search',s:i},{t:'take',s:i},{t:'take',s:i});
  if(!r(8)) l.push({t:'noise',s:i}); if(!r(12)) l.push({t:'end',s:i});
  for(let slot=0;slot<SLOTS;slot++){ const k=s.inv[slot]; if(!k) continue;
    for(const c of targetsFor(g,s,slot)){ const t=ITEMS[k].k; const tipo=(t==='throw'||t==='part')?'throw':t; if(tipo!=='throw'||!r(6)) l.push({t:tipo,s:i,slot,c}); }
    if(ITEMS[k].k==='use') l.push({t:'use',s:i,i:slot}); if(!r(30)) l.push({t:'drop',s:i,i:slot}); }
  for(const o of sIn(g,s.c)) if(o!==s){ l.push({t:'heal',s:i,to:o.i}); if(!r(4)) l.push({t:'trade',s:i,i:r(SLOTS),to:o.i,j:r(SLOTS)}); }
  if(!r(5)) l.push({t:'swap',s:i,i:r(SLOTS),j:r(SLOTS)});
  return l; }
function confere(g,onde){
  for(const s of g.surv){ if(s.hp<0||s.hp>s.max) falha('vida fora do limite',onde); if(s.ap<0) falha('ações negativas',onde);
    if(s.inv.length!==SLOTS) falha('inventário mudou de tamanho',onde); s.inv.forEach((k,j)=>{ if(k&&!ITEMS[k]) falha('item inválido',onde); if(!fits(k,j)) falha('item errado na armadura',onde); });
    if(g.cells[s.c].block) falha('sobrevivente em obstáculo',onde); }
  for(const z of g.zombies) if(g.cells[z.c].block) falha('zumbi em obstáculo',onde+' '+z.t);
  for(const t of Object.keys(ZTYPES)) if(countZ(g,t)>ZTYPES[t].max+(t==='w'?Math.max(DECK.susto,DECK3.susto):0)) falha('zumbis acima do limite',onde);
}
let atacaram=0; let partidas=0, fim={win:0,lose:0,aberta:0}, passos=0;
for(let n=0;n<600;n++){ const level=n%10, qtd=1+r(6), ids=[0,1,2,3,4,5,6,7].sort(()=>r(3)-1).slice(0,qtd);
  const cfg={level,seed:n+1,pausa:n%2===0,regra:n%4===3?3:4,classic:n%7===0,team:ids.map(c=>({char:c}))}; const g=newGame(cfg), feitas=[]; partidas++;
  for(let p=0;p<700&&!g.over;p++){ const l=acoes(g); let ok=false;
    for(let t=0;t<60&&!ok;t++){ const a=l[r(l.length)]; const casas=a&&a.t==='phase'?[...new Set(g.zombies.filter(z=>sIn(g,z.c).length).map(z=>z.c))].map(c=>({c,z:g.zombies.filter(z=>z.c===c).length,quem:sIn(g,c)})):[]; if(a&&apply(g,a)){ for(const k of casas){ if(g.over||k.quem.some(o=>o.hp<=0)) continue; atacaram+=k.z; if(g.fx.filter(e=>e.k==='bite'&&e.c===k.c).length<k.z) falha('zumbi na casa não atacou','seed '+(n+1)); } ok=true; feitas.push(a); } }
    if(!ok){ const s=activeOf(g); if(s&&apply(g,{t:'end',s:s.i})){ feitas.push({t:'end',s:s.i}); ok=true; } }
    if(!ok){ falha('jogo travado','fase '+(level+1)+' seed '+(n+1)+' '+JSON.stringify({fase:g.fase,surv:g.surv.map(s=>[s.hp,s.ap,s.done,s.pend.length])})); break; }
    passos++; confere(g,'fase '+(level+1)+' seed '+(n+1)+' '+JSON.stringify(feitas[feitas.length-1])); }
  fim[g.over||'aberta']++;
  if(n%5===0){ const h=newGame(cfg); feitas.forEach(a=>apply(h,a)); const e=x=>JSON.stringify([x.turn,x.zombies,x.surv,x.over,x.seed]); if(e(g)!==e(h)) falha('repetição diferente','seed '+(n+1)); }
}
console.log('zumbis junto no início da fase',atacaram,'partidas',partidas,'ações',passos,JSON.stringify(fim)); console.log(Object.keys(falhas).length?falhas:'nenhuma regra quebrada');
`);
