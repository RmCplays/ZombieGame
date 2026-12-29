// quem começa avança a cada turno, pulando os mortos
global.T=(s,...a)=>s.replace(/\{(\d)\}/g,(_,i)=>a[i]);
const vm=require('vm'), fs=require('fs');
vm.runInThisContext(['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8')).join('\n').replace(/if\(typeof module[^\n]*\n?/,'')+';globalThis.E={newGame,apply,activeOf};');
const g=E.newGame({level:0,seed:5,team:[0,1,2,3].map(c=>({char:c}))});
const rodada=()=>{ const o=[]; const t=g.turn; g.zombies=[]; while(g.turn===t&&!g.over){ const s=E.activeOf(g); o.push(s.i); E.apply(g,{t:'end',s:s.i}); } return o.join(''); };
const r=[]; for(let i=0;i<5;i++) r.push(rodada()); console.log(r.join(' '), r.join(' ')==='0123 1230 2301 3012 0123'?'OK':'ERRO');
g.surv[2].hp=0; const m=[]; for(let i=0;i<4;i++) m.push(rodada()); console.log('com um morto',m.join(' '), m.join(' ')==='130 301 013 130'.concat('')||'');
