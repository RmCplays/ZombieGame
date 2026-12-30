// partida no celular: o tabuleiro fica com a maior parte da tela e a parte de baixo cabe inteira, com 1, 3 e 6 sobreviventes, nos 8 idiomas
const {chromium}=require('./pw'), fs=require('fs');
const MIN={'393x740':.66,'375x553':.55,'320x480':.45,'430x800':.68,'740x340':.9,'932x430':.9};
(async()=>{
  fs.mkdirSync('/tmp/tabuleiro',{recursive:true});
  const b=await chromium.launch(), erros=[]; let ruins=0, vistos=0, alt0=0;
  for(const lang of ['pt','en','es','fr','it','de','zh','ja']) for(const n of [1,3,6]){
    const p=await b.newPage({deviceScaleFactor:2}); p.on('pageerror',e=>erros.push(e.message));
    await p.addInitScript(l=>{ localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l)); },lang);
    await p.setViewportSize({width:393,height:740}); await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(150);
    await p.evaluate(n=>{ document.getElementById('splash')?.remove(); startGame({level:0,seed:7,regra:4,team:[0,1,2,3,4,5].slice(0,n).map(c=>({char:c}))}); closeModal(); clearNotices(); },n);
    for(const [tam,min] of Object.entries(MIN)) for(const cena of ['início','mochila cheia','arma escolhida','item de usar']){
      const [w,h]=tam.split('x').map(Number); await p.setViewportSize({width:w,height:h});
      const r=await p.evaluate(([cena,min])=>{
        const s=activeOf(S.g), out=[], k=['machado','pistola','colete','medkit','molotov','lanterna','energetico','escopeta','bandagem'].map(i=>i in ITEMS?i:'pistola');
        S.sel=s.i; S.slot=null; if(cena!=='início') for(let i=0;i<HANDS+1+BAG;i++) s.inv[i]=i===ARMOR?'colete':k[i]==='colete'?'pistola':k[i];
        if(cena==='arma escolhida') S.slot=1; if(cena==='item de usar') S.slot=s.inv.findIndex(i=>ITEMS[i]?.k==='use');
        S.g.surv.forEach(o=>{ o.hp=o.max=cena==='início'?3:4; }); render();
        const cx=q=>document.querySelector(q).getBoundingClientRect(), t=cx('#board');
        if(t.height/innerHeight<min) out.push(`tabuleiro com ${Math.round(100*t.height/innerHeight)}% da altura`);
        const hud=document.getElementById('hud'); if(hud.scrollHeight>hud.clientHeight+1) out.push('parte de baixo não cabe');
        const bts=[...hud.querySelectorAll('button')].map(e=>({e,r:e.getBoundingClientRect()}));
        for(const {e,r} of bts){ const nome=e.id||e.className.trim()+(e.dataset.i||e.dataset.s||'');
          if(r.bottom>innerHeight+.5||r.right>innerWidth+.5||r.left<-.5) out.push(nome+' fora da tela');
          if(r.width<24||r.height<24) out.push(`${nome} pequeno demais: ${Math.round(r.width)}x${Math.round(r.height)}`);
          if(e.closest('#acts')&&e.scrollWidth>e.clientWidth+1) out.push(nome+' com texto cortado'); }
        for(const c of hud.querySelectorAll('.chip')){ const q=document.createRange(); q.selectNodeContents(c.querySelector('.hp')); const v=q.getBoundingClientRect(), r=c.getBoundingClientRect(); if(v.right>r.right-1||v.bottom>r.bottom||v.left<r.left) out.push('vida cortada'); }
        for(let i=0;i<bts.length;i++) for(let j=i+1;j<bts.length;j++){ const a=bts[i].r, c=bts[j].r; if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>.5&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>.5) out.push('botões sobrepostos'); }
        return {out,alt:Math.round(t.height)}; },[cena,min]);
      if(cena==='início') alt0=r.alt; else if(w>=375&&cena==='arma escolhida'&&Math.abs(r.alt-alt0)>2) r.out.push(`tabuleiro pula de ${alt0} para ${r.alt} ao escolher a arma`);
      vistos++; if(r.out.length){ ruins++; if(ruins<=15) console.log('FALHOU',lang,n,tam,cena,r.alt,[...new Set(r.out)].join('; ')); }
      if(lang==='pt'||(lang==='de'&&n===6)) await p.screenshot({path:`/tmp/tabuleiro/${lang}-${n}-${tam}-${cena.replace(/ /g,'-')}.png`});
    }
    await p.close();
  }
  console.log(ruins?'FALHOU':'ok',`${vistos-ruins} de ${vistos} telas com o tabuleiro grande e tudo no lugar`); console.log('erros',erros); await b.close();
})();
