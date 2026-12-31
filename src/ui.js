/* Interface: telas, desenho em canvas, toque/teclado, som e sessão (solo ou em sala). */
const $ = id => document.getElementById(id);
const app = $('app');
const esc = t => String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get(k,d){ try{ const v=localStorage.getItem('qm_'+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
                set(k,v){ try{ localStorage.setItem('qm_'+k,JSON.stringify(v)); }catch(e){} } };
let S = null;          // sessão de jogo
/* recados ao app de iOS (ios/Jogo/Jogo.swift): vibrar e abrir a tela de compartilhar. Fora dele não faz nada */
const noIOS=m=>{ try{ window.webkit?.messageHandlers?.qm?.postMessage(m); }catch(e){} };
// volumes de 0 a 100; 70 é o nível padrão
let volSfx = store.get('volSfx', store.get('mute',false)?0:70);
function setSfxVol(v){ volSfx=v; store.set('volSfx',v); }

/* ---------- som sintetizado ---------- */
let AC=null;
['pointerup','touchend','click'].forEach(ev=>document.addEventListener(ev,()=>{ if(!volSfx) return; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state!=='running') AC.resume(); }catch(e){} },true));

/* ---------- retratos e miniaturas ---------- */
function disc(x,cx,cy,r,f){ x.fillStyle=f; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); }
/* retrato: busto da miniatura dentro de um disco na cor do sobrevivente */
function drawSurv(x,cx,cy,r,i){
  const C=CHARS[i], k=r*1.05;
  disc(x,cx,cy,r,'#0c0d0c'); disc(x,cx,cy,r*.9,C.color);
  x.save(); x.beginPath(); x.arc(cx,cy,r*.9,0,7); x.clip();
  disc(x,cx,cy,r*.9,'#fff2');
  x.filter='brightness(1.3)'; MINI.draw(x,MINI.hero(i,C.start[0],C.start[1]),cx,cy+k*1.36,k*1.12); x.filter='none';
  x.restore();
}
/* zumbi inteiro, usado no tutorial: r = meia altura aproximada */
function drawZombie(x,cx,cy,r,t,wob){
  x.fillStyle='#0006'; x.beginPath(); x.ellipse(cx,cy+r,r*(t==='b'||t==='a'?.85:.6),r*.22,0,0,7); x.fill();
  MINI.draw(x,MINI.zombie(t,Math.abs(wob|0)%6),cx,cy+r,r*(t==='a'?.82:1.08));
}
/* material de Molotov: galão e garrafa em pé no chão; (cx,cy) = meio da base, k = largura, brilho (0 a 1) acende o contorno no chão */
function kitMolotov(x,cx,cy,k,brilho){
  if(brilho!=null){ x.fillStyle='#0008'; x.beginPath(); x.ellipse(cx,cy-k*.02,k*.56,k*.2,0,0,7); x.fill();
    x.strokeStyle=`rgba(255,196,92,${.45+.5*brilho})`; x.lineWidth=Math.max(1.5,k*.05); x.stroke(); }
  for(const [i,dx,t] of [['gasolina',-.17,.74],['garrafa',.25,.7]]){ const c=MINI.icon(i).c, w=k*t; x.drawImage(c,cx+k*dx-w/2,cy-w*.95,w,w); }
}
const icones={}, ico = k => `<img class="ico" alt="" src="${icones[k]||(icones[k]=MINI.icon(k).c.toDataURL())}">`;
// cada retrato é feito na primeira vez que aparece, para o menu abrir logo
const purl = CHARS.reduce((l,C,i)=>{ let u; return Object.defineProperty(l,i,{get:()=>{ if(!u){ const c=document.createElement('canvas'); c.width=c.height=96; drawSurv(c.getContext('2d'),48,48,46,i); u=c.toDataURL(); } return u; }}); },[]);
// com o menu já na tela, prepara aos poucos retratos, itens iniciais e zumbis, para não engasgar na primeira horda
(()=>{ const fila=[...CHARS.map((C,i)=>()=>{ purl[i]; C.start.forEach(ico); }),...['w','r','b','a'].flatMap(t=>[0,1,2,3,4,5].map(v=>()=>MINI.zombie(t,v)))];
  const passo=()=>{ const f=fila.shift(); if(f){ f(); setTimeout(passo,60); } }; setTimeout(passo,500); })();

/* ---------- telas ---------- */
function screen(html,cls=''){ stopLoop(); app.innerHTML=`<div class="screen ${cls}">${html}</div>`; }
function on(id,fn){ const e=$(id); if(e) e.onclick=fn; }
/* cartas do menu: miniaturas nas bases; o círculo tracejado é o lugar de quem ainda vai chegar */
const MENU_LUGARES=[[[0,60,104,46]],[[1,60,80,36],[null,30,110,34],[null,90,110,34]],[[3,37,74,29],[2,85,74,29],[null,60,110,34]]];
function drawMenuCard(x,i){
  for(const [c,px,py,k] of MENU_LUGARES[i]){ const C=CHARS[c], rx=k*.62, ry=k*.24;
    x.beginPath(); x.ellipse(px,py,rx,ry,0,0,7);
    if(!C){ x.setLineDash([5,4]); x.lineWidth=2; x.strokeStyle='#d9b97e'; x.stroke(); x.setLineDash([]); continue; }
    x.fillStyle='#0009'; x.fill(); x.beginPath(); x.ellipse(px,py-3,rx,ry,0,0,7); x.fillStyle=C.color; x.fill();
    x.filter='brightness(1.3)'; MINI.draw(x,MINI.hero(c,C.start[0],C.start[1]),px,py-3,k); x.filter='none'; }
}
const menuArts=[], menuArt = i => menuArts[i]||(menuArts[i]=(()=>{ const c=document.createElement('canvas'); c.width=360; c.height=390; const x=c.getContext('2d'); x.scale(3,3); drawMenuCard(x,i); return c.toDataURL(); })());
const MENU_ICO=(()=>{ const s=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`; return {
  ach:s('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4c0 3.5 1.3 5 3.4 5M17 5.5h3c0 3.5-1.3 5-3.4 5M12 14v3M8.5 20h7M10 17h4v3h-4z"/>'),
  cat:s('<path d="M4 8.5 12 4.5l8 4v8l-8 4-8-4zM4 8.5l8 4 8-4M12 12.5v8M8 6.5l8 4v3"/>'),
  how:s('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>'),
  cfg:s(`<circle cx="12" cy="12" r="3"/><path d="${Array.from({length:8},(_,i)=>{ const p=(r,a)=>{ const t=(i*45+a)*Math.PI/180; return (12+r*Math.sin(t)).toFixed(2)+' '+(12-r*Math.cos(t)).toFixed(2); }; return (i?'L':'M')+[p(6.4,-13),p(9,-9),p(9,9),p(6.4,13)].join('L'); }).join('')}z"/>`)}; })();
function menu(){
  closeTutorial(); clearNotices(); leaveRoom(); S=null;
  const save=store.get('save15',null), sala=salaSalva();
  const carta=(id,i,txt,cls='')=>`<button class="carta ${cls}" id="${id}"><img alt="" src="${menuArt(i)}"><span>${txt}</span></button>`;
  const ficha=(id,txt)=>`<button class="ficha" id="${id}"><i>${MENU_ICO[id]}</i>${txt}</button>`;
  screen(`<div class="canto"><button id="lang" aria-label="${T('Idioma')}: ${LANGS[langIdx(LANG)][1]}">${FLAGS[LANG]}</button><button id="cfg" aria-label="${T('Configurações')}">${MENU_ICO.cfg}</button></div>
  <div class="capa"><h1 class="title">Quarteirão<span>Morto</span></h1><p class="sub">${T('Sobreviva. Coopere. Faça pouco barulho.')}</p></div>
  <div class="mesa"><div class="retoma">${sala?'<button id="back2">'+T('Reconectar à sala {0}',sala.code)+'</button>':''}${save?'<button id="cont">'+T('Continuar fase {0}',save.cfg.level+1)+'</button>':''}</div>
  <div class="mao">${carta('solo',0,T('Jogar sozinho'),save||sala?'':'pri')}${carta('create',1,T('Criar sala'))}${carta('join',2,T('Entrar com código'))}</div>
  <div class="fichas">${ficha('ach',T('Conquistas'))}${ficha('cat',T('Catálogo'))}${ficha('how',T('Tutorial'))}</div>${window.QM_APP?'':'<button class="testar" id="test">'+T('Quero ser um testador')+'</button>'}${window.QM_PC?'<button class="testar" id="sair">'+T('Sair do jogo')+'</button>':''}</div>
  <p class="by">${T('Versão {0}',VERSAO)} · By RmC</p>`,'home');
  on('cont',()=>resume(save)); on('solo',()=>levelSelect()); on('create',createScreen); on('join',()=>joinScreen()); if(sala) setTimeout(()=>$('back2')?.remove(),Math.max(0,sala.ts+TEMPOS.volta-Date.now()));
  on('back2',()=>{ if(!salaSalva()) return $('back2').remove(); screen(`<p class="msg">${T('Conectando…')}</p>`); joinRoom(sala.code,sala.me,sala.name); }); on('how',()=>openTutorial());
  on('lang',languageMenu); on('ach',achievements); on('cat',catalog); on('cfg',()=>settingsMenu(closeModal)); on('test',()=>testerMenu()); on('sair',()=>QM_PC.sair());
}
/* lista de quem quer testar o jogo no celular; só no navegador. O aparelho guarda o e-mail, o sistema marcado e a chave que permite sair da lista */
const SISTEMAS={android:'Android',ios:'iOS'};
function testerMenu(){
  const eu=store.get('testador',null), fim=(txt,b)=>modal(`<h2>${txt}</h2><button class="pri" data-x="0">${b}</button>`,[closeModal]);
  const manda=async(dados,feito)=>{ const m=modalEl, bs=m.querySelectorAll('button'), diz=t=>{ $('tm').textContent=t; };
    bs.forEach(b=>b.disabled=true); diz(T('Enviando…')); const erro=await mandaTestador(dados); if(modalEl!==m) return erro||feito(false);
    if(!erro) return feito(true); bs.forEach(b=>b.disabled=false);
    diz(erro==='email'?T('Confira o e-mail.'):erro==='ritmo'?T('Muitas tentativas. Espere uma hora e tente de novo.'):T('Não foi possível enviar. Confira a internet e tente de novo.')); };
  if(eu) return modal(`<h2>${T('Você está na lista de testadores')}</h2><p><b class="mail">${esc(eu.email)}</b> · ${SISTEMAS[eu.sis]||SISTEMAS.android}</p><p>${T('Quando o teste abrir, o convite chega nesse e-mail.')}</p><p class="msg" id="tm" role="status"></p><button class="pri" data-x="0">${T('Voltar')}</button><button data-x="1">${T('Sair da lista')}</button>`,
    [closeModal,()=>manda({email:eu.email,k:eu.k,sair:true},na=>{ store.set('testador',null); if(na) fim(T('Você saiu da lista.'),T('Voltar')); })]);
  const envia=()=>{ const email=$('mail').value.trim().toLowerCase(), sis=modalEl.querySelector('[name=sis]:checked')?.value, k=newId()+newId()+newId();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ $('tm').textContent=T('Confira o e-mail.'); return; }
    if(!sis){ $('tm').textContent=T('Marque Android ou iOS.'); return; }
    manda({email,k,sis,lang:LANG},na=>{ store.set('testador',{email,k,sis}); if(na) fim(T('Pronto! Você está na lista.'),T('Voltar')); }); };
  modal(`<h2>${T('Quero ser um testador')}</h2><p>${T('Deixe seu e-mail e marque o seu celular para ser chamado quando o teste abrir. No Android, use o e-mail da conta Google, o mesmo da Play Store.')}</p>
    <input id="mail" class="mail" type="email" maxlength="254" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" aria-label="${T('Seu e-mail')}" placeholder="${T('Seu e-mail')}">
    <div class="sis" role="radiogroup" aria-label="${T('Seu celular')}">${Object.entries(SISTEMAS).map(([v,n])=>`<label><input type="radio" name="sis" value="${v}"> ${n}</label>`).join('')}</div><p class="msg" id="tm" role="status"></p>
    <button class="pri" data-x="0">${T('Entrar na lista')}</button><button data-x="1">${T('Voltar')}</button><p class="mini">${T('O e-mail serve só para o teste, e só o autor do jogo vê. Você pode sair da lista quando quiser, por este mesmo botão.')} <a href="${PRIVACIDADE}" target="_blank" rel="noopener">${T('Política de privacidade')}</a></p>`,[envia,closeModal]);
  modalEl.oninput=()=>{ $('tm').textContent=''; };
  $('mail').onkeydown=e=>{ if(e.key==='Enter') envia(); };
}
function languageMenu(){
  modal(`<h2>${T('Idioma')}</h2><div class="langs">${LANGS.map((l,i)=>`<button class="${l[0]===LANG?'pri':''}" data-x="${i}" lang="${l[2]}">${FLAGS[l[0]]} ${l[1]}</button>`).join('')}</div><button data-x="${LANGS.length}">${T('Voltar')}</button>`,
    [...LANGS.map(l=>()=>{ setLang(l[0]); menu(); }),closeModal]);
}
function levelSelect(){
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Fases')}</h2></div><div class="grid">${LEVELS.map((L,i)=>
    `<button class="card" data-l="${i}"><b>${i+1}. ${L.name}</b><small>${L.brief}</small>${recordTag(i)}</button>`).join('')}</div>`);
  on('bk',menu);
  app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>teamSelect(+b.dataset.l));
}
/* tempo recorde no canto da fase já concluída */
const recordTag = i => { const r=Perfil.recorde(i); return r?`<span class="rec">🏆 ${fmtTime(r.ms)}</span>`:''; };
function charCards(sel,taken){
  return `<div class="grid">${CHARS.map((C,i)=>`<button class="card ${sel.includes(i)?'on':''}" data-c="${i}" ${taken&&taken.has(i)?'disabled':''}>
   <img src="${purl[i]}" alt=""><b>${C.n} · ${C.role}</b><small>${C.start.map(k=>ico(k)+' '+ITEMS[k].n).join(', ')}<br>
   <span style="color:${C.color}">${SKILLS[C.blue].n}</span>: ${SKILLS[C.blue].d}</small></button>`).join('')}</div>`;
}
function teamSelect(level){
  let sel=store.get('team',[0,1,2,5]), classic=store.get('classic',false);
  const L=LEVELS[level];
  const draw=()=>{ const top=app.querySelector('.screen')?.scrollTop||0;
    screen(`<div class="bar"><button id="bk">←</button><h2>${L.name}</h2></div><p>${L.brief}</p>
    <h3>${T('Escolha de 1 a 6 sobreviventes (6 é o mais fácil, e ainda assim é difícil)')}</h3>${charCards(sel)}
    <label class="chk"><input type="checkbox" id="cl" style="width:auto" ${classic?'checked':''}> ${T('Regra clássica: uma morte perde a fase')}</label>
    <button class="pri" id="go" style="width:100%;position:sticky;bottom:0" ${sel.length?'':'disabled'}>${T('Começar com {0}',sel.length)}</button>`);
    app.querySelector('.screen').scrollTop=top;
    on('bk',levelSelect); $('cl').onchange=e=>classic=e.target.checked;
    app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.c; sel=sel.includes(i)?sel.filter(v=>v!==i):sel.length<6?[...sel,i]:sel; draw(); });
    on('go',()=>{ store.set('team',sel); store.set('classic',classic);
      startGame({level,classic,pausa:true,regra:4,seed:Date.now()%2147483647,team:sel.map(c=>({char:c,owner:null}))}); });
  };
  draw();
}

/* ---------- sessão ---------- */
/* tempo de jogo: soma o que já foi jogado (partida salva ou em andamento) com o que passa agora */
const played = () => S.clock.base + (Date.now()-S.clock.t0);
const fmtTime = ms => { const t=Math.round(ms/1000), h=(t/3600)|0, mn=((t/60)|0)%60, sg=t%60; return (h?h+' '+T('h')+' ':'')+(h||mn?mn+' '+T('min')+' ':'')+sg+' '+T('s'); };
function startGame(cfg,acts,ms){
  const me=S?.me||null, same=S?.clock&&S.cfg?.seed===cfg.seed&&acts;
  const clock=same?S.clock:{base:ms||0,t0:Date.now()};
  S={...(S||{}),cfg,acts:[],g:newGame(cfg),me,sel:0,slot:null,swap:false,give:false,vis:new Map(),flash:[],ghosts:[],cam:{follow:true},invOpen:null,novo:null,pick:null,ask:null,shownEnd:false,clock,dur:null,registrado:false,recorde:false,caiu:false,okd:new Set(),qn:0,aim:null,thrown:null,banner:'',intro:false};
  (acts||[]).forEach(a=>{ apply(S.g,a); S.acts.push(a); }); S.g.fx=[];
  S.sel=activeOf(S.g)?.i||0; S.turnOf=S.sel;
  buildGameUI();
  if(!acts){ S.intro=true; modal(`<h2>${esc(LEVELS[cfg.level].name)}</h2><p>${esc(LEVELS[cfg.level].brief)}</p><p style="color:var(--mut)">${T('Saída em verde. Zumbis surgem nas zonas vermelhas.')}</p><button class="pri" data-x="0">${T('Vamos')}</button>`,[()=>{ closeIntro(); shareOk('intro'); }]); modalEl.dataset.intro=1; }
  persist(); if(acts){ registrar(); idle(); }
}
function closeIntro(){ if(!S.intro) return; S.intro=false; if(modalEl?.dataset.intro) closeModal(); render(); idle(); }
/* "Continuar" de um vale para a sala toda */
function shareOk(id){ if(!S?.net?.t||!id||isSpec()) return; S.net.t.send(S.net.host?{t:'ok',h:1,seed:S.cfg.seed,id}:{t:'ok',from:S.me,seed:S.cfg.seed,id}); }
function onOk(id){
  if(id==='intro') return closeIntro();
  S.okd.add(id); if(atual?.id!==id) return;
  if(atual.busy) atual.depois=true; else closeNotice();
}
function userOk(){ const id=atual?.id; closeNotice(); shareOk(id); }
function resume(save){ S=null; startGame(save.cfg,save.acts,save.ms); }
function persist(){ if(!S||S.net) return; if(S.g.over) store.set('save15',null); else store.set('save15',{cfg:S.cfg,acts:S.acts,ms:played()}); }
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&S?.g) persist(); });
const isSpec = () => !!S?.net && !!S.lobby?.players.find(p=>p.id===S.me)?.spec;
const mine = s => !S.net || s.owner===S.me;
const myTurn = s => mine(s) && activeOf(S.g)===s;
const fallen = () => !!S.net && S.g.surv.some(mine) && !S.g.surv.some(s=>mine(s)&&s.hp>0);
const ownerName = s => S.net ? nickOf(s.owner) : '';
/* toda jogada passa por aqui */
function act(a){
  if(!S||S.g.over) return false;
  if(S.net && !S.net.host){ S.net.t.send({t:'req',from:S.me,a}); return true; }
  return commit(a);
}
function commit(a){
  if(!apply(S.g,a)) return false;
  S.acts.push(a);
  if(S.net&&S.net.host) S.net.t.send({t:'act',h:1,n:S.acts.length,a});
  after(); return true;
}
function after(){
  const g=S.g; S.qn=0;
  if(S.aim&&activeOf(g)?.i!==S.aim.s) cancelAim();
  if(S.turnOf!==activeOf(g)?.i) hideGhostDie();
  const rolled=g.fx.some(e=>e.k==='roll');
  for(const e of g.fx){ try{ effect(e,rolled?ROLL_MS:0); }catch(err){ console.error(err); } }
  // acompanha quem está na vez
  const cur=activeOf(g);
  if(cur){ if(S.turnOf!==cur.i){ if(S.net&&mine(cur)) sfx('loot'); S.turnOf=cur.i; S.slot=null; if(S.invOpen!=null){ S.invOpen=null; S.pick=null; closeModal(); } } S.sel=cur.i; }
  if(S.slot!=null && !g.surv[S.sel].inv[S.slot]) S.slot=null;
  persist(); registrar(); render(); idle();
}
function effect(e,wait){
  const now=performance.now();
  if(e.k==='cards'){ showCards(e); return; }
  if(e.k==='friendly'){ showFriendly(e); return; }
  if(e.k==='roll'){ showDice(e); }
  else if(e.k==='throw'){ sfx(e.item==='facas'?'hit':'boom'); S.flash.push({c:e.c,t:now,col:'#ff9a1f',d:700}); }
  else if(e.k==='hurt'){ const o=S.g.surv[e.s]; sfx('hurt'); voz(o.char,o.hp<=0?'morte':'dor',wait/1000); S.flash.push({c:e.c,t:now+wait,col:'#ff2a2a',d:800,txt:'-'+e.n}); }
  else if(e.k==='kill'){ vozZumbi(e.t,'morte',wait/1000+Math.random()*.25); S.flash.push({c:e.c,t:now+wait,col:'#8c1d12',d:600,txt:'✖'}); if(wait) S.ghosts.push({id:'g'+(S.ghostN=(S.ghostN||0)+1),t:e.t,c:e.c,until:now+wait}); }
  else if(e.k==='door'){ rangido(); const o=S.g.surv[S.g.ultimo]; if(o) voz(o.char,'porta'); } if(e.k==='loot'&&mine(S.g.surv[e.s])){ if(S.invOpen!==e.s||!S.novo) S.novo={s:e.s,items:[]}; S.novo.items.push(e.item); S.invOpen=e.s; S.pick=null; }
  if(e.k==='bite') rosnado(e.c,wait/1000);
  if(e.k==='take') voz(S.g.surv[S.g.ultimo]?.char,'festa',.2);
  if(e.k==='susto'){ showScare(e); sfx('hurt'); vozZumbi('w','ataque'); voz(S.g.surv[e.s].char,'dor',.1); S.flash.push({c:e.c,t:now,col:'#ff2a2a',d:900,txt:'😱'}); }
  if(e.k==='loot') sfx('found'); else if(e.k==='take'||e.k==='heal') sfx('loot');
  else if(e.k==='level'){ sfx('level'); voz(S.g.surv[e.s??S.g.ultimo]?.char,'festa',.3); } else if(e.k==='phase'){ sfx('phase'); S.flash.push({all:1,t:now,col:'#7a1010',d:900}); }
}
/* ---------- avisos em fila: dados, susto, fogo amigo e cartas, um de cada vez ----------
   Cada um só abre depois que o anterior é fechado. A fase dos zumbis espera a fila esvaziar. */
let diceTimer=0, diceSpin=0, cardHide=0, avisos=[], atual=null, faseTimer=0;
const ROLL_MS=1800, VOO_MS=1250, PAUSA_MS=500;
let diceRaf=0;
const ocupado = () => !!atual || avisos.length>0;
function hideNotices(){ clearTimeout(diceTimer); clearTimeout(diceSpin); clearTimeout(cardHide); cancelAnimationFrame(diceRaf); $('dlayer')?.remove();
  for(const id of ['dice','cards','veu']){ const d=$(id); if(d) d.hidden=true; } }
function clearNotices(){ avisos=[]; atual=null; hideNotices(); cancelAim(); hideGhostDie(); }
function queue(open){ avisos.push({open,g:S.g,id:S.acts.length+'.'+(S.qn++)}); nextNotice(); }
function nextNotice(){
  if(atual||!S||!$('cards')) return;
  const n=avisos.shift(); if(!n) return;
  if(n.g!==S.g||S.okd.has(n.id)) return nextNotice();
  atual=n; $('veu').hidden=false;
  try{ n.open(); }catch(e){ console.error(e); closeNotice(); } // um aviso com defeito nunca trava a partida
}
function closeNotice(){
  if(!atual) return; atual=null; hideNotices(); nextNotice(); if(!ocupado()) idle();
}
/* fila vazia: passa o turno (quem fez a última jogada avisa) e mostra o que ficou esperando */
function idle(){
  if(!S||!$('cv')||ocupado()) return;
  const g=S.g;
  clearTimeout(faseTimer); turnBanner();
  if(g.fase&&!g.over){ const s=g.surv[g.ultimo], passa=()=>act({t:'phase',s:s.i});
    if(mine(s)){ passa(); if(S?.net&&!S.net.host) faseTimer=setTimeout(idle,3000); } // convidado insiste se o pedido se perder
    else if(S.net?.host) faseTimer=setTimeout(()=>{ if(S?.g===g&&g.fase) passa(); },30000); // quem jogou caiu: o anfitrião segue
    if(!g.fase) return; }
  render();
}
/* anúncio rápido no meio da tela: de quem é a vez */
let bannerTimer=0;
function turnBanner(){
  const g=S.g, s=activeOf(g), b=$('turn'); if(!b||!s||g.over||g.fase||S.intro) return;
  const key=g.turn+':'+s.i+':'+(s.owner||''); if(key===S.banner) return; S.banner=key;
  const C=CHARS[s.char], meu=S.net&&mine(s);
  b.innerHTML=`<img alt="" src="${purl[s.char]}"><div><b>${meu?T('Sua vez, {0}!',esc(S.nick)):T('Vez de {0}',S.net?esc(ownerName(s)):C.n)}</b><small>${S.net?C.n+' · ':''}${T('turno {0}',g.turn)}</small></div>`;
  b.classList.toggle('meu',!!meu); b.hidden=false; b.style.animation='none'; void b.offsetWidth; b.style.animation='';
  voz(s.char,'vez',.15);
  clearTimeout(bannerTimer); bannerTimer=setTimeout(()=>{ b.hidden=true; },1900);
}
/* ---------- dados físicos sobre o tabuleiro ---------- */
const FACES=[1,2,3,4,5,6], PONTOS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const GIRO={1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};
const cubo = () => `<div class="cube">${FACES.map(v=>`<div class="f f${v}">${Array.from({length:9},(_,i)=>`<i class="${PONTOS[v].includes(i)?'p':''}"></i>`).join('')}</div>`).join('')}</div>`;
const temDados = a => a.t==='melee'||a.t==='ranged'||(a.t==='throw'&&S.g.surv[a.s].inv[a.slot]==='facas');
/* a jogada só acontece quando o jogador solta o dado */
function aimDice(a){
  cancelAim(); const s=S.g.surv[a.s], k=s.inv[a.slot], r=$('board').getBoundingClientRect();
  const el=document.createElement('div'); el.id='aim';
  el.innerHTML=`<p>${ico(k)} ${ITEMS[k].n} · ${T('Arraste o dado e solte')}</p><div class="d3" id="adie">${cubo()}</div><button type="button" id="acancel">✕ ${T('Cancelar')}</button>`;
  app.appendChild(el); S.aim={...a,el};
  let enviado=0, atrasado=0;
  const conta=(p,x,y,extra)=>{ const b=$('board')?.getBoundingClientRect(); if(!b) return; sendDie({p,s:a.s,x:(x-b.left)/b.width,y:(y-b.top)/b.height,...extra}); };
  S.aim.conta=conta;
  const d=$('adie'), home=[r.left+r.width/2, r.top+r.height*.68]; let pos=home.slice(), drag=null, trilha=[];
  const put=()=>{ d.style.left=pos[0]+'px'; d.style.top=pos[1]+'px'; }; put(); conta('mostra',...pos);
  el.querySelector('p').style.top=Math.max(8,r.top+10)+'px'; $('acancel').style.top=Math.max(8,r.top+10)+42+'px';
  $('acancel').onclick=cancelAim;
  d.onpointerdown=ev=>{ d.setPointerCapture?.(ev.pointerId); drag=[ev.clientX-pos[0],ev.clientY-pos[1]]; trilha=[[ev.clientX,ev.clientY,performance.now()]]; d.classList.add('pego'); sfx('step'); conta('pega',...pos); };
  d.onpointermove=ev=>{ if(!drag) return; pos=[ev.clientX-drag[0],ev.clientY-drag[1]]; put(); const t=performance.now(); trilha.push([ev.clientX,ev.clientY,t]); while(trilha.length>2&&t-trilha[0][2]>90) trilha.shift();
    d.firstElementChild.style.transform=`rotateX(${-pos[1]*1.3}deg) rotateY(${pos[0]*1.3}deg)`;
    clearTimeout(atrasado); // a última posição sempre chega, mesmo se a mão parar
    if(t-enviado>60){ enviado=t; conta('pega',...pos); } else atrasado=setTimeout(()=>{ if(drag){ enviado=performance.now(); conta('pega',...pos); } },70); };
  d.onpointercancel=()=>{ drag=null; d.classList.remove('pego'); conta('mostra',...pos); };
  d.onpointerup=ev=>{ if(!drag) return; drag=null;
    const [x0,y0,t0]=trilha[0], dt=Math.max(16,performance.now()-t0);
    const {el:_,...jogada}=S.aim; S.thrown={x:pos[0],y:pos[1],vx:(ev.clientX-x0)/dt*1000,vy:(ev.clientY-y0)/dt*1000,s:jogada.s,at:performance.now()};
    const b=$('board').getBoundingClientRect(); conta('solta',pos[0],pos[1],{vx:S.thrown.vx/b.width,vy:S.thrown.vy/b.height});
    cancelAim(true); act(jogada); };
}
function cancelAim(solto){ if(!S?.aim) { $('aim')?.remove(); return; } if(solto!==true) sendDie({p:'cancela',s:S.aim.s}); S.aim.el.remove(); S.aim=null; }
function sendDie(d){ if(!S?.net?.t||!S.g) return; S.net.t.send(S.net.host?{t:'dado',h:1,from:S.me,...d}:{t:'dado',from:S.me,...d}); }
/* o dado na mão de outro jogador: aparece, é pego e se mexe junto */
let ghostTimer=0;
function hideGhostDie(){ clearTimeout(ghostTimer); $('gdie')?.remove(); }
function remoteDie(m){
  const b=$('board')?.getBoundingClientRect(), s=S.g?.surv[m.s];
  if(!b||!s||m.from===S.me||s.owner!==m.from) return;
  if(m.p==='cancela') return hideGhostDie();
  const num=v=>Number.isFinite(v)?v:0, x=b.left+Math.max(0,Math.min(1,num(m.x)))*b.width, y=b.top+Math.max(0,Math.min(1,num(m.y)))*b.height;
  if(m.p==='solta'){ hideGhostDie(); S.thrown={x,y,vx:num(m.vx)*b.width,vy:num(m.vy)*b.height,s:m.s,at:performance.now()}; return; }
  let d=$('gdie');
  if(!d){ d=document.createElement('div'); d.id='gdie'; d.className='d3'; d.innerHTML=cubo()+`<span></span>`; app.appendChild(d); }
  d.querySelector('span').textContent=T(m.p==='pega'?'{0} está com o dado':'Vez de {0}',ownerName(s));
  d.classList.toggle('pego',m.p==='pega'); d.style.left=x+'px'; d.style.top=y+'px';
  d.firstElementChild.style.transform=m.p==='pega'?`rotateX(${-y*1.3}deg) rotateY(${x*1.3}deg)`:'rotateX(-20deg) rotateY(25deg)';
  clearTimeout(ghostTimer); ghostTimer=setTimeout(hideGhostDie,20000);
}
/* os dados saem do ponto onde foram soltos, batem nas bordas do tabuleiro e param mostrando o resultado */
function rollOnBoard(e,done){
  const b=$('board').getBoundingClientRect(), L=document.createElement('div'); L.id='dlayer'; app.appendChild(L);
  hideGhostDie(); const meu=S.thrown&&S.thrown.s===e.s&&performance.now()-S.thrown.at<6000?S.thrown:null; S.thrown=null;
  const rnd=(a,z)=>a+Math.random()*(z-a), m=30, n=e.dice.length, tam=n>8?36:46;
  const o=meu||{x:b.left+b.width*rnd(.35,.65),y:b.top+b.height*.85,vx:rnd(-250,250),vy:-rnd(500,800)};
  let vx=o.vx, vy=o.vy; if(Math.hypot(vx,vy)<250){ const a=rnd(0,6.28); vx=Math.cos(a)*420; vy=Math.sin(a)*420; }
  const lim=Math.min(1,1700/Math.hypot(vx,vy)); vx*=lim; vy*=lim;
  const dice=e.dice.map((v,i)=>{ const el=document.createElement('div'); el.className='d3'; el.style.setProperty('--d',tam+'px'); el.innerHTML=cubo(); L.appendChild(el);
    const a=i?rnd(0,6.28):0, f=i?rnd(170,430):0;
    return {el,v,x:o.x,y:o.y,vx:vx*(i?rnd(.55,.95):1)+Math.cos(a)*f,vy:vy*(i?rnd(.55,.95):1)+Math.sin(a)*f,ini:i?90+i*25:0,
      sx:(2+Math.floor(rnd(0,3)))*360*(Math.random()<.5?-1:1), sy:(2+Math.floor(rnd(0,3)))*360*(Math.random()<.5?-1:1)}; });
  const x0=b.left+m, x1=b.right-m, y0=b.top+m, y1=b.bottom-m, clamp=(v,a,z)=>Math.max(a,Math.min(z,v));
  for(const d of dice){ d.x=clamp(d.x,x0,x1); d.y=clamp(d.y,y0,y1); }
  const t0=performance.now(); let last=t0, fim=false, batida=0;
  const desenha=(t,dt)=>{
    const p=Math.min(1,(t-t0)/VOO_MS), freio=Math.pow(.06,dt), falta=Math.pow(1-p,3);
    for(const d of dice){
      if(t-t0<d.ini){ d.el.style.opacity=0; continue; } d.el.style.opacity=1;
      d.x+=d.vx*dt; d.y+=d.vy*dt; d.vx*=freio; d.vy*=freio;
      let bateu=false;
      if(d.x<x0||d.x>x1){ d.vx*=-.7; d.x=clamp(d.x,x0,x1); bateu=true; }
      if(d.y<y0||d.y>y1){ d.vy*=-.7; d.y=clamp(d.y,y0,y1); bateu=true; }
      if(bateu&&t-batida>90){ batida=t; sfx('step'); }
    }
    // um dado não fica em cima do outro
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){ const a=dice[i], c=dice[j]; if(t-t0<a.ini||t-t0<c.ini) continue;
      let dx=c.x-a.x, dy=c.y-a.y, h=Math.hypot(dx,dy), min=tam*1.15; if(h>=min) continue; if(h<.5){ dx=1; dy=j%2?1:-1; h=1.4; }
      const k=(min-h)/2*Math.min(1,dt*14)/h; a.x=clamp(a.x-dx*k,x0,x1); a.y=clamp(a.y-dy*k,y0,y1); c.x=clamp(c.x+dx*k,x0,x1); c.y=clamp(c.y+dy*k,y0,y1); }
    for(const d of dice){ const [gx,gy]=GIRO[d.v];
      d.el.style.transform=`translate(${d.x}px,${d.y}px) translate(-50%,-50%) scale(${1+falta*.5})`;
      d.el.firstElementChild.style.transform=`rotateX(${gx+d.sx*falta}deg) rotateY(${gy+d.sy*falta}deg)`; }
  };
  const fecha=()=>{ if(fim) return; fim=true; cancelAnimationFrame(diceRaf); clearTimeout(diceSpin);
    for(let i=0;i<20;i++) desenha(t0+VOO_MS+i,.016);
    dice.forEach(d=>d.el.classList.add(d.v>=e.need?'hit':'miss')); done(); };
  const passo=t=>{ const dt=Math.min(.04,Math.max(0,(t-last)/1000)); last=t; desenha(t,dt); if(t-t0>=VOO_MS) fecha(); else diceRaf=requestAnimationFrame(passo); };
  desenha(t0,0); diceRaf=requestAnimationFrame(passo); diceSpin=setTimeout(fecha,VOO_MS+200); // aba em segundo plano
}
function showDice(e){
  const g=S.g;
  queue(()=>{
    const d=$('dice'), eu=atual; d.hidden=true; eu.busy=true; $('veu').hidden=true;
    S.rollUntil=performance.now()+ROLL_MS; sfxArma(e.w,e.melee);
    rollOnBoard(e,()=>{ diceTimer=setTimeout(()=>{ // meio segundo depois do resultado abre a telinha
      if(atual!==eu) return;
      const k=e.kills||0;
      d.innerHTML=`<div class="dtitle">${ico(e.w)} ${CHARS[g.surv[e.s].char].n}${S.net?' ('+esc(ownerName(g.surv[e.s]))+')':''} · ${ITEMS[e.w].n}</div>
        <div class="dstats"><span><b>${e.dice.length}</b>${T(e.dice.length>1?'dados':'dado')}</span><span><b>${e.need}+</b>${T('para acertar')}</span><span><b>${e.dmg}</b>${T('de dano')}</span></div>
        <div class="droll">${e.dice.map(v=>`<span class="die ${v>=e.need?'hit':'miss'}">${v}</span>`).join('')}</div>
        <div class="dres ${k?'ok':'no'}">${T(e.hits===1?'{0} acerto':'{0} acertos',e.hits)} · ${T(k===1?'{0} zumbi morto':'{0} zumbis mortos',k)}${e.segurou?` (${T('dano insuficiente')})`:''}${e.friendly?' · '+T('fogo amigo!'):''}${e.poupou?' · '+T('Olho de águia: aliado a salvo'):''}</div>
        <button type="button">${T('Continuar')}</button>`;
      d.querySelector('button').onclick=userOk; d.hidden=false; $('veu').hidden=false; $('dlayer')?.classList.add('atras'); eu.busy=false;
      const quem=g.surv[e.s].char; if(e.segurou) vozZumbi(e.segurou,'dor',.1); if(k>=2) voz(quem,'festa',.3); sfx(k?'hit':'step');
      if($('toast')) $('toast').textContent=g.log[g.log.length-1]||'';
      cardHide=setTimeout(closeNotice,eu.depois?1800:8000);
    },PAUSA_MS); });
  });
}
/* ---------- cartas da fase dos zumbis ---------- */
function notice(html,cls,ms,onShow){
  queue(()=>{ const d=$('cards');
    d.className=cls; d.innerHTML=html+`<button type="button">${T('Continuar')}</button>`; d.hidden=false;
    d.querySelector('button').onclick=userOk; onShow?.(); cardHide=setTimeout(closeNotice,ms);
  });
}
function showScare(e){
  const s=S.g.surv[e.s];
  notice(`<div class="dtitle">😱 ${T('Susto!')}</div><img class="big" alt="" src="${fig('w')}"><p>${T('Um <b>{0}</b> saltou sobre <b>{1}</b> durante a busca.',ZTYPES.w.n,CHARS[s.char].n)}</p>`,'',6000);
}
function showFriendly(e){
  const de=CHARS[S.g.surv[e.from].char].n, para=CHARS[S.g.surv[e.to].char].n;
  const quem=e.from===e.to?T('<b>{0}</b> se feriu',de):T('<b>{0}</b> acertou <b>{1}</b>',de,para);
  notice(`<div class="dtitle">💥 ${T(e.como==='explosão'?'Explosão':'Fogo amigo')}!</div>
    <div class="who"><img alt="" src="${purl[S.g.surv[e.from].char]}"><span>➜</span><img alt="" src="${purl[S.g.surv[e.to].char]}"></div>
    <p>${quem}</p><p class="dano">${e.n?T('−{0} de vida',e.n):T('O colete segurou o dano')}${e.morreu?` · 💀 ${T('{0} morreu',para)}`:''}</p>`,'',6000);
}
const figs={}, fig = t => figs[t]||(figs[t]=MINI.zombie(t,0).c.toDataURL());
const PLURAL={w:'Lerdos',r:'Ligeiros',b:'Parrudos',a:'Colossos'};
const qtd=(n,t)=>`${n} ${n===1?ZTYPES[t].n:T(PLURAL[t])}`;
function showCards(e){
  const g=S.g;
  const carta=(tipo,cls,t,titulo,texto)=>`<div class="zc ${cls}"><small>${tipo}</small>${t?`<img alt="" src="${fig(t)}">`:'<span class="nada">—</span>'}<b>${titulo}</b><em>${texto}</em></div>`;
  const ativ=e.act.filter(a=>a.mov||a.atk.length).map(a=>carta(T('ATIVAÇÃO'),'act',a.t,T(PLURAL[a.t]),
    [a.mov?T(a.mov===1?'{0} andou':'{0} andaram',a.mov):'', a.atk.length?`<i>${T(a.atk.length===1?'{0} ataque em {1}':'{0} ataques em {1}',a.atk.length,[...new Set(a.atk)].map(c=>CHARS[c].n).join(', '))}</i>`:''].filter(Boolean).join('<br>')));
  const entra=[...e.spawn].sort((a,b)=>g.spawns.indexOf(a.c)-g.spawns.indexOf(b.c)).map(s=>carta(T('ENTRADA {0}',g.spawns.indexOf(s.c)+1),s.n?'spw '+s.t:'vazia',s.t,s.n?'+'+qtd(s.n,s.t):T('Nada'),s.n?(s.t==='a'?`<i>${T('Ele apareceu!')}</i>`:T('chegaram pelo ponto')):T('desta vez')));
  notice(`<div class="dtitle">🧟 ${T('Fase dos zumbis · turno {0}',e.turn)}</div><div class="zrow">${ativ.join('')+entra.join('')||`<p>${T('Os zumbis não se mexeram.')}</p>`}</div>`,'fase',9000,
    ()=>e.spawn.forEach(s=>s.n&&S.flash.push({c:s.c,t:performance.now(),col:'#ff2a2a',d:1800,txt:'+'+s.n})));
}
/* ---------- configurações (som) ---------- */
const volHTML=()=>[['vm','🎵','Música',volMus],['vs','🔊','Efeitos',volSfx]].map(([id,ic,n,v])=>`<label class="vol"><span>${ic} ${T(n)}</span><input type="range" id="${id}" min="0" max="100" step="5" value="${v}" aria-label="${T(n)}"><output>${v}%</output></label>`).join('');
function volBind(){ [['vm',setMusVol],['vs',setSfxVol]].forEach(([id,set])=>{ const r=$(id); if(!r) return;
  r.oninput=()=>{ set(+r.value); r.nextElementSibling.textContent=r.value+'%'; }; if(id==='vs') r.onchange=()=>sfx('loot'); }); }
/* aberta pelo menu e pela pausa; volta = o que fazer ao sair */
function settingsMenu(volta){
  modal(`<h2>⚙️ ${T('Configurações')}</h2><h3>${T('Som')}</h3>${volHTML()}${window.QM_PC?'<button data-x="1">⛶ '+T('Tela cheia')+' (F11)</button>':''}<button class="pri" data-x="0">${T('Voltar')}</button><a class="priv" href="${PRIVACIDADE}" target="_blank" rel="noopener">${T('Política de privacidade')}</a>`,[volta,()=>QM_PC.telaCheia()]);
  volBind();
}
const PRIVACIDADE='https://rmcplays.github.io/ZombieGame/privacidade.html';
/* botão ou gesto de voltar do Android (o app chama) e Esc no PC; devolve false quando não há para onde voltar, e o app vai para segundo plano */
function voltarTela(){
  if(tutEl){ closeTutorial(); return true; }
  if(modalEl){ // escolha obrigatória (nível, mochila cheia, fim de fase) não tem botão de voltar: fica na tela
    if($('ivOk')){ S.novo=null; S.invOpen=null; S.pick=null; closeModal(); render(); }
    else [...modalEl.querySelectorAll('[data-x]')].find(b=>['Voltar','Voltar ao jogo','Cancelar','Fechar','Vamos'].some(t=>b.textContent===T(t)))?.click();
    return true; }
  if($('cv')){ if(S.aim) cancelAim(); else if(!ocupado()) pauseMenu(); return true; }
  const b=$('bk'); b?.click(); return !!b;
}
/* no programa de PC (pasta steam/), Esc volta como o botão do Android; com a mira ou um item na mão, cancela só isso */
if(window.QM_PC) document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||$('splash')||($('cv')&&!modalEl&&!tutEl&&(S.aim||S.slot!==null))) return; e.preventDefault(); e.stopImmediatePropagation(); voltarTela(); },true);
/* ---------- interface da partida ---------- */
function buildGameUI(){
  app.innerHTML=`<div id="game"><div id="top"><button id="back" aria-label="${T('Menu')}">☰</button><div class="info"><b id="lname"></b><div class="goals" id="goals"></div></div><span id="danger"></span><button id="help" aria-label="${T('Tutorial')}">?</button></div>
  <div id="board"><canvas id="cv"></canvas><button id="map" aria-label="${T('Ver mapa inteiro')}">🗺️</button><div id="away" hidden></div><div id="veu" hidden></div><div id="dice" hidden></div><div id="cards" hidden></div><div id="turn" hidden></div><div id="toast"></div></div>
  <div id="hud"><div id="team"></div><div id="card"></div><div id="inv"></div><div id="acts"></div></div></div>`;
  on('back',pauseMenu); on('help',()=>openTutorial());
  clearNotices(); touches.clear(); boardInput($('cv'));
  on('map',()=>{ S.cam.all=!S.cam.all; S.cam.follow=true; $('map').textContent=S.cam.all?'🔍':'🗺️'; });
  render(); startLoop(); renderAway();
}
let modalEl=null;
function modal(html,fns){ closeModal(); modalEl=document.createElement('div'); modalEl.className='modal'; modalEl.innerHTML='<div>'+html+'</div>';
  modalEl.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>fns[+b.dataset.x]()); app.appendChild(modalEl); }
function closeModal(){ modalEl?.remove(); modalEl=null; if(S) S.ask=null; }
function pauseMenu(){
  const fns=[closeModal, ()=>settingsMenu(pauseMenu), ()=>{ persist(); if(!S.net||S.g.over) store.set('sala',null); closeModal(); menu(); }];
  let extra='';
  if(S.net&&S.net.host){ extra='<button data-x="3">'+T('Assumir sobreviventes dos parceiros')+'</button>';
    fns[3]=()=>{ closeModal(); [...new Set(S.g.surv.map(s=>s.owner))].filter(o=>o!==S.me).forEach(o=>commit({t:'takeover',from:o,to:S.me})); }; }
  modal(`<h2>${T('Pausa')}</h2>${S.net?'<p>'+T('Sala')+' <b>'+S.net.code+'</b></p>':''}<button class="pri" data-x="0">${T('Voltar ao jogo')}</button><button data-x="1">⚙️ ${T('Configurações')}</button>${extra}
  <button data-x="2">${T('Sair para o menu')}</button><h3>${T('Registro')}</h3><p style="font-size:12px;color:var(--mut)">${S.g.log.slice(-14).reverse().map(esc).join('<br>')}</p>`,fns);
}
function render(){
  if(!$('team')) return;
  mudou();
  const g=S.g, L=LEVELS[g.level], s=g.surv[S.sel], my=myTurn(s), vez=activeOf(g);
  $('lname').textContent=`${g.level+1}. ${L.name} · ${T('turno {0}',g.turn)}`;
  $('goals').innerHTML=goalState(g).map(x=>`<span class="${x.ok?'ok':''}">${x.ok?'✔':'○'} ${x.t}</span>`).join('')+(L.goal.exit?`<span>→ ${T('saída')}</span>`:'');
  const d=danger(g), dcol=LEVEL_COLORS[d]; $('danger').textContent=LEVEL_NAMES[d]; $('danger').style.background=dcol;
  $('team').style.setProperty('--n',g.surv.length); $('team').className=g.surv.length>4?'cheio':'';
  $('team').innerHTML=turnOrder(g).map(o=>`<button class="chip ${o.i===S.sel?'on':''} ${o===vez?'vez':''} ${o.hp<=0||o.done?'off':''}" data-s="${o.i}">
    <img src="${purl[o.char]}" alt=""><div><b>${CHARS[o.char].n.replace('Dona ','').replace('Seu ','').replace('Dra. ','')}</b><span class="hp">${o.hp>0?'♥'.repeat(o.hp):'💀'}</span></div></button>`).join('');
  $('team').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>select(+b.dataset.s));
  renderCard(s,my);
  $('inv').innerHTML=slotBtn(s,0,T('Mão'))+slotBtn(s,1,T('Mão'))+slotBtn(s,ARMOR,T('Armadura'))+'<div class="bag">'+Array.from({length:BAG},(_,i)=>slotBtn(s,HANDS+i,'')).join('')+'</div>';
  $('inv').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>slotTap(+b.dataset.i));
  const obj=g.objs.find(o=>o.c===s.c&&!o.taken), medT=has(s,'medico')&&!s.used.heal&&sIn(g,s.c).find(o=>o.hp<o.max);
  const B=(id,ic,tx,sub,en,cls)=>`<button id="${id}" class="${cls||''}" ${en?'':'disabled'}><span>${ic}</span>${tx}<small>${sub}</small></button>`;
  const fim=my&&s.ap===0;
  $('acts').innerHTML=
    B('aSearch','🔍',T('Procurar'),T(my&&s.lastSearch===s.c?'já procurou':!g.cells[s.c].room?'só dentro':'1 ação'),my&&canSearch(g,s))+
    B('aTake','⭐',T('Pegar'),T('1 ação'),my&&obj&&!zIn(g,s.c).length&&s.ap>0,obj&&my?'hl':'')+
    B('aInv','🎒',T('Inventário'),T(my&&s.used.reorg?'grátis':'ver / trocar'),s.hp>0)+
    (medT?B('aHeal','➕',T('Curar'),T('grátis'),my):B('aNoise','📢',T('Barulho'),T('1 ação'),my&&s.ap>0))+
    B('aEnd','✋',T('Encerrar'),T('a vez'),my,fim?'pri':'');
  on('aSearch',()=>act({t:'search',s:s.i})); on('aTake',()=>act({t:'take',s:s.i})); on('aNoise',()=>act({t:'noise',s:s.i}));
  on('aHeal',()=>act({t:'heal',s:s.i,to:medT.i})); on('aEnd',()=>act({t:'end',s:s.i})); on('aInv',()=>{ S.novo=null; S.invOpen=s.i; S.pick=null; render(); });
  $('toast').textContent=performance.now()<S.rollUntil?'':g.log[g.log.length-1]||''; // não entrega o resultado antes dos dados
  if(ocupado()) return; // nada abre por cima dos dados e avisos
  if(g.over) return endScreen();
  if(fallen() && !S.caiu){ S.caiu=true; S.invOpen=null; // em sala: o grupo segue, mas eu não tenho mais ninguém
    return modal(`<h2>💀 ${T('Vocês caíram')}</h2><p>${T('Todos os seus sobreviventes morreram. A partida continua com os parceiros.')}</p>${S.net.host?`<p><b>${T('Você é o anfitrião: se sair, a partida deles acaba.')}</b></p>`:''}<button class="pri" data-x="0">${T('Assistir')}</button><button data-x="1">${T('Sair para o menu')}</button>`,
      [closeModal,()=>{ closeModal(); menu(); }]); }
  // escolhas pendentes e inventário
  const mineAlive=g.surv.filter(o=>mine(o)&&o.hp>0);
  const lvl=mineAlive.find(o=>pendingSkill(o)), full=mineAlive.find(o=>o.pend.length);
  if(lvl){ const q=pendingSkill(lvl), sig='skill'+lvl.i+q.tier;
    if(modalEl&&S.ask===sig) return;
    modal(`<h2>${T('Nível {0}',LEVEL_NAMES[q.l])}</h2><p>${T('{0}, escolha uma habilidade:',CHARS[lvl.char].n)}</p>${q.opts.map((k,i)=>`<button data-x="${i}"><b>${SKILLS[k].n}</b><br><small>${SKILLS[k].d}</small></button>`).join('')}`,
      q.opts.map(k=>()=>{ closeModal(); act({t:'skill',s:lvl.i,k}); }));
    S.ask=sig; return; }
  if(full){ if(S.invOpen!==full.i) S.pick=null; S.invOpen=full.i; }
  if(S.invOpen!=null) return invScreen();
  if(S.ask) closeModal();
}
/* números do item para este sobrevivente (já com os bônus das habilidades) */
function itemStats(s,k){
  const I=ITEMS[k];
  if(I.k==='melee'||I.k==='ranged'){ const W=weapon({...s,inv:[k,null]},0);
    return {a:`🎲${W.dice} ${W.acc-W.bonus}+ 💥${W.dmg}`, b:I.k==='melee'?'🎯0':`🎯${I.min===I.max?I.min:I.min+'–'+I.max}`,
      full:[T('🎲 {0} dado(s)',W.dice),T('acerta com {0}+',W.acc-W.bonus),T('💥 dano {0}',W.dmg),I.k==='melee'?T('🎯 alcance 0 (própria casa)'):T('🎯 alcance {0}–{1}',I.min,I.max),
        ...(I.dual?[T('com duas iguais, dobra os dados')]:[]),...(I.door?[T(I.door==='loud'?'abre porta (faz barulho)':'abre porta sem barulho')]:[]),...(I.noisy?[T('📢 barulhenta')]:[])]}; }
  const curto=T({facas:'🎲2 4+ 💥1',granada:'explode',molotov:'queima',rojao:'barulho',bandagem:'+1 ❤',medkit:'❤ cheio',energetico:'+2 ações',colete:'-1 dano',lanterna:'busca 2',gasolina:'Molotov',garrafa:'Molotov'}[k]||'');
  const alc=I.k==='throw'?`🎯${I.min}–${I.max}`:'';
  return {a:curto, b:alc, full:[I.desc,...(alc?[T('🎯 alcance {0}–{1}',I.min,I.max)]:[])]};
}
const itemCard = (s,k,tag) => `<div class="icard${tag?' new':''}">${tag?`<em>${tag}</em>`:''}<b>${ico(k)} ${ITEMS[k].n}</b><div>${itemStats(s,k).full.map(t=>`<span>${t}</span>`).join('')}</div></div>`;
function slotBtn(s,i,label,extra,stats){
  const k=s.inv[i], hand=i<HANDS, arm=i===ARMOR;
  return `<button class="slot ${hand?'hand':''} ${arm?'arm':''} ${k?'':'empty'} ${extra??(S.slot===i?'sel':'')}" data-i="${i}"${k?` aria-label="${ITEMS[k].n}"`:''}><span class="ic">${k?ico(k):arm?'🛡️':hand?'✋':'·'}</span><span class="nm">${k?ITEMS[k].n:label}</span>${stats&&k?`<span class="st">${itemStats(s,k).a}</span><span class="st">${itemStats(s,k).b}</span>`:''}</button>`;
}
function renderCard(s,my){
  const g=S.g, v=activeOf(g), C=CHARS[s.char];
  const title = isSpec()&&!g.over ? T('Assistindo: vez de {0}',v?esc(ownerName(v))+' ('+CHARS[v.char].n+')':'…') : fallen()&&!g.over ? T('Você caiu: assistindo {0}',C.n) : s.hp<=0 ? T('{0} morreu',C.n) : s!==v ? T('Vendo {0}',C.n) : mine(s) ? T(S.net?'SUA VEZ: {0}':'VEZ DE: {0}',C.n) : T('Vez de {0} ({1})',esc(ownerName(s)),C.n);
  const line = S.slot!=null&&s.inv[S.slot] ? itemInfo(s,S.slot) : s!==v ? (v?T('Agora joga <b>{0}</b>.',CHARS[v.char].n):'') : s.skills.map(k=>SKILLS[k].n).join(' · ');
  const l=levelOf(s.xp), pips=Array.from({length:Math.max(maxAp(s),s.ap)},(_,i)=>`<i class="${i<s.ap?'on':''}"></i>`).join('');
  const use = my&&S.slot!=null&&ITEMS[s.inv[S.slot]]?.k==='use';
  $('card').className=(my?'mine':'')+(S.slot!=null&&s.inv[S.slot]?' item':''); // com item escolhido, a descrição toma o lugar do nome
  $('card').innerHTML=`<img src="${purl[s.char]}" alt=""><div class="who"><b>${title}</b><span>${line}</span></div>
    ${use?`<button id="cu" class="pri">${T('Usar')}</button>`:`<div class="stat"><div class="pips">${pips}</div><small>${T('ações · XP {0}',s.xp+(l<3?'/'+LEVELS_XP[l+1]:''))}</small></div>`}`;
  on('cu',()=>{ const i=S.slot, cheia=['bandagem','medkit'].includes(s.inv[i])&&s.hp>=s.max, semAcao=s.ap<1; S.slot=null; act({t:'use',s:s.i,i}); render();
    if((cheia||semAcao)&&$('toast')) $('toast').textContent=T(cheia?'A vida já está cheia.':'Sem ações para usar.'); });
}
/* inventário: toque num item e depois no destino (seu ou de um aliado na mesma casa) */
function invScreen(){
  const g=S.g, s=g.surv[S.invOpen];
  if(!s||s.hp<=0||!mine(s)){ S.invOpen=null; closeModal(); return; }
  const my=myTurn(s), pend=s.pend[0], P=S.pick, free=s.used.reorg;
  const can=my&&(free||s.ap>0);
  const allies=sIn(g,s.c).filter(o=>o!==s);
  const grid=o=>{ const sel=i=>P&&P.o===o.i&&P.i===i?'sel':''; return `<div class="row3">${slotBtn(o,0,T('Mão'),sel(0),1)}${slotBtn(o,1,T('Mão'),sel(1),1)}${slotBtn(o,ARMOR,T('Armadura'),sel(ARMOR),1)}</div>
    <div class="row3">${Array.from({length:BAG},(_,i)=>slotBtn(o,HANDS+i,T('Mochila'),sel(HANDS+i),1)).join('')}</div>`; };
  const pk=P&&g.surv[P.o].inv[P.i];
  let status = pend ? T('Mochila cheia! Você achou <b>{0}</b>. Toque no item que vai descartar.',ico(pend)+' '+ITEMS[pend].n)
    : T(!my ? 'Só dá para mexer na sua vez.' : free ? '✅ Organizar está <b>grátis</b> agora.' : s.ap>0 ? 'Organizar custa <b>1 ação</b> (as trocas seguintes saem de graça).' : 'Sem ações para organizar.');
  modal(`<h2>🎒 ${CHARS[s.char].n}</h2><p>${status}</p>${pend?itemCard(s,pend,T('NOVO')):''}${(S.novo?.s===s.i?S.novo.items:[]).filter(k=>k!==pend&&s.inv.includes(k)).map(k=>itemCard(s,k,T('NOVO'))).join('')}
    ${pk&&!pend?itemCard(g.surv[P.o],pk):''}<div data-o="${s.i}">${grid(s)}</div>
    ${allies.map(o=>`<h3>${CHARS[o.char].n} ${T('(mesma casa)')}</h3><div data-o="${o.i}">${grid(o)}</div>`).join('')}
    <p class="hint">${pend?'':pk?T('<b>{0}</b> selecionado: toque no destino.',ITEMS[pk].n):T('Toque num item para ver os detalhes, depois no destino.')}<br><small>${T('🎲 dados · 4+ acerta com · 💥 dano · 🎯 alcance')}</small></p>
    <div class="row2">${pend?`<button class="pri" id="ivNew">${T('Descartar o item novo')}</button>`:
      `<button id="ivDrop" ${my&&pk&&P.o===s.i?'':'disabled'}>🗑️ ${T('Descartar')}</button><button class="pri" id="ivOk">${T(my&&s.ap===0?'Pronto e encerrar':'Pronto')}</button>`}</div>`,[]);
  modalEl.classList.add('inv');
  S.ask='inv';
  modalEl.querySelectorAll('[data-o] [data-i]').forEach(b=>b.onclick=()=>{
    const o=+b.closest('[data-o]').dataset.o, i=+b.dataset.i;
    if(pend){ if(o===s.i) act({t:'discard',s:s.i,i}); return; }
    if(!can){ S.pick=g.surv[o].inv[i]?{o,i}:null; return render(); }
    if(!S.pick){ if(g.surv[o].inv[i]) S.pick={o,i}; return render(); }
    const a=S.pick, z={o,i}; S.pick=null;
    if(a.o===z.o&&a.i===z.i) return render();
    let ok=false;
    if(a.o===s.i&&z.o===s.i) ok=act({t:'swap',s:s.i,i:a.i,j:z.i});
    else if(a.o===s.i) ok=act({t:'trade',s:s.i,i:a.i,to:z.o,j:z.i});
    else if(z.o===s.i) ok=act({t:'trade',s:s.i,i:z.i,to:a.o,j:a.i});
    if(!ok) render();
  });
  on('ivNew',()=>act({t:'discard',s:s.i,i:-1}));
  on('ivDrop',()=>{ const i=S.pick.i; S.pick=null; act({t:'drop',s:s.i,i}); });
  on('ivOk',()=>{ const end=myTurn(s)&&s.ap===0; S.novo=null; S.invOpen=null; S.pick=null; closeModal(); if(end) act({t:'end',s:s.i}); else render(); });
}
function endScreen(){
  registrar(); if(S.shownEnd) return; S.shownEnd=true; S.dur??=played(); // congela no fim da partida
  const g=S.g, win=g.over==='win', last=g.level===9;
  const host=!S.net||S.net.host;
  setTimeout(()=>{ if(!S||S.g!==g) return;
    modal(`<h2>${T(win?(last?'Humanidade salva!':'Fase concluída'):'Vocês caíram')}</h2><p class="tempo">⏱️ ${T('Tempo de jogo')}: <b>${fmtTime(S.dur)}</b>${S.recorde?`<br><b>🏆 ${T('Novo recorde!')}</b>`:''}</p><p>${T('{0} turnos · {1} zumbis abatidos',g.turn,g.kills)}</p>
    <p>${g.surv.map(s=>T('{0}: {1} abates, {2} XP',CHARS[s.char].n,s.kills,s.xp)+(s.hp<=0?' 💀':'')).join('<br>')}</p>
    ${isSpec()?`<p>${T('Aguardando o anfitrião.')}</p>`:`<button class="pri" data-x="0">${T(S.net?'Ir para a sala':win&&!last?'Próxima fase':'Jogar de novo')}</button>`}<button data-x="1">${T('Menu')}</button>`,
    [()=>{ if(!S.net) return nextGame(); if(host) return toLobby(); S.net.t.send({t:'next',from:S.me}); },()=>{ store.set('sala',null); closeModal(); menu(); }]);
    if(S.net&&host) setTimeout(()=>{ if(S?.g===g) toLobby(); },30000);
  },900);
}
function select(i){ S.sel=i; S.slot=null; render(); }
function slotTap(i){ const s=S.g.surv[S.sel]; S.slot = S.slot===i||!s.inv[i] ? null : i; render(); }
function itemInfo(s,i){
  const k=s.inv[i], I=ITEMS[k], W=weapon(s,i);
  if(I.k==='melee'||I.k==='ranged'){ const w=W||I;
    return `<b>${I.n}${w.dual?' x2':''}</b> · ${I.k==='ranged'?T('alcance {0}',I.min+'-'+I.max)+' · ':''}${T('{0} dado(s)',w.dice)} ${w.acc-(w.bonus||0)}+ · ${T('dano {0}',w.dmg)}${I.door?' · '+T('abre porta'):''}${i>=HANDS?` · <i>${T('leve à mão')}</i>`:''}`; }
  return `<b>${I.n}</b> · ${I.desc}`;
}
/* ---------- toque no tabuleiro ---------- */
let view={x:0,y:0,s:50};
const chosenWeapon = s => S.slot!=null && S.slot<HANDS && !!weapon(s,S.slot);
const reach = I => I.k==='melee' ? T('só na própria casa') : I.min===I.max ? T('a {0} casa(s)',I.min) : T('de {0} a {1} casas',I.min,I.max);
/* explica por que não dá para atacar o zumbi tocado */
function whyNot(g,s,c){
  const list=(chosenWeapon(s)?[S.slot]:[0,1]).map(i=>weapon(s,i)).filter(Boolean);
  if(!list.length) return T('Coloque uma arma na mão para atacar.');
  return T('Fora de alcance. {0} (em linha reta).',list.map(I=>`${ITEMS[I.id].n}: ${reach(I)}`).join(' · '));
}
function options(c){
  const g=S.g, s=g.surv[S.sel], o=[];
  if(!myTurn(s)) return o;
  const slots = chosenWeapon(s) ? [S.slot] : S.slot!=null&&ITEMS[s.inv[S.slot]]&&targetsFor(g,s,S.slot).length ? [S.slot] : [0,1];
  let best=null;
  for(const i of slots){ const k=s.inv[i]; if(!k||!targetsFor(g,s,i).includes(c)) continue;
    const I=ITEMS[k], throwing=I.k==='throw'||I.k==='part';
    if(throwing&&S.slot!==i) continue;
    const W=weapon(s,i), score=W?W.dice*W.dmg:99, type=throwing?'throw':I.k;
    if(throwing ? s.ap>0 : canPay(s,type)) if(!best||score>best.score) best={score,label:T(throwing?'Arremessar {0}':'Atacar: {0}',I.k==='part'?ITEMS.molotov.n:I.n),a:{t:type,s:s.i,slot:i,c}}; }
  if(best) o.push(best);
  if(S.slot!=null&&best&&['throw','part'].includes(ITEMS[s.inv[S.slot]]?.k)) return o;
  if(neighbors(g,s.c).includes(c)&&canLeave(g,s)&&canPay(s,'move')) o.push({label:T('Mover'),a:{t:'move',s:s.i,c}});
  if(closedDoors(g,s.c).includes(c)&&doorWay(g,s)&&canPay(s,'door')) o.push({label:T('Abrir porta'),a:{t:'door',s:s.i,c}});
  return o;
}
function tap(ev){
  const r=$('cv').getBoundingClientRect(), g=S.g;
  const x=Math.floor((ev.clientX-r.left-view.x)/view.s), y=Math.floor((ev.clientY-r.top-view.y)/view.s);
  if(x<0||y<0||x>=g.W||y>=g.H) return;
  const c=y*g.W+x, s=g.surv[S.sel];
  if(c===s.c && !(S.slot!=null&&targetsFor(g,s,S.slot).includes(c)) && !zIn(g,c).length){
    const here=sIn(g,c); if(here.length>1) select(here[(here.indexOf(s)+1)%here.length].i); return; }
  const o=options(c);
  if(!o.length){ const h=sIn(g,c)[0], semAcao=myTurn(s)&&s.ap===0&&zIn(g,c).length&&[0,1].some(i=>weapon(s,i));
    if(h&&!semAcao) return select(h.i);
    let aviso='';
    if(myTurn(s)&&neighbors(g,s.c).includes(c)&&!canLeave(g,s)) aviso=T('Há zumbi na sua casa: elimine todos antes de sair.');
    if(closedDoors(g,s.c).includes(c)&&!doorWay(g,s)) aviso=T('Precisa de pé de cabra, machado, marreta ou motosserra na mão.');
    if(myTurn(s)&&zIn(g,c).length) aviso=[0,1].some(i=>weapon(s,i)&&targetsFor(g,s,i).includes(c))?T('Sem ações para atacar.'):whyNot(g,s,c);
    S.slot=null; render(); if(aviso) $('toast').textContent=aviso; return; } // o aviso vem depois do render, senão ele é apagado
  const go=a=>{ const dados=temDados(a); if(a.t==='throw') S.slot=null; if(dados){ aimDice(a); render(); } else act(a); };
  if(o.length===1) return go(o[0].a);
  modal(o.map((v,i)=>`<button class="${i?'':'pri'}" data-x="${i}">${v.label}</button>`).join('')+`<button data-x="${o.length}">${T('Cancelar')}</button>`,
    [...o.map(v=>()=>{ closeModal(); go(v.a); }),closeModal]);
}
document.addEventListener('keydown',e=>{
  if(!S||!$('cv')||modalEl||tutEl||ocupado()) return;
  if(S.aim){ if(e.key==='Escape') cancelAim(); return; }
  const k=e.key.toLowerCase(), g=S.g, s=g.surv[S.sel];
  const dir={arrowup:-g.W,arrowdown:g.W,arrowleft:-1,arrowright:1}[k];
  if(dir){ e.preventDefault(); const c=s.c+dir; if(around(g.W,g.H,s.c).includes(c)){ const o=options(c).find(v=>v.a.t==='move'||v.a.t==='door'); if(o) act(o.a); } }
  else if(k==='tab'){ e.preventDefault(); const l=g.surv.filter(o=>o.hp>0); select(l[(l.indexOf(s)+1)%l.length].i); }
  else if(k>='1'&&k<='9') slotTap(+k-1);
  else if(k==='b') $('aSearch')?.click(); else if(k==='p') $('aTake')?.click(); else if(k===' '){ e.preventDefault(); $('aEnd')?.click(); }
  else if(k==='escape'){ S.slot=null; render(); }
});

/* ---------- desenho ---------- */
let raf=0;
function stopLoop(){ cancelAnimationFrame(raf); raf=0; closeModal(); }
/* ritmo: até 60 quadros por segundo com algo andando na tela e 30 com tudo parado (só fogo, neblina e respiração), para poupar bateria */
let ultimo=0, passou=16.7, mexendo=true, cena=null;
function mudou(){ cena=null; mexendo=true; }
function startLoop(){ cancelAnimationFrame(raf); mudou(); const f=t=>{ if(!$('cv')) return; if(t-ultimo>=(mexendo?10:28)||t<ultimo) draw(t); raf=requestAnimationFrame(f); }; raf=requestAnimationFrame(f); }
/* aproxima v de alvo, na mesma velocidade em qualquer tela (k = parte percorrida a cada 1/60 s); perto o bastante, encosta */
function chega(v,alvo,k){ const d=alvo-v; if(Math.abs(d)<.002) return alvo; mexendo=true; return v+d*(1-Math.pow(1-k,passou/16.7)); }
/* o que só muda com uma jogada, um toque ou o zoom: calculado uma vez e reaproveitado em todos os quadros */
function cenaDe(g,sz){
  const s=g.surv[S.sel], key=[S.acts.length,S.sel,S.slot,S.me,s.c,s.ap,sz].join();
  if(cena&&cena.g===g&&cena.key===key) return cena;
  const novo=()=>new Path2D(), linha=(p,x1,y1,x2,y2)=>{ p.moveTo(x1,y1); p.lineTo(x2,y2); }, C={g,key,grade:[novo(),novo()],parede:novo(),vao:novo(),porta:novo(),interna:novo(),alvos:[],escuro:[]};
  [1,0].forEach((off,n)=>{ for(let i=1;i<g.W;i++) linha(C.grade[n],i*sz+off,0,i*sz+off,g.H*sz); for(let j=1;j<g.H;j++) linha(C.grade[n],0,j*sz+off,g.W*sz,j*sz+off); });
  g.cells.forEach((c,i)=>{ const px=c.x*sz, py=c.y*sz;
    for(const [j,x1,y1,x2,y2] of [[c.x<g.W-1?i+1:-1,px+sz,py,px+sz,py+sz],[c.y<g.H-1?i+g.W:-1,px,py+sz,px+sz,py+sz]]){
      if(j<0) continue; const d=g.cells[j]; if(c.block||d.block||c.room===d.room) continue;
      const door=g.doors[ekey(i,j)], ln=(p,a,b)=>linha(p,x1+(x2-x1)*a,y1+(y2-y1)*a,x1+(x2-x1)*b,y1+(y2-y1)*b);
      if(door===undefined) ln(C.parede,0,1); else { ln(C.parede,0,.22); ln(C.parede,.78,1); if(!door){ ln(C.vao,.22,.78); ln(C.porta,.24,.76); } } }
    const o=options(i); if(o.length) C.alvos.push([i,o.some(v=>['melee','ranged','throw'].includes(v.a.t)),o.some(v=>v.a.t==='door')]); });
  for(const k of Object.keys(g.walls)){ const [a,b]=k.split('-').map(Number), px=(b%g.W)*sz, py=((b/g.W)|0)*sz, lado=b-a===1; linha(C.interna,px,py,px+(lado?0:sz),py+(lado?sz:0)); }
  if(g.dark){ const lit=alive(g).map(o=>g.cells[o.c]); g.cells.forEach((c,i)=>{ const d=Math.min(...lit.map(l=>Math.abs(l.x-c.x)+Math.abs(l.y-c.y))); if(d>2) C.escuro.push([i,d>3]); }); }
  return cena=C;
}
function draw(now){
  passou=Math.min(60,Math.max(0,now-ultimo)); ultimo=now; mexendo=false;
  const cv=$('cv'), g=S.g, dpr=Math.min(2,window.devicePixelRatio||1), w=cv.clientWidth, h=cv.clientHeight;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){ cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); }
  const x=cv.getContext('2d',{alpha:false}); x.setTransform(dpr,0,0,dpr,0,0); x.fillStyle='#15130f'; x.fillRect(0,0,w,h);
  const antes=view.s, sz=camera(g,w,h), C=cenaDe(g,sz); if(sz!==antes||S.cam.drag) mexendo=true;
  x.translate(view.x,view.y);
  const fora=i=>{ const a=view.x+(i%g.W)*sz, b=view.y+((i/g.W)|0)*sz; return a>w||b>h||a<-sz||b<-sz; }; // casa inteira fora da tela
  const pos=i=>[(i%g.W)*sz,((i/g.W)|0)*sz];
  drawBoard(x,g,sz); drawFires(x,sz,now);
  // quadriculado leve: mostra as casas onde se anda
  const traca=(p,cor,wd)=>{ x.strokeStyle=cor; x.lineWidth=wd; x.stroke(p); };
  traca(C.grade[0],'rgba(0,0,0,.35)',1); traca(C.grade[1],'rgba(255,255,255,.2)',1);
  // saída e surgimentos
  { const [px,py]=pos(g.exit); x.fillStyle='#2fae5688'; x.fillRect(px+2,py+2,sz-4,sz-4); label(x,T('SAÍDA'),px+sz/2,py+sz*.14,sz*.19,'#dfffe6',sz-4); }
  // paredes e portas; depois as paredes internas (salas, celas, lojas)
  traca(C.parede,'#131110',5); traca(C.vao,'#1a0e05',9); traca(C.porta,'#d98a3d',5);
  traca(C.interna,'#131110',5); traca(C.interna,'#8d877a',1.5);
  x.strokeStyle='#0a0a0a'; x.lineWidth=4; x.strokeRect(0,0,sz*g.W,sz*g.H);
  // destaques
  for(const [i,atk,door] of C.alvos){ if(fora(i)) continue; const [px,py]=pos(i);
    x.strokeStyle=atk?'#ff4a3a':door?'#ffb052':'#6be37f'; x.lineWidth=atk?3:2; x.setLineDash(atk?[]:[6,5]); x.strokeRect(px+4,py+4,sz-8,sz-8); x.setLineDash([]); }
  g.spawns.forEach(i=>{ const [px,py]=pos(i), p=.3+.18*Math.sin(now/350+i); x.fillStyle=`rgba(200,30,20,${p})`; x.fillRect(px+2,py+2,sz-4,sz-4); });
  for(const [c,n] of Object.entries(g.noise)){ const [px,py]=pos(+c); label(x,'🔊'+n,px+sz*.22,py+sz*.86,sz*.19,'#fff'); }
  // material de Molotov fica no chão, ao fundo da casa; o objetivo flutua por cima de todos
  const soltos=g.objs.filter(o=>!o.taken);
  const kits=soltos.filter(o=>o.supply);
  kits.forEach(o=>{ const [px,py]=pos(o.c); kitMolotov(x,px+sz*.74,py+sz*.42,sz*.48,.5+.5*Math.sin(now/350)); });
  drawUnits(x,g,sz,now);
  // casa cheia ou Colosso esconde o chão: o mesmo selo da borda aparece por cima
  kits.forEach(o=>{ const zs=zIn(g,o.c); if(zs.length+sIn(g,o.c).length<2&&!zs.some(z=>z.t==='a')) return;
    const [px,py]=pos(o.c), r=sz*.17, a=px+sz*.82, b=py+sz*.18; disc(x,a,b,r*1.15,'#000c'); disc(x,a,b,r,'#e9dfc6'); kitMolotov(x,a,b+r*.7,r*1.7); });
  soltos.filter(o=>!o.supply).forEach(o=>{ const [px,py]=pos(o.c), b=Math.sin(now/300)*2;
    disc(x,px+sz*.8,py+sz*.2+b,sz*.17,'#ffd23a'); label(x,'★',px+sz*.8,py+sz*.21+b,sz*.22,'#2a1c00'); });
  for(const [i,muito] of C.escuro){ if(fora(i)) continue; const [px,py]=pos(i); x.fillStyle=muito?'#000a':'#0006'; x.fillRect(px,py,sz+1,sz+1); }
  // só a escrita, no pé da casa, por cima de tudo para continuar legível
  x.font=`700 ${sz*.14}px system-ui`; x.textAlign='center'; x.textBaseline='alphabetic'; x.lineJoin='round'; x.lineWidth=Math.max(2,sz*.045); x.strokeStyle='#000c'; x.fillStyle='#ff8f86';
  g.spawns.forEach((i,n)=>{ if(fora(i)) return; const [px,py]=pos(i), t=T('ENTRADA {0}',n+1); x.strokeText(t,px+sz/2,py+sz*.95,sz-2); x.fillText(t,px+sz/2,py+sz*.95,sz-2); });
  S.flash=S.flash.filter(f=>now-f.t<f.d); if(S.flash.length) mexendo=true;
  for(const f of S.flash){ if(now<f.t) continue; const a=1-(now-f.t)/f.d; x.globalAlpha=a*(f.all?.3:.6); x.fillStyle=f.col;
    if(f.all) x.fillRect(0,0,sz*g.W,sz*g.H); else { const [px,py]=pos(f.c); x.fillRect(px,py,sz,sz); x.globalAlpha=a; if(f.txt) label(x,f.txt,px+sz/2,py+sz*.5-(1-a)*sz*.5,sz*.4,'#fff'); }
    x.globalAlpha=1; }
  drawWeather(x,sz*g.W,sz*g.H,now,w,h);
  pointers(x,g,sz,w,h);
}
/* miniaturas: de trás para a frente, para quem está mais embaixo cobrir quem está atrás */
const ORDEM={a:0,b:1,w:2,r:3};
function drawUnits(x,g,sz,now){
  const smooth=(key,tx,ty)=>{ let p=S.vis.get(key); if(!p){ p=[tx,ty]; S.vis.set(key,p); } p[0]=chega(p[0],tx,.16); p[1]=chega(p[1],ty,.16); return [p[0]*sz,p[1]*sz]; };
  const oval=(px,py,rx,cor)=>{ x.fillStyle=cor; x.beginPath(); x.ellipse(px,py,rx,rx*.42,0,0,7); x.fill(); };
  const itens=[], contas=[], byCell={}, vivos={};
  S.ghosts=S.ghosts.filter(z=>now<z.until);
  [...g.zombies,...S.ghosts].forEach(z=>(byCell[z.c]=byCell[z.c]||[]).push(z));
  alive(g).forEach(o=>(vivos[o.c]=vivos[o.c]||[]).push(o));
  for(const [c,todos] of Object.entries(byCell)){
    const i=+c, cx=i%g.W, cy=(i/g.W)|0, junto=!!vivos[i];
    const zs=[...todos].sort((a,b)=>ORDEM[a.t]-ORDEM[b.t]||a.id-b.id).slice(0,20), n=zs.length;
    const cols=Math.ceil(Math.sqrt(n)), rows=Math.ceil(n/cols), k=sz*(n<2?.42:n<3?.38:n<5?.33:n<10?.27:.22);
    const alto=junto?.46:.5, baixo=.9;
    zs.forEach((z,j)=>{ const col=j%cols, lin=(j/cols)|0, naLinha=Math.min(cols,n-lin*cols);
      const u=junto?(n===1?.27:.07+.5*(col+.5)/naLinha+(lin%2?.03:-.03)):n===1?.5:.1+.8*(col+.5)/naLinha+(lin%2?.04:-.04), w=rows===1?(junto?.68:n===1?.84:.72):alto+(baixo-alto)*lin/(rows-1);
      const boss=z.t==='a', id=z.id|0, [px,py]=smooth('z'+(z.id??('g'+i+'-'+j)),cx+(boss?(junto?.34:.5):u),cy+(boss?(junto?.76:.84):w));
      itens.push({x:px,y:py+(boss?sz*.2:0),f:()=>{ oval(px,py,(boss?Math.max(k*1.25,sz*.3):k)*(z.t==='a'?.8:z.t==='b'?.6:.4),'#0007');
        MINI.draw(x,MINI.zombie(z.t,id%6),px,py+Math.sin(now/260+id)*sz*.008,boss?Math.max(k*1.25,sz*.3):k); }});
    });
    if(todos.length>=4) contas.push(()=>{ const px=(cx+.19)*sz, py=(cy+.14)*sz; disc(x,px,py,sz*.15,'#000d'); label(x,'×'+todos.length,px,py+sz*.01,sz*.17,'#fff'); });
  }
  for(const [c,list] of Object.entries(vivos)){
    const i=+c, cx=i%g.W, cy=(i/g.W)|0, n=list.length, junto=!!byCell[i], k=sz*(junto?(n>2?.27:n>1?.32:.4):n>3?.3:n>1?.36:.43);
    list.forEach((o,j)=>{ const cols=Math.min(junto?2:3,n), rows=Math.ceil(n/cols), lin=(j/cols)|0;
      const u=junto?.57+.4*(j%cols+.5)/cols:(j%cols+.5)/cols, w=junto?(rows===1?.86:.5+.44*lin/(rows-1)):.82-(n>3&&j<3?.26:0);
      const [px,py]=smooth('s'+o.i,cx+u,cy+w);
      itens.push({x:px,y:py,f:()=>{ const rx=k*.52;
        oval(px,py,rx,CHARS[o.char].color); oval(px,py,rx*.72,'#000a');
        if(o.i===S.sel){ x.strokeStyle='#fff'; x.lineWidth=2.5; x.beginPath(); x.ellipse(px,py,rx+3+Math.sin(now/200),(rx+3)*.42,0,0,7); x.stroke(); }
        MINI.draw(x,MINI.hero(o.char,o.inv[0],o.inv[1],o.inv[ARMOR]==='colete'),px,py,k);
        for(let q=0;q<o.hp;q++) disc(x,px-(o.hp-1)*k*.13+q*k*.26,py+rx*.42,Math.max(1.5,k*.09),'#ff4a3d');
      }}); });
  }
  const topo=-view.y, pe=topo+x.canvas.clientHeight+sz*2, esq=-view.x-sz, dir=esq+x.canvas.clientWidth+sz*2;
  itens.filter(u=>u.y>topo&&u.y<pe&&u.x>esq&&u.x<dir).sort((a,b)=>a.y-b.y).forEach(u=>u.f()); contas.forEach(f=>f());
}
/* câmera: segue quem está na vez; arrastar move, pinça ou roda dá zoom, 🗺️ mostra tudo */
const fitSize = (g,w,h) => Math.min((w-8)/g.W,(h-26)/g.H);
function camera(g,w,h){
  const fit=fitSize(g,w,h), K=S.cam, s=g.surv[S.sel];
  const sz = K.all ? fit : Math.max(fit, K.zoom||Math.min(84,Math.max(58,w/7,h/8)));
  const key=S.sel+':'+s.c; if(key!==K.key){ K.key=key; K.follow=true; }
  if(K.follow){ K.tx=s.c%g.W+.5; K.ty=((s.c/g.W)|0)+.5; }
  const lim=(v,n,len)=> n*sz<=len ? n/2 : Math.min(n-len/sz/2+.15, Math.max(len/sz/2-.15, v));
  K.tx=lim(K.tx,g.W,w); K.ty=lim(K.ty,g.H,h-18);
  if(K.x==null||K.drag){ K.x=K.tx; K.y=K.ty; } else { K.x=chega(K.x,K.tx,.14); K.y=chega(K.y,K.ty,.14); }
  view={s:sz,x:w/2-K.x*sz,y:(h-18)/2-K.y*sz}; return sz;
}
/* setas na borda apontam saída e objetivos fora da tela */
function pointers(x,g,sz,w,h){
  const alvo=[[g.exit,'#3fd06a',T('S')],...g.objs.filter(o=>!o.taken).map(o=>o.supply?[o.c,'#e9dfc6']:[o.c,'#ffd23a','★'])];
  x.save(); x.translate(-view.x,-view.y);
  for(const [c,col,t] of alvo){ const px=view.x+(c%g.W+.5)*sz, py=view.y+(((c/g.W)|0)+.5)*sz;
    if(px>0&&px<w&&py>0&&py<h-18) continue;
    const ex=Math.max(14,Math.min(w-14,px)), ey=Math.max(14,Math.min(h-32,py));
    disc(x,ex,ey,12,'#000c'); disc(x,ex,ey,10,col); if(t) label(x,t,ex,ey+1,12,'#10200f'); else kitMolotov(x,ex,ey+7,17); }
  x.restore();
}
const touches=new Map();
function boardInput(cv){
  let start=null, pinch=0;
  cv.onpointerdown=ev=>{ cv.setPointerCapture?.(ev.pointerId); touches.set(ev.pointerId,[ev.clientX,ev.clientY]);
    if(touches.size===1) start={x:ev.clientX,y:ev.clientY,tx:S.cam.x,ty:S.cam.y,moved:false};
    else if(touches.size===2){ const [a,b]=[...touches.values()]; pinch=Math.hypot(a[0]-b[0],a[1]-b[1])/view.s; if(start) start.moved=true; } };
  cv.onpointermove=ev=>{ if(!touches.has(ev.pointerId)) return; touches.set(ev.pointerId,[ev.clientX,ev.clientY]);
    if(touches.size===2&&pinch){ const [a,b]=[...touches.values()]; zoomTo(Math.hypot(a[0]-b[0],a[1]-b[1])/pinch); }
    else if(start){ const dx=ev.clientX-start.x, dy=ev.clientY-start.y; if(Math.hypot(dx,dy)>10) start.moved=true;
      if(start.moved){ mexendo=true; const K=S.cam; K.follow=false; K.drag=true; K.tx=start.tx-dx/view.s; K.ty=start.ty-dy/view.s; } } };
  const up=ev=>{ if(!touches.delete(ev.pointerId)) return; S.cam.drag=false;
    if(!touches.size){ if(ev.type==='pointerup'&&start&&!start.moved) tap(ev); start=null; pinch=0; } };
  cv.onpointerup=up; cv.onpointercancel=up;
  cv.onwheel=ev=>{ ev.preventDefault(); zoomTo(view.s*(ev.deltaY<0?1.12:.89)); };
}
function zoomTo(z){ mexendo=true; const cv=$('cv'); S.cam.all=false; S.cam.zoom=Math.max(fitSize(S.g,cv.clientWidth,cv.clientHeight),Math.min(90,z)); }
function label(x,t,px,py,s,col,max){ x.font=`800 ${Math.max(8,s)}px system-ui`; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=col; x.fillText(t,px,py,max); }
window.addEventListener('resize',()=>S&&$('cv')&&render());
