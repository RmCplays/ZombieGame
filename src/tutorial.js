/* Tutorial ilustrado (primeira visita e botão "?" na partida): desenhos com a própria arte do jogo e pouco texto. */
const TW=320, TH=200;
function tRect(x,a,b,w,h,f,s){ x.beginPath(); x.roundRect(a,b,w,h,6); if(f){ x.fillStyle=f; x.fill(); } if(s){ x.strokeStyle=s; x.lineWidth=2; x.stroke(); } }
function tGrid(x,x0,y0,cols,rows,sz,fill){ for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ x.fillStyle=fill||'#2b302e'; x.fillRect(x0+i*sz,y0+j*sz,sz-2,sz-2); } }
function tArrow(x,x1,y1,x2,y2,col){ const a=Math.atan2(y2-y1,x2-x1); x.strokeStyle=x.fillStyle=col; x.lineWidth=4; x.beginPath(); x.moveTo(x1,y1); x.lineTo(x2,y2); x.stroke();
  x.beginPath(); x.moveTo(x2+Math.cos(a)*7,y2+Math.sin(a)*7); x.lineTo(x2+Math.cos(a+2.4)*9,y2+Math.sin(a+2.4)*9); x.lineTo(x2+Math.cos(a-2.4)*9,y2+Math.sin(a-2.4)*9); x.fill(); }
function tDie(x,cx,cy,v,ok){ tRect(x,cx-17,cy-17,34,34,ok?'#f4efe2':'#5a5f5b'); const P={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  for(const p of P[v]) disc(x,cx-9+(p%3)*9,cy-9+((p/3)|0)*9,3.2,ok?'#181a19':'#22251f'); label(x,ok?'✔':'✖',cx,cy+29,16,ok?'#57c26b':'#e0453a'); }
const tx=(x,t,a,b,s,c,max)=>label(x,T(t),a,b,s||13,c||'#ece8de',max||Math.max(24,2*Math.min(a,TW-a)-4));

const TUTORIAL=[
 {t:'Objetivo', p:'Pegue os <b>★ objetivos</b> e leve o grupo até a <b>saída</b>.', d(x){
   tGrid(x,20,50,7,2,40); for(let i=0;i<3;i++) drawSurv(x,38,62+i*30,13,i);
   tArrow(x,62,90,128,90,'#57c26b'); disc(x,160,89,18,'#ffd23a'); tx(x,'★',160,90,22,'#1a1a10'); tArrow(x,192,90,240,90,'#57c26b');
   tRect(x,250,50,48,78,'#1f6b37','#57c26b'); tx(x,'SAÍDA',274,89,11,null,44); tx(x,'1º pegar',160,155,13,null,105); tx(x,'2º sair',274,155,13,null,88); }},
 {t:'O turno', p:'Um de cada vez, com <b>3 ações</b>. Depois, os zumbis agem. Quem começa muda a cada turno.', d(x){
   [0,1,2].forEach(i=>{ const cx=40+i*62; if(!i) disc(x,cx,75,26,'#57c26b'); drawSurv(x,cx,75,22,i); for(let k=0;k<3;k++) disc(x,cx-12+k*12,112,5,'#e0453a'); });
   tArrow(x,190,75,232,75,'#ece8de'); drawZombie(x,268,75,26,'w',0); tx(x,'vez dos sobreviventes',102,150,13,null,190); tx(x,'zumbis',268,150,13,null,95); tx(x,'↻ repete',160,182,14,'#98a098'); }},
 {t:'Andar e abrir portas', p:'Toque na casa <b>verde</b> para andar (1 ação). Toque na porta <b>laranja</b> para abrir.', d(x){
   tGrid(x,40,40,3,2,56); drawSurv(x,67,123,18,0);
   x.setLineDash([7,5]); tRect(x,102,102,44,42,null,'#57c26b'); x.setLineDash([]); tArrow(x,85,123,108,123,'#57c26b');
   x.fillStyle='#46534c'; x.fillRect(208,40,92,110); x.fillStyle='#0c0d0c'; x.fillRect(206,40,7,110); tRect(x,203,75,13,40,'#e58a2e');
   tx(x,'👆',124,160,26); tx(x,'👆',212,135,26); tx(x,'🪓 🪝 🔨 🪚 abrem portas',160,188,13,'#98a098'); }},
 {t:'Atacar', p:'Toque no zumbi. Cada dado que acerta derruba <b>um</b> zumbi.', d(x){
   drawSurv(x,40,60,20,1); tArrow(x,66,60,114,60,'#e0453a'); drawZombie(x,150,60,24,'w',0); drawZombie(x,195,60,24,'w',2);
   tx(x,'arma na mão · acerta com 4+',160,108,13,'#98a098'); tDie(x,120,142,5,true); tDie(x,190,142,2,false); }},
 {t:'Alcance', p:'O número é a distância em casas, <b>em linha reta</b>. 0 é a sua casa. Parede e porta fechada bloqueiam.', d(x){
   tGrid(x,16,50,4,1,74); drawSurv(x,52,86,20,7); [1,2,3].forEach(i=>drawZombie(x,52+i*74,84,20,'w',i));
   [0,1,2,3].forEach(i=>tx(x,i,52+i*74,136,18,'#ffd23a'));
   tx(x,'🏹 besta: 1–2 (não atira na própria casa)',160,166,12); tx(x,'🔪 faca: só 0',160,188,12); }},
 {t:'Encurralado', p:'Com zumbi na sua casa, você <b>não sai</b>. Elimine todos primeiro.', d(x){
   tRect(x,95,35,130,120,'#4a2a26','#e0453a'); drawSurv(x,135,105,24,2); drawZombie(x,185,80,28,'w',0);
   tArrow(x,95,95,50,95,'#666'); tx(x,'✖',62,95,34,'#e0453a'); tx(x,'🔒',160,178,24); }},
 {t:'Os zumbis', p:'❤ vida · 💥 dano. O Ligeiro anda 2x, mas só morde 1x. Colosso: granada, Molotov ou dano 3.', d(x){
   [['w','Lerdo',1,1],['r','Ligeiro',1,1],['b','Parrudo',2,2],['a','Colosso',3,3]].forEach(([t,n,hp,dm],i)=>{ const cx=40+i*80;
     drawZombie(x,cx,70,t==='a'?32:t==='b'?28:23,t,1); tx(x,n,cx,125,12,null,76); tx(x,'❤'.repeat(hp),cx,148,13,'#e0453a'); tx(x,'💥'.repeat(dm),cx,170,12); });
   tx(x,'anda 2x',120,192,11,'#ffd23a',76); }},
 {t:'De onde eles vêm', p:'Ao fim de cada rodada surgem zumbis nas casas <b>vermelhas</b>. Eles seguem quem veem; sem ver, seguem o <b>barulho</b>. Longe e sem ouvir nada, <b>ficam esperando</b>.', d(x){
   tRect(x,24,55,66,66,'#4a2320','#e0453a'); tx(x,T('ENTRADA {0}',1),57,100,12,'#ff8f86',62); tArrow(x,98,88,128,88,'#e0453a'); drawZombie(x,158,86,25,'w',0); tArrow(x,188,88,226,88,'#e0453a');
   drawSurv(x,262,88,24,1); tx(x,'💥',288,55,24); tx(x,'surge',57,145,13,null,90); tx(x,'persegue',158,145,13,null,95); tx(x,'📢 tiros atraem',262,145,13,null,112); tx(x,'🔫 🪚 🔨 fazem barulho',160,182,13,'#98a098'); }},
 {t:'Procurar itens', p:'Só <b>dentro das casas</b>. Organizar depois é grátis. Cuidado: às vezes salta um <b>zumbi</b>!', d(x){
   x.fillStyle='#46534c'; x.fillRect(25,35,105,105); x.strokeStyle='#0c0d0c'; x.lineWidth=7; x.strokeRect(25,35,105,105);
   drawSurv(x,62,95,19,3); tx(x,'🔍',100,70,30); tArrow(x,142,88,178,88,'#57c26b');
   const slot=(a,b,i)=>{ tRect(x,a,b,34,34,'#252b27','#6c776f'); tx(x,i,a+17,b+18,18); };
   slot(192,40,'✋'); slot(232,40,'✋'); slot(272,40,'🛡️'); for(let i=0;i<6;i++) slot(192+(i%3)*40,86+((i/3)|0)*40,'·');
   tx(x,'2 mãos · 1 armadura · 6 na mochila',160,184,12,'#98a098'); }},
 {t:'Material de Molotov', p:'<b>Gasolina e garrafa no chão</b>: tire os zumbis da casa, entre e toque em <b>⭐ Pegar</b>. Com as duas, toque em uma delas e no alvo: queima <b>tudo</b> na casa, até o Colosso e aliados.', d(x){
   tRect(x,28,12,104,84,'#46534c','#0c0d0c'); drawSurv(x,58,58,20,0); kitMolotov(x,102,66,42,.8); tArrow(x,142,54,176,54,'#57c26b');
   tRect(x,190,24,104,60,'#252b27','#ffd23a'); tx(x,'⭐',242,43,20); tx(x,'Pegar',242,68,14,null,96);
   const item=(k,a,n)=>{ x.drawImage(MINI.icon(k).c,a-26,112,52,52); tx(x,n,a,178,13,null,92); };
   item('gasolina',58,'Gasolina'); tx(x,'+',109,138,24); item('garrafa',160,'Garrafa'); tx(x,'=',211,138,24); item('molotov',262,'Molotov'); }},
 {t:'Ler um item', p:'No 🎒 Inventário, cada item mostra estes números.', d(x){
   tRect(x,70,12,180,58,'#252b27','#6c776f'); tx(x,'🏹 '+ITEMS.besta.n,160,30,17,null,170); tx(x,'🎲2  4+  💥2  🎯1–2',160,53,14,'#ffd23a');
   [['🎲 2','quantos dados'],['4+','número para acertar'],['💥 2','dano de cada acerto'],['🎯 1–2','alcance em casas']].forEach(([a,b],i)=>{ const y=96+i*28; tx(x,a,95,y,15,'#ffd23a'); x.textAlign='left'; x.font='600 13px system-ui'; x.fillStyle='#ece8de'; x.fillText(T(b),150,y,165); }); }},
 {t:'Cuidado no tiro', p:'Errar numa casa com aliado <b>acerta o aliado</b>. Ordem dos alvos: Colosso, Parrudo, Lerdo, Ligeiro. Sem dano suficiente, o primeiro aguenta tudo.', d(x){
   drawSurv(x,40,80,20,7); tArrow(x,66,80,150,80,'#e0453a'); tRect(x,160,40,140,85,'#4a2a26','#e0453a'); drawSurv(x,195,82,20,0); drawZombie(x,255,80,25,'w',0); tx(x,'💥',195,55,24);
   [['a',48,20],['b',122,22],['w',196,19],['r',270,20]].forEach(([t,a,r])=>drawZombie(x,a,162,r,t,t==='r'?1:0)); [85,159,233].forEach(a=>tx(x,'›',a,162,26)); }},
 {t:'Olhando o mapa', p:'Arraste para olhar em volta, use dois dedos para aproximar e toque em 🗺️ para ver tudo.', d(x){
   tGrid(x,60,30,5,4,40); drawSurv(x,160,108,16,4); tx(x,'👆',95,120,34); tArrow(x,95,90,95,50,'#57c26b'); tx(x,'🤏',225,120,34); tx(x,'🗺️',292,45,30); }},
 {t:'Experiência', p:'Cada zumbi dá <b>1 XP</b>; Colosso e objetivo dão <b>5 XP</b>. Quanto mais forte o grupo, mais zumbis.', d(x){
   ['início','habilidade','+1 ação','habilidade'].forEach((g,i)=>{ const c=LEVEL_COLORS[i];
     const a=12+i*76, h=50+i*28; tRect(x,a,165-h,68,h,c); label(x,LEVEL_NAMES[i],a+34,165-h+16,12,'#111',64); tx(x,g,a+34,183,11,null,72); });
   drawZombie(x,50,55,24,'w',0); tx(x,'→ XP',105,55,18); }},
 {t:'Bora jogar!', p:'Jogue sozinho ou crie uma sala e passe o código. O botão <b>?</b> no topo da partida reabre este tutorial.', d(x){
   ['Jogar sozinho','Criar sala','Entrar com código'].forEach((n,i)=>{ const a=14+i*100; tRect(x,a,14,92,130,'#ecdfc0','#8b6b43'); tRect(x,a+5,19,82,90,'#33271c');
     x.save(); x.translate(a+5,20); x.scale(.68,.68); drawMenuCard(x,i); x.restore(); tx(x,n,a+46,126,13,'#2a1d10',84); });
   disc(x,160,174,17,'#252b27'); tx(x,'?',160,175,20,'#ffd23a'); }},
];

let tutEl=null, tutPage=0;
function openTutorial(first){
  closeTutorial(); tutPage=0; tutEl=document.createElement('div'); tutEl.id='tut';
  tutEl.innerHTML=`<div><div class="th"><h2 id="tTit"></h2><button id="tX" aria-label="${T('Fechar')}">✕</button></div><canvas id="tCv"></canvas><p id="tTxt"></p>
    <div class="tn"><button id="tPrev" aria-label="${T('Anterior')}">‹</button><span id="tDots"></span><button id="tNext" class="pri"></button></div>${first===true?'<button id="tSkip">'+T('Já sei jogar · Pular tutorial')+'</button>':''}</div>`;
  document.body.appendChild(tutEl);
  $('tX').onclick=closeTutorial; if($('tSkip')) $('tSkip').onclick=closeTutorial; $('tPrev').onclick=()=>tutGo(-1); $('tNext').onclick=()=>tutPage<TUTORIAL.length-1?tutGo(1):closeTutorial();
  let x0=null; const cv=$('tCv'); cv.onpointerdown=e=>x0=e.clientX; cv.onpointerup=e=>{ if(x0!=null&&Math.abs(e.clientX-x0)>40) tutGo(e.clientX<x0?1:-1); x0=null; };
  tutGo(0);
}
function closeTutorial(){ tutEl?.remove(); tutEl=null; }
/* abre sozinho só na primeira visita, por cima do menu; marcado como visto já na abertura */
function firstTutorial(){ if(store.get('tutVisto',false)) return; store.set('tutVisto',true); openTutorial(true); }
function tutGo(n){
  tutPage=Math.max(0,Math.min(TUTORIAL.length-1,tutPage+n)); const P=TUTORIAL[tutPage], cv=$('tCv'), r=2;
  cv.width=TW*r; cv.height=TH*r; const x=cv.getContext('2d'); x.scale(r,r); P.d(x);
  $('tTit').textContent=T(P.t); $('tTxt').innerHTML=T(P.p); $('tPrev').disabled=!tutPage;
  $('tNext').textContent=T(tutPage<TUTORIAL.length-1?'Próximo ›':'Entendi');
  $('tDots').textContent=`${tutPage+1} / ${TUTORIAL.length}`;
}
