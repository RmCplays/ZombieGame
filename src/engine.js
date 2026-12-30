/* Motor de regras, sem DOM. Determinístico: mesma config + mesmas ações = mesmo jogo.
   Isso permite salvar, reproduzir e sincronizar o multiplayer só enviando ações. */
const HANDS = 2, BAG = 6, ARMOR = HANDS+BAG, SLOTS = ARMOR+1; // 0-1 mãos, 2-7 mochila, 8 armadura
const ALERTA = 5; // a quantas casas um zumbi percebe o grupo sem ver nem ouvir
const fits = (k,slot) => slot!==ARMOR || !k || ITEMS[k].k==='armor';

function rnd(g){ let t = (g.seed = (g.seed + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rint = (g,n) => Math.floor(rnd(g)*n);
function shuffle(g,a){ for(let i=a.length-1;i>0;i--){ const j=rint(g,i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const ekey = (a,b) => a<b ? a+'-'+b : b+'-'+a;

/* 'E' maiúsculo é saída; salas da letra E usam 'e' (porta) ou 'F/f' vizinhos. */
const VEICULOS=['car','ambulance','policecar','bus','lift'];
function parseMap(L){
  const H=L.map.length, W=L.map[0].length, cells=[], doors={}, spawns=[]; let exit=-1, start=0;
  L.map.forEach((row,y)=>[...row].forEach((ch,x)=>{
    const i=y*W+x; let room=null;
    const isExit = ch==='E' && (row[x-1]||'').toUpperCase()!=='E' && (row[x+1]||'').toUpperCase()!=='E';
    if(/[a-z]/i.test(ch) && ch!=='S' && !isExit) room=ch.toUpperCase();
    cells.push({x,y,room,block:ch==='#',door:!!room && ch===ch.toLowerCase()});
    if(ch==='S') spawns.push(i); if(isExit) exit=i; if(ch==='@') start=i;
  }));
  const walls={};
  (L.walls||[]).forEach(([dir,at,a,b,vaos])=>{ for(let k=a;k<=b;k++){ if(vaos?.includes(k)) continue;
    const i=dir==='v'?k*W+at:at*W+k, j=dir==='v'?i-1:i-W; if(cells[i].room&&cells[j].room) walls[ekey(i,j)]=true; } });
  cells.forEach((c,i)=>{ if(!c.door) return;
    for(const j of around(W,H,i)) if(!cells[j].room && !cells[j].block) doors[ekey(i,j)]=false; });
  (L.deco||[]).forEach(([t,x,y])=>{ if(VEICULOS.includes(t)){ const c=cells[y*W+x]; c.block=true; c.car=true; } });
  return {W,H,cells,doors,walls,spawns,exit,start};
}
function around(W,H,i){ const x=i%W,y=(i/W)|0,r=[];
  if(y>0)r.push(i-W); if(x<W-1)r.push(i+1); if(y<H-1)r.push(i+W); if(x>0)r.push(i-1); return r; }

/* passagem aberta entre duas zonas vizinhas */
function open(g,a,b,visao){ const A=g.cells[a],B=g.cells[b], tampa=c=>c.block&&!(visao&&c.car); if(tampa(A)||tampa(B)||g.walls[ekey(a,b)]) return false;
  if(A.room===B.room) return true; return g.doors[ekey(a,b)]===true; }
const neighbors = (g,i) => around(g.W,g.H,i).filter(j=>open(g,i,j));
const closedDoors = (g,i) => around(g.W,g.H,i).filter(j=>g.doors[ekey(i,j)]===false);

/* linha de visão: reta, até parede, obstáculo ou porta fechada (curta no escuro) */
function distLine(g,a,b){
  if(a===b) return 0;
  const A=g.cells[a],B=g.cells[b]; if(A.x!==B.x && A.y!==B.y) return -1;
  const step = A.x===B.x ? (B.y>A.y?g.W:-g.W) : (B.x>A.x?1:-1);
  let c=a, d=0;
  if(B.block) return -1;
  while(c!==b){ const n=c+step; if(!open(g,c,n,true)) return -1; c=n; d++; }
  if(g.dark && d>2) return -1;
  return d;
}
function bfs(g,from){ const d=new Array(g.cells.length).fill(Infinity); d[from]=0; const q=[from];
  for(let h=0;h<q.length;h++) for(const n of neighbors(g,q[h])) if(d[n]===Infinity){ d[n]=d[q[h]]+1; q.push(n); }
  return d; }

const alive = g => g.surv.filter(s=>s.hp>0);
const zIn = (g,c) => g.zombies.filter(z=>z.c===c);
const sIn = (g,c) => alive(g).filter(s=>s.c===c);
const has = (s,k) => s.skills.includes(k);
const levelOf = xp => xp>=LEVELS_XP[3]?3 : xp>=LEVELS_XP[2]?2 : xp>=LEVELS_XP[1]?1 : 0;
const danger = g => Math.max(0,...alive(g).map(s=>levelOf(s.xp)));
const nivelAcao = s => s.regra>=4?2:1; // nível que dá +1 ação
const maxAp = s => 3 + (levelOf(s.xp)>=nivelAcao(s)?1:0) + (has(s,'acaoExtra')?1:0);
const log = (g,m) => { g.log.push(m); if(g.log.length>60) g.log.shift(); };
const fx = (g,e) => g.fx.push(e);

function newGame(cfg){
  const L=LEVELS[cfg.level], m=parseMap(L);
  const g={ ...m, level:cfg.level, seed:cfg.seed|0, classic:!!cfg.classic, primeiro:0, pausa:!!cfg.pausa, regra:cfg.regra|0, fase:false, ultimo:0, dark:!!L.dark, types:L.types, threat:L.threat,
    turn:1, over:null, zombies:[], nextZ:1, noise:{}, deck:[], discard:[], kills:0, got:0, bossKills:0, bossOut:false,
    log:[], fx:[], visited:{}, objs:[] };
  g.deck=shuffle(g,fullDeck(g));
  const at=([x,y])=>y*g.W+x;
  g.objs = L.obj.map(p=>({c:at(p),taken:false}));
  (L.supply||[]).forEach(p=>g.objs.push({c:at(p),taken:false,supply:true}));
  g.surv = cfg.team.map((t,i)=>{ const C=CHARS[t.char];
    const inv=new Array(SLOTS).fill(null); C.start.forEach((k,j)=>inv[j]=k);
    const s={i,regra:g.regra,char:t.char,owner:t.owner||null,c:g.start,xp:0,hp:0,max:0,inv,skills:[C.blue],picked:{},ap:3,done:false,pend:[],used:{},kills:0,mortos:{},armas:{}};
    s.max=s.hp=3+(C.blue==='duro'?1:0); return s; });
  if(!g.surv.some(s=>s.inv.some(k=>k && ITEMS[k].door))){
    const s=g.surv[0]; s.inv[s.inv.indexOf(null)]='peDeCabra'; }
  g.itens={}; for(const s of g.surv) for(const k of s.inv) if(k) g.itens[k]=1; // para o catálogo
  g.spawns=placeSpawns(g,[g.exit, ...g.objs.filter(o=>!o.supply).map(o=>o.c)]);
  // primeiro surgimento
  g.spawns.forEach(c=>spawnCard(g,c,0,true));
  log(g,T('Fase {0}: {1}',cfg.level+1,L.name));
  if(L.boss){ const far=bfs(g,g.start); addZ(g,'a',[...g.spawns].sort((a,b)=>far[b]-far[a])[0],1); }
  g.fx=[];
  return g;
}

/* ---------- surgimento ---------- */
/* Entradas espalhadas pelo mapa: uma perto da saída e de cada objetivo, o resto o mais longe possível umas
   das outras. Sempre na área aberta e longe de onde o grupo começa. Não usa sorteio: cada fase tem as suas. */
function placeSpawns(g,targets){
  const all={...g, doors:Object.fromEntries(Object.keys(g.doors).map(k=>[k,true]))};
  const fromStart=bfs(all,g.start), dist=(a,b)=>Math.abs(g.cells[a].x-g.cells[b].x)+Math.abs(g.cells[a].y-g.cells[b].y);
  const livres=g.cells.map((c,i)=>i).filter(i=>!g.cells[i].room&&!g.cells[i].block&&i!==g.exit&&fromStart[i]<Infinity&&fromStart[i]>=5&&dist(i,g.start)>=4);
  const spawns=[], gap=i=>spawns.length?Math.min(...spawns.map(s=>dist(s,i))):99;
  const total=g.threat===0?4 : g.W*g.H>=150?7:6; // fase com ameaça 0 tem menos entradas
  let perto=0;
  for(const alvo of targets){
    if(spawns.some(s=>dist(s,alvo)<=3)) continue; // já há uma entrada por perto
    const d=bfs(all,alvo);
    for(const [raio,min] of [[4,5],[5,4],[8,3]]){
      const opts=livres.filter(i=>d[i]>=1&&d[i]<=raio&&gap(i)>=min);
      if(opts.length){ spawns.push(opts.sort((a,b)=>d[a]-d[b]||gap(b)-gap(a)||a-b)[0]); break; }
    }
  }
  perto=spawns.length;
  while(spawns.length<total){
    const best=livres.filter(i=>!spawns.includes(i)).sort((a,b)=>gap(b)-gap(a)||fromStart[b]-fromStart[a]||a-b)[0];
    if(best===undefined||gap(best)<4) break;
    spawns.push(best);
  }
  g.hordas=spawns.slice(0,perto);
  return spawns;
}
function countZ(g,t){ return g.zombies.filter(z=>z.t===t).length; }
function addZ(g,t,c,n,semLimite){
  if(!g.types.includes(t) && t!=='a') t='w';
  for(let k=0;k<n;k++){
    if(!semLimite && countZ(g,t)>=ZTYPES[t].max) return; // limite do tipo no mapa (ninguém ganha ativação extra)
    const z={id:g.nextZ++,t,c}; g.zombies.push(z); fx(g,{k:'spawn',c});
    if(t==='a') g.bossOut=true;
  }
}
function scaled(g,n){ const p=g.surv.length; return p>=4 ? n : p===3 ? Math.max(1,Math.round(n*.8)) : Math.max(1,Math.round(n*.55)); }
// bando: nunca deixa um zumbi surgir sozinho (vêm 2 ou mais, ou nenhum). O Colosso é a exceção.
function bando(g,t,c,n){
  if(g.regra<3) return addZ(g,t,c,n);
  if(!g.types.includes(t)) t='w';
  if(ZTYPES[t].max-countZ(g,t)<2) t='w';
  if(ZTYPES[t].max-countZ(g,t)<2) return;
  addZ(g,t,c,Math.max(2,n));
}
function spawnCard(g,c,lvl,first){
  // o perigo sobe com o XP do grupo e também com o passar dos turnos
  const d=Math.min(3,Math.max(lvl, Math.floor(g.turn/8))), heat=g.threat, p=rnd(g);
  if(first){
    if(g.regra<3) return addZ(g,'w',c,g.hordas.includes(c)?scaled(g,2):1);
    // no começo: toda entrada com horda recebe um bando; das outras, uma sim e uma não
    const k=g.spawns.filter(x=>!g.hordas.includes(x)).indexOf(c);
    return g.hordas.includes(c) || k%2===0 ? bando(g,'w',c,scaled(g,2)) : undefined; }
  const nW=[2,2,3,3][d] + (rnd(g)<.1*heat ? 1:0);
  const nada = g.regra>=3 && g.surv.length<4 ? [.3,.24,.16,.12][d] : .14 - heat*.03;
  if(p < nada) return;
  if(p < .56) return bando(g,'w',c,scaled(g,nW));
  if(p < .72 && g.types.includes('r')) return bando(g,'r',c,scaled(g,[1,2,2,3][d]));
  if(p < .85 && g.types.includes('b')) return bando(g,'b',c,scaled(g,[1,1,2,2][d]));
  if(p < .93) return bando(g,'w',c,scaled(g,nW));
  if(p >= .975 && d>=2 && heat>=2 && !countZ(g,'a')){ log(g,T('O Colosso apareceu!')); return addZ(g,'a',c,1); }
  return bando(g,'w',c,scaled(g,2));
}

/* ---------- fase dos zumbis ---------- */
function hurt(g,s,why,n){
  if(s.hp<=0) return;
  n=n||1;
  if(s.inv[ARMOR]==='colete'){ s.inv[ARMOR]=null; n--; log(g,T('O colete protegeu {0}.',CHARS[s.char].n)); if(!n) return; }
  s.hp=Math.max(0,s.hp-n); fx(g,{k:'hurt',c:s.c,s:s.i,n});
  log(g,T('{0} levou {1} de dano ({2}).',CHARS[s.char].n,n,T(why)));
  if(s.hp<=0){ log(g,T('💀 {0} morreu.',CHARS[s.char].n)); s.ap=0; s.pend=[]; checkOver(g); }
}
const danoDe = (g,t) => g.regra<4&&t==='a' ? 2 : ZTYPES[t].dmg;
function activate(g,filter,primeira,mordeu){
    const relato=t=>g.rep&&(g.rep[t]=g.rep[t]||{mov:new Set(),atk:[]});
    const list=g.zombies.filter(filter); if(!list.length||g.over) return;
    const noise=c=>(g.noise[c]||0)+sIn(g,c).length;
    const plan=[], cache={}, mapa=c=>cache[c]||(cache[c]=bfs(g,c)); // zumbis na mesma casa usam a mesma conta
    for(const z of list){
      const here=sIn(g,z.c);
      if(here.length){ const t=here.sort((a,b)=>b.hp-a.hp||a.i-b.i)[0]; fx(g,{k:'bite',c:z.c}); const r=relato(z.t); if(r) r.atk.push(t.char); mordeu.add(z.id); hurt(g,t,ZTYPES[z.t].n,danoDe(g,z.t)); if(g.over) return; continue; }
      // ligeiro na 1ª ação com alguém a um passo: avança nessa casa e ataca na 2ª, mesmo ouvindo barulho em outro lugar
      if(primeira && g.regra>=2 && ZTYPES[z.t].acts>1){
        const presas=neighbors(g,z.c).filter(n=>sIn(g,n).length).sort((a,b)=>noise(b)-noise(a)||a-b);
        if(presas.length){ plan.push([z,presas[0]]); continue; } }
      const d0=mapa(z.c);
      let targets=alive(g).filter(s=>distLine(g,z.c,s.c)>=0).map(s=>s.c);
      // horda à espera: longe, sem ver nem ouvir ninguém, o zumbi fica onde nasceu (menos na fase de sobrevivência)
      if(!targets.length && !LEVELS[g.level].goal.survive && !g.cells.some((_,i)=>noise(i)-sIn(g,i).length>0)
         && !alive(g).some(s=>d0[s.c]<=ALERTA)) continue;
      if(!targets.length) targets=g.cells.map((_,i)=>i).filter(i=>noise(i)>0);
      targets=[...new Set(targets)].filter(t=>d0[t]<Infinity);
      if(!targets.length) targets=alive(g).map(s=>s.c).filter(t=>d0[t]<Infinity);
      if(!targets.length) continue; // portas fechadas: espera
      targets.sort((a,b)=>noise(b)-noise(a)||d0[a]-d0[b]||a-b);
      const t=targets[0]; const dt=mapa(t);
      const opts=neighbors(g,z.c).filter(n=>dt[n]===dt[z.c]-1);
      if(opts.length) plan.push([z,opts[z.id%opts.length]]);
    }
    for(const [z,c] of plan){ z.c=c; relato(z.t)?.mov.add(z.id); }
}
function zombiePhase(g){
  fx(g,{k:'phase'});
  g.rep={};
  const cartas={k:'cards',turn:g.turn,act:[],spawn:[]};
  const fechaAtivacao=()=>{ cartas.act=Object.entries(g.rep).map(([t,r])=>({t,mov:r.mov.size,atk:r.atk})); delete g.rep; fx(g,cartas); };
  // cada zumbi age só as vezes do seu tipo (ZTYPES.acts): Ligeiro 2, os demais 1. Cada ação é andar 1 ou bater 1;
  // desde a regra 4 o Ligeiro que já mordeu não morde de novo no mesmo turno
  const mordeu=new Set();
  activate(g,()=>true,true,mordeu);
  activate(g,z=>ZTYPES[z.t].acts>1 && !(g.regra>=4&&mordeu.has(z.id)),false,mordeu);
  fechaAtivacao();
  if(g.over) return;
  const d=danger(g);
  const active=shuffle(g,[...g.spawns]).slice(0, g.threat>=2 && g.level<9 ? 3 : 2);
  if(g.turn%3===0 && g.spawns.length>active.length) active.push(g.spawns.find(c=>!active.includes(c))); // horda a cada 3 turnos
  active.forEach(c=>{ if(g.over) return; const antes=g.zombies.length; spawnCard(g,c,d);
    const novos=g.zombies.slice(antes); cartas.spawn.push({c,t:novos[0]?.t||null,n:novos.length}); });
  if(g.over) return;
  g.noise={}; g.turn++;
  for(const s of alive(g)){ s.used={}; s.lastSearch=null; s.done=false; s.ap=maxAp(s); }
  for(let i=1;i<=g.surv.length;i++){ const n=(g.primeiro+i)%g.surv.length; if(g.surv[n].hp>0){ g.primeiro=n; break; } }
  log(g,T('— Turno {0}: {1} começa —',g.turn,CHARS[g.surv[g.primeiro].char].n));
  checkOver(g);
}

/* ---------- objetivos ---------- */
function goalState(g){
  const G=LEVELS[g.level].goal, list=[];
  if(G.collect) list.push({t:`${LEVELS[g.level].objName}: ${Math.min(g.got,G.collect)}/${G.collect}`, ok:g.got>=G.collect});
  if(G.kills) list.push({t:`${T('Zumbis')}: ${Math.min(g.kills,G.kills)}/${G.kills}`, ok:g.kills>=G.kills});
  if(G.boss) list.push({t:T('Matar o Colosso'), ok:g.bossKills>0});
  if(G.survive) list.push({t:T('Sobreviver: turno {0}/{1}',Math.min(g.turn,G.survive),G.survive), ok:g.turn>=G.survive});
  return list;
}
function checkOver(g){
  if(g.over) return;
  const a=alive(g);
  if(!a.length || (g.classic && a.length<g.surv.length)){ g.over='lose'; return; }
  if(goalState(g).every(x=>x.ok) && a.every(s=>s.c===g.exit) && !zIn(g,g.exit).length) g.over='win';
}

/* ---------- combate ---------- */
function gainXp(g,s,n){
  const a=levelOf(s.xp); s.xp+=n; const b=levelOf(s.xp);
  for(let l=a+1;l<=b;l++){ log(g,T('⭐ {0} chegou ao nível {1}!',CHARS[s.char].n,LEVEL_NAMES[l])); fx(g,{k:'level',c:s.c,s:s.i});
    if(l===nivelAcao(s)) s.ap++; }
}
function killZ(g,z,s){
  g.zombies.splice(g.zombies.indexOf(z),1); g.kills++; if(s){ s.kills++; s.mortos[z.t]=(s.mortos[z.t]||0)+1; gainXp(g,s,ZTYPES[z.t].xp); }
  if(z.t==='a') g.bossKills++; fx(g,{k:'kill',c:z.c,t:z.t});
}
/* escolha de habilidade pendente (l = nível que a deu) */
function pendingSkill(s){
  const l=levelOf(s.xp), C=CHARS[s.char];
  if(s.regra>=4){
    if(l>=1 && !s.picked.cal) return {tier:'cal',l:1,opts:C.cal};
    if(l>=3 && !s.picked.lenda) return {tier:'lenda',l:3,opts:C.lenda};
    return null; }
  if(l>=2 && !s.picked.orange) return {tier:'orange',l:2,opts:C.orange};
  if(l>=3 && !s.picked.red) return {tier:'red',l:3,opts:C.red};
  return null;
}
function weapon(s,slot){
  const k=s.inv[slot]; if(!k || slot>=HANDS) return null; const W=ITEMS[k];
  if(W.k!=='melee' && W.k!=='ranged') return null;
  const dual = W.dual && s.inv[1-slot]===k;
  const melee=W.k==='melee';
  return { ...W, id:k, dual,
    dice: W.dice*(dual?2:1) + (melee ? (has(s,'dadoCorpo')?1:0) : (has(s,'atirador')?1:0)),
    bonus: melee ? (has(s,'precCorpo')?1:0) : (has(s,'precTiro')?1:0),
    dmg: W.dmg + (melee ? (has(s,'danoCorpo')?1:0) : (has(s,'danoTiro')?1:0)) };
}
function roll(g,s,n,acc,bonus){
  const r=[]; for(let i=0;i<n;i++){ let v=1+rint(g,6); if(has(s,'sorte') && v+bonus<acc) v=1+rint(g,6); r.push(v); }
  return r;
}
/* prioridade por zona: Colosso > Parrudo > Lerdo > Ligeiro. Cada dado que acerta vai no primeiro da fila;
   se o dano não derruba esse zumbi, ele aguenta os acertos e ninguém atrás é atingido. Só quem tem Olho de águia escolhe. */
const ALVO={a:0,b:1,w:2,r:3};
function resolveHits(g,s,c,hits,dmg,pick){
  let zs=zIn(g,c).sort((a,b)=>ALVO[a.t]-ALVO[b.t]);
  if(pick) zs=zs.filter(z=>ZTYPES[z.t].hp<=dmg).sort((a,b)=>ZTYPES[b.t].hp-ZTYPES[a.t].hp || (b.t==='r')-(a.t==='r'));
  let k=0;
  for(const z of zs){ if(hits<=0) break;
    if(dmg<ZTYPES[z.t].hp){ log(g,T('{0} segurou os acertos (dano insuficiente).',ZTYPES[z.t].n)); g.segurou=z.t; break; }
    hits--; killZ(g,z,s); k++; }
  return k;
}
function attack(g,s,slot,c){
  const W=weapon(s,slot); const melee=W.k==='melee';
  s.armas[W.id]=(s.armas[W.id]||0)+1;
  const dice=roll(g,s,W.dice,W.acc,W.bonus);
  const hits=dice.filter(v=>v+W.bonus>=W.acc).length;
  const ev={k:'roll',c,from:s.c,s:s.i,dice,need:W.acc-W.bonus,w:W.id,melee,dmg:W.dmg,hits}; fx(g,ev);
  if(W.noisy) g.noise[s.c]=(g.noise[s.c]||0)+1;
  g.segurou=null;
  const k=resolveHits(g,s,c,hits,W.dmg, has(s,'mira'));
  ev.kills=k; ev.segurou=g.segurou;
  log(g,T('{0} usou {1}: {2} acerto(s), {3} morto(s).',CHARS[s.char].n,ITEMS[W.id].n,hits,k));
  if(!melee) fogoAmigo(g,s,c,ev,dice.length-hits);
}
/* cada erro num disparo ou arremesso de faca acerta um aliado da zona alvo; quem tem Olho de águia nunca acerta */
function fogoAmigo(g,s,c,ev,erros){
  const aliados=sIn(g,c).filter(o=>o!==s); if(erros<=0||!aliados.length) return;
  if(has(s,'mira')){ ev.poupou=true; return; }
  for(const o of aliados){ if(erros<=0) break; erros--; ev.friendly=true; amigo(g,s,o,'fogo amigo'); }
}
function amigo(g,s,o,como,n){
  const antes=o.hp; hurt(g,o,como,n);
  fx(g,{k:'friendly',from:s.i,to:o.i,n:antes-o.hp,como,morreu:o.hp<=0});
}
/* granada e molotov matam qualquer zumbi, inclusive o Colosso */
function blast(g,s,c){
  for(const z of zIn(g,c)) killZ(g,z,s);
  for(const o of sIn(g,c)) amigo(g,s,o,'explosão',2);
}
/* ---------- ações dos sobreviventes ---------- */
const FREE = {move:'livreMov', melee:'livreCorpo', ranged:'livreTiro', search:'livreBusca', door:'porteiro'};
function freeAvail(s,kind){ return !!kind && has(s,FREE[kind]) && (kind==='door' || !s.used[kind]); }
function canPay(s,kind,cost){ cost=cost??1; return (freeAvail(s,kind) && s.ap>=cost-1) || s.ap>=cost; }
function pay(s,kind,cost){ cost=cost??1;
  if(freeAvail(s,kind)){ s.used[kind]=true; cost--; }
  s.ap-=cost; }
/* com zumbi na mesma casa não se sai dela (só quem Sai de fininho) */
function canLeave(g,s){ return has(s,'liso') || !zIn(g,s.c).length; }
/* baralho inteiro, sem as cartas que o grupo ainda está carregando */
function fullDeck(g,surv=[]){
  const d=[]; for(const [k,n] of Object.entries(g.regra>=4?DECK:DECK3)) for(let i=0;i<n;i++) d.push(k);
  for(const s of surv) for(const k of [...s.inv,...s.pend]){ const i=d.indexOf(k); if(i>=0) d.splice(i,1); }
  return d; }
function give(s,k){
  if(ITEMS[k].k==='armor' && !s.inv[ARMOR]){ s.inv[ARMOR]=k; return; }
  const i=s.inv.findIndex((v,j)=>!v && j<ARMOR); if(i>=0) s.inv[i]=k; else s.pend.push(k); }
/* ferramenta para abrir a porta; se ninguém vivo tiver nenhuma, dá para arrombar no ombro (com barulho), para o grupo não ficar preso */
const podeForcar = g => !alive(g).some(o=>o.inv.some(k=>k&&ITEMS[k].door));
const doorWay = (g,s) => doorTool(s) || (podeForcar(g)?'loud':null);
function doorTool(s){ const h=s.inv.slice(0,HANDS).filter(k=>k&&ITEMS[k].door).map(k=>ITEMS[k].door);
  return h.includes('quiet')?'quiet':h.length?'loud':null; }
function molotovSlots(s){ const a=s.inv.indexOf('gasolina'), b=s.inv.indexOf('garrafa'); return a>=0&&b>=0?[a,b]:null; }
function inRange(g,s,c,min,max){ const d=distLine(g,s.c,c); return d>=min && d<=max; }

/* no mesmo turno não se procura duas vezes seguidas na mesma casa (sair e voltar libera; outro sobrevivente pode);
   no turno seguinte tudo reseta */
const fresh = (g,s) => !!g.cells[s.c].room && s.lastSearch!==s.c && !zIn(g,s.c).length;
function canSearch(g,s){ return fresh(g,s) && canPay(s,'search'); }
/* a vez é sempre de um só: o primeiro vivo, na ordem da equipe, que ainda não jogou */
/* ordem da rodada: começa em g.primeiro, que avança a cada turno para todos abrirem e fecharem rodadas */
const turnOrder = g => [...g.surv.slice(g.primeiro),...g.surv.slice(0,g.primeiro)];
const activeOf = g => turnOrder(g).find(s=>s.hp>0&&!s.done);
function hasFree(g,s){
  return (freeAvail(s,'move') && canLeave(g,s) && neighbors(g,s.c).length>0)
    || (freeAvail(s,'melee') && zIn(g,s.c).length && [0,1].some(i=>weapon(s,i)?.k==='melee'))
    || (freeAvail(s,'ranged') && [0,1].some(i=>weapon(s,i)?.k==='ranged' && targetsFor(g,s,i).length))
    || (has(s,'livreBusca') && !s.used.search && fresh(g,s))
    || (has(s,'porteiro') && doorWay(g,s) && closedDoors(g,s.c).length>0)
    || (has(s,'medico') && !s.used.heal && sIn(g,s.c).some(o=>o.hp<o.max));
}
function autoEnd(g){
  const s=activeOf(g);
  if(s && s.ap<=0 && !s.used.reorg && !s.pend.length && !pendingSkill(s) && !hasFree(g,s)) s.done=true;
}

/* Lista de zonas válidas para um ataque/arremesso com o item do slot */
function targetsFor(g,s,slot){
  const k=s.inv[slot]; if(!k) return []; const I=ITEMS[k];
  if(I.k==='melee') return slot<HANDS && zIn(g,s.c).length ? [s.c] : [];
  const all=g.cells.map((_,i)=>i).filter(i=>!g.cells[i].block);
  if(I.k==='ranged') return slot<HANDS ? all.filter(c=>zIn(g,c).length && inRange(g,s,c,I.min,I.max)) : [];
  if(I.k==='throw') return all.filter(c=>inRange(g,s,c,I.min,I.max));
  if(I.k==='part') return molotovSlots(s) ? all.filter(c=>inRange(g,s,c,0,1)) : [];
  return [];
}

/* Valida e aplica uma ação. Retorna false (sem alterar nada) se for ilegal. */
function apply(g,a){
  g.fx=[];
  if(g.over) return false;
  /* a tela segura a fase dos zumbis até os avisos serem fechados e então manda esta ação */
  if(a.t==='phase'){ if(!g.fase) return false; g.fase=false; zombiePhase(g); return true; }
  if(a.t==='share'){ // quem caiu não voltou: divide os sobreviventes entre quem ficou, começando por quem tem menos
    const to=(a.to||[]).filter(o=>o!==a.from), meus=g.surv.filter(s=>s.owner===a.from); if(!to.length||!meus.length) return false;
    const n=o=>g.surv.filter(s=>s.owner===o&&s.hp>0).length;
    for(const s of meus) s.owner=[...to].sort((x,y)=>n(x)-n(y))[0];
    log(g,T('Os sobreviventes de {0} foram divididos entre os jogadores.',String(a.nome||'?'))); finishIfDone(g); return true; }
  if(a.t==='takeover'){ // o anfitrião assume os sobreviventes de quem caiu
    let n=0; g.surv.forEach(s=>{ if(s.owner===a.from){ s.owner=a.to; n++; } }); return n>0; }
  const s=g.surv[a.s]; if(!s || s.hp<=0) return false;
  const name=CHARS[s.char].n;
  if(a.t==='skill'){ const p=pendingSkill(s); if(!p||!p.opts.includes(a.k)) return false;
    s.picked[p.tier]=a.k; if(!s.skills.includes(a.k)){ s.skills.push(a.k);
      if(a.k==='acaoExtra' && !s.done) s.ap++; if(a.k==='duro'){ s.max++; s.hp++; } }
    log(g,T('{0} aprendeu {1}.',name,SKILLS[a.k].n)); autoEnd(g); finishIfDone(g); return true; }
  if(a.t==='discard'){ if(!s.pend.length) return false;
    if(a.i===-1) s.pend.shift();
    else { if(a.i<0||a.i>=SLOTS||!s.inv[a.i]||!fits(s.pend[0],a.i)) return false; s.inv[a.i]=s.pend.shift(); }
    autoEnd(g); finishIfDone(g); return true; }
  if(s.pend.length || s.done || activeOf(g)!==s) return false;
  g.ultimo=s.i;
  const done=()=>{ if(!['swap','trade','drop','search'].includes(a.t)) s.used.reorg=false; checkOver(g); autoEnd(g); finishIfDone(g); return true; };

  switch(a.t){
  case 'move': {
    if(!neighbors(g,s.c).includes(a.c) || !canLeave(g,s) || !canPay(s,'move')) return false;
    pay(s,'move'); s.c=a.c; s.lastSearch=null; return done(); }
  case 'door': {
    const tool=doorWay(g,s); if(!tool || !closedDoors(g,s.c).includes(a.c) || !canPay(s,'door')) return false;
    pay(s,'door'); g.doors[ekey(s.c,a.c)]=true; if(tool==='loud') g.noise[s.c]=(g.noise[s.c]||0)+1;
    fx(g,{k:'door',c:a.c}); log(g,T(tool==='loud'?'{0} abriu uma porta com barulho.':'{0} abriu uma porta.',name));
    revealRoom(g,a.c); revealRoom(g,s.c); return done(); }
  case 'search': {
    if(!canSearch(g,s)) return false;
    pay(s,'search'); s.lastSearch=s.c; s.used.reorg=true; // organizar fica de graça depois de procurar
    const n=(has(s,'vasculha') || s.inv.slice(0,HANDS).includes('lanterna'))?2:1;
    for(let i=0;i<n;i++){
      if(!g.deck.length){ g.deck=shuffle(g,fullDeck(g,g.surv)); g.discard.length=0; }
      const k=g.deck.pop(); g.discard.push(k);
      if(k==='susto'){ log(g,T('Susto! Um zumbi saltou sobre {0}.',name)); addZ(g,'w',s.c,1,true); fx(g,{k:'susto',c:s.c,s:s.i}); break; }
      give(s,k); g.itens[k]=1; log(g,T('{0} achou {1}.',name,ITEMS[k].n)); fx(g,{k:'loot',c:s.c,item:k,s:s.i});
    }
    return done(); }
  case 'take': {
    const o=g.objs.find(o=>o.c===s.c && !o.taken); if(!o || zIn(g,s.c).length || s.ap<1) return false;
    s.ap--; o.taken=true;
    if(o.supply){ give(s,'gasolina'); give(s,'garrafa'); g.itens.gasolina=g.itens.garrafa=1; log(g,T('{0} achou material de Molotov.',name)); }
    else { g.got++; gainXp(g,s,5); log(g,T('{0} pegou: {1}.',name,LEVELS[g.level].objName)); }
    fx(g,{k:'take',c:s.c}); return done(); }
  case 'noise': { if(s.ap<1) return false; s.ap--; g.noise[s.c]=(g.noise[s.c]||0)+2;
    fx(g,{k:'noise',c:s.c}); log(g,T('{0} fez barulho.',name)); return done(); }
  case 'melee': case 'ranged': {
    const W=weapon(s,a.slot); if(!W || W.k!==a.t || !targetsFor(g,s,a.slot).includes(a.c) || !canPay(s,a.t)) return false;
    pay(s,a.t); attack(g,s,a.slot,a.c); return done(); }
  case 'throw': {
    const k=s.inv[a.slot]; if(!k || s.ap<1) return false; const I=ITEMS[k];
    if(I.k!=='throw' && I.k!=='part') return false;
    if(!targetsFor(g,s,a.slot).includes(a.c)) return false;
    s.ap--;
    let what=k;
    if(I.k==='part'){ const [x,y]=molotovSlots(s); s.inv[x]=null; s.inv[y]=null; what='molotov'; g.itens.molotov=1; }
    else s.inv[a.slot]=null;
    s.armas[what]=(s.armas[what]||0)+1; fx(g,{k:'throw',c:a.c,from:s.c,item:what}); log(g,T('{0} arremessou {1}.',name,ITEMS[what].n));
    if(what==='molotov'||what==='granada') blast(g,s,a.c);
    else if(what==='rojao'){ g.noise[a.c]=(g.noise[a.c]||0)+5; }
    else { const d=roll(g,s,2,4,0), hits=d.filter(v=>v>=4).length, ev={k:'roll',c:a.c,from:s.c,s:s.i,dice:d,need:4,w:'facas',dmg:1,hits}; fx(g,ev);
      g.segurou=null; ev.kills=resolveHits(g,s,a.c,hits,1,has(s,'mira')); ev.segurou=g.segurou; fogoAmigo(g,s,a.c,ev,2-hits); }
    if(what!=='facas') g.noise[a.c]=(g.noise[a.c]||0)+1;
    return done(); }
  case 'use': {
    const k=s.inv[a.i]; if(!k || ITEMS[k].k!=='use' || s.ap<1) return false;
    if((k==='bandagem'||k==='medkit') && s.hp>=s.max) return false;
    s.ap--; s.inv[a.i]=null;
    if(k==='bandagem') s.hp++; else if(k==='medkit') s.hp=s.max; else s.ap+=2;
    fx(g,{k:'heal',c:s.c}); log(g,T('{0} usou {1}.',name,ITEMS[k].n)); return done(); }
  case 'heal': {
    const o=g.surv[a.to]; if(!has(s,'medico')||s.used.heal||!o||o.hp<=0||o.c!==s.c||o.hp>=o.max) return false;
    s.used.heal=true; o.hp++; fx(g,{k:'heal',c:s.c}); log(g,T('{0} tratou {1}.',name,CHARS[o.char].n)); return done(); }
  case 'swap': {
    const {i,j}=a; if(!(i>=0&&i<SLOTS&&j>=0&&j<SLOTS)||i===j||(!s.inv[i]&&!s.inv[j])||!fits(s.inv[i],j)||!fits(s.inv[j],i)) return false;
    if(!payReorg(s)) return false;
    [s.inv[i],s.inv[j]]=[s.inv[j],s.inv[i]]; return done(); }
  case 'trade': { // troca com alguém na mesma casa: vale dar, pegar ou permutar
    const o=g.surv[a.to], {i,j}=a; if(!o||o===s||o.hp<=0||o.c!==s.c||!(i>=0&&i<SLOTS&&j>=0&&j<SLOTS)) return false;
    const x=s.inv[i], y=o.inv[j]; if((!x&&!y)||!fits(x,j)||!fits(y,i)) return false;
    if(!payReorg(s)) return false;
    s.inv[i]=y; o.inv[j]=x; log(g,T('{0} trocou itens com {1}.',name,CHARS[o.char].n)); return done(); }
  case 'drop': {
    const k=s.inv[a.i]; if(!k) return false; s.inv[a.i]=null; log(g,T('{0} descartou {1}.',name,ITEMS[k].n)); return done(); }
  case 'end': { s.done=true; s.ap=0; finishIfDone(g); return true; }
  }
  return false;
}
function payReorg(s){ if(s.used.reorg) return true; if(s.ap<1) return false; s.ap--; s.used.reorg=true; return true; }
function revealRoom(g,c){
  const room=g.cells[c].room; if(!room) return;
  if(g.visited[room]) return;
  // todo o prédio conectado surge de uma vez, como no tabuleiro
  const q=[c], seen=new Set(q);
  while(q.length){ const x=q.pop(); for(const n of neighbors(g,x)) if(g.cells[n].room && !seen.has(n)){ seen.add(n); q.push(n); } }
  if([...seen].some(i=>g.visited[g.cells[i].room])) return;
  g.visited[room]=true;
  const d=danger(g);
  const livres=shuffle(g,[...seen].filter(i=>!sIn(g,i).length)).slice(0, Math.min(8,Math.max(1,Math.round(seen.size/3.5))));
  if(g.regra>=3){ // mesma quantidade de antes, juntos em bandos
    for(const i of livres.slice(0,Math.ceil(livres.length/2))){ const p=rnd(g);
      bando(g, p<.74?'w':p<.88?'r':'b', i, p>=.58&&p<.74 ? scaled(g,2+Math.min(d,1)) : 2); }
    return; }
  for(const i of livres){ const p=rnd(g);
    if(p<.58) addZ(g,'w',i,1); else if(p<.74) addZ(g,'w',i,scaled(g,2+Math.min(d,1)));
    else if(p<.88) addZ(g,'r',i,1); else addZ(g,'b',i,1); }
}
/* quando ninguém tem mais o que fazer, os zumbis jogam */
function finishIfDone(g){
  if(g.over) return;
  const a=alive(g);
  if(a.every(s=>s.done)){ if(g.pausa) g.fase=true; else zombiePhase(g); }
}

if(typeof module!=='undefined') module.exports={newGame,apply};
