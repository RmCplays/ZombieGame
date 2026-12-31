// programa de PC (pasta steam/) de verdade, montado para Linux (ou o .exe, com QM_EXE; o GitHub testa em Windows, ver .github/workflows/pc.yml). Antes: cd steam && npm install && node gera.js --linux. Sem tela: xvfb-run -a node test/pc.js. REDE=1 também abre uma sala no servidor de verdade
const {_electron}=require('./pw'), fs=require('fs'), os=require('os'), path=require('path');
const saida=path.join(__dirname,'../steam/saida'), exe=process.env.QM_EXE||path.join(saida,'QuarteiraoMorto-linux-x64/QuarteiraoMorto');
(async()=>{
  const ok=(n,v)=>{ console.log(v?'ok':'FALHOU',n); if(!v) process.exitCode=1; }, erros=[], pastas=[];
  const nova=()=>{ const d=fs.mkdtempSync(path.join(os.tmpdir(),'qm-pc-')); pastas.push(d); return d; };
  const abre=async(dados,env={})=>{ const e=await _electron.launch({executablePath:exe,args:['--no-sandbox','--lang=pt-BR',...(process.env.REDE&&process.env.HTTPS_PROXY?['--proxy-server='+process.env.HTTPS_PROXY]:[])],env:{...process.env,QM_DADOS:dados,LANG:'pt_BR.UTF-8',...env}});
    const p=await e.firstWindow(); p.on('pageerror',x=>erros.push(x.message)); await p.waitForFunction(()=>typeof SONS==='object'&&document.getElementById('solo')); await p.evaluate(()=>{ localStorage.setItem('qm_tutVisto','1'); setLang('pt'); document.getElementById('splash')?.remove(); menu(); }); return {e,p}; };
  const d=nova(), perfil=path.join(d,'nuvem/perfil.json'), janela=(e,f)=>e.evaluate(({BrowserWindow},f)=>{ const w=BrowserWindow.getAllWindows()[0]; return eval(f)(w); },String(f));
  let {e,p}=await abre(d); const tem=s=>p.$(s).then(x=>!!x), esc=()=>p.keyboard.press('Escape');
  ok('origem aceita pelo servidor das salas',await p.evaluate(()=>location.origin==='http://localhost'&&isSecureContext));
  ok('sem acesso ao sistema na página',await p.evaluate(()=>typeof require==='undefined'&&typeof process==='undefined'));
  ok('arquivos fora do jogo não abrem',await p.evaluate(async()=>(await Promise.all(['/../main.js','/%2e%2e/main.js','/..%2fmain.js','/nada.js'].map(u=>fetch(u).then(r=>r.status)))).every(s=>s===404)));
  ok('sem botão de testador, com botão de sair',!(await tem('#test'))&&await tem('#sair'));
  ok('abre em tela cheia',await janela(e,w=>w.isFullScreen()));
  await p.click('#cfg'); await p.click('.modal [data-x="1"]'); await p.waitForTimeout(500); ok('configurações: sai da tela cheia',!(await janela(e,w=>w.isFullScreen())));
  await esc(); ok('Esc fecha as configurações',!(await tem('.modal')));
  await p.click('#ach'); ok('fora da Steam, diz que salva no aparelho',(await p.textContent('.screen')).includes('Salvo neste aparelho')); await esc(); ok('Esc volta ao menu',await tem('#solo')); await esc(); ok('Esc no menu não faz nada',await tem('#solo'));
  const medida=async(l,a)=>{ await e.evaluate(({BrowserWindow},[l,a])=>BrowserWindow.getAllWindows()[0].setContentSize(l,a),[l,a]); await p.waitForTimeout(500); return janela(e,w=>[...w.getContentSize(),w.webContents.getZoomFactor()]); };
  const m=[await medida(1280,720),await medida(1600,900)]; ok('o jogo cresce com a janela '+m.join(' | '),m.every(([l,a,z])=>Math.abs(z-Math.max(1,Math.min(l/1280,a/720)))<.02));
  await p.evaluate(()=>startGame({level:0,seed:7,regra:4,team:[0,1].map(c=>({char:c,owner:null}))})); await esc(); ok('Esc fecha a abertura da fase',!(await tem('.modal'))&&await tem('#cv'));
  await p.waitForFunction(()=>!ocupado()); await p.evaluate(()=>slotTap(0)); await esc(); ok('Esc solta o item escolhido, sem pausar',!(await tem('.modal'))&&await p.evaluate(()=>S.slot===null));
  await esc(); ok('Esc abre a pausa',await tem('.modal [data-x="2"]')); await esc(); ok('Esc volta ao jogo',!(await tem('.modal'))&&await tem('#cv'));
  await p.evaluate(()=>{ act({t:'end',s:activeOf(S.g).i}); persist(); Perfil.concluir(0,61000,2); }); await p.waitForTimeout(400);
  ok('progresso gravado no arquivo da nuvem',JSON.parse(fs.readFileSync(perfil,'utf8')).fases[0].ms===61000);
  await p.evaluate(()=>loadScript(PEERJS_URL)); ok('PeerJS vem de dentro do programa',await p.evaluate(()=>typeof Peer==='function'));
  await p.evaluate(()=>menu()); const fim=new Promise(r=>e.process().once('exit',r)); await p.click('#sair').catch(()=>{}); ok('Sair do jogo fecha o programa',await Promise.race([fim.then(()=>true),new Promise(r=>setTimeout(()=>r(false),8000))]));
  ({e,p}=await abre(d,{SteamAppId:'480'})); ok('partida salva continua depois de fechar',await tem('#cont')); ok('lembra que saiu da tela cheia',!(await janela(e,w=>w.isFullScreen())));
  await p.click('#ach'); ok('aberto pela Steam, cita o Steam Cloud',(await p.textContent('.screen')).includes('Sincronizado com Steam Cloud')); await e.close();
  const outro=nova(); fs.mkdirSync(path.join(outro,'nuvem')); fs.copyFileSync(perfil,path.join(outro,'nuvem/perfil.json')); ({e,p}=await abre(outro)); await p.waitForTimeout(300); ok('outro computador recebe o progresso',await p.evaluate(()=>Perfil.recorde(0)?.ms===61000)); await e.close();
  fs.writeFileSync(path.join(outro,'nuvem/perfil.json'),'{quebrado'); ({e,p}=await abre(outro)); await p.waitForTimeout(300); ok('arquivo estragado não trava nem perde o que está no aparelho',await p.evaluate(()=>Perfil.recorde(0)?.ms===61000)&&JSON.parse(fs.readFileSync(path.join(outro,'nuvem/perfil.json'),'utf8')).fases[0].ms===61000); await e.close();
  if(process.env.REDE){ const a=await abre(nova()), b=await abre(nova());
    await a.p.click('#create'); await a.p.fill('#nick','Ana'); await a.p.click('#mk'); await a.p.waitForSelector('.code',{timeout:30000}); const cod=await a.p.textContent('.code');
    await b.p.click('#join'); await b.p.fill('#nick','Bia'); await b.p.fill('#code',cod); await b.p.click('#go'); await b.p.waitForSelector('[data-c]',{timeout:30000});
    await a.p.waitForFunction(()=>S.lobby.players.length===2,null,{timeout:10000}); ok('sala no servidor de verdade, entre dois programas',true); await a.e.close(); await b.e.close(); }
  console.log('erros',erros); if(erros.length) process.exitCode=1; pastas.forEach(x=>fs.rmSync(x,{recursive:true,force:true,maxRetries:10,retryDelay:300}));
})().catch(e=>{ console.log('FALHOU',e.message); process.exit(1); });
