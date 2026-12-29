// dois jogadores: o convidado precisa conseguir mover os sobreviventes dele (toque na tela)
const { chromium } = require('./pw');
const FAKE = `window.QM_TRANSPORT=async(code,host,onMsg)=>{const b=new BroadcastChannel('qm'+code);b.onmessage=e=>onMsg(e.data);return{send:d=>b.postMessage(JSON.parse(JSON.stringify(d))),close:()=>b.close()}}`;
(async()=>{
  const br=await chromium.launch(), ctx=await br.newContext({viewport:{width:390,height:760},deviceScaleFactor:2,hasTouch:true});
  await ctx.addInitScript(FAKE); const errs=[];
  const page=async()=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  const h=await page(), c=await page();
  await h.click('#create'); await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code'); const code=await h.textContent('.code');
  await c.click('#join'); await c.fill('#nick','Ana'); await c.fill('#code',code); await c.click('#go'); await c.waitForSelector('[data-c]');
  await c.click('[data-c="3"]'); await h.waitForTimeout(400); await h.click('#go'); await c.waitForSelector('#cv');
  await h.click('.modal [data-x="0"]'); await c.waitForTimeout(500);
  const state=q=>q.evaluate(()=>JSON.stringify([S.acts.length,S.g.turn,S.g.zombies,S.g.surv.map(s=>[s.c,s.ap,s.hp])]));
  const tapMove=async q=>{ const r=await q.evaluate(()=>{const g=S.g,i=g.cells.findIndex((_,i)=>options(i).some(o=>o.a.t==='move'));if(i<0)return null;const b=document.getElementById('cv').getBoundingClientRect();return{x:b.left+view.x+(i%g.W+.5)*view.s,y:b.top+view.y+((i/g.W|0)+.5)*view.s,i,s:S.sel}});
    if(!r) return 'sem opção'; await q.touchscreen.tap(r.x,r.y); await q.waitForTimeout(500);
    return (await h.evaluate(r=>S.g.surv[r.s].c===r.i,r)) && (await c.evaluate(r=>S.g.surv[r.s].c===r.i,r)); };
  console.log('fora da vez, convidado não move:', (await tapMove(c))==='sem opção');
  console.log('anfitrião moveu nos dois aparelhos:', await tapMove(h));
  await h.click('#aEnd'); await c.waitForTimeout(400);
  console.log('fora da vez, anfitrião não move:', (await tapMove(h))==='sem opção');
  console.log('convidado moveu nos dois aparelhos:', await tapMove(c));
  await c.screenshot({path:'test/grade.png'});
  // fim de turno dos dois
  await c.click('#aEnd'); await h.waitForTimeout(600);
  console.log('turno', await h.evaluate(()=>S.g.turn), await c.evaluate(()=>S.g.turn), 'iguais', (await state(h))===(await state(c)));
  // convidado perde uma jogada e se ressincroniza
  await h.evaluate(()=>{ closeModal(); window._o=S.net.t.send; S.net.t.send=()=>{}; act({t:'end',s:S.sel}); S.net.t.send=window._o; });
  const antes=(await state(h))!==(await state(c)); await c.waitForTimeout(3500);
  console.log('perdeu mensagem:',antes,'recuperou:',(await state(h))===(await state(c)),'erros',errs);
  await br.close();
})();
