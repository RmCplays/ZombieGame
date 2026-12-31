// Trailer do jogo para a Steam, gravado do próprio jogo: 1920 x 1080, 30 quadros por segundo, com som. Rode: node tools/loja-steam.js /tmp/steam artes && node tools/trailer-steam.js /tmp/steam [pt|en]
// Precisa do ffmpeg. O relógio da página é falso: cada quadro sai no tempo certo, por mais lento que seja o computador. O som é tocado depois, em tempo real, na mesma ordem.
const path=require('path'), fs=require('fs'), {execFileSync}=require('child_process'), {chromium}=require('../test/pw'), {robo,achaPerto}=require('./cenas');
const OUT=process.argv[2]||'/tmp/steam', LANG=process.argv[3]||'en', FPS=30, raiz=path.join(__dirname,'..'), TMP=path.join(OUT,'.quadros-'+LANG), url='file://'+raiz+'/index.html';
const F={pt:['Tática por turnos contra a horda','Você solta o dado. Ele decide.','10 fases. Nem todas têm luz.','Sozinho ou em até 4 pessoas','E alguns não caem fácil'],
  en:['Turn-based tactics against the horde','You drop the die. It decides.','10 stages. Not all of them have lights.','Play solo or with up to 4 people','And some don\'t go down easy']}[LANG];
const CENAS=[{s:8,q:[2,[0,1,3,5],null,true],frase:F[0]},{s:7,q:[4,[0,1,7],null,true],frase:F[1],dado:true},{s:7,q:[6,[0,1,2],null,true],frase:F[2]},{s:5,sala:true,frase:F[3]},{s:8,q:[7,[0,1,5],'a',true],frase:F[4]}], FIM=5;
const erros=[];
const prepara=async(b,op)=>{ const p=await b.newPage(op); p.on('pageerror',e=>erros.push(e.message)); await p.addInitScript(l=>{ window.QM_APP='steam'; localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l)); },LANG); return p; };

async function filma(b,C,n){
  const dir=path.join(TMP,'c'+n); fs.mkdirSync(dir,{recursive:true}); const p=await prepara(b,{viewport:{width:1280,height:720},deviceScaleFactor:1.5});
  await p.clock.install({time:new Date('2026-01-01T12:00:00')}); await p.goto(url); await p.addScriptTag({content:robo}); await p.evaluate(()=>{ document.getElementById('splash')?.remove(); menu(); }); await p.clock.runFor(500);
  let depois=[]; if(C.q){ await p.clock.resume(); const m=await p.evaluate(achaPerto,C.q); if(!m) throw new Error('sem partida na cena '+n);
    depois=await p.evaluate(m=>{ const g=newGame(m.cfg), l=[]; roboLoja(g,(q,a)=>{ const r=apply(q,a); if(r) l.push(a); return r; },q=>l.length>m.acts.length+30); return l.slice(m.acts.length).filter(a=>a.t!=='phase'); },m);
    await p.evaluate(m=>{ S=null; startGame(m.cfg,m.acts,60000*9); closeIntro(); closeModal(); clearNotices(); S.sel=activeOf(S.g).i; render(); },m); }
  else await p.evaluate(()=>{ const n=['Rafa','Bia','Leo','Duda']; S={me:'0',nick:n[0],net:{host:true,code:'ZK7M4',gen:0,ep:1,seen:{},away:{},t:{send(){},close(){}}},lobby:{level:7,classic:false,host:'0',players:n.slice(0,1).map((name,i)=>({id:''+i,name,picks:[0]}))}}; lobbyScreen(); });
  await p.clock.pauseAt(await p.evaluate(()=>Date.now()+3000));
  await p.evaluate(frase=>{ window.SONS_LOG=[]; const t0=performance.now(), nota=(f,a)=>SONS_LOG.push([performance.now()-t0,f,a]); sfx=k=>nota('sfx',[k]); voz=(...a)=>nota('voz',a); vozZumbi=(...a)=>nota('vozZumbi',a);
    const d=document.createElement('div'); d.textContent=frase; d.style.cssText='position:fixed;left:50%;bottom:172px;transform:translateX(-50%);z-index:40;pointer-events:none;white-space:nowrap;padding:10px 26px;border-radius:12px;background:#0b0d0ae0;border:1px solid #cf3428;color:#f4efe2;font:800 30px system-ui,sans-serif'; if(document.querySelector('.code')) d.style.bottom='28px'; document.body.append(d);
    window.vistas=new Map(); window.quadro=ms=>{ for(const a of document.getAnimations()){ if(!vistas.has(a)){ vistas.set(a,ms); a.pause(); } const t=ms-vistas.get(a), f=a.effect.getComputedTiming().endTime; if(t>=f) a.finish(); else a.currentTime=t; } }; },C.frase);
  const cdp=await p.context().newCDPSession(p), total=C.s*FPS; let i=0, prox=700, espera=0, mira=null;
  for(let q=0;q<total;q++){ const ms=q*1000/FPS;
    if(C.sala){ const passo=[600,1300,2000,2700,3300,3900].findIndex(t=>Math.abs(t-ms)<17); if(passo>=0) await p.evaluate(k=>{ const n=['Bia','Leo','Duda'], L=S.lobby; if(k<3) L.players.push({id:''+(k+1),name:n[k],picks:[]}); else L.players[k-2].picks=[[6,1],[3],[2,5]][k-3]; lobbyScreen(); },passo); }
    else if(mira){ const t=(ms-mira.t)/900, e=t<0?0:t>1?1:t*t*(3-2*t); // pega o dado, puxa para trás e solta em direção ao alvo
      if(!mira.pego&&t>=0){ await p.mouse.move(mira.x,mira.y); await p.mouse.down(); mira.pego=true; }
      if(mira.pego) await p.mouse.move(mira.x-170*Math.sin(e*3.14)+90*e,mira.y+40*Math.sin(e*3.14)-150*e*e); if(t>=1){ await p.mouse.up(); mira=null; prox=ms+2600; } }
    else if(ms>=prox&&i<depois.length){ const r=await p.evaluate(([a,dado])=>{ if(ocupado()||modalEl||S.aim){ if(modalEl) [...modalEl.querySelectorAll('[data-x]')][0]?.click(); else if(atual&&!atual.busy) closeNotice(); return 'espera'; }
          if(dado&&temDados(a)){ aimDice(a); render(); const r=document.getElementById('adie').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; } return act(a)?'ok':'nao'; },[depois[i],C.dado]);
      if(typeof r==='object'){ mira={...r,t:ms+350}; i++; } else if(r==='espera') prox=ms+350; else { i++; prox=ms+(r==='ok'?550:0); } }
    await p.clock.runFor(1000/FPS|0||33); if(q%3===0) await p.clock.runFor(1); await p.evaluate(ms=>quadro(ms),ms);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,clip:{x:0,y:0,width:1280,height:720,scale:1.5}}); fs.writeFileSync(path.join(dir,String(q).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64')); }
  const log=await p.evaluate(()=>SONS_LOG); await p.close(); return log;
}
/* toca a música e os sons anotados e grava a saída */
async function som(b,logs){
  const p=await prepara(b,{}); await p.addInitScript(()=>{ const AC0=window.AudioContext; let um; window.AudioContext=function(){ if(!um){ um=new AC0({sampleRate:48000}); const real=um.destination, bus=um.createGain(), saida=um.createMediaStreamDestination(); bus.connect(saida); bus.connect(real); Object.defineProperty(um,'destination',{value:bus}); window.SAIDA=saida.stream; } return um; }; });
  await p.goto(url); await p.waitForFunction(()=>typeof SONS==='object'); const total=CENAS.reduce((n,c)=>n+c.s,0)+FIM;
  const d=await p.evaluate(async([logs,cenas,total])=>{ document.getElementById('splash')?.remove(); const ac=new AudioContext(); await ac.resume(); setSfxVol(80); await gravacoes?.(ac); startMusic(); S={g:{over:null,level:cenas[0],zombies:[]},cfg:{level:cenas[0]}}; await new Promise(r=>setTimeout(r,4500));
    const r=new MediaRecorder(SAIDA,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000}), partes=[]; r.ondataavailable=e=>partes.push(e.data); r.start(500);
    for(const [t,f,a] of logs) setTimeout(()=>({sfx,voz,vozZumbi})[f](...a),t); await new Promise(k=>setTimeout(k,total*1000)); await new Promise(k=>{ r.onstop=k; r.stop(); });
    const u=new Uint8Array(await new Blob(partes).arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode(...u.subarray(i,i+8192)); return btoa(s); },[logs,[0],total]);
  fs.writeFileSync(path.join(TMP,'som.webm'),Buffer.from(d,'base64')); await p.close(); }
(async()=>{
  fs.rmSync(TMP,{recursive:true,force:true}); fs.mkdirSync(TMP,{recursive:true}); const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const logs=await Promise.all(CENAS.map((c,n)=>filma(b,c,n))); let t=0; const todos=CENAS.flatMap((c,n)=>{ const l=logs[n].map(([ms,...r])=>[ms+t,...r]); t+=c.s*1000; return l; }); fs.writeFileSync(path.join(TMP,'sons.json'),JSON.stringify(todos));
  await som(b,[...todos,[t+150,'sfx',['boom']]]); await b.close();
  const dur=t/1000+FIM, ent=CENAS.flatMap((c,n)=>['-framerate',''+FPS,'-i',path.join(TMP,'c'+n,'%04d.jpg')]);
  const v=CENAS.map((c,n)=>`[${n}:v]fps=${FPS},format=yuv420p,setsar=1,fade=t=in:d=0.2,fade=t=out:st=${c.s-.2}:d=0.2[v${n}]`).join(';')+`;[${CENAS.length}:v]scale=3840:-1,zoompan=z='1+0.0004*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${FIM*FPS}:s=1920x1080:fps=${FPS},format=yuv420p,setsar=1,fade=t=in:d=0.25,fade=t=out:st=${FIM-1}:d=1[vf];${CENAS.map((c,n)=>`[v${n}]`).join('')}[vf]concat=n=${CENAS.length+1}[v];[${CENAS.length+1}:a]loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.5,afade=t=out:st=${dur-1.5}:d=1.5[a]`;
  execFileSync('ffmpeg',['-y','-v','error',...ent,'-i',path.join(OUT,'trailer/fim-1920x1080.png'),'-i',path.join(TMP,'som.webm'),'-filter_complex',v,'-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','15','-maxrate','14M','-bufsize','28M','-c:a','aac','-b:a','256k','-ar','48000','-t',''+dur,'-movflags','+faststart',path.join(OUT,`trailer/trailer-${LANG}.mp4`)],{stdio:'inherit'});
  console.log('erros',erros,'sons',todos.length); if(!process.env.GUARDA) fs.rmSync(TMP,{recursive:true,force:true});
})().catch(e=>{ console.error(e); process.exit(1); });
