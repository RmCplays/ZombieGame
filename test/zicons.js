const { chromium } = require('./pw');
(async()=>{ const br=await chromium.launch(), p=await br.newPage({viewport:{width:390,height:760},deviceScaleFactor:2}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove());
  await p.evaluate(()=>{ startGame({level:0,seed:4,team:[{char:0},{char:6}]}); closeModal(); const g=S.g; g.zombies=['w','r','b','a'].map((t,i)=>({id:i+1,t,c:7*7+i*2})); render(); });
  await p.waitForTimeout(900); await p.screenshot({path:'test/z1.png'});
  await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=800;c.height=230; c.style.cssText='position:fixed;left:0;top:0;width:390px;z-index:99;background:#3a3d40'; const x=c.getContext('2d'); ['w','r','b','a'].forEach((t,i)=>drawZombie(x,100+i*200,115,75,t,1)); document.body.appendChild(c); });
  await p.screenshot({path:'test/z2.png',clip:{x:0,y:0,width:390,height:112}}); console.log('erros',errs); await br.close(); })();
