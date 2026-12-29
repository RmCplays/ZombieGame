// entrada com música (toque de celular), inventário com atributos e tutorial
const { chromium } = require('../pw');
(async()=>{ const br=await chromium.launch(), ctx=await br.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,hasTouch:true,isMobile:true}), p=await ctx.newPage(), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html');
  await p.screenshot({path:'/tmp/s0.png'});
  await p.tap('#splash'); await p.waitForTimeout(1500);
  console.log('um toque:', await p.evaluate(()=>({estado:MUS?.ac.state,trilha:MUS?.track,splash:!!document.getElementById('splash')})));
  await p.screenshot({path:'/tmp/first.png'});
  console.log('1a vez abre:', !!(await p.$('#tut'))); await p.tap('#tSkip');
  await p.reload(); await p.tap('#splash'); await p.waitForTimeout(300); console.log('2a vez não abre:', !(await p.$('#tut')));
  await p.evaluate(()=>{ startGame({level:0,seed:4,team:[{char:7},{char:0}]}); closeModal(); const g=S.g; g.zombies=[]; g.deck=['precisao']; g.surv[0].c=g.cells.findIndex(c=>c.room); g.surv[0].inv[3]='bandagem'; S.vis.clear(); render(); });
  await p.screenshot({path:'/tmp/s1.png'});
  await p.tap('#aSearch'); await p.waitForTimeout(500); await p.screenshot({path:'/tmp/s2.png'});
  await p.tap('#ivOk'); await p.tap('#help'); await p.waitForTimeout(300);
  const n=await p.evaluate(()=>TUTORIAL.length);
  for(let i=0;i<n;i++){ await p.screenshot({path:`/tmp/t${i}.png`}); await p.tap('#tNext'); await p.waitForTimeout(80); }
  console.log('tutorial fechou:', await p.evaluate(()=>!document.getElementById('tut')), 'paginas', n);
  console.log('erros',errs); await br.close(); })();
