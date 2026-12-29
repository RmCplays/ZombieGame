// toques aleatórios em tudo que aparece na tela, em todas as fases e idiomas
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),err=[],L=['pt','en','es','fr','it','de','zh','ja'];
const p=await b.newPage({viewport:{width:375,height:700}});p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
await p.goto('file://'+__dirname+'/../index.html');await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('splash')?.remove());
let travas=0;
for(let l=0;l<10;l++){ await p.evaluate(([l,lang])=>{ setLang(lang); S=null; startGame({level:l,seed:l*31+3,pausa:true,team:[l%8,(l+3)%8,(l+5)%8].map(c=>({char:c}))}); },[l,L[l%8]]);
  let parado=0, ant='';
  for(let i=0;i<260;i++){
    await p.evaluate(()=>{ // acelera os avisos
      if(!$('cards').hidden) $('cards').querySelector('button')?.click(); else if(!$('dice').hidden) closeNotice(); });
    const r=await p.evaluate(()=>{ if(!$('cv')) return 'fim'; const pick=a=>a[Math.random()*a.length|0];
      const m=[...document.querySelectorAll('.modal button:not([disabled])')].filter(x=>!/Menu|Menü|菜单|メニュー|Menú/.test(x.textContent));
      if(m.length){ if(S.g.over) return 'fim'; pick(m).click(); return 'modal'; }
      if(Math.random()<.55){ const c=S.g.cells.map((_,i)=>i).filter(i=>options(i).length); if(c.length){ const i=pick(c), bx=$('cv').getBoundingClientRect(); tap({clientX:bx.left+view.x+(i%S.g.W+.5)*view.s,clientY:bx.top+view.y+((i/S.g.W|0)+.5)*view.s}); return 'tab'; } }
      const bt=[...document.querySelectorAll('#hud button:not([disabled])')]; if(bt.length) pick(bt).click(); return 'hud'; });
    if(r==='fim') break;
    const e=await p.evaluate(()=>S?.g?JSON.stringify([S.acts.length,!!modalEl,ocupado()]):''); parado=e===ant?parado+1:0; ant=e;
    if(parado>60){ travas++; console.log('travou fase',l+1,e,await p.evaluate(()=>[S.g.fase,$('cards').hidden,$('dice').hidden])); break; }
    if(i%25===0) await p.waitForTimeout(60);
  }
  console.log('fase',l+1,L[l%8],await p.evaluate(()=>S?.g?`turno ${S.g.turn} ações ${S.acts.length} ${S.g.over||''}`:''));
  await p.evaluate(()=>menu());
}
console.log('travas',travas,'erros',[...new Set(err)].slice(0,6));await b.close()})();
