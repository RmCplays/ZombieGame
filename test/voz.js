// renderiza cada som sem alto-falante e confere que sai áudio, sem estourar
const { chromium } = require('./pw');
(async()=>{
  const br=await chromium.launch(), p=await br.newPage(), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  const r=await p.evaluate(async()=>{ const out=[];
    let grava=false; const mede=async(nome,fn)=>{ const off=new OfflineAudioContext(1,44100*3,44100); off.resume=()=>Promise.resolve(); AC=off; volSfx=100; if(grava) await gravacoes(off).pronto; else gravados.set(off,{som:{},ultimo:{}}); fn(); const d=(await off.startRendering()).getChannelData(0); let m=0; for(const v of d) m=Math.max(m,Math.abs(v)); out.push([nome,+m.toFixed(3)]); };
    for(let i=0;i<8;i++) for(const k of ['dor','morte','porta','vez','festa']) await mede(CHARS[i].n+' '+k,()=>voz(i,k));
    for(const t of ['w','r','b','a']) for(const k of ['grunhido','ataque','dor','morte']) await mede(t+' '+k,()=>vozZumbi(t,k));
    for(const k of ['shot','hit','hurt','boom','phase','step','loot','found','level']) await mede(k,()=>sfx(k));
    await mede('porta',()=>rangido());
    // de novo com as gravações: todas têm de abrir e nenhuma pode sair muda ou estourar
    grava=true; const off=new OfflineAudioContext(1,44100,44100), G=gravacoes(off); await G.pronto;
    out.faltou=Object.entries(SONS).filter(([k,l])=>(G.som[k]||[]).length!==l.length).map(x=>x[0]);
    for(const k of Object.keys(SONS).filter(k=>EFEITOS[k]||RESERVA[k])) for(let i=0;i<3;i++) await mede('gravado '+k,()=>sfx(k));
    for(const t of ['w','r','b','a']) for(const k of ['grunhido','ataque','dor','morte']) await mede('gravado '+t+' '+k,()=>vozZumbi(t,k));
    for(const w of Object.keys(ITEMS).filter(w=>['melee','ranged'].includes(ITEMS[w].k)||w==='facas')) await mede('arma '+w,()=>sfxArma(w,ITEMS[w].k==='melee'));
    const tempo=performance.now(); for(let i=0;i<20;i++) sintetiza(ZVOZ.a,{notas:[1.3,1,.6],bocas:['a','o'],d:1.6,gorgolejo:.7}); out.tempo=(performance.now()-tempo)/20;
    return {out,ms:out.tempo,faltou:out.faltou}; });
  const ms=r.ms; const R=r.out; console.log('cálculo do som mais longo',ms.toFixed(1),'ms'); const v=R.map(x=>x[1]); console.log(R.length,'sons · menor pico',Math.min(...v),'maior',Math.max(...v),'mudos',R.filter(x=>x[1]<.003).map(x=>x[0]),'estourados',R.filter(x=>x[1]>.95).map(x=>x[0]));
  console.log('gravações que não abriram',r.faltou); console.log('porta',R.find(x=>x[0]==='porta')[1],'grunhido lerdo',R.find(x=>x[0]==='w grunhido')[1],'dor da Rafa',R[0][1],'erros',errs); await br.close();
})();
