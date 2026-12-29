const { chromium } = require('../pw');
(async()=>{ const br=await chromium.launch(), p=await br.newPage({viewport:{width:390,height:740},deviceScaleFactor:2,hasTouch:true}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove());
  await p.evaluate(()=>{ startGame({level:0,seed:4,team:[0,1,2,3,4,5].map(c=>({char:c}))}); closeModal(); }); await p.waitForTimeout(600); await p.screenshot({path:'test/u1.png'});
  await p.evaluate(()=>{ const g=S.g, sala=g.cells.findIndex(c=>c.room); g.surv[0].c=sala; g.surv[1].c=sala; g.zombies=[]; S.vis.clear(); render(); });
  await p.tap('#aSearch'); await p.waitForTimeout(300); await p.screenshot({path:'test/u2.png'});
  // toca no machado e depois numa vaga da mochila do aliado
  const ap=await p.evaluate(()=>S.g.surv[0].ap);
  await p.tap('[data-o="0"] [data-i="0"]'); await p.tap('[data-o="1"] [data-i="6"]');
  console.log('troca pela tela:', await p.evaluate(ap=>S.g.surv[1].inv[6]==='machado'&&S.g.surv[0].ap===ap,ap));
  await p.tap('#ivOk'); console.log('fechou:', await p.evaluate(()=>!document.querySelector('.modal')), 'repetir desabilitado:', await p.isDisabled('#aSearch'));
  // música: renderiza 30 s fora do tempo real e mede o volume
  console.log('música', await p.evaluate(async()=>{ const ac=new OfflineAudioContext(1,22050*30,22050); const gr=musicGraph(ac,ac.destination); gr.schedule(30); const b=(await ac.startRendering()).getChannelData(0); let pk=0,sq=0; for(const v of b){pk=Math.max(pk,Math.abs(v)); sq+=v*v;} return {pico:+pk.toFixed(2),rms:+Math.sqrt(sq/b.length).toFixed(3),tocando:!!MUS}; }));
  console.log('erros',errs); await br.close(); })();
