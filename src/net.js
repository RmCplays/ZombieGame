/* Multiplayer: o anfitrião manda só as ações numeradas; todos rodam o mesmo motor.
   Transportes: sala do claude.ai (quando publicado lá) ou PeerJS/WebRTC (arquivo hospedado ou app).
   Para Steam ou servidor próprio, basta criar outro transporte com send() e close(). */
const PEERJS_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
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
  if(!window.Peer) await loadScript(PEERJS_URL);
  const hostId='quarteirao-morto-'+code, conns=[];
  return new Promise((ok,no)=>{
    const peer = isHost ? new Peer(hostId) : new Peer();
    const timer = setTimeout(()=>{ peer.destroy(); no(new Error(T('Não foi possível conectar. Confira o código e a internet.'))); }, 12000);
    const wire = c => { c.on('data',onMsg); c.on('close',()=>{ const i=conns.indexOf(c); if(i>=0) conns.splice(i,1); if(!isHost) onFail(T('A conexão com o anfitrião caiu.')); }); };
    const api = { send:d=>conns.forEach(c=>c.open&&c.send(d)), close:()=>peer.destroy() };
    peer.on('error',e=>{ clearTimeout(timer); const m = e.type==='peer-unavailable'?T('Sala não encontrada.'):T('Falha de conexão ({0}).',e.type); no(new Error(m)); onFail(m); });
    peer.on('disconnected',()=>{ if(!peer.destroyed) try{ peer.reconnect(); }catch(e){} });
    peer.on('open',()=>{
      if(isHost){ clearTimeout(timer); peer.on('connection',c=>{ conns.push(c); wire(c); }); ok(api); }
      else { const c=peer.connect(hostId,{reliable:true}); c.on('open',()=>{ clearTimeout(timer); conns.push(c); wire(c); ok(api); }); }
    });
  });
}
