// alcance das armas e trilhas
const { chromium } = require('../pw');
(async()=>{ const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), p=await br.newPage({viewport:{width:390,height:740},hasTouch:true}), errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.cwd()+'/index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove());
  await p.tap('h1'); await p.waitForTimeout(900); console.log('menu:', await p.evaluate(()=>MUS.track));
  console.log(await p.evaluate(()=>{ startGame({level:3,seed:4,team:[{char:7},{char:0}]}); closeModal();
    const g=S.g, s=g.surv[0], r={}; g.zombies=[];
    const casaA=4*g.W+1, em=d=>casaA+d, z=c=>({id:900+c,t:'w',c,hp:1});
    g.zombies=[0,1,2].map(d=>z(em(d))); s.c=casaA;
    const at=id=>{ s.inv[0]=id; s.inv[1]=null; return targetsFor(g,s,0).map(c=>c-casaA).sort().join(); };
    r.besta=at('besta'); r.precisao=at('precisao'); r.fuzil=at('fuzil'); r.pistola=at('pistola'); r.faca=at('faca');
    s.inv[0]='besta'; s.inv[1]='faca'; S.sel=0; S.slot=0; r.escolhidaPropria=options(casaA).filter(o=>o.a.t==='ranged'||o.a.t==='melee').length;
    r.escolhida2=options(em(2))[0]?.label; r.aviso=whyNot(g,s,casaA); S.slot=null; r.semEscolha=options(casaA)[0]?.label;
    return r; }));
  await p.waitForTimeout(900); console.log('partida:', await p.evaluate(()=>MUS.track));
  await p.evaluate(()=>menu()); await p.waitForTimeout(2200); console.log('volta:', await p.evaluate(()=>MUS.track));
  console.log('menu som', await p.evaluate(async()=>{ const ac=new OfflineAudioContext(1,22050*30,22050); menuGraph(ac,ac.destination).schedule(30); const b=(await ac.startRendering()).getChannelData(0); let pk=0,sq=0; for(const v of b){pk=Math.max(pk,Math.abs(v)); sq+=v*v;} return {pico:+pk.toFixed(2),rms:+Math.sqrt(sq/b.length).toFixed(3)}; }));
  console.log('erros',errs); await br.close(); })();
