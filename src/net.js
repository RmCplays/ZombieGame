/* Multiplayer: o anfitrião manda só as ações numeradas; todos rodam o mesmo motor.
   Transportes: sala do claude.ai (quando publicado lá), servidor próprio das salas (pasta servidor/, grátis na Cloudflare)
   e PeerJS/WebRTC, que fica de reserva quando o servidor próprio não responde.
   Para Steam, basta criar outro transporte com send() e close(). onFail(texto, tipo) só é chamado depois de a sala abrir;
   tipo 'ocupado' = outro aparelho já é o anfitrião. */
const SERVIDOR = 'wss://quarteirao-morto-salas.quarteirao-morto.workers.dev'; // servidor das salas; vazio = só PeerJS
const PEERJS_URL = window.QM_APP ? 'peerjs.min.js' : 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; // nos apps (android/, ios/ e steam/) ele vai junto
function loadScript(src){ return new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>no(new Error(T('sem internet'))); document.head.appendChild(s); }); }

async function makeTransport(code, isHost, onMsg, onFail){
  if(window.QM_TRANSPORT) return window.QM_TRANSPORT(code,isHost,onMsg,onFail); // usado nos testes
  if(window.claude && window.claude.use){
    const lobby = await window.claude.use('room');
    if(!lobby) throw new Error(T('Este acesso não permite salas. Peça ao dono para compartilhar o jogo com você.'));
    const r = await lobby.join('qm-'+code.toLowerCase());
    const denied = e => { if(e && e.code!=='upstream_error') onFail(T('Sem permissão para jogar na sala. O dono precisa compartilhar o jogo com permissão de Colaborador.')); };
    r.on('m', m=>{ if(!m.sameTab && m.data) onMsg(m.data); }, denied);
    return { send:d=>r.emit('m',d).catch(denied), close:()=>r.leave() };
  }
  const servidor=window.QM_SERVIDOR??SERVIDOR;
  return servidor ? comReserva(servidor,code,isHost,onMsg,onFail) : viaPeer(code,isHost,onMsg,onFail);
}
/* lista de testadores (servidor/lista.js): devolve '' se deu certo ou o motivo da falha */
async function mandaTestador(dados){
  try{ const r=await fetch((window.QM_SERVIDOR??SERVIDOR).replace(/^ws/,'http')+'/testador',{method:'POST',body:JSON.stringify(dados)}), d=await r.json(); return d.ok?'':d.erro||'rede'; }
  catch(e){ return 'rede'; }
}
const erroNet=(tipo,msg)=>Object.assign(new Error(msg),{tipo});

/* servidor próprio primeiro; o anfitrião também atende pelo PeerJS, para quem não alcança o servidor */
async function comReserva(servidor,code,isHost,onMsg,onFail){
  let a=null, erro=null;
  try{ a=await viaServidor(servidor,code,isHost,onMsg,onFail); }catch(e){ if(e.tipo==='ocupado'||e.tipo==='cheia') throw e; erro=e; }
  if(!isHost){
    if(a&&!a.espera) return a;
    try{ const b=await viaPeer(code,false,onMsg,onFail); a?.close(); return b; }
    catch(e){ if(a) return a; throw erro.tipo==='vazia'?erro:e; }
  }
  if(!a) return viaPeer(code,true,onMsg,onFail);
  let b=null, fim=false, relogio=0;
  const deNovo=()=>{ b=null; if(!fim) relogio=setTimeout(liga,20000); };
  const liga=()=>viaPeer(code,true,onMsg,deNovo).then(t=>{ if(fim) t.close(); else b=t; },deNovo); liga();
  return { send:d=>{ a.send(d); b?.send(d); }, close:()=>{ fim=true; clearTimeout(relogio); a.close(); b?.close(); } };
}

function viaServidor(base,code,isHost,onMsg,onFail){
  const url=`${base}/sala/${code}?p=${isHost?'anf':'conv'}&k=${newId()+newId()}`;
  let ws=null, aberto=false, fim=false, pausa=1000, prazo=0, relogio=0, vida=0, semResposta=false;
  return new Promise((ok,no)=>{
    const larga=()=>{ const w=ws; ws=null; clearTimeout(prazo); clearInterval(vida); try{ w?.close(); }catch(e){} };
    const api={ espera:false, send:d=>{ if(ws?.readyState===1) ws.send(JSON.stringify(d)); },
      close:()=>{ fim=true; clearTimeout(relogio); removeEventListener('online',ja); document.removeEventListener('visibilitychange',ja); larga(); } };
    const acaba=(tipo,msg)=>{ api.close(); aberto?onFail(msg,tipo):no(erroNet(tipo,msg)); };
    /* o anfitrião religa sozinho com a mesma chave; o convidado avisa a sala, que cuida da volta */
    const caiu=()=>{ larga(); if(fim) return;
      if(!aberto) return acaba('rede',T('Não foi possível conectar. Confira o código e a internet.'));
      if(!isHost) return acaba('rede',T('A conexão com o anfitrião caiu.'));
      clearTimeout(relogio); relogio=setTimeout(abre,pausa); pausa=Math.min(pausa*2,15000); };
    const ja=()=>{ if(!fim&&aberto&&!ws&&document.visibilityState==='visible'){ clearTimeout(relogio); abre(); } };
    const abre=()=>{
      let w; try{ w=ws=new WebSocket(url); }catch(e){ return caiu(); }
      prazo=setTimeout(()=>{ if(w===ws) caiu(); },6000);
      w.onclose=()=>{ if(w===ws) caiu(); };
      w.onmessage=e=>{ if(w!==ws||typeof e.data!=='string') return;
        if(e.data[0]==='!'){ const [tipo,v]=e.data.slice(1).split(' ');
          if(!tipo) semResposta=false;
          else if(tipo==='ola'){ clearTimeout(prazo); pausa=1000; semResposta=false; api.espera=v==='0';
            vida=setInterval(()=>{ if(semResposta) return caiu(); semResposta=true; w.send('?'); },8000);
            if(!aberto){ aberto=true; ok(api); } }
          else if(tipo==='ocupado') acaba(tipo,T('Falha de conexão ({0}).',tipo));
          else if(tipo==='vazia') acaba(tipo,T('Sala não encontrada.'));
          else if(tipo==='cheia') acaba(tipo,T('Sala não encontrada ou cheia.'));
          else caiu();
          return; }
        let m; try{ m=JSON.parse(e.data); }catch(x){ return; } onMsg(m); };
    };
    addEventListener('online',ja); document.addEventListener('visibilitychange',ja); abre();
  });
}

async function viaPeer(code,isHost,onMsg,onFail){
  if(!window.Peer) await loadScript(PEERJS_URL);
  const salaId='quarteirao-morto-'+code, conns=[], opts=window.QM_PEER;
  return new Promise((ok,no)=>{
    let aberto=false, fim=false, relogio=0;
    const peer = isHost ? new Peer(salaId,opts) : new Peer(opts);
    const api = { send:d=>conns.forEach(c=>c.open&&c.send(d)), close:()=>{ fim=true; clearTimeout(timer); clearTimeout(relogio); peer.destroy(); } };
    const acaba=(tipo,msg)=>{ if(fim) return; api.close(); aberto?onFail(msg,tipo):no(erroNet(tipo,msg)); };
    const abriu=()=>{ aberto=true; clearTimeout(timer); ok(api); };
    const timer = setTimeout(()=>acaba('rede',T('Não foi possível conectar. Confira o código e a internet.')),12000);
    const wire = c => { conns.push(c); c.on('data',m=>{ if(!fim) onMsg(m); });
      c.on('close',()=>{ const i=conns.indexOf(c); if(i>=0) conns.splice(i,1); if(!isHost) acaba('rede',T('A conexão com o anfitrião caiu.')); }); };
    peer.on('error',e=>{
      if(e.type==='unavailable-id') return acaba('ocupado',T('Falha de conexão ({0}).',e.type));
      if(!aberto) acaba(e.type==='peer-unavailable'?'vazia':'rede', e.type==='peer-unavailable'?T('Sala não encontrada.'):T('Falha de conexão ({0}).',e.type)); });
    // perder o servidor do PeerJS não derruba quem já está ligado; o anfitrião religa para aceitar gente nova
    peer.on('disconnected',()=>{ if(fim||!isHost||!aberto) return; clearTimeout(relogio);
      relogio=setTimeout(()=>{ if(!fim&&!peer.destroyed) try{ peer.reconnect(); }catch(e){} },2000); });
    if(isHost) peer.on('connection',wire);
    peer.once('open',()=>{ if(isHost) return abriu();
      const c=peer.connect(salaId,{reliable:true}); c.once('open',()=>{ wire(c); abriu(); }); });
  });
}
