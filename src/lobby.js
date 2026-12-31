/* Salas: criar, entrar pelo código, apelidos, quedas, reconexão e troca de anfitrião. */
const newId=()=>Math.random().toString(36).slice(2,10);
const newCode=()=>Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*31)]).join('');
/* prazos em ms (os testes encurtam por window.QM_TEMPOS) */
const TEMPOS=Object.assign({queda:9000,volta:60000,fila:15000,junta:12000,retry:6000,espera:300000,aviso:4500},window.QM_TEMPOS);
let hb=0, pulso=0;
const cleanNick = v => String(v??'').replace(/\s+/g,' ').trim().slice(0,14);
const nickOf = id => S?.lobby?.players.find(p=>p.id===id)?.name || S?.cfg?.names?.[id] || T('Jogador');
const hostId = () => S?.lobby?.host || S?.lobby?.players[0]?.id;
function leaveRoom(){ clearInterval(hb); limpaSala(); if(S?.net){ const n=S.net; n.gen++; try{ if(!n.host) n.t?.send({t:'bye',from:S.me}); else if(!S.g) n.t?.send({t:'fim',h:1}); n.t?.close(); }catch(e){} S.net=null; } }
/* abre o transporte da sala; respostas de uma conexão antiga são ignoradas */
async function connect(net,asHost){
  const gen=++net.gen, vivo=()=>S?.net===net&&net.gen===gen;
  const t=await makeTransport(net.code,asHost,m=>{ if(vivo()) (net.host?hostMsg:guestMsg)(m); },(m,tipo)=>{ if(vivo()) netFail(m,tipo); });
  if(!vivo()){ t.close(); return false; }
  net.t=t; net.caiu=false; return true;
}
/* a conexão caiu: ninguém é jogado para fora, nem na sala de espera; o pulso cuida da volta */
function netFail(msg,tipo){
  const n=S?.net; if(!n) return;
  if(n.host){ if(tipo!=='ocupado') return; n.host=false; S.resync=true; } // outro aparelho assumiu enquanto eu estava fora: volto como convidado
  n.caiu=true; n.hostSeen=0; renderAway();
}
/* ---------- avisos de quem caiu e de quem voltou: um de cada vez, na sala de espera e na partida ----------
   O anfitrião percebe e guarda o último aviso de cada jogador; ele segue junto com o batimento, para não se perder. */
const SALA_TXT={caiu:n=>T('{0} caiu da sala',n),voltou:n=>T('{0} voltou para a sala',n),semContato:n=>T('Sem contato com {0}',n),contato:n=>T('Conectado de novo com {0}',n)};
let salaFila=[], salaVez=null, salaTimer=0;
function limpaSala(){ clearTimeout(salaTimer); salaFila=[]; abreSala(); }
function mostraSala(id,k,nome){
  if(!SALA_TXT[k]) return; const a={id,k,nome};
  salaFila=salaFila.filter(o=>o.id!==id); // vale só a notícia mais nova de cada um
  if(salaVez&&salaVez.id!==id) salaFila.push(a); else abreSala(a);
}
function abreSala(a){
  clearTimeout(salaTimer); $('avsala')?.remove(); document.body.style.removeProperty('--av'); salaVez=a||null; if(!a) return;
  const bom=a.k==='voltou'||a.k==='contato', el=document.createElement('div');
  el.id='avsala'; el.className=bom?'bom':''; el.setAttribute('role','status');
  el.innerHTML=`<span>${bom?'✅':'🔌'}</span><b>${esc(SALA_TXT[a.k](a.nome))}</b>`;
  const b=$('board')?.getBoundingClientRect(); if(b) Object.assign(el.style,{top:b.top+10+'px',left:b.left+b.width/2+'px',maxWidth:b.width-24+'px'});
  document.body.append(el); document.body.style.setProperty('--av',el.offsetHeight+6+'px'); // a faixa com o tempo desce para caber embaixo
  salaTimer=setTimeout(()=>abreSala(salaFila.shift()),TEMPOS.aviso);
}
function avisaSala(id,k,nome){ const n=S.net; (n.av??={})[id]={k,nome,q:n.avq=(n.avq||0)+1,ts:Date.now()}; mostraSala(id,k,nome); sendBeat(); }
const avisosSala = () => Object.entries(S.net.av||{}).filter(([,a])=>Date.now()-a.ts<15000).map(([id,a])=>[id,a.k,a.nome,a.q]);
function lerAvisos(m){ const vistos=S.net.avVistos??=new Set();
  if(Array.isArray(m.av)) for(const [id,k,nome,q] of m.av){ const c=m.ep+'.'+q; if(vistos.has(c)) continue; vistos.add(c); if(id!==S.me) mostraSala(id,k,cleanNick(nome)); } }
function jogadorCaiu(id,nome=nickOf(id)){ const f=S.net.fora??={}; if(f[id]!==undefined) return; f[id]=nome; avisaSala(id,'caiu',nome); }
/* voltou pelo botão de reconectar ou digitando o código de novo com o mesmo apelido */
function jogadorVoltou(p){ const f=S.net.fora||{}, id=f[p.id]!==undefined?p.id:Object.keys(f).find(i=>f[i]===p.name);
  if(id===undefined) return; delete f[id]; if(id!==p.id&&S.net.av){ delete S.net.av[id]; salaFila=salaFila.filter(o=>o.id!==id); } avisaSala(p.id,'voltou',p.name); }
/* convidado: o anfitrião respondeu depois de um tempo sem contato */
function achouAnfitriao(){ const n=S.net, de=n.lostDe; if(!de) return; n.lostDe=null; if(de===hostId()) mostraSala(de,'contato',nickOf(de)); }
function sairDaSala(msg){ leaveRoom(); S=null; store.set('sala',null); menu(); app.querySelector('.screen').insertAdjacentHTML('beforeend',`<p class="msg">${esc(msg)}</p>`); }
const lembrar = () => { if(S?.net) store.set('sala',{code:S.net.code,me:S.me,name:S.nick,ts:Date.now()}); };
/* a opção de reconectar vale só pelo prazo de volta (1 min) contado desde a última vez em que se esteve na sala */
const salaSalva = () => { const v=store.get('sala',null); return v&&Date.now()-v.ts<TEMPOS.volta ? v : null; };
const nickInput = () => `<input id="nick" class="nick" maxlength="14" autocomplete="nickname" placeholder="${T('Seu apelido')}" value="${esc(store.get('nick',''))}">`;
function readNick(){ const n=cleanNick($('nick').value); if(!n){ $('m').textContent=T('Digite um apelido.'); $('nick').focus(); return null; } store.set('nick',n); return n; }

function createScreen(){
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Criar sala')}</h2></div><div class="stack">${nickInput()}<button class="pri" id="mk">${T('Criar sala')}</button><p class="msg" id="m"></p></div>`);
  on('bk',menu); on('mk',()=>{ const n=readNick(); if(n) createRoom(n); });
}
async function createRoom(nick){
  const me=newId(), net={host:true,code:newCode(),gen:0,ep:1,seen:{},away:{}};
  screen(`<p class="msg">${T('Criando sala…')}</p><div class="stack"><button id="bk">${T('Cancelar')}</button></div>`); on('bk',menu);
  const sess={me,nick,net,lobby:{level:0,classic:false,host:me,players:[{id:me,name:nick,picks:[0]}]}}; S=sess;
  try{
    for(let i=0;;i++) try{ if(!await connect(net,true)) return; break; }catch(e){ if(e.tipo!=='ocupado'||i>2||S!==sess) throw e; net.code=newCode(); } // código já em uso: sorteia outro
    lembrar(); startPulse(); lobbyScreen(); }
  catch(e){ if(S!==sess) return; S=null; screen(`<p class="msg">${esc(e.message)}</p><div class="stack"><button id="bk">${T('Voltar')}</button></div>`); on('bk',menu); }
}
function joinScreen(err){
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Entrar na sala')}</h2></div><div class="stack">${nickInput()}<input id="code" maxlength="5" placeholder="${T('CÓDIGO')}" autocomplete="off" autocapitalize="characters">
  <button class="pri" id="go">${T('Entrar')}</button><p class="msg" id="m">${typeof err==='string'?esc(err):''}</p></div>`);
  on('bk',menu);
  on('go',()=>{ const n=readNick(); if(!n) return;
    const code=$('code').value.trim().toUpperCase(); if(code.length!==5){ $('m').textContent=T('O código tem 5 caracteres.'); return; }
    $('m').textContent=T('Conectando…'); $('go').disabled=true; joinRoom(code,newId(),n); });
}
async function joinRoom(code,me,nick){
  const net={host:false,code,gen:0,ep:0,seen:{},away:{},hostSeen:Date.now()}, sess={me,nick,net,lobby:null,acts:[]}; S=sess;
  const falha=msg=>{ leaveRoom(); S=null; joinScreen(msg); };
  try{
    if(!await connect(net,false)) return;
    let tries=0; const hello=()=>{ if(S?.net!==net||S.lobby) return;
      const espera=net.caiu||net.t.espera; // a sala existe, mas o anfitrião está fora do jogo agora (foi mandar o código, por exemplo)
      if(++tries>(espera?120:8)) return falha(T('Sala não encontrada ou cheia.'));
      if(espera&&$('m')) $('m').textContent=T('O anfitrião saiu do jogo por um instante. Esperando ele voltar…');
      if(net.caiu&&tries%6===0) reconnect();
      net.t.send({t:'hello',from:me,name:nick}); setTimeout(hello,1000); }; hello();
  }catch(e){ if(S?.net===net) falha(e.message); }
}

/* ---------- anfitrião ---------- */
function sendLobby(){ S.net.t.send({t:'lobby',h:1,ep:S.net.ep,lobby:S.lobby,av:avisosSala()}); }
function awayLeft(){ const o={}; for(const [id,fim] of Object.entries(S.net.away)) o[id]=Math.max(0,fim-Date.now()); return o; }
function sendBeat(){ if(S.g) S.net.t.send({t:'hb',h:1,ep:S.net.ep,host:S.me,n:S.acts.length,s:S.cfg.seed,away:awayLeft(),av:avisosSala()}); else sendLobby(); }
function hostMsg(m){
  if(!m) return;
  if(m.h){ if(m.t==='hb'&&m.ep>S.net.ep){ S.net.host=false; S.net.hostSeen=Date.now(); S.resync=true; } return; } // outro aparelho já assumiu a sala
  if(typeof m.from!=='string') return;
  const L=S.lobby; let p=L.players.find(p=>p.id===m.from);
  if(S.net.kicked?.has(m.from)){ if(m.t!=='bye') S.net.t.send({t:'kick',h:1,to:m.from}); return; }
  if(p){ S.net.seen[p.id]=Date.now(); if(S.net.away[p.id]!==undefined&&m.t!=='bye'){ delete S.net.away[p.id]; sendBeat(); renderAway(); } }
  if(p&&m.t!=='bye'&&S.net.fora?.[p.id]!==undefined) jogadorVoltou(p);
  if(m.t==='hello'){
    const name=cleanNick(m.name)||T('Jogador');
    if(!p){ // no meio da partida entra assistindo
      if(L.players.length>=8||(!S.g&&L.players.filter(o=>!o.spec).length>=4)){ S.net.t.send({t:'deny',h:1,to:m.from}); return; }
      p={id:m.from,name,picks:[],spec:!!S.g}; L.players.push(p); S.net.seen[p.id]=Date.now(); jogadorVoltou(p); }
    else p.name=name;
    sendLobby(); if(S.g){ sendBeat(); sendLog(m.from,0); } else lobbyScreen();
  }
  else if(!p){ if(m.t==='ping'&&S.g&&S.net.fora?.[m.from]!==undefined) sendLobby(); } // espectador que caiu e voltou: vê que saiu da lista e se apresenta de novo
  else if(m.t==='pick'&&!S.g&&!p.spec&&Array.isArray(m.picks)){
    const taken=new Set(L.players.filter(o=>o!==p).flatMap(o=>o.picks));
    p.picks=[...new Set(m.picks)].filter(i=>CHARS[i]&&!taken.has(i)).slice(0,6-taken.size); sendLobby(); lobbyScreen();
  }
  else if(m.t==='req'&&S.g&&m.a){ const a=m.a; if(a.t!=='takeover'&&a.t!=='share'&&S.g.surv[a.s]?.owner===m.from) commit(a); }
  else if(m.t==='need'&&S.g) sendLog(m.from,m.n|0);
  else if(m.t==='dado'&&S.g){ if(S.g.surv[m.s]?.owner===m.from){ S.net.t.send({...m,h:1}); remoteDie(m); } }
  else if(m.t==='ok'&&S.g&&!p.spec&&m.seed===S.cfg.seed&&typeof m.id==='string'){ S.net.t.send({t:'ok',h:1,seed:m.seed,id:m.id}); onOk(m.id); }
  else if(m.t==='next'&&S.g?.over&&!p.spec) toLobby();
  else if(m.t==='bye'){
    if(!S.g||p.spec){ L.players=L.players.filter(o=>o!==p); sendLobby(); if(!S.g) lobbyScreen(); }
    else { S.net.seen[p.id]=0; jogadorCaiu(p.id); markAway(p.id); } }
}
function sendLog(to,from){ S.net.t.send({t:'log',h:1,to,cfg:S.cfg,ms:played(),from,acts:S.acts.slice(from,from+40),total:S.acts.length}); }
const owns = id => S.g.surv.some(s=>s.owner===id);
function markAway(id){
  if(S.net.away[id]!==undefined||!owns(id)) return;
  S.net.away[id]=Date.now()+TEMPOS.volta; sendBeat(); renderAway();
}
/* acabou o prazo: os sobreviventes de quem caiu vão para quem ficou */
function shareOut(id){
  delete S.net.away[id];
  const to=S.lobby.players.filter(p=>!p.spec).map(p=>p.id).filter(o=>o!==id&&S.net.away[o]===undefined&&(o===S.me||Date.now()-S.net.seen[o]<=TEMPOS.queda));
  if(owns(id)&&to.length&&!S.g.over) commit({t:'share',from:id,to,nome:nickOf(id)});
  sendBeat(); renderAway();
}
/* um toque por segundo: batimento, quedas e reconexão */
function startPulse(){ clearInterval(hb); pulso=0; let antes=Date.now();
  hb=setInterval(()=>{
    if(!S?.net?.t) return; const n=S.net, now=Date.now(), dormiu=now-antes>5000; antes=now; pulso++;
    if(n.host){
      lembrar();
      if(dormiu) for(const id in n.seen) n.seen[id]=now; // o meu aparelho dormiu: não derruba ninguém por isso
      for(const p of [...S.lobby.players]){ if(p.id===S.me) continue;
        const sumiu=now-(n.seen[p.id]??(n.seen[p.id]=now))>TEMPOS.queda;
        if(sumiu) jogadorCaiu(p.id);
        if(S.g){ if(sumiu){ if(p.spec){ S.lobby.players=S.lobby.players.filter(o=>o!==p); sendLobby(); } else markAway(p.id); } }
        else if(sumiu){ S.lobby.players=S.lobby.players.filter(o=>o!==p); lobbyScreen(); } }
      if(S.g) for(const [id,fim] of Object.entries(n.away)) if(now>=fim) shareOut(id);
      if(pulso%2===0||n.pressa) sendBeat();
    } else if(S.lobby){
      if(dormiu) n.hostSeen=now;
      else if(now-n.hostSeen<=TEMPOS.queda) lembrar();
      if(pulso%2===0) n.t.send({t:'ping',from:S.me});
      if(n.caiu||now-n.hostSeen>TEMPOS.queda) lostHost(now); else n.lostAt=n.retryAt=0;
    }
    renderAway();
  },1000);
}
/* sem notícias do anfitrião: tenta voltar; passado o prazo, o próximo da fila assume a sala */
function lostHost(now){
  const n=S.net; if(!n.lostAt){ n.lostAt=now; n.retryAt=now+(n.caiu?1000:TEMPOS.retry); const de=hostId(); if(!n.lostDe&&de!==S.me){ n.lostDe=de; mostraSala(de,'semContato',nickOf(de)); } }
  if(!S.g){ if(now-n.lostAt>TEMPOS.espera) sairDaSala(T('A conexão com o anfitrião caiu.')); else if(now>=n.retryAt) reconnect(); return; }
  const fila=S.lobby.players.filter(p=>p.id!==hostId()).sort((a,b)=>!!a.spec-!!b.spec).map(p=>p.id), vez=Math.max(0,fila.indexOf(S.me));
  if(now-n.lostAt>TEMPOS.volta+vez*TEMPOS.fila) claimHost();
  else if(now>=n.retryAt) reconnect();
}
/* entra (ou volta) na sala; na sala de espera, repete também a escolha de sobreviventes */
function apresenta(){
  S.net.t.send({t:'hello',from:S.me,name:S.nick});
  const picks=S.lobby?.players.find(p=>p.id===S.me)?.picks; if(!S.g&&picks?.length) S.net.t.send({t:'pick',from:S.me,picks});
}
async function reconnect(){
  const n=S?.net; if(!n||n.host||n.busy) return; n.busy=true; n.retryAt=Date.now()+TEMPOS.retry;
  try{ n.gen++; try{ n.t.close(); }catch(e){}
    if(await connect(n,false)) apresenta();
  }catch(e){} finally{ n.busy=false; }
}
async function claimHost(){
  const n=S.net; if(n.busy||n.host) return; n.busy=true;
  try{
    n.gen++; try{ n.t.close(); }catch(e){}
    n.host=true;
    if(!await connect(n,true)) return;
    const antigo=hostId(), now=Date.now();
    n.ep++; S.lobby.host=S.me; n.lostAt=0; n.lostDe=null; n.av={}; n.fora={}; for(const id in n.away) n.fora[id]=nickOf(id); n.away={}; n.seen={}; for(const p of S.lobby.players) n.seen[p.id]=now;
    if(antigo!==S.me&&owns(antigo)) n.away[antigo]=now+TEMPOS.junta; // dá tempo dos outros se reconectarem
    if(antigo!==S.me) jogadorCaiu(antigo);
    sendBeat(); after();
  }catch(e){ n.host=false; n.lostAt=Date.now()-TEMPOS.volta+TEMPOS.retry*2; n.retryAt=0; } // a sala ainda existe: volto como convidado
  finally{ n.busy=false; }
}
/* aviso de quem caiu, com o tempo que falta */
function renderAway(){
  const box=$('away'), n=S?.net; if(!S) return;
  const rel=ms=>{ const s=Math.max(0,Math.ceil(ms/1000)); return (s/60|0)+':'+String(s%60).padStart(2,'0'); };
  const aviso=$('espAnf'); if(aviso&&n&&!n.host) aviso.textContent=n.lostAt?T('Sem contato com {0}',nickOf(hostId()))+'. '+T('Reconectando… {0}',rel(n.lostAt+TEMPOS.espera-Date.now())):T('Aguardando o anfitrião começar.');
  if(!box) return; if(!n||!S.g){ box.hidden=true; return; }
  let h='';
  if(!n.host&&n.lostAt) h=`<div>⚠️ <b>${T('Sem contato com {0}',esc(nickOf(hostId())))}</b><span>${T('Reconectando… {0}',rel(n.lostAt+TEMPOS.volta-Date.now()))}</span><button id="reco">${T('Reconectar')}</button></div>`;
  else h=Object.entries(n.away).map(([id,fim])=>`<div>⚠️ <b>${T('{0} caiu',esc(nickOf(id)))}</b><span>${T('Sobreviventes divididos em {0}',rel(fim-Date.now()))}</span></div>`).join('');
  box.hidden=!h; if(box.innerHTML!==h){ box.innerHTML=h; on('reco',reconnect); }
}

/* ---------- convidado ---------- */
function guestMsg(m){
  if(!m||!m.h) return;
  const n=S.net;
  if(m.to&&m.to!==S.me) return;
  if(m.t==='kick'){ if(m.to===S.me){ leaveRoom(); S=null; store.set('sala',null); joinScreen(T('Você foi removido da sala.')); } return; }
  if(m.t==='deny'){ if(!S.g){ leaveRoom(); S=null; store.set('sala',null); joinScreen(T('Sala não encontrada ou cheia.')); } return; }
  if(m.t==='fim'){ if(!S.g) sairDaSala(T('O anfitrião fechou a sala.')); return; }
  if(m.ep!==undefined&&m.ep<n.ep) return;
  lerAvisos(m);
  if(m.t==='lobby'){ const first=!S.lobby; if(!m.lobby.players.some(p=>p.id===S.me)){ if(!first){ n.hostSeen=Date.now(); apresenta(); } return; } // fiquei fora por um tempo e saí da lista: entro de novo
    n.hostSeen=Date.now(); const changed=JSON.stringify(S.lobby)!==JSON.stringify(m.lobby); S.lobby=m.lobby; achouAnfitriao();
    if(first){ lembrar(); startPulse(); }
    if(m.lobby.jogo) return; // partida em andamento: a tela chega junto com o registro dela
    if(S.g) leaveGame(); else if(!first&&!changed) return;
    lobbyScreen(); return; }
  if(!S.lobby) return;
  n.hostSeen=Date.now();
  if(m.t==='start'){ S.lobby.jogo=true; S.resync=false; startGame(m.cfg); }
  else if(m.t==='dado'){ if(S.g) remoteDie(m); }
  else if(m.t==='ok'){ if(S.g&&m.seed===S.cfg.seed) onOk(m.id); }
  else if(m.t==='act'){ if(!S.g||S.resync) return; if(m.n===S.acts.length+1){ apply(S.g,m.a); S.acts.push(m.a); after(); } else if(m.n>S.acts.length) need(); }
  else if(m.t==='hb'){ S.lobby.jogo=true;
    if(n.ep&&m.ep>n.ep) S.resync=true; // anfitrião novo: confere a partida desde o começo
    n.ep=m.ep; S.lobby.host=m.host; achouAnfitriao(); n.away={}; for(const [id,ms] of Object.entries(m.away||{})) n.away[id]=Date.now()+ms;
    if(S.resync||!S.g||m.s!==S.cfg.seed) need(0); else if(m.n>S.acts.length) need();
    renderAway(); }
  else if(m.t==='log'&&S.lobby.jogo){
    if(m.from===0){ if(!S.g||S.resync||S.cfg.seed!==m.cfg.seed||S.acts.length<m.acts.length){ S.resync=false; startGame(m.cfg,m.acts,m.ms); } }
    else if(S.g&&m.from===S.acts.length){ m.acts.forEach(a=>{ apply(S.g,a); S.acts.push(a); }); S.g.fx=[]; after(); }
    if(S.g&&m.total>S.acts.length) need();
  }
}
function need(from){ S.net.t.send({t:'need',from:S.me,n:from??(S.g?S.acts.length:0)}); }

/* ---------- sala de espera e começo ---------- */
function lobbyScreen(){
  const L=S.lobby, me=L.players.find(p=>p.id===S.me), host=S.net.host;
  const taken=new Set(L.players.filter(p=>p!==me).flatMap(p=>p.picks)), total=L.players.reduce((n,p)=>n+p.picks.length,0);
  const top=app.querySelector('.screen')?.scrollTop||0;
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Sala')}</h2></div><div class="code">${S.net.code}</div><p class="msg">${T('Passe este código ao seu parceiro.')}</p>${window.QM_APP==='ios'?`<button id="conv" style="width:100%">${T('Convidar')}</button>`:''}
  <div class="quem">${L.players.map(p=>`<div><span>${p.id===S.me?'▶ ':''}<b>${esc(p.name)}</b>${p.id===hostId()?' '+T('(anfitrião)'):''}: ${p.spec?T('assistindo'):p.picks.map(c=>CHARS[c].n).join(', ')||T('escolhendo…')}</span>${host&&p.id!==S.me?`<button data-k="${p.id}">${T('Expulsar')}</button>`:''}</div>`).join('')}</div>
  <h3>${T('Fase')}</h3>${host?`<div class="grid">${LEVELS.map((l,i)=>`<button class="card ${L.level===i?'on':''}" data-l="${i}"><b>${i+1}. ${l.name}</b>${recordTag(i)}</button>`).join('')}</div>`:`<p>${L.level+1}. ${LEVELS[L.level].name}</p>`}
  ${me.spec?'':`<h3>${T('Seus sobreviventes (total do grupo: {0}/6)',total)}</h3>${charCards(me.picks,taken)}`}
  <p class="msg" id="espAnf">${host?'':T('Aguardando o anfitrião começar.')}</p>
  ${host?`<button class="pri" id="go" style="width:100%;position:sticky;bottom:0" ${L.players.every(p=>p.spec||p.picks.length)?'':'disabled'}>${T('Começar partida')}</button>`:''}`);
  app.querySelector('.screen').scrollTop=top;
  on('bk',menu); on('conv',()=>noIOS({convida:T('Entre na minha sala do Quarteirão Morto. Código: {0}',S.net.code)}));
  app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.c; const picks=me.picks.includes(i)?me.picks.filter(v=>v!==i):total<6?[...me.picks,i]:me.picks;
    me.picks=picks; if(host) sendLobby(); else S.net.t.send({t:'pick',from:S.me,picks}); lobbyScreen(); });
  app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>kick(b.dataset.k));
  app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ L.level=+b.dataset.l; sendLobby(); lobbyScreen(); });
  on('go',()=>{ const cfg={level:L.level,classic:L.classic,pausa:true,regra:4,seed:Date.now()%2147483647,names:Object.fromEntries(L.players.map(p=>[p.id,p.name])),
      team:[0,1,2,3,4,5].flatMap(i=>L.players.filter(p=>p.picks[i]!==undefined).map(p=>({char:p.picks[i],owner:p.id})))};
    hostStart(cfg); });
}
function kick(id){ if(!S?.net?.host||S.g||id===S.me) return; (S.net.kicked??=new Set()).add(id);
  S.net.t.send({t:'kick',h:1,to:id}); S.lobby.players=S.lobby.players.filter(p=>p.id!==id); sendLobby(); lobbyScreen(); }
/* desmonta a partida e volta para a sala de espera */
function leaveGame(){ clearTimeout(faseTimer); clearTimeout(bannerTimer); closeTutorial(); clearNotices(); S.g=null; S.acts=[]; S.clock=null; S.resync=false; }
/* fim de partida: todos voltam para a sala, e quem assistia passa a jogar */
function toLobby(){
  const g=S?.g; if(!g?.over||!S.net?.host) return;
  const L=S.lobby, fora=S.net.away, now=Date.now(); let n=0;
  L.level=g.over==='win'&&g.level<9?g.level+1:g.level; L.jogo=false;
  L.players=L.players.filter(p=>p.id===S.me||fora[p.id]===undefined);
  for(const p of L.players){ p.spec=n>=4; if(p.spec) p.picks=[]; else n++; S.net.seen[p.id]=now; }
  S.net.away={}; leaveGame(); sendLobby(); lobbyScreen();
}
function hostStart(cfg){ const now=Date.now(); S.net.away={}; for(const p of S.lobby.players) S.net.seen[p.id]=now; S.lobby.jogo=true; sendLobby(); S.net.t.send({t:'start',h:1,cfg}); startGame(cfg); }
/* solo, depois do fim: próxima fase ou de novo */
function nextGame(){
  const g=S.g, cfg={...S.cfg,level:g.over==='win'&&g.level!==9?g.level+1:g.level,seed:Date.now()%2147483647,pausa:true,regra:4};
  closeModal(); startGame(cfg);
}
/* mantém a partida solo quando a página é atualizada */
window.claude?.hot?.snapshot?.(()=> S&&!S.net&&S.g ? {v:15,cfg:S.cfg,acts:S.acts,ms:played()} : {});
const boot=d=>{ d&&d.cfg&&d.v===15 ? resume(d) : (menu(), splash()); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data??{});
