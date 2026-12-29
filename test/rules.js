// regra: zumbi na casa prende; cada dado que acerta mata um zumbi (não soma)
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
const g=newGame({level:0,seed:3,team:[{char:0},{char:6}]});
const [rafa,bia]=g.surv, n=neighbors(g,g.start)[0];
g.zombies=[{id:901,t:'w',c:g.start},{id:902,t:'w',c:g.start}];
console.log('preso com zumbi:', apply(g,{t:'move',s:0,c:n})===false, '| Escorregadio sai:', (apply(g,{t:'end',s:0}), apply(g,{t:'move',s:1,c:n}))); g.surv[0].done=false; g.surv[0].ap=3;
for(const [dados,esperado] of [[[2,1],2],[[1,1],1]]){ g.zombies=[{id:1,t:'w',c:g.start},{id:2,t:'w',c:g.start}]; rafa.kills=0;
  console.log(dados[0]+' acertos com dano '+dados[1]+' em 2 lerdos -> mortos', resolveHits(g,rafa,g.start,dados[0],dados[1],true), 'esperado', dados[0]===2?2:1); }
g.zombies=[]; console.log('sai depois de limpar:', apply(g,{t:'move',s:0,c:n}));
`);

eval(src+`
const h=newGame({level:0,seed:5,team:[{char:0},{char:6}]});
console.log('fora da vez bloqueado:', apply(h,{t:'noise',s:1})===false);
h.zombies=[]; for(let i=0;i<3;i++) apply(h,{t:'noise',s:0});
console.log('passa sozinho sem ações:', activeOf(h).i===1);
const q=newGame({level:0,seed:5,team:[{char:0},{char:6}]}), s=q.surv[0], sala=q.cells.map((c,i)=>i).find(i=>q.cells[i].room&&neighbors(q,i).some(j=>q.cells[j].room));
const outra=neighbors(q,sala).find(j=>q.cells[j].room); s.c=sala; q.surv[1].c=sala; q.zombies=[]; s.ap=9;
console.log('procura:', apply(q,{t:'search',s:0}), '| repetir bloqueado:', apply(q,{t:'search',s:0})===false);
console.log('organizar grátis:', (()=>{ const ap=s.ap, i=s.inv.findIndex((v,j)=>v&&j<2); return apply(q,{t:'swap',s:0,i,j:7}) && apply(q,{t:'trade',s:0,i:7,to:1,j:5}) && s.ap===ap && q.surv[1].inv[5]; })()!==false);
apply(q,{t:'move',s:0,c:outra}); q.zombies=[]; apply(q,{t:'move',s:0,c:sala}); q.zombies=[];
console.log('saiu e voltou, procura de novo:', apply(q,{t:'search',s:0}));
apply(q,{t:'end',s:0}); q.zombies=[]; console.log('outro procura na mesma local:', apply(q,{t:'search',s:1}));
s.done=false; s.pend=[]; q.surv[1].done=true;
s.inv[0]='faca'; console.log('faca não veste:', apply(q,{t:'swap',s:0,i:0,j:8})===false, '| 9 espaços:', s.inv.length===9);
s.inv[8]='colete'; const hp=s.hp; hurt(q,s,'x',2); console.log('colete absorve 1:', s.hp===hp-1 && !s.inv[8]); s.hp=3; s.ap=3; s.c=sala; const local=sala;
q.zombies=[{id:1,t:'a',c:local}]; console.log('abominação x dano 2:', resolveHits(q,s,local,3,2,true)===0, '| dano 3:', resolveHits(q,s,local,1,3,true)===1);
q.zombies=[{id:2,t:'a',c:local}]; s.hp=3; s.inv[0]='granada'; s.ap=3; s.done=false; apply(q,{t:'throw',s:0,slot:0,c:local}); console.log('granada mata abominação:', q.zombies.every(z=>z.t!=='a'));
const t=newGame({level:0,seed:6,team:[{char:0},{char:6}]}); t.zombies=[{id:1,t:'b',c:t.start}]; hurt(t,t.surv[0],'x',ZTYPES.b.dmg); console.log('tanque tira 2:', t.surv[0].hp===1);
`);

// turno novo libera a busca na mesma casa
eval(fs.readFileSync(path.join(__dirname,'../src/data.js'),'utf8').replace(/if\(typeof module.*\n/,'')+fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8').replace(/if\(typeof module.*\n/,'')+`
{ const g=newGame({level:0,seed:3,team:[{char:0}]}), s=g.surv[0]; g.zombies=[]; g.spawns=[]; s.c=g.cells.findIndex(c=>c.room);
  apply(g,{t:'search',s:0}); const t=g.turn; apply(g,{t:'end',s:0}); g.zombies=[];
  console.log('turno novo, procura na mesma casa:', g.turn===t+1 && apply(g,{t:'search',s:0})); }`);

// ninguém com ferramenta: arromba fazendo barulho
eval(fs.readFileSync(path.join(__dirname,'../src/data.js'),'utf8').replace(/if\(typeof module.*\n/,'')+fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8').replace(/if\(typeof module.*\n/,'')+`
{ const g=newGame({level:0,seed:3,team:[{char:1}]}), s=g.surv[0]; g.zombies=[];
  const k=Object.keys(g.doors)[0].split('-').map(Number), dentro=k.find(i=>g.cells[i].room), fora=k.find(i=>!g.cells[i].room); s.c=fora;
  const com=apply(g,{t:'door',s:0,c:dentro}); g.doors[Object.keys(g.doors)[0]]=false; s.inv=s.inv.map(v=>v&&ITEMS[v].door?null:v); s.ap=3;
  console.log('com ferramenta abre:', com, '| sem ninguém com ferramenta arromba:', apply(g,{t:'door',s:0,c:dentro}), '| faz barulho:', g.noise[fora]>0); }`);
