// Artes e telas da página do jogo na Steam, tiradas do próprio jogo. Antes: cd steam && npm install. Rode: node tools/loja-steam.js [pasta] [artes|telas] (padrão /tmp/steam, as duas)
// Tamanhos: https://partner.steamgames.com/doc/store/assets
const path=require('path'), fs=require('fs'), {chromium}=require('../test/pw'), {robo,achaPerto}=require('./cenas');
const OUT=process.argv[2]||'/tmp/steam', SO=process.argv[3], raiz=path.join(__dirname,'..');
const troca=(t,a,b)=>{ if(t.split(a).length!==2) throw new Error('o jogo mudou: não achei '+a); return t.replace(a,b); };
const html=fs.readFileSync(path.join(raiz,'index.html'),'utf8');
const nitido=troca(troca(html,'W=96, SS=3','W=96, SS=12'),'c.width=sw*2; c.height=sh*2','c.width=sw*SS; c.height=sh*SS'); // miniaturas em alta definição, só para as artes
const fonte=()=>fs.readFileSync(path.join(raiz,'steam/node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2')).toString('base64');

/* tudo em frações de u; g = [zumbis ao fundo, heróis] já posicionados a partir do centro (cx) e do chão */
function arte({w,h,cx,chao,u,logo,semGente,ceu=.62}){
  document.body.innerHTML=''; const c=document.createElement('canvas'); c.width=w; c.height=h; c.style.display='block'; document.body.append(c); const x=c.getContext('2d');
  let n=7; const R=()=>(n=(n*16807)%2147483647)/2147483647, gr=(a,b,r,R2,...cs)=>{ const g=x.createRadialGradient(a,b,r,a,b,R2); cs.forEach(([p,k])=>g.addColorStop(p,k)); return g; };
  const hz=h*ceu; // horizonte
  const s=x.createLinearGradient(0,0,0,hz); s.addColorStop(0,'#0c120d'); s.addColorStop(.55,'#2c3d26'); s.addColorStop(1,'#8a8f4a'); x.fillStyle=s; x.fillRect(0,0,w,hz+2);
  x.fillStyle=gr(cx+u*.15,hz,0,u*1.5,[0,'#f0a23c99'],[.4,'#d0702c44'],[1,'#0000']); x.fillRect(0,0,w,hz);
  for(const [cor,alt,larg,luz] of [['#1f2a1c',.52,.2,0],['#10160f',.36,.26,1]]) for(let p=-u*.1;p<w;){ const l=u*(larg+R()*larg*.7), a=u*(alt*(.55+R()*.7)); x.fillStyle=cor; x.fillRect(p,hz-a,l+1,a+2); if(R()>.5) x.fillRect(p+l*.2,hz-a-u*.05,l*.25,u*.06);
      if(luz) for(let i=.14;i<.8;i+=.22) for(let j=u*.05;j<a-u*.08;j+=u*.085) if(R()>.8){ x.fillStyle=R()>.3?'#e8b04ccc':'#cf3b2ecc'; x.fillRect(p+l*i,hz-a+j,l*.11,u*.042); }
      p+=l+(R()>.75?u*.07:0); }
  const t=x.createLinearGradient(0,hz,0,h); t.addColorStop(0,'#3c4230'); t.addColorStop(.35,'#23271f'); t.addColorStop(1,'#0b0d0a'); x.fillStyle=t; x.fillRect(0,hz,w,h-hz);
  x.fillStyle='#c9a53a55'; for(let i=0;i<5;i++){ const a=hz+(h-hz)*(i/5)**1.6, b=hz+(h-hz)*((i+.5)/5)**1.6, k=v=>u*.012+(v-hz)*.05; x.beginPath(); x.moveTo(cx-k(a),a); x.lineTo(cx+k(a),a); x.lineTo(cx+k(b),b); x.lineTo(cx-k(b),b); x.fill(); }
  const nev=(y,f)=>{ for(let i=0;i<w/u*6+3;i++){ const a=R()*w, r=u*(.25+R()*.3); x.save(); x.translate(a,y+R()*u*.06); x.scale(1,.28); x.fillStyle=gr(0,0,0,r,[0,`rgba(150,165,110,${f})`],[1,'rgba(150,165,110,0)']); x.fillRect(-r,-r,2*r,2*r); x.restore(); } };
  const poe=(m,a,b,k)=>{ const X=cx+a*u, Y=chao+b*u, K=k*u; x.fillStyle='#0009'; x.beginPath(); x.ellipse(X,Y,K*.55,K*.15,0,0,7); x.fill(); MINI.draw(x,m,X,Y,K); };
  nev(hz,.3);
  if(!semGente){
    const largo=w/u; // enche os lados com a horda, sem passar por cima do Colosso
    x.filter='brightness(.62)'; for(let a=-largo/2-.2;a<largo+.3;a+=.13) for(const y of [-.33]) if(Math.abs(a-.02)>.2) poe(MINI.zombie('wrwbw'[(R()*5)|0],(R()*6)|0),a+R()*.05,y+R()*.05,.12+R()*.015); x.filter='none'; nev(chao-u*.27,.16);
    x.filter='brightness(1.08)'; poe(MINI.zombie('a',0),.02,-.14,.33); x.filter='brightness(.9)';
    for(const [t,v,a,b,k] of [['w',0,-.5,-.17,.17],['r',1,-.32,-.2,.155],['w',2,.36,-.19,.16],['b',0,.53,-.15,.18],['w',3,-.72,-.12,.18],['r',3,.76,-.11,.175],['w',4,.98,-.13,.18],['b',3,-.95,-.13,.185],['w',1,-1.18,-.1,.18],['r',2,1.2,-.1,.18]]) poe(MINI.zombie(t,v),a,b,k);
    nev(chao-u*.1,.12); x.filter='brightness(1.35)';
    for(const [i,a,b,k] of [[6,-.5,.02,.205],[3,-.275,.05,.215],[5,.29,.05,.22],[2,.5,.02,.205],[1,.115,.075,.23],[0,-.085,.09,.24]]) poe(MINI.hero(i,CHARS[i].start[0],CHARS[i].start[1]),a,b,k); x.filter='none'; }
  const v=x.createRadialGradient(cx,h*.55,Math.min(w,h)*.3,cx,h*.55,Math.max(w,h)*.75); v.addColorStop(0,'#0000'); v.addColorStop(1,'#000c'); x.fillStyle=v; x.fillRect(0,0,w,h);
  if(logo) letreiro(x,...logo);
}
/* as duas linhas ficam com a mesma largura; x,y = canto de cima à esquerda. Devolve a altura */
function letreiro(x,px,py,larg,uma){
  x.save(); x.textBaseline='alphabetic'; x.lineJoin='round'; let y=py;
  const linha=(t,cor,esc,X,L)=>{ x.font='100px Anton'; const m=x.measureText(t), k=L/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft), T=100*k; x.font=T+'px Anton'; const q=x.measureText(t), til=t.includes('Ã')?x.measureText('N').actualBoundingBoxAscent:q.actualBoundingBoxAscent;
    const base=y+q.actualBoundingBoxAscent, X0=X+q.actualBoundingBoxLeft; x.lineWidth=larg*.028; x.strokeStyle='#0b0d0a'; x.shadowColor='#000a'; x.shadowBlur=larg*.03; x.shadowOffsetY=larg*.012; x.strokeText(t,X0,base); x.shadowColor='transparent';
    const g=x.createLinearGradient(0,base-til,0,base); g.addColorStop(0,cor); g.addColorStop(1,esc); x.fillStyle=g; x.fillText(t,X0,base); return base; };
  if(uma){ x.font='100px Anton'; const a=x.measureText('QUARTEIRÃO').width, b=x.measureText('MORTO').width, e=26, k=larg/(a+b+e); linha('QUARTEIRÃO','#c4dba4','#7f9c5f',px,a*k); y+=(x.measureText('Ã').actualBoundingBoxAscent-x.measureText('N').actualBoundingBoxAscent); const b2=linha('MORTO','#f0503f','#b52a1f',px+(a+e)*k,b*k); x.restore(); return b2-py; }
  y=linha('QUARTEIRÃO','#c4dba4','#7f9c5f',px,larg)+larg*.045; y=linha('MORTO','#f0503f','#b52a1f',px,larg); x.restore(); return y-py;
}
const ARTES={
  'loja/capsula-header-920x430':{w:920,h:430,cx:672,chao:398,u:440,ceu:.6,logo:[34,40,360]},
  'loja/capsula-pequena-462x174':{w:462,h:174,cx:368,chao:170,u:190,ceu:.6,logo:[10,10,246]},
  'loja/capsula-principal-1232x706':{w:1232,h:706,cx:890,chao:650,u:715,ceu:.6,logo:[48,56,500]},
  'loja/capsula-vertical-748x896':{w:748,h:896,cx:374,chao:826,u:590,ceu:.62,logo:[134,32,480]},
  'loja/fundo-da-pagina-1438x810':{w:1438,h:810,cx:719,chao:760,u:800,ceu:.6,semGente:true},
  'trailer/fim-1920x1080':{w:1920,h:1080,cx:1270,chao:985,u:1020,ceu:.6,logo:[80,130,760]},
  'biblioteca/capsula-600x900':{w:600,h:900,cx:300,chao:828,u:600,ceu:.6,logo:[80,36,440]},
  'biblioteca/header-920x430':{w:920,h:430,cx:672,chao:398,u:440,ceu:.6,logo:[34,40,360]},
  'biblioteca/hero-3840x1240':{w:3840,h:1240,cx:1920,chao:1010,u:1150,ceu:.58}};

async function artes(b){
  const p=await b.newPage({viewport:{width:800,height:600}}); p.on('pageerror',e=>erros.push(e.message));
  await p.route('http://localhost/**',r=>r.fulfill(r.request().url().endsWith('.html')?{contentType:'text/html',body:nitido}:{status:404,body:''})); await p.goto('http://localhost/index.html');
  await p.evaluate(async f=>{ menu(); stopMusic?.(); document.head.insertAdjacentHTML('beforeend',`<style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${f})}</style>`); await document.fonts.load('100px Anton','QUARTEIRÃO'); },fonte());
  await p.addScriptTag({content:arte+'\n'+letreiro});
  const salva=async(f,tipo)=>{ const d=await p.evaluate(t=>document.querySelector('canvas').toDataURL(t,.92),tipo||'image/png'); fs.mkdirSync(path.dirname(path.join(OUT,f)),{recursive:true}); fs.writeFileSync(path.join(OUT,f),Buffer.from(d.split(',')[1],'base64')); };
  for(const [f,o] of Object.entries(ARTES)){ await p.evaluate(o=>arte(o),o); await salva(f+'.png'); }
  await p.evaluate(()=>{ const c=document.querySelector('canvas'); c.width=1280; c.height=720; letreiro(c.getContext('2d'),50,25,1180); }); await salva('biblioteca/logo-1280x720.png');
  const ic=fs.readFileSync(path.join(raiz,'icons/icon-512.png')).toString('base64');
  await p.evaluate(async d=>{ const i=new Image(); i.src='data:image/png;base64,'+d; await i.decode(); const c=document.querySelector('canvas'); c.width=c.height=184; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(i,0,0,184,184); },ic); await salva('icones/icone-da-comunidade-184x184.jpg','image/jpeg');
  fs.copyFileSync(path.join(raiz,'icons/windows.ico'),path.join(OUT,'icones/icone-do-atalho.ico')); await p.close();
}

/* telas como no programa de PC em 1920 x 1080 (o jogo é ampliado 1,5 vez); a Steam quer só telas de partida */
async function telas(b,lang){
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5}); p.on('pageerror',e=>erros.push(e.message));
  await p.addInitScript(l=>{ window.QM_APP='steam'; window.QM_PC={}; localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l)); },lang);
  await p.goto('file://'+raiz+'/index.html'); await p.addScriptTag({content:robo}); await p.evaluate(()=>{ document.getElementById('splash')?.remove(); menu(); }); await p.waitForTimeout(800);
  const escuro=await p.evaluate(()=>LEVELS.findIndex(l=>l.dark)), dir=path.join(OUT,'telas',lang); fs.mkdirSync(dir,{recursive:true});
  const CENAS=[['1-horda',[2,[0,1,3,5]]],['2-colosso',[7,[0,1,5],'a']],['3-escuro',[escuro,[0,1,2]]],['4-dado',[4,[0,1,7],null,true],'dado'],['5-mapa',[8,[0,1,5]],'tudo'],['6-mochila',[5,[0,1,3]],'mochila'],['7-laboratorio',[9,[1,2,5]]]];
  for(const [nome,q,extra] of CENAS){
    const m=await p.evaluate(achaPerto,q); if(!m) throw new Error('sem partida para '+nome);
    const r=await p.evaluate(([m,extra])=>{ S=null; startGame(m.cfg,m.acts,60000*9); closeIntro(); closeModal(); clearNotices(); S.sel=activeOf(S.g).i; if(extra==='mochila') S.invOpen=S.sel; if(extra==='tudo'){ S.cam.all=true; S.cam.follow=true; } render();
      if(extra==='dado'){ const g=S.g, s=activeOf(g); for(const sl of [0,1]) if(weapon(s,sl)) for(const c of targetsFor(g,s,sl)){ const o=options(c).find(v=>temDados(v.a)); if(o){ aimDice(o.a); render(); return true; } } return false; } return true; },[m,extra]);
    if(!r) console.log('sem alvo em',nome); await p.waitForTimeout(2600); await p.screenshot({path:path.join(dir,nome+'.png')}); }
  await p.close();
}
const erros=[];
(async()=>{ const b=await chromium.launch(); await Promise.all([SO!=='telas'&&artes(b),...(SO!=='artes'?['pt','en'].map(l=>telas(b,l)):[])]); console.log('erros',erros); await b.close(); })().catch(e=>{ console.error(e); process.exit(1); });
