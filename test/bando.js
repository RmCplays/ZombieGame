// nenhum zumbi (fora a Abominação) surge sozinho; o susto da busca é a única exceção
const fs=require('fs'); eval(fs.readFileSync(__dirname+'/../src/data.js','utf8')+fs.readFileSync(__dirname+'/../src/i18n.js','utf8')+fs.readFileSync(__dirname+'/../src/engine.js','utf8').replace(/if\(typeof module[^\n]*/,'')+';global.E={newGame,zombiePhase,revealRoom,LEVELS}');
let solos=0,grupos=0,vazios=0,cartas=0,total=0;
for(let level=0;level<E.LEVELS.length;level++) for(let seed=1;seed<=150;seed++) for(const n of [2,4]){
  const g=E.newGame({level,seed,regra:3,team:Array.from({length:n},(_,i)=>({char:i}))});
  const ve=antes=>{ const m={}; for(const z of g.zombies) if(!antes.has(z.id)&&z.t!=='a') m[z.c+z.t]=(m[z.c+z.t]||0)+1; for(const v of Object.values(m)){ grupos++; total+=v; if(v<2) solos++; } };
  ve(new Set());
  for(let t=0;t<10&&!g.over;t++){ g.surv.forEach(s=>s.hp=s.max); const antes=new Set(g.zombies.map(z=>z.id)); E.zombiePhase(g); ve(antes); }
  const antes=new Set(g.zombies.map(z=>z.id)); for(let i=0;i<g.cells.length;i++) E.revealRoom(g,i); ve(antes);
}
console.log('grupos',grupos,'sozinhos',solos,'média',(total/grupos).toFixed(2)); process.exit(solos?1:0);
