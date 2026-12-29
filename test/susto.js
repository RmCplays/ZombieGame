// susto na busca sempre põe o zumbi na casa (mesmo no limite) e tela do maior caçador
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:375,height:700}}),err=[];p.on('pageerror',e=>err.push(e.stack));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(300); await p.evaluate(()=>document.getElementById('splash')?.remove());
for(const lotado of [0,35]){
  console.log('lotado',lotado,JSON.stringify(await p.evaluate(lotado=>{ clearNotices(); closeModal(); startGame({level:0,seed:9,pausa:true,rodizio:true,team:[{char:0},{char:1}]}); closeModal();
    const g=S.g,s=activeOf(g); s.c=g.cells.findIndex(c=>c.room); g.zombies=Array.from({length:lotado},(_,i)=>({id:100+i,t:'w',c:g.exit})); g.nextZ=500; g.deck.push('susto');
    const ok=act({t:'search',s:s.i}); return {ok,naCasa:g.zombies.filter(z=>z.c===s.c).length}; },lotado)));
}
await p.waitForTimeout(500); await p.screenshot({path:'/tmp/susto.png'});
await p.evaluate(()=>{ clearNotices(); closeModal(); startGame({level:0,seed:11,pausa:true,team:[{char:0},{char:1}]},undefined,5000); closeModal(); const g=S.g; g.surv[1].mortos={w:7,r:2,a:1}; g.surv[1].armas={pistola:6,faca:2}; g.surv[0].mortos={w:3}; g.got=1; g.surv.forEach(s=>s.c=g.exit); g.zombies=[]; act({t:'noise',s:activeOf(g).i}); });
await p.waitForTimeout(1300); await p.evaluate(()=>{ closeModal(); menu(); }); await p.click('#ach'); await p.screenshot({path:'/tmp/top0.png'}); await p.click('#top1'); await p.screenshot({path:'/tmp/top1.png'});
console.log((await p.evaluate(()=>modalEl.innerText)).replace(/\n+/g,' | ')); console.log('erros',err); await b.close()})();
