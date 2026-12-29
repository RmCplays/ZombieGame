// baralho: frequências, susto e remontagem
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
const total=Object.values(DECK).reduce((a,b)=>a+b); console.log('cartas',total,'| smg',(DECK.smg/total*100).toFixed(1)+'%','| susto',(DECK.susto/total*100).toFixed(1)+'%');
let max=0, sustos=0, buscas=0, ok=true;
for(let seed=1;seed<=400;seed++){ const g=newGame({level:0,seed,regra:4,team:[0,1,4,5].map(c=>({char:c}))}), s=g.surv[0];
  const casa=g.cells.findIndex((c,i)=>c.room!=null&&c.room!==false&&!c.block&&c.in!==false);
  for(let n=0;n<120;n++){ const a=activeOf(g); g.zombies=[]; a.ap=3; a.used={}; a.lastSearch=null; a.c=g.cells.findIndex((c,i)=>{ a.c=i; return canSearch(g,a); });
    const antes=g.zombies.length; if(!apply(g,{t:'search',s:a.i})) { ok=false; break; } buscas++; if(g.zombies.length>antes) sustos++;
    const smg=g.surv.reduce((t,o)=>t+[...o.inv,...o.pend].filter(k=>k==='smg').length,0); max=Math.max(max,smg);
    if(g.surv.some(o=>[...o.inv,...o.pend].includes('susto'))) ok=false;
    g.surv.forEach(o=>{ o.pend=[]; if(n%3===0) o.inv=o.inv.map(k=>k==='smg'?k:null); }); } }
console.log('buscas',buscas,'sustos',(sustos/buscas*100).toFixed(1)+'%','máx. de smg no grupo',max,'ok',ok);
`);
