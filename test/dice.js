const { chromium } = require('./pw');
(async()=>{ const br=await chromium.launch(), p=await br.newPage({viewport:{width:390,height:760},deviceScaleFactor:2}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove());
  await p.evaluate(()=>{ startGame({level:0,seed:4,team:[{char:0},{char:6}]}); closeModal(); const g=S.g; g.zombies=[{id:901,t:'w',c:g.start},{id:902,t:'w',c:g.start}]; g.surv[0].inv[0]='katana'; S.sel=0; render(); act({t:'melee',s:0,slot:0,c:g.start}); });
  await p.waitForTimeout(450); await p.screenshot({path:'test/d1.png'}); await p.waitForTimeout(900); await p.screenshot({path:'test/d2.png'});
  console.log('erros',errs); await br.close(); })();
