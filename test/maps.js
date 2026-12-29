// todos os mapas: formato, tudo alcançável, objetivos e saída livres
const fs=require('fs'),path=require('path');
const src=['data.js','i18n.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if\(typeof module.*\n/,'')).join('\n');
eval(src+`
LEVELS.forEach((L,i)=>{ const g=parseMap(L), erros=[];
  if(!L.map.every(r=>r.length===g.W)) erros.push('linhas desiguais');
  g.cells.forEach((c,j)=>{ for(const k of around(g.W,g.H,j)) if(c.room&&g.cells[k].room&&c.room!==g.cells[k].room) erros.push('prédios colados '+c.x+','+c.y); });
  g.cells.forEach(c=>{ if(c.door && !around(g.W,g.H,c.y*g.W+c.x).some(k=>!g.cells[k].room&&!g.cells[k].block)) erros.push('porta sem rua '+c.x+','+c.y); });
  Object.keys(g.doors).forEach(k=>g.doors[k]=true); const d=bfs(g,g.start);
  g.cells.forEach((c,j)=>{ if(!c.block&&d[j]===Infinity) erros.push('inacessível '+c.x+','+c.y); });
  [...L.obj,...(L.supply||[])].forEach(([x,y])=>{ const c=g.cells[y*g.W+x]; if(!c.room||c.block) erros.push('objetivo fora '+x+','+y); });
  if(g.exit<0) erros.push('sem saída');
  const n=newGame({level:i,seed:1,team:[{char:0}]}), m=(a,b)=>Math.abs(a%g.W-b%g.W)+Math.abs((a/g.W|0)-(b/g.W|0));
  let junto=99; n.spawns.forEach((a,k)=>n.spawns.forEach((b,j)=>{ if(j>k) junto=Math.min(junto,m(a,b)); }));
  if(junto<3) erros.push('entradas coladas'); 
  [g.exit,...L.obj.map(([x,y])=>y*g.W+x)].forEach(t=>{ const perto=Math.min(...n.spawns.map(a=>m(a,t))); if(perto>6) erros.push('alvo sem entrada perto '+perto); });
  console.log('  entradas',n.spawns.length,'menor distância',junto); if(!L.map.join('').includes('@')) erros.push('sem início');
  (L.blocks||[]).forEach(([t,x,y,w,h])=>{ for(let a=0;a<w;a++) for(let b=0;b<h;b++) if(!g.cells[(y+b)*g.W+x+a].block) erros.push('visual de obstáculo em casa livre '+t+' '+(x+a)+','+(y+b)); });
  console.log(i+1, g.W+'x'+g.H, 'interior', g.cells.filter(c=>c.room).length, 'paredes', Object.keys(g.walls).length, erros.length?[...new Set(erros)].slice(0,12).join(' | '):'ok'); });
`);
