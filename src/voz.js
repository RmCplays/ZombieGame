/* ---------- som: vozes sem palavras e efeitos, calculados amostra por amostra ----------
   Voz: pulsos das cordas vocais (cada ciclo um pouco diferente), sopro e quatro ressonâncias da boca em série,
   com um ambiente curto por cima. Cada vez que toca sai um pouco diferente.
   Gravações: src/sons.js traz as que existem (SONS). Som sem gravação, ou ainda não carregada, usa a síntese. sons.js é um arquivo à parte, para o jogo abrir sem esperar por ele. */
const BOCA={a:[780,1200,2600],o:[500,850,2500],u:[340,750,2300],e:[500,1800,2500],i:[300,2300,3000],m:[260,1000,2200],ae:[660,1700,2400]};
/* o físico de cada um: tom (Hz), tamanho da garganta (>1 = menor), rouquidão e sopro */
const VOZES=[
  {f0:196,boca:1.12,rouco:.05,sopro:.12,vol:1},    // Rafa, bombeira: voz firme
  {f0:118,boca:1.0, rouco:.08,sopro:.10,vol:1},    // Nunes, policial
  {f0:245,boca:1.2, rouco:.02,sopro:.20,vol:.85},  // Dra. Lia: leve
  {f0:150,boca:1.06,rouco:.03,sopro:.10,vol:.95},  // Tito, jovem
  {f0:208,boca:1.08,rouco:.22,sopro:.22,vol:1},    // Dona Cida: senhora, voz cheia
  {f0:82, boca:.86, rouco:.20,sopro:.10,vol:1.15}, // Marcão: grandão
  {f0:275,boca:1.22,rouco:.02,sopro:.14,vol:.9},   // Bia, atleta: aguda e enérgica
  {f0:98, boca:.95, rouco:.38,sopro:.30,vol:.95},  // Seu Jorge: idoso, rouco
];
const ZVOZ={ w:{f0:78,boca:.85,rouco:.55,sopro:.3,d:1.1}, r:{f0:190,boca:1.15,rouco:.8,sopro:.55,d:.5},
  b:{f0:55,boca:.68,rouco:.6,sopro:.25,d:1.2}, a:{f0:40,boca:.55,rouco:.75,sopro:.4,d:1.7} };
const SR=32000;
const entre=(a,b)=>a+Math.random()*(b-a);
/* saída comum: tira o chiado agudo e põe um ambiente curto */
const salas=new WeakMap();
function sala(ac){
  let e=salas.get(ac); if(e) return e;
  e=ac.createGain(); const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=7500; e.connect(lp); lp.connect(ac.destination);
  const n=Math.floor(ac.sampleRate*.45), ir=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){ const d=ir.getChannelData(c); let y=0; for(let i=Math.floor(ac.sampleRate*.012);i<n;i++){ y+=.35*((Math.random()*2-1)-y); d[i]=y*Math.pow(1-i/n,3); } }
  const cv=ac.createConvolver(), molhado=ac.createGain(); cv.buffer=ir; molhado.gain.value=.22; lp.connect(cv); cv.connect(molhado).connect(ac.destination);
  salas.set(ac,e); return e;
}
/* toca amostras prontas, ajustadas para o pico pedido */
function tocaAmostras(ac,d,pico,em=0){
  let m=0; for(const v of d) m=Math.max(m,Math.abs(v)); if(!m||!(pico>0)) return;
  const k=pico/m, b=ac.createBuffer(1,d.length,SR), o=b.getChannelData(0), f=Math.min(d.length>>1,SR*.004);
  for(let i=0;i<d.length;i++) o[i]=d[i]*k*Math.min(1,i/f,(d.length-1-i)/f);
  const src=ac.createBufferSource(); src.buffer=b; src.connect(sala(ac)); src.start(ac.currentTime+em+.01);
}
/* ---------- gravações ----------
   SONS[nome] = lista de variações em MP3 (base64); são abertas uma vez, no primeiro som do jogo. */
const gravados=new WeakMap();
function gravacoes(ac){
  let G=gravados.get(ac); if(G) return G; if(typeof SONS==='undefined') return {som:{},ultimo:{}}; // sons.js chega depois do jogo; até lá, síntese
  G={som:{},ultimo:{}}; gravados.set(ac,G);
  G.pronto=Promise.all(Object.entries(SONS).flatMap(([nome,l])=>l.map(async b64=>{
    try{ const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)); const som=await ac.decodeAudioData(b.buffer); (G.som[nome]=G.som[nome]||[]).push(som); }catch(e){} })));
  return G;
}
/* toca uma variação ao acaso, sem repetir a última; devolve false se não há gravação pronta */
function tocaGravado(ac,nome,vol,em=0,tom=1){
  const G=gravacoes(ac), l=G.som[nome]; if(!l||!l.length) return false;
  let i=Math.floor(Math.random()*l.length); if(l.length>1&&i===G.ultimo[nome]) i=(i+1)%l.length; G.ultimo[nome]=i;
  const src=ac.createBufferSource(), g=ac.createGain(); src.buffer=l[i]; src.playbackRate.value=tom*entre(.95,1.05); g.gain.value=vol;
  src.connect(g).connect(sala(ac)); src.start(ac.currentTime+em+.01); return true;
}
/* ressonância (filtro de dois polos) com frequência ajustável */
function resso(){ let y1=0,y2=0,A=1,B=0,C=0; const f=x=>{ const y=A*x+B*y1+C*y2; y2=y1; y1=y; return y; };
  f.poe=(hz,larg)=>{ C=-Math.exp(-2*Math.PI*larg/SR); B=2*Math.exp(-Math.PI*larg/SR)*Math.cos(2*Math.PI*Math.min(hz,SR*.45)/SR); A=1-B-C; }; return f; }
/* curva macia passando pelos pontos */
function curva(v,p){ if(v.length<2) return v[0]; const x=Math.min(.9999,Math.max(0,p))*(v.length-1), i=x|0, f=x-i, s=f*f*(3-2*f); return v[i]+(v[i+1]-v[i])*s; }
/* uma frase: notas = [fração do tom, ...] ao longo da duração; bocas = vogais ao longo da duração */
function sintetiza(V,{notas,bocas,d,sopro=V.sopro,rouco=V.rouco,gorgolejo=0}){
  const h=entre(.025,.06), rabo=.09, n=Math.floor((h+d+rabo)*SR), out=new Float32Array(n);
  const R=[resso(),resso(),resso(),resso()], larg=[90,110,170,260].map(l=>l*(1+rouco*.8));
  const F=[0,1,2].map(k=>bocas.map(b=>BOCA[b][k]*V.boca));
  let fase=0, per={t:1,a:1}, ciclo=0, fluxo=0, deriva=0, alvo=0, lp=0, peito=0, gg=1, ggAlvo=1;
  const vibHz=entre(4.5,6.5), vibF=entre(0,6);
  for(let i=0;i<n;i++){
    const t=i/SR-h, p=Math.min(1,Math.max(0,t/d));
    if(i%48===0){ for(let k=0;k<3;k++) R[k].poe(curva(F[k],p)*(1+deriva*.6),larg[k]); R[3].poe(3500*V.boca,larg[3]); }
    if(i%900===0) alvo=entre(-.035,.035)*(1+rouco);            // o tom nunca fica parado
    deriva+=(alvo-deriva)*.0025;
    const f=V.f0*curva(notas,p)*(1+deriva+.014*Math.sin(2*Math.PI*vibHz*i/SR+vibF)*Math.min(1,p*2));
    fase+=f/SR*per.t;
    if(fase>=1){ fase-=1; ciclo^=1;
      per={t:1+entre(-1,1)*(.012+rouco*.07)+(ciclo?rouco*.09:-rouco*.09), a:1+entre(-1,1)*(.07+rouco*.3)-(ciclo?rouco*.35:0)}; }
    // pulso da glote: abre devagar, fecha de repente
    const novo=fase<.42?.5-.5*Math.cos(Math.PI*fase/.42):fase<.58?Math.cos(Math.PI/2*(fase-.42)/.16):0;
    const pulso=(novo-fluxo)*SR/Math.max(40,f)*.16; fluxo=novo;
    // ataque, sustentação e sumiço
    const voz=t<0?0:t<d?Math.min(1,Math.sin(Math.PI/2*Math.min(1,t/.045)))*(p>.6?Math.cos(Math.PI/2*(p-.6)/.4):1):0;
    const ar=t<0?.55*Math.sin(Math.PI/2*(t+h)/h):t<d?.18+.82*p*p*p:Math.max(0,1-(t-d)/rabo);
    const ruido=Math.random()*2-1; lp+=(pulso*voz*per.a-lp)*(.45+.4*voz);   // mais força, mais brilho
    let x=lp+ruido*sopro*ar*(.05+.1*fluxo*voz)+ruido*.012*ar*(t<0||t>d*.85?1:0);
    if(gorgolejo){ if(i%1100===0) ggAlvo=entre(1-gorgolejo,1); gg+=(ggAlvo-gg)*.006; x*=gg; }
    let y=x; for(const r of R) y=r(y);
    peito+=(lp-peito)*.06;
    out[i]=y+peito*.22;
  }
  // saturação leve, como uma garganta no limite
  let m=0; for(const v of out) m=Math.max(m,Math.abs(v)); if(m) for(let i=0;i<n;i++) out[i]=Math.tanh(out[i]/m*1.6);
  return out;
}
function garganta(ac,V,nota){ tocaAmostras(ac,sintetiza(V,nota),nota.vol,nota.em||0); }
const sorteia = l => l[Math.floor(Math.random()*l.length)];
/* cada situação tem uma ou mais "frases" sem palavras */
const GRITOS={
  dor:[[{notas:[1.55,1.2,.8],bocas:['a','o'],d:.3}],[{notas:[1.3,.85],bocas:['u','m'],d:.26}],[{notas:[1.7,1.4],bocas:['ae'],d:.16},{notas:[1.1,.8],bocas:['o'],d:.22,em:.18}]],
  morte:[[{notas:[1.7,1.5,1,.55],bocas:['a','a','o','u'],d:1.1}]],
  porta:[[{notas:[.85,.95,1.15],bocas:['m','m','e'],d:.45},{notas:[1.35,.9],bocas:['a'],d:.2,em:.47}],[{notas:[.8,1.05],bocas:['u','o'],d:.5},{notas:[1.2,1],bocas:['ae'],d:.16,em:.55}]],
  vez:[[{notas:[1.05,1.5],bocas:['e','i'],d:.24}],                                   // "ei!"
    [{notas:[1.2,1.55,1.3],bocas:['ae','a'],d:.36}],                                 // grito
    [{notas:[1,.92],bocas:['m'],d:.13},{notas:[1.05,1.35],bocas:['m','a'],d:.22,em:.17}], // "hm-há"
    [{notas:[1.15,1.2],bocas:['u'],d:.14},{notas:[1.6,1.75,1.45],bocas:['u'],d:.34,em:.17}]], // "u-hú"
  festa:[[{notas:[1.2,1.3],bocas:['u'],d:.16},{notas:[1.6,2,1.7],bocas:['u','o'],d:.5,em:.18}],[{notas:[1.35,1.8,1.6],bocas:['e','a'],d:.5}]],
};
function ctxVoz(){ if(!volSfx) return null; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); AC.resume(); gravacoes(AC); return AC; }catch(e){ return null; } }
/* sobrevivente i (índice em CHARS) */
function voz(i,tipo,atraso=0){
  const ac=ctxVoz(), V=VOZES[i]; if(!ac||!V||!GRITOS[tipo]) return;
  if(tocaGravado(ac,'v'+i+'_'+tipo,.3*V.vol*volSfx/70,atraso)) return;
  try{ const tom={...V,f0:V.f0*(.95+Math.random()*.1)};
    for(const n of sorteia(GRITOS[tipo])) garganta(ac,tom,{...n,vol:.3*V.vol*volSfx/70,em:(n.em||0)+atraso}); }catch(e){}
}
/* de onde vem a gravação de cada zumbi: [conjunto, velocidade]; sem o próprio, usa o do lerdo mais grave ou mais agudo */
const ZGRAVA={ w:[['w',1]], r:[['r',1],['w',1.2]], b:[['b',1],['w',.78]], a:[['a',1],['w',.6]] };
/* zumbis: 'grunhido' baixo de vez em quando, 'dor' quando apanha, 'morte' */
function vozZumbi(t,tipo,atraso=0){
  const ac=ctxVoz(), Z=ZVOZ[t]; if(!ac||!Z) return;
  const V={...Z,f0:Z.f0*(.88+Math.random()*.24)}, base={grunhido:.07,ataque:.2,dor:.24,morte:.24}[tipo];
  if(ZGRAVA[t].some(([de,tom])=>tocaGravado(ac,de+'_'+tipo,base*1.6*volSfx/70,atraso,tom))) return;
  const d=Z.d*(tipo==='dor'||tipo==='ataque'?.45:tipo==='morte'?.85:1);
  const notas=tipo==='ataque'?[1,1.7,1.3]:tipo==='dor'?[1.6,1.1]:tipo==='morte'?[1.35,1,.55]:sorteia([[1,1.12,.9],[.9,1,1.15],[1.1,.85]]);
  const bocas=tipo==='ataque'?['o','a','ae']:tipo==='dor'?['a','o']:tipo==='morte'?['a','o','u']:sorteia([['u','o','u'],['o','a','m'],['m','o']]);
  try{ garganta(ac,V,{notas,bocas,d,vol:base*volSfx/70,em:atraso,gorgolejo:.75}); }catch(e){}
}
/* ataque: rosnado de quem está na casa (no máximo três juntos) */
let rosnados=[];
function rosnado(c,atraso=0){
  const agora=Date.now(); rosnados=rosnados.filter(t=>agora-t<900); if(rosnados.length>=3) return; rosnados.push(agora);
  vozZumbi(S.g.zombies.find(z=>z.c===c)?.t||'w','ataque',atraso+(rosnados.length-1)*.18);
}
/* ---------- efeitos: ruído, batidas e ressonâncias de madeira e metal ---------- */
function faixa(dur){ return new Float32Array(Math.floor(dur*SR)); }
/* ruído filtrado que some aos poucos (de grave para abafado conforme "grave" cai) */
function sopra(d,em,dur,vol,claro,fim=claro,sobe=.002){ let y=0,y2=0; const a=Math.floor(em*SR), n=Math.floor(dur*SR);
  for(let i=0;i<n&&a+i<d.length;i++){ const p=i/n, hz=claro*Math.pow(fim/claro,p), k=1-Math.exp(-2*Math.PI*hz/SR); y+=k*((Math.random()*2-1)-y); y2+=k*(y-y2);
    d[a+i]+=y2*vol*Math.min(1,i/(sobe*SR))*Math.pow(1-p,2.5)*Math.min(4,Math.sqrt(8000/hz)); } }
/* pancada: nota que amortece sozinha (madeira, tambor, lâmina de xilofone) */
function bate(d,em,hz,dur,vol,cai=0){ const a=Math.floor(em*SR), n=Math.floor(dur*SR); let f=0;
  for(let i=0;i<n&&a+i<d.length;i++){ const t=i/SR; f+=2*Math.PI*hz*(1+cai*Math.exp(-t*40))/SR; d[a+i]+=Math.sin(f)*vol*Math.min(1,t/.002)*Math.exp(-t*6/dur); } }
const madeira=(d,em,hz,vol)=>{ bate(d,em,hz*entre(.9,1.1),.07,vol); bate(d,em,hz*2.7,.035,vol*.45); sopra(d,em,.012,vol*.6,5000); };
const lamina=(d,em,hz,vol,dur=.45)=>{ bate(d,em,hz,dur,vol); bate(d,em,hz*3.93,dur*.25,vol*.18); sopra(d,em,.008,vol*.25,3000); };
const EFEITOS={
  shot(){ const d=faixa(.7); sopra(d,0,.05,1.6,9000,3000,.0005); sopra(d,.004,.55,.9,2600,180); bate(d,0,62,.22,.9,2.2); return [d,.5]; },
  hit(){ const d=faixa(.28); sopra(d,0,.09,.35,500,2600,.04); bate(d,.08,95,.14,.9,1.2); sopra(d,.08,.09,.9,1700,400); return [d,.33]; },
  hurt(){ const d=faixa(.22); bate(d,0,78,.18,1,1); sopra(d,0,.1,.8,1100,250); return [d,.28]; },
  boom(){ const d=faixa(1.5); sopra(d,0,.08,1.5,7000,2000,.0005); sopra(d,.01,1.4,1.3,900,70); bate(d,0,44,.8,1,1.5); for(let i=0;i<14;i++) sopra(d,entre(.15,1),.03,entre(.05,.25),entre(1500,4000)); return [d,.62]; },
  phase(){ const d=faixa(1.4); bate(d,0,55,1,.9,.5); bate(d,.34,49,1,.7,.5); sopra(d,0,1.4,.25,220,520,.7); return [d,.3]; },
  step(){ const d=faixa(.12); madeira(d,0,520,.8); return [d,.13]; },
  loot(){ const d=faixa(.6); lamina(d,0,523,.6); lamina(d,.08,784,.6); return [d,.2]; },
  found(){ const d=faixa(1.1); for(let i=0;i<9;i++) sopra(d,i*.019+entre(0,.006),.014,.3+i*.03,2500+i*350);
    lamina(d,.2,587,.55); lamina(d,.31,740,.55); lamina(d,.43,988,.65,.65); return [d,.26]; },
  level(){ const d=faixa(1.2); [440,554,659,880].forEach((f,i)=>lamina(d,i*.11,f,.55,i===3?.8:.45)); return [d,.28]; },
  /* dobradiça range aos trancos (atrito) e a folha encosta na parede */
  porta(){ const d=faixa(.95); madeira(d,0,900,.35); const R=[resso(),resso(),resso()]; R[0].poe(430,60); R[1].poe(1150,120); R[2].poe(2300,260);
    let prox=0, ganho=0;
    for(let i=0;i<SR*.7;i++){ const p=i/(SR*.7); let x=0;
      if(i>=prox){ x=entre(.5,1); prox=i+SR/(55+150*Math.sin(Math.PI*p))*entre(.8,1.25); ganho=.05; }
      ganho*=.985; x+=(Math.random()*2-1)*ganho; const env=Math.sin(Math.PI*p);
      d[Math.floor(.04*SR)+i]+=(R[0](x)*1.4+R[1](x)+R[2](x)*.5)*env; }
    bate(d,.76,85,.16,.5,.8); sopra(d,.76,.07,.35,900,300); return [d,.11]; },
};
/* cada arma com seu som: [gravação, efeito sintetizado e volume de reserva] */
const SOM_ARMA={ pistola:'tiro', smg:'fuzil', fuzil:'fuzil', precisao:'rifle', escopeta:'escopeta', serrada:'escopeta', besta:'besta',
  faca:'lamina', facao:'lamina', katana:'lamina', machado:'lamina', facas:'lamina', motosserra:'motosserra' };
const RESERVA={ tiro:'shot', fuzil:'shot', rifle:'shot', escopeta:'shot', besta:'hit', lamina:'hit', motosserra:'hit' };
/* volume de cada gravação, igualado ao do som sintetizado que ela substitui */
const PICO={ tiro:.55, fuzil:.65, rifle:.5, escopeta:.62, besta:.3, boom:.62, lamina:.22, motosserra:.13, hit:.33, hurt:.24, porta:.12, step:.2, found:.34, phase:.24 };
const sfxArma=(w,corpo)=>sfx(SOM_ARMA[w]||(corpo?'hit':'shot'));
const VIBRA={ step:'leve', hit:'media', hurt:'forte', boom:'forte', level:'sucesso' }; // no iPhone, mesmo sem som
function sfx(k){ if(VIBRA[k]) noIOS({vibra:VIBRA[k]}); const ac=ctxVoz(), r=RESERVA[k]||k, f=EFEITOS[r]; if(!ac||!f) return;
  if(tocaGravado(ac,k,(PICO[k]||.25)*volSfx/70)) return;
  try{ const [d,pico]=f(); tocaAmostras(ac,d,pico*volSfx/70); }catch(e){} }
const rangido = () => sfx('porta');
/* de vez em quando um dos zumbis do mapa resmunga */
(function resmungo(){ setTimeout(()=>{
  const g=S?.g; if(g&&!g.over&&g.zombies.length&&$('cv')&&!document.hidden) vozZumbi(sorteia(g.zombies).t,'grunhido');
  resmungo(); },3500+Math.random()*7500); })();
