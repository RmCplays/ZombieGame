// entradas numeradas, avisos de susto e fogo amigo, em fila
const {chromium}=require('../pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:390,height:780},deviceScaleFactor:2}),err=[];p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
await p.goto('file://'+__dirname+'/../../index.html');await p.waitForTimeout(400);await p.mouse.click(195,400);
const jogo=async()=>{ await p.evaluate(()=>{ S=null; startGame({level:0,seed:7,team:[1,0].map(c=>({char:c}))}); }); await p.getByRole('button',{name:'Vamos'}).click(); };
const aviso=()=>p.$eval('#cards',e=>e.hidden?null:e.innerText.replace(/\n+/g,' '));
await jogo(); await p.evaluate(()=>{S.cam.all=true}); await p.waitForTimeout(700); await p.screenshot({path:'/tmp/mini/ent.png'});
await p.evaluate(()=>{S.cam.all=false}); await p.waitForTimeout(700); await p.screenshot({path:'/tmp/mini/perto.png'});
// susto
await p.evaluate(()=>{ const g=S.g, s=activeOf(g); s.c=g.cells.findIndex((c,i)=>{ s.c=i; return canSearch(g,s); }); g.deck.push('susto'); act({t:'search',s:s.i}); });
await p.waitForTimeout(300); console.log('susto:',await aviso()); await p.screenshot({path:'/tmp/mini/susto.png'}); await p.click('#cards button');
// fogo amigo: atira até errar numa casa com um aliado
await jogo(); const ok=await p.evaluate(()=>{ for(let n=0;n<60;n++){ const g=S.g, s=activeOf(g), o=g.surv.find(x=>x!==s); o.c=s.c; o.hp=o.max; s.ap=3; g.zombies=[{id:999,t:'w',c:s.c}];
    const i=[0,1].find(i=>weapon(s,i)?.k==='ranged'); if(i===undefined) return 'sem arma'; act({t:'ranged',s:s.i,slot:i,c:s.c}); if(o.hp<o.max) return true; clearNotices(); } return false; });
await p.waitForTimeout(1500); await p.click('#dice button'); await p.waitForTimeout(300); console.log('atirou:',ok,'| aviso:',await aviso()); await p.screenshot({path:'/tmp/mini/amigo.png'}); await p.click('#cards button');
// fila: fim do turno depois do aviso
await p.evaluate(()=>{ clearNotices(); for(let i=0;i<2;i++) act({t:'end',s:activeOf(S.g).i}); }); await p.waitForTimeout(400);
console.log('cartas:',await aviso()); await p.screenshot({path:'/tmp/mini/cartas.png'});
console.log('erros',err);await b.close()})();
