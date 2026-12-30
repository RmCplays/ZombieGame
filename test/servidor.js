// salas de verdade no próprio computador: servidor da pasta servidor/ (wrangler dev) e a reserva pelo PeerJS (servidor peer local).
// Precisa de: npm install (peer, peerjs e wrangler). Partes: sala, partida, reserva, peerjs; sem argumento roda todas ao mesmo tempo.
const { chromium } = require('./pw'), { spawn } = require('child_process'), http=require('http'), fs=require('fs'), path=require('path'), raiz=path.join(__dirname,'..');
const PARTES=['sala','partida','reserva','peerjs'], parte=process.argv[2], base=8700+10*PARTES.indexOf(parte), [SITE,PEER,SERV]=[base,base+1,base+2];
if(!parte){ Promise.all(PARTES.map(n=>new Promise(r=>{ const p=spawn(process.execPath,[__filename,n]); let t=''; p.stdout.on('data',d=>t+=d); p.stderr.on('data',d=>t+=d); p.on('exit',c=>{ console.log('== '+n+'\n'+t); if(c) process.exitCode=1; r(); }); }))); return; }
const espera=ms=>new Promise(r=>setTimeout(r,ms)), HTML=process.env.JOGO||path.join(raiz,'index.html');
const sobe=(cmd,args,cwd,pronto)=>new Promise((ok,no)=>{ const p=spawn(cmd,args,{cwd,detached:true,env:{...process.env,CI:'1',WRANGLER_SEND_METRICS:'false'}}); let t=''; const v=d=>{ t+=d; if(pronto.test(t)) ok(p); }; p.stdout.on('data',v); p.stderr.on('data',v); p.on('exit',()=>no(new Error(t))); setTimeout(()=>no(new Error('demorou: '+t)),60000); });
const mata=p=>{ try{ process.kill(-p.pid,'SIGKILL'); }catch(e){} };
const bin=n=>path.join(raiz,'node_modules/.bin',n), servidor=()=>sobe(bin('wrangler'),['dev','--port',String(SERV),'--ip','127.0.0.1','--inspector-port',String(base+3),'--persist-to','/tmp/qm-salas-'+parte],path.join(raiz,'servidor'),/Ready on/), peer=()=>sobe(bin('peerjs'),['--port',String(PEER),'--host','127.0.0.1'],raiz,/Started PeerServer/);
(async()=>{
  const ok=(n,v)=>{ console.log(v?'ok ':'FALHOU',n); if(!v) process.exitCode=1; }, errs=[];
  const site=http.createServer((q,r)=>{ const som=q.url==='/sons.js'; r.setHeader('content-type',som?'text/javascript':'text/html; charset=utf-8'); r.end(fs.readFileSync(som?path.join(raiz,'sons.js'):HTML)); }).listen(SITE);
  let S1=parte!=='peerjs'&&await servidor(), P1=/reserva|peerjs/.test(parte)&&await peer(), h,a,b,x,code;
  process.on('exit',()=>{ mata(S1); mata(P1); });
  const br=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});
  const novo=async(relay=true,peerOn=true)=>{ const ctx=await br.newContext({viewport:{width:390,height:760},locale:'pt-BR'});
    await ctx.addInitScript(([relay,peerOn,PEER,SERV])=>{ window.QM_SERVIDOR=relay==='fora'?'ws://127.0.0.1:1':relay?'ws://127.0.0.1:'+SERV:''; window.QM_PEER={host:'127.0.0.1',port:peerOn?PEER:1,path:'/',config:{iceServers:[]}}; window.QM_TEMPOS={queda:4000,volta:8000,fila:3000,junta:5000,retry:2000}; localStorage.setItem('qm_tutVisto','1'); },[relay,peerOn,PEER,SERV]);
    await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(raiz,'node_modules/peerjs/dist/peerjs.min.js'))}));
    const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('http://127.0.0.1:'+SITE+'/'); await p.evaluate(()=>document.getElementById('splash')?.remove()); p.ctx=ctx; return p; };
  const cria=async(p,n='Rod')=>{ await p.click('#create'); await p.fill('#nick',n); await p.click('#mk'); await p.waitForSelector('.code',{timeout:20000}); return p.textContent('.code'); };
  const pede=async(p,code,n)=>{ await p.click('#join'); await p.fill('#nick',n); await p.fill('#code',code); await p.click('#go'); };
  const entra=async(p,code,n,i)=>{ await pede(p,code,n); await p.waitForSelector('[data-c]',{timeout:20000}); await p.click(`[data-c="${i}"]`); await espera(400); };
  const lista=p=>p.evaluate(()=>S.lobby.players.map(p=>p.name+p.picks).join(' '));
  const igual=async(a,b)=>{ const f=q=>q.evaluate(()=>JSON.stringify([S.acts.length,S.g.turn,S.g.zombies,S.g.surv.map(s=>[s.c,s.hp,s.owner])])); return (await f(a))===(await f(b)); };
  const passa=p=>p.evaluate(()=>{ closeModal(); clearNotices(); return act({t:'end',s:activeOf(S.g).i}); });
  const some=async p=>{ await p.ctx.setOffline(true); await p.evaluate(()=>{ for(const w of window._ws||[]) w.close(); }); };
  const espia=p=>p.evaluate(()=>{ window._ws=[]; const W=WebSocket; window.WebSocket=class extends W{ constructor(...a){ super(...a); window._ws.push(this); } send(d){ if(!window._off) super.send(d); } }; });

  // 1. só pelo servidor próprio (PeerJS fora do ar)
  const trio=async()=>{ h=await novo(true,false); a=await novo(true,false); b=await novo(true,false); for(const p of [h,a,b]) await espia(p);
    code=await cria(h); await entra(a,code,'Ana',3); await entra(b,code,'Bia',4); };
  if(parte==='sala'){
  await trio(); //await cria(h); 
  ok('três entram pelo servidor: '+await lista(h),(await lista(h))==='Rod0 Ana3 Bia4');
  x=await novo(true,false); await pede(x,'ZZZZZ','Zé'); await x.waitForFunction(()=>/não encontrada/.test(document.getElementById('m')?.textContent),null,{timeout:20000}).then(()=>ok('código errado avisa',true),()=>ok('código errado avisa',false));
  // convidado some da sala de espera por mais tempo que o limite e volta sozinho, com a escolha dele
  await some(a); await espera(6000); ok('anfitrião vê a saída: '+await lista(h),(await lista(h))==='Rod0 Bia4');
  ok('convidado continua na sala, com aviso: '+await a.textContent('#espAnf'),/Sem contato com Rod/.test(await a.textContent('#espAnf')));
  await a.ctx.setOffline(false); await espera(5000); ok('convidado voltou sozinho: '+await lista(h),(await lista(h))==='Rod0 Bia4 Ana3');
  // anfitrião vai mandar o código no WhatsApp: a sala espera
  await some(h); await espera(1500); await pede(x,code,'Zé').catch(()=>{}); await x.fill('#code',code).catch(()=>{}); await x.click('#go').catch(()=>{});
  await espera(3000); ok('quem entra com o anfitrião fora espera: '+await x.textContent('#m'),/Esperando ele voltar/.test(await x.textContent('#m')));
  await h.ctx.setOffline(false); await x.waitForSelector('[data-c]',{timeout:20000}).then(()=>ok('e entra quando ele volta',true),()=>ok('e entra quando ele volta',false));
  await x.click('[data-c="5"]'); await espera(3000); ok('sala inteira de volta: '+await lista(h),(await lista(h)).split(' ').sort().join(' ')==='Ana3 Bia4 Rod0 Zé5');
  await x.click('#bk'); await espera(800); ok('sair da sala tira da lista',(await lista(h)).split(' ').length===3);
  for(const p of [h,a,b,x]) await p.ctx.close();
  // anfitrião fecha a sala de espera
  h=await novo(true,false); a=await novo(true,false); await entra(a,await cria(h),'Ana',3); await h.click('#bk'); await espera(1500); ok('anfitrião fechou a sala: convidado volta ao menu',!!(await a.$('#create'))&&/fechou a sala/.test(await a.textContent('.screen')));
  await h.ctx.close(); await a.ctx.close();
  }
  if(parte==='partida'){
  await trio();
  await h.click('#go'); await a.waitForSelector('#cv'); await b.waitForSelector('#cv'); await espera(500); await passa(h); await espera(700);
  ok('partida igual nos três',await igual(h,a)&&await igual(h,b)&&await h.evaluate(()=>S.acts.length>0));
  await some(a); await espera(2000); await a.ctx.setOffline(false); await espera(6000); ok('queda curta no jogo: voltou e está igual',await igual(h,a)&&await h.evaluate(()=>!Object.keys(S.net.away).length));
  // anfitrião perde a rede: outro assume; quando volta, vira convidado
  await some(h); await espera(19000); const hosts=async()=>(await Promise.all([h,a,b].map(p=>p.evaluate(()=>S.net.host)))).map(Number).join('');
  ok('outro assumiu a sala '+await hosts(),['110','101'].includes(await hosts()));
  await h.ctx.setOffline(false); await espera(9000); ok('anfitrião antigo volta como convidado '+await hosts(),['010','001'].includes(await hosts()));
  ok('e a partida segue igual nos três',await igual(h,a)&&await igual(a,b));
  // servidor cai no meio da partida e volta
  mata(S1); await espera(3000); S1=await servidor(); await espera(9000);
  const dono=await a.evaluate(()=>S.net.host)?a:b; await passa(await dono.evaluate(()=>mine(activeOf(S.g)))?dono:dono); await espera(1500);
  ok('servidor reiniciou: todos religaram '+await hosts(),['010','001'].includes(await hosts())&&await igual(h,a)&&await igual(a,b));

  }
  // 2. reserva: anfitrião alcança o servidor, convidado não (e o contrário)
  if(parte==='reserva'){
  h=await novo(true); a=await novo(false); await entra(a,await cria(h),'Ana',3); await espera(500); ok('convidado sem o servidor entra pelo PeerJS: '+await lista(h),(await lista(h))==='Rod0 Ana3'); await h.ctx.close(); await a.ctx.close();
  h=await novo(false); a=await novo(true); await entra(a,await cria(h),'Ana',3); await espera(500); ok('anfitrião sem o servidor recebe pelo PeerJS: '+await lista(h),(await lista(h))==='Rod0 Ana3'); await h.ctx.close(); await a.ctx.close();
  h=await novo('fora'); a=await novo('fora'); await entra(a,await cria(h),'Ana',3); await espera(500); ok('servidor fora do ar: a sala abre pelo PeerJS: '+await lista(h),(await lista(h))==='Rod0 Ana3'); await h.ctx.close(); await a.ctx.close();
  }
  // 3. só PeerJS: o servidor de encontro cai e volta
  if(parte==='peerjs'){
  h=await novo(false); a=await novo(false); const c3=await cria(h); await entra(a,c3,'Ana',3);
  mata(P1); await espera(2500); P1=await peer(); await espera(6000);
  ok('queda do PeerJS não derruba a sala: '+(await h.$('.code')?await lista(h):'anfitrião no menu'),!!(await h.$('.code'))&&(await lista(h))==='Rod0 Ana3');
  b=await novo(false); await entra(b,c3,'Bia',4).catch(()=>{}); ok('gente nova ainda entra: '+(await h.$('.code')?await lista(h):'-'),(await h.$('.code'))&&(await lista(h))==='Rod0 Ana3 Bia4');
  await h.click('#go').catch(()=>{}); await espera(1500); await passa(h).catch(()=>{}); await espera(800); ok('e a partida fica igual',await igual(h,a).catch(()=>false)&&await igual(h,b).catch(()=>false));
  }
  console.log('erros',errs); await br.close(); site.close(); process.exit();
})().catch(e=>{ console.log('FALHOU',e); process.exit(1); });
