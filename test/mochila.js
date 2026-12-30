// tela de itens: nada pode ficar por cima de nada, em vários tamanhos de celular, nos 8 idiomas e em cada situação da mochila
const {chromium}=require('./pw'), fs=require('fs');
(async()=>{
  fs.mkdirSync('/tmp/mochila',{recursive:true});
  const b=await chromium.launch(), erros=[]; let ruins=0, vistos=0;
  for(const lang of ['pt','en','es','fr','it','de','zh','ja']){
    const p=await b.newPage({deviceScaleFactor:2}); p.on('pageerror',e=>erros.push(e.message));
    await p.addInitScript(l=>{ localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l)); },lang);
    await p.setViewportSize({width:393,height:640}); await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(150);
    await p.evaluate(()=>{ document.getElementById('splash')?.remove(); startGame({level:0,seed:7,regra:4,team:[0,1,4].map(c=>({char:c}))}); closeModal(); clearNotices(); });
    for(const [w,h] of [[393,640],[375,553],[320,480],[430,740],[740,340]]) for(const cena of ['fora da vez','na vez','item escolhido','mochila cheia']){
      await p.setViewportSize({width:w,height:h});
      const r=await p.evaluate(cena=>{
        const g=S.g, v=activeOf(g), s=cena==='fora da vez'?g.surv.find(o=>o!==v):v; g.zombies.length=0; g.surv.forEach(o=>{ o.c=v.c; o.pend.length=0; });
        s.inv[0]='pistola' in ITEMS?'pistola':Object.keys(ITEMS)[0]; if(cena==='mochila cheia'){ for(let i=0;i<8;i++) s.inv[i]=s.inv[i]||s.inv[0]; s.pend.push(s.inv[0]); }
        S.sel=s.i; S.pick=cena==='item escolhido'?{o:s.i,i:0}:null; S.invOpen=s.i; invScreen();
        const cx=modalEl.firstElementChild; cx.scrollTop=cx.scrollHeight;
        const area=el=>{ const q=document.createRange(); q.selectNodeContents(el); const a=q.getBoundingClientRect(), c=el.getBoundingClientRect(); return {t:c.top,b:Math.max(a.bottom,c.bottom)}; };
        const f=[...cx.children], out=[]; for(let i=1;i<f.length;i++){ const x=area(f[i-1]).b-area(f[i]).t; if(x>.5) out.push(`${f[i-1].className||f[i-1].tagName} invade ${f[i].className||f[i].tagName} em ${Math.round(x)}px`); }
        const fim=cx.lastElementChild.getBoundingClientRect(); if(fim.bottom>innerHeight+.5) out.push('botões fora da tela');
        return out; },cena);
      vistos++; if(r.length){ ruins++; if(ruins<=12) console.log('FALHOU',lang,w+'x'+h,cena,r.join('; ')); }
      if(w===393&&lang==='en') await p.screenshot({path:`/tmp/mochila/${cena.replace(/ /g,'-')}.png`});
    }
    await p.close();
  }
  console.log(ruins?'FALHOU':'ok',`${vistos-ruins} de ${vistos} telas sem nada sobreposto`); console.log('erros',erros); await b.close();
})();
