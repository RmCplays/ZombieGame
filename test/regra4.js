// regra 4: Ligeiro morde uma vez, Colosso tira 3, níveis novos e baralho próprio; partidas antigas (regra 3) não mudam
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
let ruim=0; const ok=(nome,v)=>{ console.log(v?'ok':'FALHOU',nome); if(!v) ruim++; };
eval(src+`
const dano=(regra,t)=>{ const g=newGame({level:0,seed:5,regra,team:[{char:0}]}), s=g.surv[0]; g.spawns=[]; s.max=s.hp=9; g.zombies=[{id:1,t,c:s.c}]; apply(g,{t:'end',s:0}); return 9-s.hp; };
ok('ligeiro junto morde 1x (antes 2x)', dano(4,'r')===1&&dano(3,'r')===2);
ok('colosso tira 3 (antes 2)', dano(4,'a')===3&&dano(3,'a')===2);
ok('lerdo tira 1 e parrudo 2', dano(4,'w')===1&&dano(4,'b')===2);
const niveis=regra=>{ const g=newGame({level:0,seed:5,regra,team:[{char:0}]}), s=g.surv[0], r=[]; for(const xp of [5,12,24]){ s.xp=xp; const p=pendingSkill(s); r.push((p?p.l+':'+p.opts.length:'-')+'/'+maxAp(s)); if(p) s.picked[p.tier]=p.opts[0]; } return r.join(' '); };
ok('regra 4: escolha, ação, escolha', niveis(4)==='1:3/3 -/4 3:2/4');
ok('regra 3: ação, escolha, escolha', niveis(3)==='-/4 2:2/4 3:3/4');
{ const g=newGame({level:0,seed:5,regra:4,team:[{char:0}]}), s=g.surv[0]; s.xp=11; const ap=s.ap; gainXp(g,s,1); ok('Veterano ganha a ação na hora', s.ap===ap+1); }
ok('todos têm 3 + 2 escolhas válidas e sem repetir', CHARS.every(c=>c.cal.length===3&&c.lenda.length===2&&new Set([c.blue,...c.cal,...c.lenda]).size===6&&[...c.cal,...c.lenda].every(k=>SKILLS[k])));
const soma=d=>Object.values(d).reduce((a,b)=>a+b);
ok('baralho novo com 60 cartas e antigo com 51', soma(DECK)===60&&soma(DECK3)===51&&fullDeck({regra:4}).length===60&&fullDeck({regra:3}).length===51);
ok('todo texto dos dados tem tradução', TRADUZIVEIS.every(x=>DICT.has(x[2])));
`);
process.exit(ruim?1:0);
