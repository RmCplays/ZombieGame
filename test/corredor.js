// corredor na casa ao lado anda e bate no mesmo turno, em todas as fases, com e sem barulho e outros sobreviventes longe
global.T=(s,...a)=>s.replace(/\{(\d)\}/g,(_,i)=>a[i]);
const vm=require('vm'), fs=require('fs');
vm.runInThisContext(['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8')).join('\n').replace(/if\(typeof module[^\n]*\n?/,'')+';globalThis.E={newGame,apply,activeOf,neighbors,LEVELS,bfs};');
let casos=0, falhas=[];
for(let level=0;level<10;level++) for(const barulho of [0,1,2]) {
  const base=E.newGame({level,seed:5,team:[{char:0},{char:1}]});
  const livres=base.cells.map((c,i)=>i).filter(i=>!base.cells[i].block);
  for(const alvo of livres) for(const de of E.neighbors(base,alvo)){
    const g=E.newGame({level,seed:5,pausa:true,regra:3,team:[{char:0},{char:1}]});
    g.doors=JSON.parse(JSON.stringify(base.doors));
    const [a,b]=g.surv; a.c=alvo; b.c= barulho? livres[(alvo*7+13)%livres.length] : alvo;
    if(b.c===de) b.c=alvo;
    g.zombies=[{id:1,t:'r',c:de}]; if(barulho===2) g.noise[b.c]=5;
    for(const s of g.surv) E.apply(g,{t:'end',s:s.i});
    E.apply(g,{t:'phase'}); casos++;
    const mordeu=g.fx.some(e=>e.k==='bite');
    const z=g.zombies.find(z=>z.id===1);
    if(!mordeu) falhas.push({level:level+1,barulho,alvo,de,foi:z.c,b:b.c,junto:z.c===a.c||z.c===b.c,W:g.W});
  }
}
console.log('casos',casos,'sem ataque',falhas.length,JSON.stringify(falhas.slice(0,2)), 'terminou junto sem atacar:',falhas.filter(f=>f.junto).length, JSON.stringify(falhas.filter(f=>f.junto).slice(0,6)), 'barulho 0/1:',falhas.filter(f=>f.barulho<2).length);
