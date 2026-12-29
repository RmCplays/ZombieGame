// sala com 3: apelidos, continuar de um vale para todos, dado arrastado, queda, reconexão, divisão e troca de anfitrião
const { chromium } = require('./pw');
const FAKE = `window.QM_TEMPOS={queda:3500,volta:6000,fila:3000,junta:6000,retry:2000};
window.QM_TRANSPORT=async(code,host,onMsg,onFail)=>{const id=Math.random();const b=new BroadcastChannel('qm'+code);
 if(host){ const q=new BroadcastChannel('qmh'+code); const ja=await new Promise(r=>{q.onmessage=e=>{if(e.data==='sim')r(true)};q.postMessage('?');setTimeout(()=>r(false),250)}); if(ja){q.close();b.close();throw new Error('ocupado')} q.onmessage=e=>{if(e.data==='?'&&!window._off)q.postMessage('sim')}; window._q=q; }
 b.onmessage=e=>{if(!window._off)onMsg(e.data)};return{send:d=>{if(!window._off)b.postMessage(JSON.parse(JSON.stringify(d)))},close:()=>{b.close(); if(host)window._q?.close()}}}`;
(async()=>{
  const br=await chromium.launch(), errs=[], ok=(n,v)=>console.log(v?'ok ':'FALHOU',n);
  const ctx=await br.newContext({viewport:{width:1500,height:820}});
  await ctx.route('http://qm.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:require('fs').readFileSync(__dirname+'/../index.html','utf8')})); await ctx.addInitScript(FAKE); await ctx.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
  const page=async()=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('http://qm.test/'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  const h=await page(), a=await page(), c=await page();
  await h.click('#create'); await h.click('#mk'); ok('apelido obrigatório',(await h.textContent('#m')).length>3||await h.inputValue('#nick')!=='' );
  await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code'); const code=await h.textContent('.code');
  for(const [p,n,i] of [[a,'Ana',3],[c,'<i>Bia</i>',4]]){ await p.click('#join'); await p.fill('#nick',n); await p.fill('#code',code); await p.click('#go'); await p.waitForSelector('[data-c]'); await p.click(`[data-c="${i}"]`); await p.waitForTimeout(500); }
  await h.click('#go'); await a.waitForSelector('#cv'); await c.waitForSelector('#cv');
  await c.click('.modal [data-x="0"]'); await h.waitForTimeout(500);
  ok('"Vamos" de um vale para todos', !(await h.$('.modal'))&&!(await a.$('.modal')));
  ok('anúncio de vez com apelido', (await a.textContent('#turn')).includes('Rod'));
  await a.screenshot({path:'test/s_vez.png'});
  await h.waitForTimeout(2000);
  // zumbi ao lado: ataque com o dado
  await h.evaluate(()=>{ const g=S.g,s=activeOf(g); for(const p of [0,1]) 0; });
  const prep=q=>q.evaluate(()=>{ const g=S.g,s=activeOf(g); s.inv[0]='facao'; g.zombies.push({id:999,t:'w',c:s.c}); });
  for(const p of [h,a,c]) await prep(p);
  await h.evaluate(()=>{ const s=activeOf(S.g); render(); aimDice({t:'melee',s:s.i,slot:0,c:s.c}); });
  ok('dado aparece e nada acontece antes de soltar', !!(await h.$('#adie')) && await h.evaluate(()=>S.acts.length===0));
  await h.screenshot({path:'test/s_dado.png'});
  const d=await h.locator('#adie').boundingBox(); await h.mouse.move(d.x+30,d.y+30); await h.mouse.down(); await h.mouse.move(d.x-40,d.y-60,{steps:5}); await h.mouse.move(d.x-140,d.y-200,{steps:4}); await h.mouse.up();
  await a.waitForTimeout(500); ok('dados rolam no tabuleiro dos outros, sem telinha', !!(await a.$('#dlayer .d3')) && await a.evaluate(()=>document.getElementById('dice').hidden));
  await h.screenshot({path:'test/s_rolando.png'});
  await a.waitForSelector('#dice:not([hidden])',{timeout:6000}); await h.waitForSelector('#dice:not([hidden])'); await c.waitForSelector('#dice:not([hidden])');
  await a.screenshot({path:'test/s_resultado.png'});
  await a.click('#dice button'); await h.waitForTimeout(500);
  ok('continuar de um fecha para todos', await h.evaluate(()=>document.getElementById('dice').hidden&&!document.getElementById('dlayer')) && await c.evaluate(()=>document.getElementById('dice').hidden));
  // queda de um convidado
  await c.evaluate(()=>window._off=true); await h.waitForTimeout(6000);
  const av=await a.textContent('#away'); ok('mostra quem caiu pelo nome e o tempo: '+av, av.includes('<i>Bia</i>')&&/0:0\d/.test(av));
  await c.evaluate(()=>window._off=false); await h.waitForTimeout(5000);
  ok('voltou antes do prazo', await a.evaluate(()=>document.getElementById('away').hidden) && await h.evaluate(()=>S.g.surv.length===new Set(S.g.surv.map(s=>s.char)).size && S.g.surv.filter(s=>S.cfg.names[s.owner]==='<i>Bia</i>').length===1));
  // fecha e reabre o jogo: botão reconectar no menu
  const me=await c.evaluate(()=>S.me); await c.close(); await h.waitForTimeout(2000);
  const c2=await page(); ok('menu oferece reconectar', !!(await c2.$('#back2'))); await c2.close(); await h.waitForTimeout(10000);
  const donos=q=>q.evaluate(()=>JSON.stringify(S.g.surv.map(s=>S.cfg.names[s.owner])));
  ok('dividiu entre os que ficaram '+await donos(h), !(await donos(h)).includes('Bia') && await donos(h)===await donos(a));
  // anfitrião cai
  await h.close(); await a.waitForTimeout(5000);
  ok('convidado vê o anfitrião caído: '+(await a.textContent('#away')).slice(0,40), (await a.textContent('#away')).includes('Rod'));
  await a.waitForTimeout(16000);
  ok('convidado assume a sala e fica com os sobreviventes '+await donos(a), await a.evaluate(()=>S.net.host && S.g.surv.every(s=>s.owner===S.me)));
  ok('jogo segue', await a.evaluate(()=>{ clearNotices(); return act({t:'end',s:activeOf(S.g).i}); }));
  console.log('erros',errs); await br.close();
})();
