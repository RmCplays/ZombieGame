// robô que acha uma partida movimentada para as fotos das lojas; usado por tools/loja.js e ios/teste/roda.js
const path=require('path'), fs=require('fs'), raiz=path.join(__dirname,'..');
const robo=/function bot\(g\)\{[\s\S]*?\n\}\n/.exec(fs.readFileSync(path.join(raiz,'test/sim.js'),'utf8'))[0]
  .replace('function bot(g)','function roboLoja(g,apply,fim)').replace('while(!g.over','while(!fim(g)&&!g.over');
/* o robô joga até achar uma situação movimentada, com todos vivos */
const acha=([level,team,min,tipo])=>{ let melhor=null;
  for(let seed=1;seed<400;seed++){ const cfg={level,seed,regra:4,team:team.map(char=>({char,owner:null}))}, g=newGame(cfg), acts=[], ap=apply;
    const nota=()=>g.surv.every(s=>s.hp>0&&!s.pend.length&&!pendingSkill(s))&&activeOf(g)?.ap>0&&g.zombies.length>=min&&(!tipo||g.zombies.some(z=>z.t===tipo))&&g.zombies.filter(z=>{ const s=activeOf(g),a=g.cells[z.c],b=g.cells[s.c]; return Math.abs(a.x-b.x)<4&&Math.abs(a.y-b.y)<5; }).length>=Math.min(6,min);
    try{ roboLoja(g,(q,a)=>{ const r=ap(q,a); if(r) acts.push(a); return r; },q=>q.turn>14||nota()); }catch(e){ continue; }
    if(!g.over&&nota()&&(!melhor||g.zombies.length>melhor.n)){ melhor={cfg,acts,n:g.zombies.length}; if(melhor.n>=min+4) break; } }
  return melhor; };
module.exports={robo,acha};
