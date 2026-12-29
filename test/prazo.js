// o botão de reconectar some 1 minuto depois de sair da sala (prazo encurtado para 4 s no teste)
const { chromium } = require('./pw');
(async()=>{
  const br=await chromium.launch(), errs=[], ok=(n,v)=>console.log(v?'ok ':'FALHOU',n);
  const abre=async(idade,prazo)=>{ const p=await br.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(([i,v])=>{ if(v) window.QM_TEMPOS={volta:v}; localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_sala',JSON.stringify({code:'ABCDE',me:'x',name:'Ana',ts:Date.now()-i})); },[idade,prazo]);
    await p.goto('file://'+__dirname+'/../index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  ok('saiu há 1 hora: sem botão', !(await (await abre(3600e3)).$('#back2')));
  ok('saiu há 61 s: sem botão', !(await (await abre(61e3)).$('#back2')));
  ok('saiu há 20 s: com botão', !!(await (await abre(20e3)).$('#back2')));
  const p=await abre(0,4000); ok('com botão', !!(await p.$('#back2'))); await p.waitForTimeout(4500); ok('some sozinho com o menu aberto', !(await p.$('#back2')));
  console.log('erros',errs); await br.close();
})();
