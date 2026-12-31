/* Roda dentro do app, na versão de teste (ver Prova.swift). roda.js põe antes deste texto: FASE, FOTOS, roboLoja() e acha() */
const pede=m=>webkit.messageHandlers.prova.postMessage(m), espera=ms=>new Promise(r=>setTimeout(r,ms)), res={}, ok=(n,v,extra)=>{ res[n]=v?true:'FALHOU '+(extra??''); };
const ate=async(f,ms)=>{ for(const t=Date.now();Date.now()-t<ms;await espera(100)) if(f()) return true; return false; };
const erros=[]; addEventListener('error',e=>erros.push(e.message)); addEventListener('unhandledrejection',e=>erros.push(String(e.reason)));
const foto=async n=>{ await espera(900); await pede({foto:n}); };
try{
  if(FASE==='abre'){ // primeira vez: abre, conta como o app se comporta e deixa uma gravação
    await foto('0-abertura'); document.getElementById('splash')?.remove(); store.set('tutVisto',true); store.set('prova',{n:42}); menu();
    ok('sabe que está no app de iOS',window.QM_APP==='ios'); ok('origem aceita pelo servidor',location.origin==='capacitor://localhost',location.origin);
    ok('gravações de som carregam',await ate(()=>typeof SONS==='object',10000));
    ok('sem botão de testador',!$('test')); ok('sem service worker',!document.querySelector('link[rel=manifest]'));
    ok('idioma do aparelho',T('Voltar')===(IDIOMA==='pt'?'Voltar':'Back'),navigator.language);
    const s=getComputedStyle(document.body); ok('desvia da câmera e da barra',!TELEFONE||(parseFloat(s.paddingTop)>20&&parseFloat(s.paddingBottom)>10),s.padding);
    ok('jogo cabe na tela',document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1,[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight].join());
    ok('som liga',await (async()=>{ sfx('step'); return ate(()=>AC?.state==='running',3000); })(),typeof AC!=='undefined'&&AC?.state);
    await loadScript(PEERJS_URL).catch(()=>{}); ok('PeerJS vem de dentro do app',typeof Peer==='function'); ok('WebRTC existe',typeof RTCPeerConnection==='function');
    // o simulador do GitHub às vezes demora a ligar a rede: mede a conexão pura antes de culpar o jogo
    const liga=async()=>{ const t=Date.now(), w=new WebSocket(SERVIDOR+'/sala/AAAAA?p=conv&k=prova1234567890'); const r=await new Promise(f=>{ w.onopen=()=>f('abriu'); w.onclose=e=>f('fechou '+e.code); w.onerror=()=>f('erro'); setTimeout(()=>f('sem resposta'),25000); }); w.close(); return r+' em '+(Date.now()-t)+' ms'; };
    const redes=[]; for(let i=0;i<4;i++){ redes.push(await liga()); if(/^abriu/.test(redes.at(-1))) break; await espera(3000); } res['info rede']=redes.join('; ');
    $('create').click(); $('nick').value='Ana'; $('mk').click(); const abriu=await ate(()=>document.querySelector('.code'),20000); ok('abre sala no servidor de verdade',abriu,app.textContent.slice(0,200));
    if(abriu){ ok('botão Convidar',!!$('conv')); await foto('sala');
      let veio=null; const c=await viaServidor(SERVIDOR,S.net.code,false,m=>{ veio??=m; },()=>{}).catch(e=>e); ok('outro aparelho entra na sala',c?.send&&!c.espera,c?.message);
      if(c?.send){ c.send({t:'hello',from:'prova123',name:'Bia'}); ok('anfitrião responde ao convidado',await ate(()=>veio,8000)); c.close(); } menu(); }
    ok('gravou',store.get('prova',{}).n===42);
  }
  if(FASE==='volta'){ ok('recordes continuam depois de fechar o app',store.get('prova',{}).n===42,Object.keys(localStorage).join()); }
  if(FASE==='fotos'){
    document.getElementById('splash')?.remove(); store.set('tutVisto',true); const partidas={};
    const joga=async(q,extra)=>{ const m=partidas[q]??=acha(q); if(!m) throw new Error('sem partida para '+q);
      S=null; startGame(m.cfg,m.acts,60000*9); closeIntro(); closeModal(); clearNotices(); S.sel=activeOf(S.g).i; if(extra==='mochila') S.invOpen=S.sel; if(extra==='tudo'){ S.cam.all=true; S.cam.follow=true; } render(); await espera(1200); };
    const escuro=LEVELS.findIndex(l=>l.dark), CENAS={
      '1-partida':()=>joga([2,[0,1,3,5],10,'b']), '2-colosso':()=>joga([7,[0,1,5,6],10,'a']), '3-menu':()=>{ closeModal(); menu(); }, '4-noite':()=>joga([escuro,[0,1,2,5],8]),
      '5-equipe':()=>{ menu(); teamSelect(2); }, '6-mochila':()=>joga([7,[0,1,5,6],10,'a'],'mochila'), '7-mapa':()=>joga([7,[0,1,5,6],10,'a'],'tudo'), '8-fases':()=>{ menu(); levelSelect(); } };
    for(const [n,f] of Object.entries(CENAS)) if(FOTOS.includes(n[0])){ await f(); await foto(n); } ok('fotos tiradas',true);
  }
}catch(e){ erros.push(String(e.stack||e)); }
ok('sem erros',!erros.length,erros.join(' | ')); await pede({resultado:res});
