// fotografa os 10 mapas inteiros (/tmp/map0.png ...)
const { chromium } = require('./pw');
(async()=>{ const br=await chromium.launch(), p=await br.newPage({viewport:{width:600,height:900}}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove());
  for(let l=0;l<10;l++){ const d=await p.evaluate(l=>{ startGame({level:l,seed:7,team:[0,1,2,3].map(c=>({char:c}))}); closeModal();
      const g=S.g, cv=document.createElement('canvas'); cv.width=g.W*56; cv.height=g.H*56; const x=cv.getContext('2d'); paintBoard(x,g,56);
      // paredes por cima, como na partida
      x.strokeStyle='#eee'; x.lineWidth=3; g.cells.forEach((c,i)=>{ for(const j of [c.x<g.W-1?i+1:-1,c.y<g.H-1?i+g.W:-1]){ if(j<0) continue; const d=g.cells[j]; const w=g.walls[ekey(i,j)]||(!c.block&&!d.block&&c.room!==d.room); if(!w) continue;
        x.strokeStyle=g.doors[ekey(i,j)]===false?'#d98a3d':'#111'; x.lineWidth=g.doors[ekey(i,j)]===false?7:5; x.beginPath(); if(j===i+1){ x.moveTo((c.x+1)*56,c.y*56); x.lineTo((c.x+1)*56,(c.y+1)*56); } else { x.moveTo(c.x*56,(c.y+1)*56); x.lineTo((c.x+1)*56,(c.y+1)*56); } x.stroke(); } });
      return cv.toDataURL(); },l);
    require('fs').writeFileSync(`/tmp/map${l}.png`,Buffer.from(d.split(',')[1],'base64')); }
  await p.setViewportSize({width:390,height:740}); await p.evaluate(()=>{ startGame({level:4,seed:7,team:[0,1].map(c=>({char:c}))}); closeModal(); }); await p.waitForTimeout(900); await p.screenshot({path:'/tmp/play.png'});
  console.log('erros',errs); await br.close(); })();
