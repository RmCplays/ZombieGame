// jogo como roda dentro dos apps, de Android e (vibração e convite) de iOS: mesma origem (https://localhost), arquivos do app e botão de voltar. REDE=1 também abre uma sala no servidor de verdade
const {chromium}=require('./pw'), fs=require('fs'), path=require('path'), raiz=path.join(__dirname,'..');
(async()=>{
  const ok=(n,v)=>{ console.log(v?'ok':'FALHOU',n); if(!v) process.exitCode=1; }, erros=[], fora=[];
  const proxy=process.env.REDE&&process.env.HTTPS_PROXY, b=await chromium.launch(proxy?{proxy:{server:proxy,bypass:'localhost'}}:{});
  const novo=async()=>{ const c=await b.newContext({viewport:{width:390,height:760},locale:'pt-BR'}), p=await c.newPage(); p.on('pageerror',e=>erros.push(e.message));
    await c.route('**/*',r=>{ const u=new URL(r.request().url()); if(u.host!=='localhost'){ fora.push(u.href); return r.abort(); }
      const f=u.pathname.slice(1), arq=f==='peerjs.min.js'?path.join(raiz,'android/app',f):path.join(raiz,f); if(!fs.existsSync(arq)) return r.fulfill({status:404,body:''});
      let body=fs.readFileSync(arq); if(f==='index.html') body=String(body).replace('<head>\n',"<head>\n<script>window.QM_APP='android'</script>\n");
      r.fulfill({body,contentType:f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'image/png'}); });
    await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1')); await p.goto('https://localhost/index.html'); await p.waitForTimeout(500); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  const p=await novo(), volta=()=>p.evaluate(()=>voltarTela()), tem=s=>p.$(s).then(e=>!!e);
  ok('gravações carregam',await p.evaluate(()=>typeof SONS==='object'));
  ok('sem service worker no app',await p.evaluate(async()=>!(await navigator.serviceWorker?.getRegistrations())?.length));
  ok('no menu, voltar sai do app',await volta()===false);
  for(const [id,sel] of [['lang','.langs'],['cfg','.priv'],['how','#tut'],['solo','[data-l="0"]'],['create','#mk'],['join','#code'],['ach','.abates'],['cat','.conqs']]){
    await p.click('#'+id); const abriu=await tem(sel), r=await volta(); ok('voltar de '+id,abriu&&r===true&&!(await tem('.modal'))&&!(await tem('#tut'))&&await tem('#solo')); }
  await p.click('#solo'); await p.click('[data-l="0"]'); await volta(); ok('voltar da equipe vai para as fases',await tem('[data-l="0"]')); await volta();
  await p.evaluate(()=>startGame({level:0,seed:7,regra:4,team:[0,1].map(c=>({char:c,owner:null}))}));
  await volta(); ok('voltar fecha a abertura da fase',!(await tem('.modal'))&&await tem('#cv'));
  await volta(); ok('voltar na partida abre a pausa',await tem('.modal [data-x="2"]')); await p.click('.modal [data-x="1"]'); await volta(); ok('das configurações, volta para a pausa',await tem('.modal [data-x="2"]'));
  await volta(); ok('da pausa, volta ao jogo',!(await tem('.modal'))&&await tem('#cv'));
  const n=await p.evaluate(()=>S.acts.length); await p.click('#aInv'); const mochila=await tem('#ivOk'); await volta(); ok('voltar fecha a mochila sem gastar jogada',mochila&&!(await tem('.modal'))&&await p.evaluate(()=>S.acts.length)===n);
  await p.evaluate(()=>modal('<button data-x="0">Escolha</button>',[closeModal])); await volta(); ok('voltar não pula uma escolha obrigatória',await tem('.modal')); await p.evaluate(()=>{ closeModal(); menu(); });
  await p.evaluate(()=>loadScript(PEERJS_URL)); ok('PeerJS vem de dentro do app',await p.evaluate(()=>typeof Peer==='function'));
  { const i=await novo(), so=()=>i.evaluate(()=>recados.splice(0)); // no iOS: vibra e convida para a sala, com sala de mentira
    await i.evaluate(()=>{ window.QM_APP='ios'; window.recados=[]; window.webkit={messageHandlers:{qm:{postMessage:m=>recados.push(m)}}}; window.QM_TRANSPORT=async()=>({send(){},close(){}}); menu(); sfx('hurt'); setSfxVol(0); sfx('step'); });
    ok('iPhone vibra, mesmo sem som',JSON.stringify(await so())==='[{"vibra":"forte"},{"vibra":"leve"}]');
    await i.click('#create'); await i.fill('#nick','Ana'); await i.click('#mk'); await i.waitForSelector('#conv'); await so(); await i.click('#conv'); const [m]=await so(), cod=await i.textContent('.code'); ok('botão Convidar manda o código: '+m?.convida,m?.convida?.includes(cod)); }
  ok('no Android e no site não há botão Convidar',await p.evaluate(async()=>{ window.QM_TRANSPORT=async()=>({send(){},close(){}}); await createRoom('Ana'); const r=!!$('mk')||!!document.querySelector('.code')&&!$('conv'); menu(); return r&&!$('conv'); }));
  ok('nada carregado de fora '+fora,!fora.length);
  if(process.env.REDE){ const c=await novo();
    await p.click('#create'); await p.fill('#nick','Ana'); await p.click('#mk'); await p.waitForSelector('.code',{timeout:30000}); const cod=await p.textContent('.code');
    await c.click('#join'); await c.fill('#nick','Bia'); await c.fill('#code',cod); await c.click('#go'); await c.waitForSelector('[data-c]',{timeout:30000});
    await p.waitForFunction(()=>S.lobby.players.length===2,null,{timeout:10000}); ok('sala no servidor de verdade, com a origem do app',true); }
  console.log('erros',erros); if(erros.length) process.exitCode=1; await b.close();
})();
