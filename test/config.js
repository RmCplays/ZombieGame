// aba Configurações: o som sai do menu e da pausa, abre pelos dois lugares, volta certo e grava os volumes
const {chromium}=require('./pw');
(async()=>{
  const b=await chromium.launch(), p=await b.newPage({viewport:{width:375,height:700}}), erros=[]; p.on('pageerror',e=>erros.push(e.message));
  // por HTTP, como no site: em file:// o Chromium às vezes perde o localStorage ao recarregar rápido
  const srv=require('http').createServer((q,r)=>{ if(q.url!=='/'){ r.statusCode=404; return r.end(); } r.setHeader('content-type','text/html'); r.end(require('fs').readFileSync(__dirname+'/../index.html')); }).listen(0); srv.unref(); await new Promise(r=>srv.on('listening',r));
  const ok=(n,v)=>console.log(v?'ok':'FALHOU',n), url='http://localhost:'+srv.address().port+'/', dir=process.env.FOTOS;
  const foto=async n=>{ if(dir) await p.screenshot({path:`${dir}/${n}.png`}); };
  const abre=async()=>{ await p.goto(url); await p.waitForTimeout(400); await p.evaluate(()=>document.getElementById('splash')?.remove()); };
  const muda=(id,v)=>p.$eval('#'+id,(r,v)=>{ r.value=v; r.dispatchEvent(new Event('input',{bubbles:true})); r.dispatchEvent(new Event('change',{bubbles:true})); },v);
  await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1')); await abre();
  ok('menu sem controles de som', !(await p.$('.vol'))); await foto('menu');
  await p.click('#cfg'); ok('abre pelo menu com 2 volumes', (await p.$$('.modal .vol')).length===2); await foto('config');
  await muda('vm',25); await muda('vs',40);
  ok('volumes mudam na hora', await p.evaluate(()=>volMus===25&&volSfx===40&&$('vm').nextElementSibling.textContent==='25%'));
  await p.click('.modal [data-x="0"]'); ok('volta ao menu', !(await p.$('.modal'))&&!!(await p.$('#solo')));
  await abre(); await p.click('#cfg'); ok('volumes gravados', await p.evaluate(()=>$('vm').value==='25'&&$('vs').value==='40')); await p.click('.modal [data-x="0"]');
  await p.evaluate(()=>startGame({level:0,seed:7,regra:4,team:[0,1,4,5].map(c=>({char:c,owner:null}))})); await p.click('.modal [data-x="0"]');
  await p.click('#back'); ok('pausa sem controles de som', !(await p.$('.vol'))); await foto('pausa');
  await p.click('.modal [data-x="1"]'); await muda('vs',0); ok('abre pela pausa e muda o volume', await p.evaluate(()=>volSfx===0));
  await p.click('.modal [data-x="0"]'); ok('volta para a pausa', !!(await p.$('.modal [data-x="2"]')));
  await p.click('.modal [data-x="0"]'); ok('volta ao jogo', !(await p.$('.modal'))&&!!(await p.$('#game')));
  console.log('erros',erros); await b.close();
})();
