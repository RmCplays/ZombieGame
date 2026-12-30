/* Cenário: só estética, não interfere nas regras. A camada parada é desenhada uma vez e reaproveitada;
   fogo, fumaça, cinzas e neblina são animados por cima. Cada fase define pisos, obstáculos e objetos em data.js. */
const ART = {
  suburbio:{base:'road',    inside:'wood',     tint:'#1a2440'},
  posto:   {base:'concrete',inside:'checker',  tint:'#3a2410'},
  mercado: {base:'road',    inside:'checker',  tint:'#14281c'},
  escola:  {base:'road',    inside:'wood',     tint:'#2a2038'},
  hospital:{base:'road',    inside:'whitetile',tint:'#0e2a2a'},
  delegacia:{base:'road',   inside:'bluetile', tint:'#101c3c'},
  metro:   {base:'ballast', inside:'platform', tint:'#05070c'},
  porto:   {base:'concrete',inside:'warehouse',tint:'#08243a'},
  shopping:{base:'parking', inside:'marble',   tint:'#32122a'},
  lab:     {base:'grate',   inside:'labtile',  tint:'#06301c'},
};
function hashRnd(a){ return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t^=t+Math.imul(t^(t>>>7),61|t); return ((t^(t>>>14))>>>0)/4294967296; }; }
let artCache={key:'',cv:null,fires:[]};

function box(x,cx,cy,w,h,rot,fill,rad){ x.save(); x.translate(cx,cy); x.rotate(rot); x.fillStyle=fill; x.beginPath();
  if(x.roundRect) x.roundRect(-w/2,-h/2,w,h,rad||0); else x.rect(-w/2,-h/2,w,h); x.fill(); x.restore(); }
function blob(x,cx,cy,r,R,col){ x.fillStyle=col; x.beginPath();
  for(let i=0;i<9;i++){ const a=i/9*6.283, d=r*(.55+R()*.6); x.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d); } x.fill(); }
function crack(x,px,py,s,R){ x.strokeStyle='#0009'; x.lineWidth=Math.max(.7,s*.016); x.beginPath(); let a=px+R()*s,b=py+R()*s; x.moveTo(a,b);
  for(let i=0;i<4;i++){ a+=(R()-.5)*s*.34; b+=(R()-.5)*s*.34; x.lineTo(a,b); } x.stroke(); }
function debris(x,px,py,s,R,n,cols){ for(let i=0;i<n;i++){ const cx=px+(.1+R()*.8)*s, cy=py+(.1+R()*.8)*s, w=s*(.025+R()*.07);
  box(x,cx+1,cy+1.5,w,w*.7,R()*6,'#0007'); box(x,cx,cy,w,w*.7,R()*6,cols[(R()*cols.length)|0]); } }
function paper(x,px,py,s,R){ for(let i=0;i<3;i++) box(x,px+(.15+R()*.7)*s,py+(.15+R()*.7)*s,s*.11,s*.08,R()*6,'#b9b4a277'); }
function stain(x,px,py,s,R){ const cx=px+(.3+R()*.4)*s, cy=py+(.3+R()*.4)*s; blob(x,cx,cy,s*.16,R,'#3d0c0a99');
  for(let i=0;i<5;i++){ x.fillStyle='#3d0c0a88'; x.beginPath(); x.arc(cx+(R()-.5)*s*.6,cy+(R()-.5)*s*.6,s*.012+R()*s*.018,0,7); x.fill(); } }
/* corpo no chão: deitado e sem olhos, para não parecer um zumbi de pé */
function body(x,px,py,s,R){
  x.save(); x.translate(px+(.3+R()*.4)*s,py+(.3+R()*.4)*s); x.rotate(R()*6.283);
  blob(x,s*.04,s*.03,s*.24,R,'#360b0988');
  if(R()<.5){ box(x,0,0,s*.58,s*.24,0,'#000a',s*.1); box(x,-s*.02,-s*.02,s*.55,s*.22,0,'#9d998c',s*.1); box(x,s*.3,s*.03,s*.07,s*.05,.3,'#2b2320',2); blob(x,-s*.08,0,s*.06,R,'#5a1713aa'); }
  else { const shirt=['#3c4a5c','#584038','#47503a','#5a5560'][(R()*4)|0];
    x.strokeStyle='#2c2f36'; x.lineWidth=s*.075; x.lineCap='round'; x.beginPath(); x.moveTo(s*.06,-s*.04); x.lineTo(s*.29,-s*.1); x.moveTo(s*.06,s*.04); x.lineTo(s*.2,s*.14); x.lineTo(s*.31,s*.1); x.stroke();
    x.strokeStyle=shirt; x.lineWidth=s*.06; x.beginPath(); x.moveTo(-s*.1,-s*.07); x.lineTo(-s*.24,-s*.19); x.moveTo(-s*.08,s*.08); x.lineTo(s*.02,s*.18); x.stroke();
    box(x,-s*.05,0,s*.25,s*.17,0,shirt,s*.06); x.fillStyle='#8f7260'; x.beginPath(); x.arc(-s*.23,s*.01,s*.07,0,7); x.fill(); x.fillStyle='#241a14'; x.beginPath(); x.arc(-s*.255,0,s*.058,0,7); x.fill(); }
  x.restore();
}

/* ---------- pisos (uma casa por vez) ---------- */
function floorTile(x,kind,px,py,s,R,cx,cy){
  const fill=c=>{ x.fillStyle=c; x.fillRect(px,py,s+1,s+1); };
  const r=(a,b,w,h,c)=>{ x.fillStyle=c; x.fillRect(px+a*s,py+b*s,w*s,h*s); };
  const grid=(n,col)=>{ x.strokeStyle=col; x.lineWidth=1; for(let a=0;a<n;a++) for(let b=0;b<n;b++) x.strokeRect(px+a*s/n,py+b*s/n,s/n,s/n); };
  const speck=(n,a,b)=>{ for(let k=0;k<n;k++){ x.fillStyle=R()<.5?a:b; x.fillRect(px+R()*s,py+R()*s,1+R()*2,1+R()*2); } };
  const checker=(a,b,n)=>{ for(let i=0;i<n;i++) for(let j=0;j<n;j++) r(i/n,j/n,1/n,1/n,(i+j)%2?a:b); };
  switch(kind){
    case 'road': fill('#34373a'); speck(40,'#00000030','#ffffff10'); break;
    case 'concrete': fill('#55564f'); speck(45,'#00000028','#ffffff12'); if((cx+cy)%2) r(0,0,1,.025,'#0005'); else r(0,0,.025,1,'#0005'); break;
    case 'sidewalk': fill('#74726a'); grid(2,'#0004'); speck(16,'#0003','#fff2'); break;
    case 'grass': fill('#2f4426'); speck(60,'#1b2b17','#4a6433'); for(let k=0;k<5;k++){ const a=px+R()*s,b=py+R()*s; x.strokeStyle='#5c7a3a'; x.lineWidth=1; x.beginPath(); x.moveTo(a,b); x.lineTo(a-2,b-5); x.moveTo(a,b); x.lineTo(a+2,b-6); x.stroke(); } break;
    case 'path': fill('#2f4426'); for(let k=0;k<5;k++) box(x,px+(.3+R()*.4)*s,py+(k+.5)*s/5,s*.34,s*.15,(R()-.5)*.4,'#8d887a',4); break;
    case 'wood': fill('#62492f'); x.strokeStyle='#0005'; x.lineWidth=1; for(let k=0;k<4;k++){ x.beginPath(); x.moveTo(px,py+k*s/4); x.lineTo(px+s,py+k*s/4); const j=px+R()*s; x.moveTo(j,py+k*s/4); x.lineTo(j,py+(k+1)*s/4); x.stroke(); } break;
    case 'checker': checker('#8b877a','#5f6660',2); speck(10,'#0004','#fff2'); break;
    case 'coldfloor': fill('#7c929c'); grid(3,'#eaf6ff44'); break;
    case 'lino': fill('#8b8567'); speck(30,'#0002','#fff2'); r(0,0,1,.04,'#5c6e52'); break;
    case 'whitetile': fill('#8f9b9a'); grid(3,'#00000030'); break;
    case 'surgery': fill('#3f7a6c'); grid(4,'#d8fff03a'); break;
    case 'reception': fill('#6f7f8c'); grid(2,'#0004'); break;
    case 'bluetile': fill('#4a5468'); grid(2,'#0005'); break;
    case 'cell': fill('#4c4b47'); speck(50,'#0004','#fff1'); grid(1,'#0005'); break;
    case 'ambulancebay': fill('#3b3d40'); speck(30,'#0003','#fff1'); r(0,0,.04,1,'#d8b32a88'); break;
    case 'parking': fill('#34363a'); speck(30,'#0003','#fff1'); r(0,.08,.035,.84,'#d8d5c877'); if(cy%2) r(0,.08,.5,.035,'#d8d5c877'); break;
    case 'ballast': fill('#2a2a2b'); for(let k=0;k<45;k++) box(x,px+R()*s,py+R()*s,3+R()*3,2+R()*3,R()*6,['#46444a','#1b1b1d','#55504a'][(R()*3)|0]); break;
    case 'rails': fill('#232224'); for(let k=0;k<4;k++) r(.04,.07+k*.25,.92,.1,'#4a3422'); r(.2,0,.07,1,'#8c949a'); r(.73,0,.07,1,'#8c949a'); r(.2,0,.02,1,'#d5dde2'); r(.73,0,.02,1,'#d5dde2'); break;
    case 'platform': fill('#6a675e'); grid(2,'#0004'); speck(20,'#0003','#fff2'); break;
    case 'traincar': fill('#56606a'); for(let k=1;k<6;k++) r(k/6,0,.02,1,'#0004'); break;
    case 'warehouse': fill('#59544a'); speck(30,'#0003','#fff1'); r(0,0,1,.03,'#0004'); break;
    case 'planks': fill('#6b4e30'); for(let k=0;k<5;k++){ r(0,k/5,1,.025,'#1d130a'); r(.1,k/5+.09,.03,.03,'#222'); r(.87,k/5+.09,.03,.03,'#222'); } break;
    case 'hazard': fill('#55564f'); speck(30,'#0003','#fff1'); for(let k=0;k<5;k++){ x.fillStyle=k%2?'#1c1c1c':'#c9a227'; x.fillRect(px+k*s/5,py+s*.04,s/5,s*.1); } break;
    case 'marble': fill('#8d8076'); grid(2,'#fff3'); x.strokeStyle='#ffffff30'; x.beginPath(); x.moveTo(px+R()*s,py); x.bezierCurveTo(px+R()*s,py+s*.3,px+R()*s,py+s*.6,px+R()*s,py+s); x.stroke(); break;
    case 'atrium': checker('#a08a6a','#776450',2); break;
    case 'grate': fill('#252b2d'); grid(4,'#56666655'); break;
    case 'labtile': fill('#6d827c'); grid(2,'#dffff033'); break;
    case 'biofloor': fill('#4f6e68'); grid(2,'#7dffc833'); break;
    default: fill('#444');
  }
}
/* desenhos sobre uma área inteira */
function floorArea(x,kind,px,py,w,h,s){
  if(kind==='canopy'){ x.fillStyle='#d8a23a22'; x.fillRect(px,py,w,h); x.strokeStyle='#e0b04a'; x.lineWidth=s*.07; x.strokeRect(px,py,w,h); return true; }
  if(kind==='court'){ x.fillStyle='#7a4a36'; x.fillRect(px,py,w,h); x.strokeStyle='#eee9'; x.lineWidth=2; x.strokeRect(px+4,py+4,w-8,h-8);
    x.beginPath(); x.moveTo(px+w/2,py+4); x.lineTo(px+w/2,py+h-4); x.stroke(); x.beginPath(); x.arc(px+w/2,py+h/2,s*.65,0,7); x.stroke();
    x.strokeRect(px+4,py+h*.25,s*.9,h*.5); x.strokeRect(px+w-4-s*.9,py+h*.25,s*.9,h*.5); return true; }
  if(kind==='oil'){ x.fillStyle='#0b0d1099'; x.beginPath(); x.ellipse(px+w*.45,py+h*.55,w*.35,h*.25,.5,0,7); x.fill(); x.fillStyle='#6a5acd22'; x.beginPath(); x.ellipse(px+w*.4,py+h*.5,w*.18,h*.12,.5,0,7); x.fill(); return true; }
  return false;
}

/* ---------- obstáculos (ocupam casas bloqueadas) ---------- */
function blockArt(x,kind,px,py,w,h,s,R){
  const r=(a,b,cw,ch,c,rad)=>box(x,px+a+cw/2,py+b+ch/2,cw,ch,0,c,rad||0);
  const shade=()=>r(s*.08,s*.12,w-s*.08,h-s*.08,'#0008',6);
  if(kind==='water'){ r(0,0,w+1,h+1,'#0e3044'); x.strokeStyle='#7fc4e055'; x.lineWidth=1.5; for(let i=0;i<w*h/(s*s)*5;i++){ const a=px+R()*(w-s*.3), b=py+R()*h; x.beginPath(); x.moveTo(a,b); x.quadraticCurveTo(a+s*.15,b-s*.08,a+s*.3,b); x.stroke(); } return; }
  if(kind==='fountain'){ const cx=px+w/2,cy=py+h/2; disc(x,cx,cy,s*.48,'#b9b0a0'); disc(x,cx,cy,s*.38,'#1f4a5c'); disc(x,cx,cy,s*.14,'#b9b0a0'); disc(x,cx,cy,s*.06,'#4a7a90'); return; }
  if(kind==='reactor'){ r(0,0,w,h,'#10191a'); const cx=px+w/2,cy=py+h/2; x.strokeStyle='#4a6a66'; x.lineWidth=s*.12; for(const k of [1.35,.95]){ x.beginPath(); x.arc(cx,cy,s*k,0,7); x.stroke(); }
    for(let i=0;i<8;i++){ const a=i*.785; x.strokeStyle='#2fbf74'; x.lineWidth=s*.07; x.beginPath(); x.moveTo(cx+Math.cos(a)*s*.5,cy+Math.sin(a)*s*.5); x.lineTo(cx+Math.cos(a)*s*1.4,cy+Math.sin(a)*s*1.4); x.stroke(); } return; }
  shade();
  if(kind.startsWith('container')){ const col={container:'#8a3f2e',container2:'#2f5a72',container3:'#76722f'}[kind]; r(2,2,w-4,h-4,col,2); x.fillStyle='#0004'; if(w>=h) for(let i=1;i<w/(s*.16);i++) x.fillRect(px+i*s*.16,py+5,s*.05,h-10); else for(let i=1;i<h/(s*.16);i++) x.fillRect(px+5,py+i*s*.16,w-10,s*.05); x.strokeStyle='#0008'; x.lineWidth=2; x.strokeRect(px+2,py+2,w-4,h-4); }
  else if(kind==='shelfFood'){ r(3,s*.14,w-6,h-s*.28,'#4a3f30',3); const C=['#c0573a','#4f8a67','#d3a63a','#4b72a0','#a8a294']; for(let a=s*.1;a<w-s*.16;a+=s*.15) for(const b of [.24,.55]) box(x,px+a+s*.05,py+h*b+s*.07,s*.11,s*.18,(R()-.5)*.2,C[(R()*5)|0],2); }
  else if(kind==='pump'){ r(s*.18,s*.08,s*.64,s*.84,'#8b8b84',8); r(s*.28,s*.18,s*.44,s*.64,'#b5362d',4); r(s*.34,s*.26,s*.32,s*.18,'#d8f0ff'); x.strokeStyle='#111'; x.lineWidth=s*.06; x.beginPath(); x.moveTo(px+s*.72,py+s*.4); x.quadraticCurveTo(px+s*.95,py+s*.6,px+s*.68,py+s*.75); x.stroke(); }
  else if(kind==='dumpster'){ r(s*.08,s*.18,s*.84,s*.64,'#2f5a3c',4); r(s*.12,s*.22,s*.76,s*.26,'#24462f'); debris(x,px,py,s,R,6,['#999','#765','#333']); }
  else if(kind==='pillar'){ disc(x,px+s/2,py+s/2,s*.36,'#8a857a'); disc(x,px+s/2,py+s/2,s*.27,'#6a665e'); r(s*.3,s*.44,s*.4,s*.12,'#2c5a8a'); }
  else if(kind==='kiosk'){ disc(x,px+s/2,py+s/2,s*.44,'#5a3a4c'); for(let i=0;i<8;i+=2){ x.fillStyle='#d9c6b0'; x.beginPath(); x.moveTo(px+s/2,py+s/2); x.arc(px+s/2,py+s/2,s*.44,i*.785,(i+1)*.785); x.fill(); } disc(x,px+s/2,py+s/2,s*.1,'#2b1c24'); }
  else r(3,3,w-6,h-6,'#3a3b37',4);
}

/* ---------- objetos sobre o piso ---------- */
/* cada objeto é desenhado centrado na casa; giro em quartos de volta */
function prop(x,kind,s,R){
  const r=(a,b,w,h,c,rad)=>box(x,a*s,b*s,w*s,h*s,0,c,(rad||0)*s), d=(a,b,rr,c)=>disc(x,a*s,b*s,rr*s,c);
  const ln=(c,w,...p)=>{ x.strokeStyle=c; x.lineWidth=w*s; x.lineCap='round'; x.beginPath(); x.moveTo(p[0]*s,p[1]*s); for(let i=2;i<p.length;i+=2) x.lineTo(p[i]*s,p[i+1]*s); x.stroke(); };
  const tx=(t,a,b,sz,c)=>label(x,t,a*s,b*s,sz*s,c);
  switch(kind){
    case 'crosswalk': for(let i=0;i<4;i++) r(-.36+i*.24,0,.13,.94,'#d8d5c8b0'); break;
    case 'cone': for(const [a,b] of [[-.22,.2],[.2,-.12]]){ r(a+.02,b+.09,.24,.08,'#0007'); r(a,b+.07,.24,.07,'#c9500f',.02); x.fillStyle='#ff7a1a'; x.beginPath(); x.moveTo(a*s,(b-.18)*s); x.lineTo((a+.08)*s,(b+.05)*s); x.lineTo((a-.08)*s,(b+.05)*s); x.fill(); r(a,b-.04,.09,.04,'#fff'); } break;
    case 'barrier': barricade(x,0,.12*s,s,0); break;
    case 'tape': ln('#e2c12a',.07,-.5,.1,0,.18,.5,.08); ln('#1b1b1b',.025,-.35,.12,-.28,.14); ln('#1b1b1b',.025,0,.175,.08,.165); ln('#1b1b1b',.025,.3,.12,.37,.105); break;
    case 'tree': d(.06,.08,.42,'#0006'); d(0,0,.4,'#1f3518'); for(let i=0;i<9;i++) d((R()-.5)*.55,(R()-.5)*.55,.13,['#2f4f22','#3b5c28','#24401b'][i%3]); d(0,0,.06,'#3a2718'); break;
    case 'bush': for(let i=0;i<8;i++) d(-.3+(R()-.5)*.2,(i/8-.5)*.9,.13,['#2f4f22','#3b5c28','#24401b'][i%3]); break;
    case 'fence': r(0,.42,1,.05,'#b8ad93'); for(let i=0;i<6;i++) if(i!==3||R()<.5) r(-.42+i*.17,.4,.06,.2,'#cfc4a8',.02); break;
    case 'mailbox': r(.02,.14,.08,.24,'#3a2b1b'); r(0,0,.3,.2,'#b03a2e',.09); r(.13,-.08,.05,.12,'#e8c13a'); break;
    case 'trash': for(const [a,b] of [[-.2,-.05],[.16,.14]]){ d(a+.03,b+.04,.17,'#0007'); d(a,b,.17,'#6b7178'); d(a,b,.11,'#565c62'); r(a,b,.1,.03,'#222'); } debris(x,-s/2,-s/2,s,R,5,['#ddd','#885','#567']); break;
    case 'swing': ln('#8a3a2a',.06,-.35,.3,-.25,-.3,.25,-.3,.35,.3); ln('#999',.02,-.1,-.3,-.1,.12); ln('#999',.02,.1,-.3,.14,.08); r(.02,.12,.28,.07,'#c9a227'); break;
    case 'sign': r(0,.16,.06,.5,'#777'); r(0,-.2,.62,.36,'#c43b30',.05); tx('⛽',0,-.2,.24,'#fff'); break;
    case 'register': r(0,.05,.82,.34,'#5b4632',.05); r(-.18,-.02,.26,.22,'#2a2f33',.03); r(-.18,-.06,.18,.08,'#7fd0a0'); r(.2,.06,.3,.14,'#1d1d1d',.02); break;
    case 'cooler': r(0,-.3,.9,.3,'#9fc4d4',.03); for(let i=0;i<3;i++){ r(-.29+i*.29,-.3,.25,.24,'#d8f2ffaa'); r(-.29+i*.29,-.26,.06,.14,['#c33','#3a3','#e90'][i]); } break;
    case 'shelf': r(0,-.28,.92,.28,'#4d4336'); for(let i=0;i<6;i++) r(-.37+i*.148,-.28,.1,.18,['#a0602f','#5e8a6c','#8a3f3f','#46688a','#9b9484'][(R()*5)|0]); break;
    case 'fruit': r(0,0,.72,.5,'#6e4a26',.05); for(let i=0;i<14;i++) d((R()-.5)*.56,(R()-.5)*.34,.07,['#d0432f','#e8a21e','#7aa53a'][(R()*3)|0]); break;
    case 'cart': r(.03,.05,.42,.32,'#0006'); x.strokeStyle='#c8ccd0'; x.lineWidth=s*.035; x.strokeRect(-.2*s,-.16*s,.4*s,.3*s); for(let i=1;i<4;i++) ln('#c8ccd0',.015,-.2+i*.1,-.16,-.2+i*.1,.14); ln('#d23b30',.05,-.22,.2,.22,.2); d(-.16,.26,.035,'#111'); d(.16,.26,.035,'#111'); break;
    case 'tools': r(0,-.3,.9,.22,'#53565a'); ln('#c9ced2',.05,-.3,-.34,-.2,-.24); ln('#d23b30',.06,0,-.35,.1,-.25); d(.3,-.3,.07,'#c9ced2'); break;
    case 'lift': r(-.3,0,.12,.9,'#c9a227'); r(.3,0,.12,.9,'#c9a227'); break;
    case 'tires': for(const [a,b] of [[-.2,-.15],[.18,0],[-.08,.22]]){ d(a,b,.18,'#111'); d(a,b,.08,'#555'); } break;
    case 'barrel': barrel(x,-.2*s,-.2*s,s); barrel(x,.14*s,-.06*s,s); break;
    case 'board': r(0,-.43,.96,.14,'#8a6a42'); r(0,-.43,.88,.09,'#1f4a36'); ln('#e8e8e0',.018,-.34,-.44,-.18,-.42,-.06,-.45); ln('#e8e8e0',.018,.08,-.43,.3,-.43); break;
    case 'desk': r(.03,0,.44,.28,'#0006'); r(0,-.03,.44,.28,'#a8793f',.03); r(-.06,-.05,.14,.1,'#e8e4d8'); r(0,.24,.2,.16,'#33475a',.04); break;
    case 'bookcase': r(0,-.33,.92,.26,'#4e321a'); for(let i=0;i<10;i++) r(-.39+i*.086,-.33,.06,.2,['#8a3f3f','#46688a','#5e8a6c','#a0802f'][(R()*4)|0]); break;
    case 'globe': r(0,.12,.3,.08,'#6e4a26'); d(0,-.08,.19,'#3a7ab0'); blob(x,-.04*s,-.1*s,.09*s,R,'#4f9a58'); break;
    case 'locker': for(let i=0;i<3;i++){ r(-.3+i*.3,-.36,.27,.25,['#46688a','#4f7598','#3d5c7c'][i],.02); r(-.24+i*.3,-.36,.03,.08,'#d8d8d0'); r(-.3+i*.3,-.44,.16,.02,'#0006'); } break;
    case 'hoop': r(0,-.36,.56,.08,'#eee'); x.strokeStyle='#ff6a2a'; x.lineWidth=s*.05; x.beginPath(); x.arc(0,-.18*s,.14*s,0,7); x.stroke(); break;
    case 'bench': r(.03,.3,.8,.18,'#0006'); r(0,.27,.8,.18,'#7a5630',.03); ln('#3b2a17',.02,-.38,.27,.38,.27); r(-.3,.4,.07,.08,'#222'); r(.3,.4,.07,.08,'#222'); break;
    case 'surgery': r(.04,.06,.42,.84,'#0007',.1); r(0,0,.42,.84,'#c9d2d4',.1); r(0,.06,.34,.56,'#4a9a86',.06); r(0,-.3,.24,.14,'#eef4f5',.05); blob(x,0,.05*s,.12*s,R,'#7a1a14cc'); r(.34,.2,.18,.24,'#aab4b6'); ln('#eee',.02,.3,.16,.38,.24); break;
    case 'lampo': d(0,0,.24,'#dfe7ea'); for(let i=0;i<5;i++) d(Math.cos(i*1.256)*.13,Math.sin(i*1.256)*.13,.055,'#fff6c0'); ln('#7a8488',.05,.2,-.2,.45,-.42); break;
    case 'monitor': r(0,0,.4,.32,'#2a3134',.04); r(0,-.02,.32,.2,'#06140c'); ln('#4dff8a',.025,-.14,-.02,-.05,-.02,-.02,-.09,.02,.05,.05,-.02,.14,-.02); break;
    case 'cabinet': r(0,-.3,.66,.32,'#d5dcdd',.03); ln('#8a9496',.02,0,-.45,0,-.16); r(-.18,-.3,.03,.09,'#555'); r(.18,-.3,.03,.09,'#555'); break;
    case 'meds': r(0,-.28,.72,.3,'#7b8a8d'); for(let i=0;i<5;i++){ r(-.26+i*.13,-.3,.09,.17,['#e8f2f4','#d9534a','#5ab0d8','#e8c13a'][(R()*4)|0],.02); } for(let i=0;i<5;i++) d((R()-.5)*.7,.05+R()*.3,.035,R()<.5?'#fff':'#e05a50'); break;
    case 'bed': r(.04,.05,.82,.4,'#0007',.06); r(0,0,.82,.4,'#aab4b6',.05); r(.05,0,.66,.34,'#d9e2e3',.04); r(-.28,0,.18,.26,'#fff',.06); r(.18,0,.34,.34,'#6d9fb4',.04); if(R()<.5) blob(x,.05*s,0,.09*s,R,'#7a1a1499'); break;
    case 'iv': ln('#aab4bc',.035,0,-.34,0,.34); ln('#aab4bc',.03,-.16,.34,.16,.34); r(.09,-.24,.13,.2,'#bfe3f0cc',.04); ln('#d88',.012,.09,-.14,.2,.1); break;
    case 'wheelchair': x.strokeStyle='#222'; x.lineWidth=s*.05; for(const a of [-.2,.2]){ x.beginPath(); x.ellipse(a*s,.02*s,.06*s,.22*s,0,0,7); x.stroke(); } r(0,0,.3,.24,'#35506a',.05); r(0,.17,.3,.07,'#24384c'); break;
    case 'stretcher': r(0,0,.34,.8,'#c9d2d4',.12); r(0,0,.26,.62,'#d8a23a',.1); ln('#444',.04,-.17,-.2,.17,-.2); ln('#444',.04,-.17,.2,.17,.2); break;
    case 'cross': r(0,0,.6,.2,'#2f9a5acc'); r(0,0,.2,.6,'#2f9a5acc'); break; // verde: a cruz vermelha é emblema protegido
    case 'bars': r(0,.45,1,.1,'#1b1d20'); for(let i=0;i<8;i++) d(-.44+i*.125,.45,.035,'#aab4bc'); break;
    case 'bunk': r(-.18,-.14,.34,.66,'#3b4048',.03); r(-.18,-.14,.28,.58,'#7a7468',.03); r(-.18,-.36,.2,.12,'#c9c4b4',.04); break;
    case 'toilet': d(.2,-.2,.14,'#e4e8e8'); d(.2,-.2,.08,'#6a8a90'); r(.2,-.4,.3,.12,'#c9d0d0',.03); break;
    case 'flag': r(0,0,.6,.42,'#2a3a6a',.02); d(0,0,.12,'#d8b32a'); tx('★',0,0,.18,'#1a2448'); break;
    case 'weapons': r(0,-.28,.86,.32,'#3a3f46'); for(let i=0;i<4;i++){ ln('#111',.06,-.3+i*.2,-.4,-.25+i*.2,-.18); ln('#8a6a42',.05,-.25+i*.2,-.2,-.22+i*.2,-.14); } break;
    case 'yellow': r(.44,0,.1,1,'#e2c12a'); for(let i=0;i<6;i++) d(.36,-.42+i*.17,.025,'#e2c12a'); break;
    case 'seats': for(let i=0;i<3;i++) r(-.32,-.3+i*.3,.22,.24,'#b8572f',.05); r(-.46,0,.05,.96,'#c9d2d4'); break;
    case 'pole': d(0,0,.07,'#d8dde0'); d(0,0,.035,'#8a9298'); break;
    case 'turnstile': r(-.2,0,.18,.34,'#8a9298',.04); r(.28,0,.18,.34,'#8a9298',.04); ln('#d8dde0',.05,-.12,0,.14,-.08); r(-.2,-.1,.08,.05,'#e0453a'); break;
    case 'metromap': r(0,-.26,.62,.42,'#e8e4d8',.02); ln('#d23b30',.035,-.24,-.34,0,-.22,.24,-.36); ln('#2c6aa8',.035,-.22,-.16,.02,-.28,.24,-.14); ln('#3a9a4a',.035,-.1,-.44,-.04,-.1); break;
    case 'vending': r(0,0,.54,.76,'#a8332c',.05); r(-.06,-.08,.3,.46,'#14222c'); for(let i=0;i<9;i++) r(-.15+(i%3)*.09,-.23+((i/3)|0)*.14,.05,.08,['#e8c13a','#5ab0d8','#7aa53a'][i%3]); r(.18,0,.07,.2,'#ddd'); break;
    case 'bumper': r(0,0,.8,.2,'#c43b30',.04); d(-.25,0,.08,'#ddd'); d(.25,0,.08,'#ddd'); break;
    case 'crane': ln('#000a',.16,-.3,.42,.62,-.3); ln('#d8a21e',.12,-.36,.36,.56,-.36); for(let i=0;i<5;i++) ln('#6a4d0c',.02,-.3+i*.17,.3-i*.13,-.18+i*.17,.24-i*.13); r(-.34,.34,.34,.34,'#8a6a1f',.05); ln('#111',.02,.56,-.36,.56,.04); d(.56,.08,.06,'#888'); break;
    case 'crates': for(const [a,b,w] of [[-.2,-.18,.36],[.2,.02,.32],[-.12,.24,.3]]){ r(a+.03,b+.04,w,w,'#0007'); r(a,b,w,w,'#8a6433',.02); ln('#4a3416',.025,a-w/2,b-w/2,a+w/2,b+w/2); x.strokeStyle='#4a3416'; x.lineWidth=s*.02; x.strokeRect((a-w/2)*s,(b-w/2)*s,w*s,w*s); } break;
    case 'forklift': r(0,.1,.4,.44,'#d8a21e',.06); r(0,.16,.26,.2,'#222',.03); ln('#888',.05,-.12,-.12,-.12,-.42); ln('#888',.05,.12,-.12,.12,-.42); for(const a of [-.24,.24]){ r(a,-.04,.1,.18,'#111'); r(a,.26,.1,.16,'#111'); } break;
    case 'rope': case 'bollard': d(0,0,.15,'#1d1d1d'); d(0,0,.09,'#c9a227'); if(kind==='rope'){ x.strokeStyle='#b8a27a'; x.lineWidth=s*.045; x.beginPath(); x.arc(.12*s,.1*s,.2*s,0,5); x.stroke(); } break;
    case 'boat': x.fillStyle='#d8d5c8'; x.beginPath(); x.moveTo(0,-.46*s); x.quadraticCurveTo(.36*s,-.1*s,.24*s,.4*s); x.lineTo(-.24*s,.4*s); x.quadraticCurveTo(-.36*s,-.1*s,0,-.46*s); x.fill(); r(0,.1,.28,.3,'#7c3b2c',.04); r(0,.04,.18,.1,'#101c24'); break;
    case 'chain': for(let i=0;i<7;i++){ x.strokeStyle='#8a9298'; x.lineWidth=s*.03; x.beginPath(); x.ellipse((-.3+i*.1)*s,(Math.sin(i)*.08+.2)*s,.07*s,.04*s,i%2,0,7); x.stroke(); } break;
    case 'mannequin': for(const [a,b] of [[-.2,-.1],[.18,.14]]){ d(a,b-.16,.07,'#d8c3a8'); r(a,b+.04,.16,.28,['#8a3a5a','#3a5a8a','#5a7a3a'][(R()*3)|0],.06); r(a,b+.24,.2,.05,'#555'); } break;
    case 'clothes': ln('#c9d2d4',.035,-.36,-.18,.36,-.18); for(let i=0;i<5;i++) r(-.28+i*.14,.02,.11,.34,['#a8435a','#43658a','#c9a227','#5a8a5a','#6a4a7a'][(R()*5)|0],.03); break;
    case 'tvs': for(const [a,b] of [[-.22,-.25],[.22,-.25],[0,.05]]){ r(a,b,.38,.26,'#111',.02); r(a,b,.32,.2,'#35556a'); ln('#cfe8f0',.012,a-.1,b-.08,a+.02,b+.06); } break;
    case 'table': d(0,0,.24,'#c9c0ae'); for(let i=0;i<3;i++){ const a=i*2.1+R(); r(Math.cos(a)*.34,Math.sin(a)*.34,.15,.15,'#8a3a3a',.04); } break;
    case 'escalator': r(0,0,.66,.96,'#2c3034',.05); for(let i=0;i<8;i++) r(0,-.4+i*.115,.46,.075,'#8a9298'); r(-.3,0,.06,.96,'#111'); r(.3,0,.06,.96,'#111'); break;
    case 'plant': d(.04,.05,.24,'#0006'); r(0,.1,.3,.26,'#8a4a2e',.05); for(let i=0;i<7;i++){ const a=i*.9; ln('#3f7a34',.06,0,0,Math.cos(a)*.32,Math.sin(a)*.3-.05); } break;
    case 'ring': x.strokeStyle='#d8b32a99'; x.lineWidth=s*.08; x.beginPath(); x.arc(0,0,1.6*s,0,7); x.stroke(); x.strokeStyle='#fff4'; x.lineWidth=s*.03; x.beginPath(); x.arc(0,0,2.2*s,0,7); x.stroke(); break;
    case 'lamp': d(0,0,.34,'#ffe08a22'); ln('#55595c',.06,-.25,.35,0,0); d(0,0,.1,'#ffe9a8'); break;
    case 'reactorcore': d(0,0,.62,'#0b2016'); d(0,0,.46,'#2fbf7466'); d(0,0,.3,'#57ffa8'); d(0,0,.13,'#eafff2'); break;
    case 'tank': d(.05,.06,.36,'#0007'); d(0,0,.36,'#55666a'); d(0,0,.28,'#2f9a6a'); blob(x,0,.02*s,.15*s,R,'#12402caa'); d(-.1,-.1,.07,'#ffffff55'); break;
    case 'console': r(0,0,.78,.34,'#3b4649',.05); for(let i=0;i<3;i++){ r(-.24+i*.24,-.04,.18,.16,'#06140c'); r(-.24+i*.24,-.04,.12,.03,['#4dff8a','#ff6a5a','#5ac8ff'][i]); } for(let i=0;i<9;i++) d(-.3+i*.075,.11,.018,'#ddd'); break;
    case 'server': r(0,0,.56,.86,'#14181a',.04); for(let i=0;i<7;i++){ r(0,-.33+i*.11,.46,.07,'#2a3235'); d(.14,-.33+i*.11,.022,R()<.6?'#4dff8a':'#ff5a4a'); } break;
    case 'bench2': r(0,0,.86,.3,'#9fb4b0',.03); for(let i=0;i<3;i++){ const a=-.25+i*.25; d(a,0,.07,['#4dd88c','#c95aa0','#59b8d8'][i]); r(a,-.09,.035,.1,'#dff'); } break;
    case 'bio': r(0,0,.62,.5,'#d8b32a',.06); tx('☣',0,.01,.36,'#1c1c1c'); break;
    case 'capsule': r(0,0,.82,.42,'#55666a',.2); r(0,0,.66,.3,'#6fd8a877',.15); d(-.2,0,.09,'#20352c'); r(.08,0,.36,.14,'#20352c',.07); ln('#fff',.015,-.1,-.13,.2,.1); break;
    case 'generator': r(.03,.04,.72,.6,'#0007',.06); r(0,0,.72,.6,'#5d6a3a',.06); for(let i=0;i<5;i++) r(-.2+i*.1,-.08,.05,.3,'#222'); tx('⚡',0,.18,.2,'#ffd23a'); break;
  }
}

function paintBoard(x,g,sz){
  const L=LEVELS[g.level], A=ART[L.theme], R=hashRnd(1009*(g.level+1)), fires=[];
  const pos=i=>[(i%g.W)*sz,((i/g.W)|0)*sz];
  // 1) pisos: base do tema, depois as áreas próprias da fase
  const kinds=g.cells.map(c=>c.room?A.inside:A.base);
  (L.floors||[]).forEach(([t,fx,fy,w,h])=>{ if(['canopy','court','oil'].includes(t)) return;
    for(let b=fy;b<fy+h;b++) for(let a=fx;a<fx+w;a++){ const c=g.cells[b*g.W+a]; if(!c) continue;
      // áreas de rua não entram nos prédios, e pisos internos não saem deles (plantas irregulares)
      const interno=['wood','checker','coldfloor','lino','whitetile','surgery','reception','bluetile','cell','platform','warehouse','marble','atrium','labtile','biofloor'].includes(t);
      if(interno===!!c.room || t==='traincar'&&c.room || t==='atrium'&&!c.room) kinds[b*g.W+a]=t; } });
  g.cells.forEach((c,i)=>{ const [px,py]=pos(i); floorTile(x,kinds[i],px,py,sz,R,c.x,c.y); });
  // faixas no meio das ruas
  (L.floors||[]).forEach(([t,fx,fy,w,h])=>{ if(t!=='road') return; x.fillStyle='#d8b84a99';
    if(w>h){ for(let a=fx*2;a<(fx+w)*2;a++) x.fillRect(a*sz/2+sz*.08,(fy+h/2)*sz-2,sz*.3,4); }
    else if(h>w){ for(let a=fy*2;a<(fy+h)*2;a++) x.fillRect((fx+w/2)*sz-2,a*sz/2+sz*.08,4,sz*.3); } });
  (L.floors||[]).forEach(([t,fx,fy,w,h])=>floorArea(x,t,fx*sz,fy*sz,w*sz,h*sz,sz));
  // calçada junto aos prédios
  g.cells.forEach((c,i)=>{ if(c.room||c.block||!['road','concrete','parking'].includes(kinds[i])) return; const [px,py]=pos(i);
    for(const [n,a,b,w,h] of [[c.y>0?i-g.W:-1,0,0,1,.1],[c.y<g.H-1?i+g.W:-1,0,.9,1,.1],[c.x>0?i-1:-1,0,0,.1,1],[c.x<g.W-1?i+1:-1,.9,0,.1,1]])
      if(n>=0&&g.cells[n].room){ x.fillStyle='#8a877c77'; x.fillRect(px+a*sz,py+b*sz,w*sz,h*sz); } });
  // 2) sujeira
  g.cells.forEach((c,i)=>{ if(c.block) return; const [px,py]=pos(i);
    if(R()<.3) crack(x,px,py,sz,R);
    if(R()<.22) debris(x,px,py,sz,R,3+R()*4,['#8a7a66','#4a3b2c','#a7a096','#555']);
    if(R()<.1) paper(x,px,py,sz,R);
    if(R()<.12) stain(x,px,py,sz,R); });
  // 3) obstáculos
  const feitos=new Set();
  (L.blocks||[]).forEach(([t,bx,by,w,h])=>{ for(let a=0;a<w;a++) for(let b=0;b<h;b++) feitos.add((by+b)*g.W+bx+a); });
  g.cells.forEach((c,i)=>{ if(c.block&&!feitos.has(i)){ const [px,py]=pos(i); blockArt(x,'',px,py,sz,sz,sz,R); } });
  const grandes=(L.blocks||[]).filter(b=>['truck','policecar'].includes(b[0]));
  (L.blocks||[]).forEach(([t,bx,by,w,h])=>{ if(!grandes.some(b=>b[1]===bx&&b[2]===by)) blockArt(x,t,bx*sz,by*sz,w*sz,h*sz,sz,R); });
  // 4) objetos da fase; os veículos são miniaturas 3D, desenhadas de cima para baixo
  const enfeites=(L.deco||[]).filter(d=>!VEICULOS.includes(d[0])), carros=(L.deco||[]).filter(d=>VEICULOS.includes(d[0])).sort((a,b)=>a[2]-b[2]);
  enfeites.forEach(([t,dx,dy,rot])=>{ x.save(); x.translate((dx+.5)*sz,(dy+.5)*sz); x.rotate((rot||0)*Math.PI/2); prop(x,t,sz,R); x.restore(); });
  carros.forEach(([t,dx,dy,rot],n)=>{ const cx=(dx+.5)*sz, cy=(dy+.55)*sz, deitado=(rot||0)%2;
    x.fillStyle='#0008'; x.beginPath(); x.ellipse(cx,cy+sz*.04,sz*(deitado?.5:.32),sz*(deitado?.27:.4),0,0,7); x.fill();
    MINI.draw(x,MINI.car(t==='lift'?'car':t,rot||0,n+g.level),cx,cy,sz*(t==='bus'?.33:t==='lift'?.3:.37)); });
  grandes.forEach(([t,bx,by,w,h],n)=>{ const cx=(bx+w/2)*sz, cy=(by+h/2)*sz, deitado=w>h, k=sz*(t==='truck'?.64:.6);
    x.fillStyle='#0008'; x.beginPath(); x.ellipse(cx,cy+sz*.08,sz*w*.42,sz*h*.4,0,0,7); x.fill();
    MINI.draw(x,MINI.car(t,deitado?1:0,n),cx,cy+sz*.08,k); });
  // 5) alguns corpos e focos de incêndio, fora do início, saída e objetivos
  const special=new Set([g.exit,g.start,...g.objs.map(o=>o.c)]);
  const livres=g.cells.map((c,i)=>i).filter(i=>!g.cells[i].block&&!special.has(i)).map(i=>[R(),i]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]);
  livres.slice(0,6).forEach(i=>{ const [px,py]=pos(i); body(x,px,py,sz,R); });
  if(L.theme!=='metro') livres.slice(6).filter(i=>!g.cells[i].room).slice(0,2).forEach(i=>{ const [px,py]=pos(i), a=px+sz*(R()<.5?.2:.8), b=py+sz*.22; barrel(x,a,b,sz); fires.push([a/sz,b/sz,.55]); });
  // 6) clima: cor da noite, sombra das paredes e bordas escuras
  x.fillStyle=A.tint+'30'; x.fillRect(0,0,sz*g.W,sz*g.H);
  g.cells.forEach((c,i)=>{ if(c.room||c.block) return; const [px,py]=pos(i);
    if(c.y>0&&g.cells[i-g.W].room){ x.fillStyle='#0006'; x.fillRect(px,py,sz,sz*.16); }
    if(c.x>0&&g.cells[i-1].room){ x.fillStyle='#0006'; x.fillRect(px,py,sz*.14,sz); } });
  const W=sz*g.W,H=sz*g.H, v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.72);
  v.addColorStop(0,'#0000'); v.addColorStop(1,'#0009'); x.fillStyle=v; x.fillRect(0,0,W,H);
  return fires;
}
function barrel(x,cx,cy,s){ box(x,cx+2,cy+3,s*.24,s*.24,0,'#0008',s*.12); box(x,cx,cy,s*.24,s*.24,0,'#5a3420',s*.12); box(x,cx,cy,s*.15,s*.15,0,'#1c0d06',s*.08); }
function barricade(x,cx,cy,s,rot){ x.save(); x.translate(cx,cy); x.rotate(rot); box(x,2,3,s*.7,s*.13,0,'#0008',2); box(x,0,0,s*.7,s*.13,0,'#c9a227',2);
  x.fillStyle='#1c1c1c'; for(let i=-3;i<3;i++){ x.beginPath(); x.moveTo(i*s*.11,-s*.065); x.lineTo(i*s*.11+s*.055,-s*.065); x.lineTo(i*s*.11+s*.02,s*.065); x.lineTo(i*s*.11-s*.035,s*.065); x.fill(); } x.restore(); }

const ART_PX=56, ART_RES=2; // desenhado uma vez; o zoom só redimensiona
function drawBoard(x,g,sz){
  const key=g.level+'|'+g.spawns.join();
  if(artCache.key!==key){ const cv=document.createElement('canvas'); cv.width=ART_PX*g.W*ART_RES; cv.height=ART_PX*g.H*ART_RES;
    const c=cv.getContext('2d'); c.scale(ART_RES,ART_RES); artCache={key,cv,fires:paintBoard(c,g,ART_PX)}; }
  x.drawImage(artCache.cv,0,0,sz*g.W,sz*g.H);
}
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/* fogo: brilho, chamas e fumaça (por baixo das miniaturas) */
function drawFires(x,sz,now){
  const t=calm?0:now;
  artCache.fires.forEach(([fx_,fy,size],n)=>{ const cx=fx_*sz, cy=fy*sz, r=sz*size*(1.5+.12*Math.sin(t/90+n*7)+.08*Math.sin(t/37+n));
    x.globalCompositeOperation='lighter'; const l=x.createRadialGradient(cx,cy,0,cx,cy,r); l.addColorStop(0,'#ff8a2a48'); l.addColorStop(1,'#ff5a0000');
    x.fillStyle=l; x.fillRect(cx-r,cy-r,r*2,r*2); x.globalCompositeOperation='source-over';
    for(let i=0;i<4;i++){ const p=((t/520+i*.27+n*.13)%1), w=sz*size*.14*(1-p);
      x.fillStyle=['#ffd35acc','#ff8a1fcc','#e8481ccc'][Math.min(2,(p*3)|0)]; x.beginPath(); x.arc(cx+Math.sin(p*7+i*2)*sz*.07,cy-p*sz*size*.45,w,0,7); x.fill(); }
    for(let i=0;i<3;i++){ const p=((t/2600+i/3+n*.21)%1); x.fillStyle=`rgba(20,20,22,${.34*(1-p)})`; x.beginPath(); x.arc(cx+p*sz*.55+Math.sin(p*5+n)*sz*.1,cy-sz*.2-p*sz*1.1,sz*(.07+p*.2),0,7); x.fill(); }
  });
}
/* neblina baixa e cinzas caindo (por cima de tudo, bem leve) */
function drawWeather(x,W,H,now,w,h){ // w, h = tamanho da tela: o que cai fora dela não é desenhado
  if(calm) return;
  for(let i=0;i<4;i++){ const cx=((now/(90+i*25)+i*W*.37)%(W*1.6))-W*.3, cy=H*(.15+i*.24), r=W*.34;
    const a=view.x+cx, b=view.y+cy; if(a+r<0||a-r>w||b+r<0||b-r>h) continue;
    const f=x.createRadialGradient(cx,cy,0,cx,cy,r); f.addColorStop(0,'#aab4bc14'); f.addColorStop(1,'#aab4bc00'); x.fillStyle=f; x.fillRect(cx-r,cy-r,r*2,r*2); }
  for(let i=0;i<34;i++){ const cy=(now/(38+i%7*9)+i*97)%H, cx=((i*131)%W+Math.sin(now/900+i)*14+W)%W;
    const a=view.x+cx, b=view.y+cy; if(a<-2||a>w||b<-2||b>h) continue;
    x.fillStyle=i%9===0?'#ff9a4a99':'#d8d5cc55'; x.fillRect(cx,cy,1.6,1.6); }
}
