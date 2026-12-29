// uma trilha por mapa: todas tocam e são diferentes
const { chromium } = require('../pw');
(async()=>{ const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), p=await br.newPage({viewport:{width:390,height:700}}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>{ localStorage.setItem('qm_tutVisto','true'); });
  await p.click('#splash'); await p.waitForTimeout(700);
  for(const l of [0,4,8]){ await p.evaluate(l=>{ startGame({level:l,seed:3,team:[{char:0}]}); closeModal(); },l); await p.waitForTimeout(2200); console.log('fase',l+1,await p.evaluate(()=>MUS.track)); }
  console.log(await p.evaluate(async()=>{ const out={};
    for(const t of Object.keys(TEMAS)){ const ac=new OfflineAudioContext(1,16000*45,16000), gr=musicGraph(ac,ac.destination,t); gr.schedule(45); const b=(await ac.startRendering()).getChannelData(0); let pk=0,sq=0; for(const v of b){pk=Math.max(pk,Math.abs(v)); sq+=v*v;} out[t]=pk.toFixed(2)+'/'+Math.sqrt(sq/b.length).toFixed(3); }
    return out; }));
  console.log('erros',errs); await br.close(); })();
