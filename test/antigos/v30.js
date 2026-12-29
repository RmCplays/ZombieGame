// tutorial do menu, som de item e tempo de partida
const { chromium } = require('../pw');
(async()=>{ const br=await chromium.launch(), p=await br.newPage({viewport:{width:390,height:700},hasTouch:true}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>{ localStorage.setItem('qm_tutVisto','true'); document.getElementById('splash')?.remove(); });
  await p.tap('#how'); console.log('tutorial no menu:', await p.evaluate(()=>[!!document.getElementById('tut'), TUTORIAL.length]));
  for(let i=0;i<14;i++){ await p.screenshot({path:`/tmp/t${i}.png`}); await p.tap('#tNext'); await p.waitForTimeout(60); }
  await p.evaluate(()=>{ window.ouvidos=[]; const o=sfx; sfx=k=>{ ouvidos.push(k); o(k); }; startGame({level:0,seed:4,team:[{char:7}]}); closeModal(); const g=S.g; g.zombies=[]; g.surv[0].c=g.cells.findIndex(c=>c.room); S.clock.base=754000; render(); });
  await p.tap('#aSearch'); await p.waitForTimeout(800); console.log('sons:', await p.evaluate(()=>ouvidos.join()));
  await p.evaluate(()=>{ closeModal(); S.invOpen=null; S.novo=null; S.g.over='lose'; render(); }); await p.waitForTimeout(1500);
  console.log(await p.evaluate(()=>document.querySelector('.tempo')?.textContent)); await p.screenshot({path:'/tmp/end.png'});
  console.log('erros',errs); await br.close(); })();
