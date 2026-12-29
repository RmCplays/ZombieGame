const { chromium } = require('./pw');
const FAKE = `window.QM_TRANSPORT=async(code,host,onMsg)=>{const b=new BroadcastChannel('qm'+code);b.onmessage=e=>onMsg(e.data);return{send:d=>b.postMessage(JSON.parse(JSON.stringify(d))),close:()=>b.close()}}`;
(async()=>{
  const br=await chromium.launch(), ctx=await br.newContext({viewport:{width:390,height:760},deviceScaleFactor:2,hasTouch:true});
  await ctx.addInitScript(FAKE);
  const errs=[]; const page=async()=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text())); await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  const p=await page(); await p.screenshot({path:'test/1menu.png'});
  await p.click('#solo'); await p.click('[data-l="0"]'); await p.screenshot({path:'test/2team.png'}); await p.click('#go'); await p.click('.modal [data-x="0"]');
  await p.waitForTimeout(700); await p.screenshot({path:'test/3game.png'});
  // turnos aleatórios pela interface
  for(let i=0;i<300;i++){
    if(await p.$('#adie')){ await p.click('#adie'); await p.waitForTimeout(100); continue; }
    const m=await p.$('.modal button'); if(m){ await m.click(); if(!(await p.$('#cv'))) break; continue; }
    const r=await p.evaluate(()=>{const g=S.g,list=[];g.cells.forEach((c,i)=>{if(options(i).length)list.push(i)});const c=list[Math.floor(Math.random()*list.length)];const b=document.getElementById('cv').getBoundingClientRect();return c===undefined?null:{x:b.left+view.x+(c%g.W+.5)*view.s,y:b.top+view.y+((c/g.W|0)+.5)*view.s}});
    if(r&&Math.random()<.8) await p.mouse.click(r.x,r.y); else { const id=['#aSearch','#aEnd','#aNoise','#aEnd','[data-i="0"]','[data-i="2"]'][Math.random()*6|0]; const e=await p.$(id+':not([disabled])'); if(e) await e.click().catch(()=>{}); }
  }
  await p.evaluate(()=>{closeModal(); menu(); store.set('save',null); menu()});
  // fase 7 (escura) e 10
  for(const l of [6,9,3]){ await p.evaluate(l=>{S=null; startGame({level:l,seed:5,classic:false,team:[0,1,2,3].map(c=>({char:c,owner:null}))})},l); await p.click('.modal [data-x="0"]'); await p.waitForTimeout(600); await p.screenshot({path:`test/lv${l+1}.png`}); await p.evaluate(()=>menu()); }
  // multiplayer
  const h=await page(), c=await page();
  await h.evaluate(()=>{store.set('save',null);menu()}); await h.click('#create'); await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code');
  const code=await h.textContent('.code');
  await c.evaluate(()=>menu()); await c.click('#join'); await c.fill('#nick','Ana'); await c.fill('#code',code); await c.click('#go'); await c.waitForSelector('[data-c]');
  await c.click('[data-c="3"]'); await h.waitForTimeout(400); await h.screenshot({path:'test/4lobby.png'});
  await h.click('#go'); await c.waitForSelector('#cv'); await h.click('.modal [data-x="0"]'); await c.waitForTimeout(500);
  for(let i=0;i<12;i++){ for(const q of [h,c]){ const m=await q.$('.modal button'); if(m) await m.click(); const b=await q.$(i%3===2?'#aEnd:not([disabled])':'#aNoise:not([disabled])'); if(b) await b.click().catch(()=>{}); await q.waitForTimeout(80);} }
  await c.waitForTimeout(3000);
  const snap=q=>q.evaluate(()=>JSON.stringify([S.acts.length,S.g.turn,S.g.seed,S.g.zombies,S.g.surv.map(s=>[s.c,s.hp,s.xp,s.inv])]));
  console.log('sincronizado:',(await snap(h))===(await snap(c)), 'ações', await h.evaluate(()=>S.acts.length));
  // convidado perde mensagens e ressincroniza
  await h.evaluate(()=>{const o=S.net.t.send; S.net.t.send=()=>{}; closeModal(); act({t:'end',s:S.sel}); S.net.t.send=o;});
  await c.waitForTimeout(3500); console.log('ressincronizado:',(await snap(h))===(await snap(c)));
  await c.screenshot({path:'test/5guest.png'});
  await p.setViewportSize({width:1280,height:720}); await p.evaluate(()=>{S=null;startGame({level:4,seed:9,team:[0,1,4,7].map(c=>({char:c}))})}); await p.click('.modal [data-x="0"]'); await p.waitForTimeout(500); await p.screenshot({path:'test/6desk.png'});
  await p.setViewportSize({width:390,height:760}); await p.evaluate(()=>{S=null;startGame({level:0,seed:2,team:[{char:0},{char:1}]})}); await p.click(".modal [data-x='0']"); await p.evaluate(()=>{S.g.surv[0].xp=12;render()}); await p.screenshot({path:"test/7skill.png"}); await p.click(".modal [data-x='0']"); await p.evaluate(()=>{S.g.over="win";render()}); await p.waitForTimeout(1300); await p.screenshot({path:"test/8win.png"}); await p.click(".modal [data-x='0']"); console.log("fase apos vitoria", await p.evaluate(()=>S.g.level+1));
  console.log('erros:',errs.slice(0,8)); await br.close();
})();
