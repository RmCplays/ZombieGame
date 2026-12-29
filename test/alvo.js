// prioridade de alvo por zona: Colosso > Parrudo > Lerdo > Ligeiro
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
const g=newGame({level:0,seed:3,team:[{char:0}]}), s=g.surv[0];
const caso=(nome,tipos,acertos,dano,escolhe)=>{ g.zombies=tipos.map((t,i)=>({id:i+1,t,c:g.start})); s.xp=0;
  resolveHits(g,s,g.start,acertos,dano,escolhe); console.log(nome.padEnd(44),'sobram:',g.zombies.map(z=>z.t).join('')||'-'); };
caso('parrudo+lerdo, 2 acertos dano 1 (nada morre)',['w','b'],2,1);
caso('parrudo+lerdo, 1 acerto dano 2 (morre parrudo)',['w','b'],1,2);
caso('colosso+parrudo+lerdo+ligeiro, 4 ac. dano 2',['r','w','b','a'],4,2);
caso('colosso+parrudo+lerdo+ligeiro, 4 ac. dano 3',['r','w','b','a'],4,3);
caso('lerdo+ligeiro, 1 acerto',['r','w'],1,1);
caso('olho de águia escolhe, parrudo+lerdo dano 1',['b','w'],1,1,true);
`);
