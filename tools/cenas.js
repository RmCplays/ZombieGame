// partidas de verdade para as imagens das lojas (loja.js, loja-steam.js e ios/teste/roda.js): um robô joga até achar uma cena boa
const fs=require('fs'), path=require('path'), raiz=path.join(__dirname,'..');
const robo=/function bot\(g\)\{[\s\S]*?\n\}\n/.exec(fs.readFileSync(path.join(raiz,'test/sim.js'),'utf8'))[0]
  .replace('function bot(g)','function roboLoja(g,apply,fim)').replace('while(!g.over','while(!fim(g)&&!g.over');
/* o robô joga até achar uma situação movimentada, com todos vivos */
const acha=([level,team,min,tipo])=>{ let melhor=null;
  for(let seed=1;seed<400;seed++){ const cfg={level,seed,regra:4,team:team.map(char=>({char,owner:null}))}, g=newGame(cfg), acts=[], ap=apply;
    const nota=()=>g.surv.every(s=>s.hp>0&&!s.pend.length&&!pendingSkill(s))&&activeOf(g)?.ap>0&&g.zombies.length>=min&&(!tipo||g.zombies.some(z=>z.t===tipo))&&g.zombies.filter(z=>{ const s=activeOf(g),a=g.cells[z.c],b=g.cells[s.c]; return Math.abs(a.x-b.x)<4&&Math.abs(a.y-b.y)<5; }).length>=Math.min(6,min);
    try{ roboLoja(g,(q,a)=>{ const r=ap(q,a); if(r) acts.push(a); return r; },q=>q.turn>14||nota()); }catch(e){ continue; }
    if(!g.over&&nota()&&(!melhor||g.zombies.length>melhor.n)){ melhor={cfg,acts,n:g.zombies.length}; if(melhor.n>=min+4) break; } }
  return melhor; };
/* para telas deitadas: entre muitas partidas, a de mais zumbis em volta de quem está na vez. tipo = zumbi que tem de estar perto; alvo = quem está na vez pode atacar */
const achaPerto=([level,team,tipo,alvo])=>{ let melhor=null; const ap=apply, fim=performance.now()+9000;
  for(let seed=1;seed<900&&performance.now()<fim;seed++){ const cfg={level,seed,regra:4,team:team.map(char=>({char,owner:null}))}, g=newGame(cfg), acts=[];
    const ve=()=>{ const s=activeOf(g); if(g.over||!s||s.ap<1||g.surv.some(s=>s.hp<1||s.pend.length||pendingSkill(s))) return; const b=g.cells[s.c], z=g.zombies.filter(z=>{ const a=g.cells[z.c]; return Math.abs(a.x-b.x)<5&&Math.abs(a.y-b.y)<3; });
      if(tipo&&!z.some(z=>z.t===tipo)) return; if(alvo&&![0,1].some(i=>weapon(s,i)&&targetsFor(g,s,i).length)) return;
      const n=z.length+g.surv.filter(o=>o.inv.filter(Boolean).length>2).length+new Set(z.map(z=>z.t)).size*2; if(!melhor||n>melhor.n) melhor={cfg,acts:acts.slice(),n}; };
    try{ roboLoja(g,(q,a)=>{ const r=ap(q,a); if(r){ acts.push(a); ve(); } return r; },q=>q.turn>18); }catch(e){} }
  return melhor; };
module.exports={robo,acha,achaPerto};
