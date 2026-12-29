// renderiza cada som sem alto-falante e confere que sai áudio, sem estourar
const { chromium } = require('./pw');
(async()=>{
  const br=await chromium.launch(), p=await br.newPage(), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../index.html');
  const r=await p.evaluate(async()=>{ const out=[];
    const mede=async(nome,fn)=>{ const off=new OfflineAudioContext(1,44100*3,44100); off.resume=()=>Promise.resolve(); AC=off; volSfx=100; fn(); const d=(await off.startRendering()).getChannelData(0); let m=0; for(const v of d) m=Math.max(m,Math.abs(v)); out.push([nome,+m.toFixed(3)]); };
    for(let i=0;i<8;i++) for(const k of ['dor','morte','porta','vez','festa']) await mede(CHARS[i].n+' '+k,()=>voz(i,k));
    for(const t of ['w','r','b','a']) for(const k of ['grunhido','ataque','dor','morte']) await mede(t+' '+k,()=>vozZumbi(t,k));
    for(const k of ['shot','hit','hurt','boom','phase','step','loot','found','level']) await mede(k,()=>sfx(k));
    await mede('porta',()=>rangido());
    const tempo=performance.now(); for(let i=0;i<20;i++) sintetiza(ZVOZ.a,{notas:[1.3,1,.6],bocas:['a','o'],d:1.6,gorgolejo:.7}); out.tempo=(performance.now()-tempo)/20;
    return {out,ms:out.tempo}; });
  const ms=r.ms; r.splice?0:0; const R=r.out; console.log('cálculo do som mais longo',ms.toFixed(1),'ms'); const v=R.map(x=>x[1]); console.log(R.length,'sons · menor pico',Math.min(...v),'maior',Math.max(...v),'mudos',R.filter(x=>x[1]<.003).map(x=>x[0]),'estourados',R.filter(x=>x[1]>.95).map(x=>x[0]));
  console.log('porta',R.at(-1)[1],'grunhido lerdo',R.find(x=>x[0]==='w grunhido')[1],'dor da Rafa',R[0][1],'erros',errs); await br.close();
})();
