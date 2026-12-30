// espectador, volta para a sala no fim, expulsão, dado visto pelos outros e vozes
const { chromium } = require('./pw');
const src=require('fs').readFileSync(__dirname+'/sala.js','utf8');
const FAKE=src.slice(src.indexOf('`')+1, src.indexOf('`',src.indexOf('`')+1));
(async()=>{
  const br=await chromium.launch(), errs=[], ok=(n,v)=>console.log(v?'ok ':'FALHOU',n);
  const ctx=await br.newContext({locale:'pt-BR',viewport:{width:1300,height:760}});
  await ctx.addInitScript(FAKE); await ctx.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
  const page=async()=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text())); await p.goto('file://'+__dirname+'/../index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  const entra=async(n,code)=>{ const p=await page(); await p.click('#join'); await p.fill('#nick',n); await p.fill('#code',code); await p.click('#go'); return p; };
  const h=await page(); await h.click('#create'); await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code'); const code=await h.textContent('.code');
  const a=await entra('Ana',code); await a.waitForSelector('[data-c]'); await a.click('[data-c="3"]'); await h.waitForTimeout(500);
  // expulsar e voltar
  await h.click('[data-k]'); await a.waitForSelector('#nick',{timeout:5000}); ok('expulso vai para a tela de entrada', (await a.textContent('#m')).includes('removido'));
  await h.waitForTimeout(3000); ok('sumiu da sala', !(await h.textContent('.quem')).includes('Ana'));
  await a.click('#go').catch(()=>{}); await a.fill('#nick','Ana'); await a.fill('#code',code); if(await a.$('#go:not([disabled])')) await a.click('#go'); await a.waitForSelector('[data-c]',{timeout:8000}); await a.click('[data-c="3"]'); await h.waitForTimeout(600); ok('entra de novo com o código', (await h.textContent('.quem')).includes('Ana'));
  await h.click('#go'); await a.waitForSelector('#cv'); await h.click('.modal [data-x="0"]'); await h.waitForTimeout(500);
  // espectador no meio
  const e=await entra('Edu',code); await e.waitForSelector('#cv',{timeout:8000}); await e.waitForTimeout(3000);
  ok('espectador assiste: '+await e.textContent('#card .who b'), (await e.textContent('#card .who b')).includes('Assistindo'));
  ok('espectador não entra no time', await h.evaluate(()=>S.g.surv.length===2));
  // dado visto pelos outros
  await h.evaluate(()=>{ const g=S.g,s=activeOf(g); s.inv[0]='facao'; aimDice({t:'melee',s:s.i,slot:0,c:s.c}); });
  await a.waitForSelector('#gdie',{timeout:3000}); ok('outro vê o dado aparecer',true);
  const d=await h.locator('#adie').boundingBox(); await h.mouse.move(d.x+30,d.y+30); await h.mouse.down(); await h.mouse.move(d.x-200,d.y-100,{steps:6}); await h.waitForTimeout(400);
  const p1=await e.locator('#gdie').boundingBox(); ok('vê pegando: '+await a.textContent('#gdie span'), (await a.textContent('#gdie span')).includes('Rod'));
  await h.mouse.move(d.x+200,d.y-60,{steps:6}); await h.waitForTimeout(400); const p2=await e.locator('#gdie').boundingBox(); ok('vê os movimentos '+(p2.x-p1.x|0)+'px', p2.x-p1.x>200);
  await a.screenshot({path:'test/e_dado.png'});
  await h.click('#acancel'); await a.waitForTimeout(500); ok('cancelar some nos outros', !(await a.$('#gdie')));
  // quem assiste também avisa quando cai e quando volta
  const aviso=(q,t)=>q.waitForFunction(t=>document.getElementById('avsala')?.textContent.includes(t),t,{timeout:9000,polling:100}).then(()=>true,()=>false);
  await e.evaluate(()=>window._off=true); ok('espectador caiu: todos veem', (await Promise.all([aviso(h,'Edu caiu da sala'),aviso(a,'Edu caiu da sala')])).every(Boolean));
  await e.evaluate(()=>window._off=false); ok('espectador voltou: todos veem', (await Promise.all([aviso(h,'Edu voltou para a sala'),aviso(a,'Edu voltou para a sala')])).every(Boolean));
  await e.waitForTimeout(1500); ok('continua assistindo', await e.evaluate(()=>isSpec()&&!S.net.lostAt));
  // fim de partida: todos para a sala
  for(const q of [h,a,e]) await q.evaluate(()=>{ clearNotices(); S.g.over='win'; render(); });
  await a.waitForTimeout(1600); ok('espectador não tem o botão', !(await e.textContent('.modal')).includes('Ir para a sala'));
  await a.click('.modal [data-x="0"]'); await h.waitForSelector('.code',{timeout:5000}); await a.waitForSelector('.code',{timeout:5000}); await e.waitForSelector('.code',{timeout:5000});
  ok('todos voltaram para a sala; quem assistia agora escolhe', !!(await e.$('[data-c]')));
  await e.click('[data-c="5"]'); await h.waitForTimeout(3500); ok('fase 2 marcada', await h.evaluate(()=>S.lobby.level===1));
  await h.click('#go'); await e.waitForSelector('#cv'); await a.waitForSelector('#cv'); ok('nova partida com os 3', await e.evaluate(()=>S.g.surv.length===3&&!isSpec()));
  console.log('erros',errs); await br.close();
})();
