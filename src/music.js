/* Trilhas originais, geradas em tempo real (sem arquivos de áudio de terceiros):
   musicGraph toca nas partidas; menuGraph, nos menus. */
let MUS = null, musicOn = store.get('music', true);
let volMus=store.get('volMus', musicOn?70:0); musicOn=volMus>0;
/* Cada mapa usa a mesma base (zumbido grave, vento e eco) com tom, andamento e sons próprios. */
const TEMAS={
  suburbio: {tom:55,   passo:1.9, vento:.13, coracao:1},
  posto:    {tom:49,   passo:1.8, vento:.17, coracao:1},
  mercado:  {tom:58.3, passo:1.7, vento:.04, coracao:1},
  escola:   {tom:51.9, passo:2.0, vento:.07, coracao:0},
  hospital: {tom:46.2, passo:1.2, vento:.04, coracao:0},
  delegacia:{tom:55,   passo:1.6, vento:.07, coracao:1},
  metro:    {tom:41.2, passo:2.1, vento:.09, coracao:1},
  porto:    {tom:43.7, passo:2.2, vento:.12, coracao:0},
  shopping: {tom:61.7, passo:1.5, vento:.03, coracao:0},
  lab:      {tom:38.9, passo:1.4, vento:.03, coracao:0},
};
function musicGraph(ac, out, tema){
  const nome=TEMAS[tema]?tema:'suburbio', T=TEMAS[nome];
  const master=ac.createGain(); master.gain.value=0.0001; master.connect(out);
  master.gain.exponentialRampToValueAtTime(0.55, ac.currentTime+3);
  const srcs=[];
  const buf=(seg,fn)=>{ const b=ac.createBuffer(1, ac.sampleRate*seg, ac.sampleRate), d=b.getChannelData(0); fn(d); return b; };
  const marrom=buf(4,d=>{ let v=0; for(let i=0;i<d.length;i++){ v=(v+0.04*(Math.random()*2-1))/1.02; d[i]=v*3; } });
  const branco=buf(2,d=>{ for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; });
  const lfo=(freq,depth,param)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.frequency.value=freq; g.gain.value=depth; o.connect(g).connect(param); o.start(); srcs.push(o); };
  const filtro=(tipo,f,q)=>{ const n=ac.createBiquadFilter(); n.type=tipo; n.frequency.value=f; if(q) n.Q.value=q; return n; };
  // zumbido grave e desafinado, no tom do mapa
  const lp=filtro('lowpass',360,3); lfo(0.043,170,lp.frequency);
  const drone=ac.createGain(); drone.gain.value=0.1; lp.connect(drone).connect(master); lfo(0.07,0.035,drone.gain);
  for(const [k,tipo] of [[1,'sawtooth'],[1.007,'sawtooth'],[1.5,'triangle'],[2.012,'sawtooth']]){ const o=ac.createOscillator(); o.type=tipo; o.frequency.value=T.tom*k; o.connect(lp); o.start(); srcs.push(o); }
  // ruído contínuo filtrado (vento, chuva de fundo, ondas)
  const cama=(origem,tipo,f,q,vol,vel,varF,varV)=>{ const s=ac.createBufferSource(); s.buffer=origem; s.loop=true; const fl=filtro(tipo,f,q), g=ac.createGain(); g.gain.value=vol;
    if(varF) lfo(vel,varF,fl.frequency); if(varV) lfo(vel*.6,varV,g.gain); s.connect(fl).connect(g).connect(master); s.start(); srcs.push(s); };
  cama(marrom,'bandpass',520,1.4,T.vento,0.09,260,T.vento*.6);
  // tom contínuo (lâmpadas, freezers, reator)
  const zumbe=(f,tipo,vol,vel,varV)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type=tipo; o.frequency.value=f; g.gain.value=vol; if(varV) lfo(vel,varV,g.gain); o.connect(g).connect(master); o.start(); srcs.push(o); };
  const echo=ac.createDelay(1.5), fb=ac.createGain(), el=filtro('lowpass', nome==='metro'?2400:1600);
  echo.delayTime.value=nome==='metro'?0.62:0.43; fb.gain.value=nome==='metro'?0.6:0.42; echo.connect(el).connect(fb).connect(echo); el.connect(master);
  // nota: envelope curto (bipe) ou longo (colchão), com eco opcional
  const note=(f,at,dur,tipo,vol,o={})=>{ const osc=ac.createOscillator(), g=ac.createGain(); osc.type=tipo; osc.frequency.setValueAtTime(f,at);
    if(o.ate) osc.frequency.exponentialRampToValueAtTime(o.ate,at+(o.em||dur));
    const sobe=o.sobe??Math.min(dur*0.3,1.2);
    g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(vol,at+sobe);
    if(o.fixo) g.gain.setValueAtTime(vol,at+dur-0.02); g.gain.exponentialRampToValueAtTime(0.0001,at+dur);
    let fim=osc; if(o.banda){ const q=filtro('bandpass',o.banda,o.q||5); osc.connect(q); fim=q; }
    fim.connect(g); g.connect(master); if(o.eco!==false) g.connect(echo); osc.start(at); osc.stop(at+dur+0.1); };
  // sopro de ruído curto (chiado, onda, ar, pancada)
  const sopro=(at,dur,tipo,f,vol,o={})=>{ const s=ac.createBufferSource(), fl=filtro(tipo,f,o.q||1), g=ac.createGain(); s.buffer=o.marrom?marrom:branco;
    if(o.ate) { fl.frequency.setValueAtTime(f,at); fl.frequency.exponentialRampToValueAtTime(o.ate,at+dur); }
    g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(vol,at+(o.sobe??dur*.4)); g.gain.exponentialRampToValueAtTime(0.0001,at+dur);
    s.connect(fl).connect(g); g.connect(master); if(o.eco) g.connect(echo); s.start(at, Math.random()); s.stop(at+dur+0.05); };
  const R=Math.random, um=a=>a[(R()*a.length)|0];
  const ESC=[1,1.0595,1.189,1.335,1.498,1.587,1.888].map(k=>T.tom*4*k); // menor, tensa

  if(nome==='posto'){ zumbe(120,'sawtooth',.006,7,.005); zumbe(240,'sine',.01,.31,.008); }
  if(nome==='mercado'){ zumbe(100,'sine',.05,.11,.02); zumbe(300,'triangle',.006); }
  if(nome==='porto') cama(marrom,'lowpass',420,1,.28,.13,200,.22);
  if(nome==='lab') { zumbe(T.tom*6,'sine',.025,.5,.022); zumbe(T.tom*6.06,'sine',.018,.37,.015); }
  if(nome==='delegacia') cama(branco,'bandpass',2600,3,.006,.8,700,.006);

  // sons de cada lugar: at = início do compasso, b = número do compasso
  const SONS={
    suburbio(at,b){ // grilos, sino de vento, cão latindo longe
      for(let i=0;i<5;i++) if(b%3!==2) note(4300,at+.9+i*.07,.045,'sine',.012,{sobe:.008,eco:false});
      if(b%5===2) for(let i=0;i<4;i++) note(um([1319,1568,1760,2093]),at+i*.23+R()*.1,1.6,'sine',.022,{sobe:.01});
      if(b%9===6) for(const x of [0,.34]) note(420,at+.5+x,.16,'sawtooth',.11,{ate:230,banda:700,sobe:.02}); },
    posto(at,b){ // placa rangendo, gotas de combustível, lata rolando
      if(b%6===2) note(640,at+.4,1.4,'sawtooth',.02,{ate:880,banda:1500,q:12});
      if(b%4===1) for(const x of [0,.55,1.25]) note(1200,at+x,.09,'sine',.05,{ate:500,sobe:.005});
      if(b%11===7) for(let i=0;i<6;i++) sopro(at+i*.13*(1+i*.1),.09,'bandpass',1900-i*150,.09,{q:9,sobe:.005,eco:true}); },
    mercado(at,b){ // musiquinha de loja quebrada, roda de carrinho
      const tune=[523,659,784,659,587,698,880,0], f=tune[b%8];
      if(f&&b%24<16) { note(f*(.97+R()*.03),at,1.5,'triangle',.035,{sobe:.02,banda:900,q:1}); note(f*1.26,at+.85,.8,'sine',.018,{sobe:.02}); }
      if(b%7===4) for(let i=0;i<4;i++) note(1750,at+i*.21,.12,'square',.006,{ate:2100,sobe:.02}); },
    escola(at,b){ // relógio, caixinha infantil desafinada, sinal da escola
      for(const [x,f] of [[0,2100],[1,1600]]) sopro(at+x,.03,'bandpass',f,.11,{q:8,sobe:.002});
      const tune=[784,659,784,880,784,659,523,0];
      if(b%12<4) for(let i=0;i<2;i++){ const f=tune[(b%4)*2+i]; if(f) note(f*(.985+R()*.015),at+.3+i*.95,1.4,'sine',.05,{sobe:.008}); }
      if(b%14===11) for(let i=0;i<22;i++){ note(880,at+i*.055,.05,'square',.012,{sobe:.004}); note(1245,at+i*.055,.05,'square',.008,{sobe:.004}); } },
    hospital(at,b){ // monitor cardíaco, respirador e, às vezes, a linha reta
      if(b%23===19) note(960,at,2.2,'sine',.04,{fixo:true,sobe:.01,eco:false});
      else if(b%23!==20){ note(960,at,.13,'sine',.075,{fixo:true,sobe:.008}); if(b%8===5) note(960,at+.42,.11,'sine',.05,{fixo:true,sobe:.008}); }
      if(b%4===0){ sopro(at+.2,1.5,'bandpass',700,.09,{ate:1300,q:2}); sopro(at+2.1,1.8,'bandpass',900,.07,{ate:450,q:2}); }
      if(b%17===9) for(let i=0;i<3;i++) note(1320,at+.5+i*.22,.12,'square',.012,{fixo:true,sobe:.006}); },
    delegacia(at,b){ // sirene ao longe, rádio chiando, sinal de rádio
      if(b%10===3) for(let i=0;i<4;i++) note(i%2?620:830,at+i*.7,.72,'triangle',.028,{sobe:.15,banda:900,q:2});
      if(b%6===0){ sopro(at+.2,.5,'bandpass',1800,.07,{q:4,sobe:.02}); for(let i=0;i<5;i++) note(300+R()*500,at+.25+i*.09,.07,'sawtooth',.018,{banda:1400,sobe:.01,eco:false}); sopro(at+.8,.08,'highpass',3000,.05,{sobe:.005}); }
      if(b%8===5) for(const x of [0,.18,.36,.72]) note(1050,at+x,x>.5?.25:.08,'sine',.025,{fixo:true,sobe:.006}); },
    metro(at,b){ // goteiras, trem passando, trilho guinchando
      if(R()<.75) note(1500+R()*900,at+R()*1.6,.11,'sine',.05,{ate:600,sobe:.004});
      if(b%12===7){ sopro(at,5.5,'lowpass',180,.6,{ate:520,marrom:true,sobe:3}); for(let i=0;i<14;i++) sopro(at+1.4+i*.22+(i%2)*.06,.08,'bandpass',260,.16*Math.sin(Math.PI*(i+1)/15),{q:3,sobe:.008}); }
      if(b%12===10) note(2300,at+.4,1.8,'sawtooth',.009,{ate:1500,banda:2100,q:9}); },
    porto(at,b){ // ondas, apito de navio, gaivota, correntes
      if(b%3===0) sopro(at,3.6,'lowpass',500,.22,{ate:1100,sobe:1.7});
      if(b%11===4){ for(const f of [87,88,130.5]) note(f,at,3.4,'sawtooth',.07,{sobe:.5,banda:240,q:1}); }
      if(b%7===2) for(const x of [0,.38,.72]) note(1500,at+x,.3,'triangle',.028,{ate:950,sobe:.05,banda:1700,q:3});
      if(b%5===3) for(let i=0;i<5;i++) note(1900+R()*900,at+1+i*.09+R()*.04,.12,'square',.006,{sobe:.004}); },
    shopping(at,b){ // valsa de galeria desafinada e aviso de alto-falante
      const acordes=[[247,311,370],[208,247,311],[185,233,277],[220,277,330]], c=acordes[(b>>1)%4];
      note(c[0]/2,at,.5,'sine',.09,{sobe:.02,eco:false}); for(const x of [.5,1]) for(const f of c) note(f*(.992+R()*.008),at+x,.42,'triangle',.022,{sobe:.02});
      if(b%2===0) note(um(c)*2,at+.25,1.4,'sine',.035,{sobe:.05});
      if(b%16===9){ note(784,at,.9,'sine',.07,{sobe:.01}); note(622,at+.5,1.4,'sine',.07,{sobe:.01}); sopro(at+1.6,.9,'bandpass',1100,.03,{q:2}); } },
    lab(at,b){ // contador geiger, sonar, alarme e sequência eletrônica
      for(let i=0;i<(b%9>6?16:4);i++) sopro(at+R()*1.35,.018,'highpass',2500,.1,{sobe:.002});
      if(b%4===1) note(1180,at,1.8,'sine',.045,{sobe:.006,ate:1150});
      if(b%8<4) for(let i=0;i<4;i++) note(um(ESC)*2,at+i*.35,.16,'square',.008,{sobe:.006});
      if(b%20===15) for(let i=0;i<3;i++) note(520,at+i*.45,.4,'sawtooth',.03,{ate:780,sobe:.05}); },
  };
  let next=ac.currentTime+1, beat=0;
  return { master, srcs, tema:nome, schedule(until){
    while(next<until){
      // batida de coração (onde combina)
      if(T.coracao){ note(72,next,0.22,'sine',0.17,{ate:44,sobe:.06}); note(64,next+0.3,0.2,'sine',0.11,{ate:40,sobe:.06}); }
      else if(beat%3===0) note(T.tom,next,1.4,'sine',0.14,{sobe:.3,eco:false});
      if(beat%6===1){ const f=um(ESC); note(f,next+0.6,3.4,'triangle',0.045); note(f*1.005,next+0.6,3.4,'sine',0.035); }
      if(beat%13===8){ const f=85+R()*30; note(f,next+0.9,1.9,'sawtooth',0.28,{ate:f*0.62,banda:480+R()*260}); } // gemido ao longe
      SONS[nome](next,beat);
      beat++; next+=T.passo;
    }
  } };
}
/* menu: chuva, acordes lentos e uma caixinha de música quebrada */
function menuGraph(ac, out){
  const master=ac.createGain(); master.gain.value=0.0001; master.connect(out);
  master.gain.exponentialRampToValueAtTime(1.6, ac.currentTime+1.5);
  const srcs=[];
  const noise=ac.createBuffer(1, ac.sampleRate*3, ac.sampleRate), d=noise.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(Math.random()<0.002?3:0.6); // chuva com pingos
  const rain=ac.createBufferSource(); rain.buffer=noise; rain.loop=true;
  const hp=ac.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=900;
  const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=4200;
  const rg=ac.createGain(); rg.gain.value=0.05; rain.connect(hp).connect(lp).connect(rg).connect(master); rain.start(); srcs.push(rain);
  const echo=ac.createDelay(1.5), fb=ac.createGain(), el=ac.createBiquadFilter(); echo.delayTime.value=0.62; fb.gain.value=0.5; el.type='lowpass'; el.frequency.value=2000;
  echo.connect(el).connect(fb).connect(echo); el.connect(master);
  const note=(f,at,dur,type,vol,attack,wet)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(vol,at+attack); g.gain.exponentialRampToValueAtTime(0.0001,at+dur);
    o.connect(g); g.connect(master); if(wet) g.connect(echo); o.start(at); o.stop(at+dur+0.1); };
  const CHORDS=[[73.4,110,174.6],[58.3,116.5,146.8],[98,146.8,233.1],[55,110,138.6]]; // Ré menor, Si bemol, Sol menor, Lá
  const TUNE=[[587,0,698,880],[932,0,880,698],[784,0,932,587],[659,554,0,440]];       // 0 = pausa
  let next=ac.currentTime+0.3, bar=0;
  return { master, srcs, schedule(until){
    while(next<until){
      const i=bar%4;
      CHORDS[i].forEach(f=>{ note(f,next,5.6,'triangle',0.07,1.8); note(f*1.006,next,5.6,'sine',0.05,2.2); });
      TUNE[i].forEach((f,k)=>{ if(!f || (bar%8>=4 && k===2)) return; const at=next+k*1.2+Math.random()*0.05, det=1+(Math.random()-0.5)*0.008;
        note(f*det,at,2.2,'sine',0.085,0.01,true); note(f*det*3.01,at,0.5,'sine',0.014,0.005,true); });
      if(bar%6===5) note(46,next+2.4,3.5,'sine',0.22,0.4); // trovão distante
      bar++; next+=4.8;
    }
  } };
}
let musTimer=0;
const wantedTrack = () => document.getElementById('cv') && S?.g ? LEVELS[S.g.level].theme : 'menu';
/* troca suave entre a trilha do menu e a da partida, no mesmo contexto de áudio */
function tickMusic(){
  if(!MUS || MUS.ac.state!=='running') return;
  const {ac}=MUS, track=wantedTrack();
  if(track!==MUS.track){ const old=MUS.gr; if(old){ const t=ac.currentTime; old.master.gain.cancelScheduledValues(t);
      old.master.gain.setValueAtTime(old.master.gain.value||0.0001,t); old.master.gain.exponentialRampToValueAtTime(0.0001,t+1.5);
      setTimeout(()=>{ old.srcs.forEach(s=>{ try{s.stop()}catch(e){} }); old.master.disconnect(); },1700); }
    MUS.track=track; MUS.gr=track==='menu'?menuGraph(ac,MUS.bus):musicGraph(ac,MUS.bus,track); }
  MUS.gr.schedule(ac.currentTime+4);
}
function startMusic(){
  if(!musicOn || MUS) { MUS?.ac.resume(); return; }
  try{ const ac=new (window.AudioContext||window.webkitAudioContext)(); const bus=ac.createGain(); bus.gain.value=volMus/70; bus.connect(ac.destination); MUS={ac,bus,gr:null,track:null};
    ac.resume().then(tickMusic); musTimer=setInterval(tickMusic,400); }catch(e){ MUS=null; }
}
function stopMusic(){ clearInterval(musTimer); try{ MUS?.ac.close(); }catch(e){} MUS=null; }
function setMusVol(v){ volMus=v; musicOn=v>0; store.set('volMus',v); store.set('music',musicOn);
  if(MUS) MUS.bus.gain.value=v/70; else if(musicOn) startMusic(); }
// navegadores só tocam áudio depois de um toque; no celular vale o fim do toque, não o começo
['pointerdown','pointerup','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,startMusic,true));
/* tela de entrada: o primeiro toque já liga a música do menu */
function splash(){
  if(!musicOn) return firstTutorial();
  const d=document.createElement('div'); d.id='splash';
  d.innerHTML='<h1 class="title">Quarteirão<span>Morto</span></h1><p>🔊 '+T('Toque para entrar')+'</p>';
  d.onclick=()=>{ d.remove(); firstTutorial(); }; document.body.appendChild(d);
}
document.addEventListener('visibilitychange',()=>{ if(MUS) document.hidden?MUS.ac.suspend():MUS.ac.resume(); });
