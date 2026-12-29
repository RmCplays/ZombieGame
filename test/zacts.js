// cada zumbi: nº de ações por turno (andar 1 casa ou bater 1 vez)
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
function cena(t,dist){ const g=newGame({level:0,seed:5,regra:4,team:[{char:0}]}), s=g.surv[0]; g.spawns=[]; s.inv[ARMOR]=null; s.max=s.hp=9;
  s.c=8*g.W+5; g.zombies=[{id:1,t,c:s.c-dist*g.W}]; apply(g,{t:'end',s:0});
  const d=distLine(g,g.zombies[0].c,s.c); return 'distância '+dist+' -> fica a '+d+', dano '+(9-s.hp); }
for(const t of 'wrba') console.log(ZTYPES[t].n.padEnd(11), [0,1,2,3].map(d=>cena(t,d)).join(' | '));
// nenhum zumbi anda mais que o permitido em partidas longas
let erros=0, turnos=0;
for(let seed=1;seed<=300;seed++){ const g=newGame({level:seed%10,seed,regra:4,team:[0,1,2,5].map(c=>({char:c}))});
  g.surv.forEach(s=>s.max=s.hp=999);
  for(let t=0;t<30&&!g.over;t++){ const antes=new Map(g.zombies.map(z=>[z.id,z.c])); const T=g.turn;
    while(g.turn===T&&!g.over) apply(g,{t:'end',s:activeOf(g).i});
    turnos++; for(const z of g.zombies){ if(!antes.has(z.id)) continue; const d=bfs(g,antes.get(z.id))[z.c]; if(d>ZTYPES[z.t].acts) erros++; } } }
console.log('turnos testados',turnos,'movimentos acima do limite:',erros);
`);
