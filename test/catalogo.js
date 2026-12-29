// catálogo só registra ao vencer; em sala, quem perde todos os sobreviventes é avisado
const {chromium}=require('./pw');
const FAKE=`window.QM_TRANSPORT=async(code,host,onMsg)=>{const b=new BroadcastChannel('qm'+code);b.onmessage=e=>onMsg(e.data);return{send:d=>b.postMessage(JSON.parse(JSON.stringify(d))),close:()=>b.close()}}`;
(async()=>{const br=await chromium.launch(),err=[];
const ctx=await br.newContext({locale:'pt-BR',viewport:{width:375,height:700}}); await ctx.addInitScript(FAKE); await ctx.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
const nova=async()=>{ const p=await ctx.newPage(); p.on('pageerror',e=>err.push(e.stack)); p.on('console',m=>m.type()==='error'&&err.push(m.text())); await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(200); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
const p=await nova(); const conta=()=>p.evaluate(()=>Object.keys(ITEMS).filter(Perfil.tem));
const jogo=fim=>p.evaluate(fim=>{ clearNotices(); closeModal(); startGame({level:0,seed:Math.random()*1e9|0,pausa:true,classic:true,team:[{char:0},{char:1}]}); closeModal(); const g=S.g,s=activeOf(g);
  if(fim==='win'){ g.got=1; g.surv.forEach(o=>o.c=g.exit); g.zombies=[]; act({t:'noise',s:s.i}); } else { s.inv[0]='granada'; g.surv.forEach(o=>o.hp=1); act({t:'throw',s:s.i,slot:0,c:s.c}); } return g.over; },fim);
console.log(await jogo('lose'),'catálogo',await conta()); await p.evaluate(()=>{ clearNotices(); menu(); }); await p.click('#cat'); await p.screenshot({path:'/tmp/i18n/cat0.png'});
console.log(await jogo('win'),'catálogo',await conta());
await p.evaluate(()=>{ clearNotices(); Perfil.catalogar(['katana','molotov','colete','rojao','medkit']); menu(); }); await p.click('#cat'); await p.screenshot({path:'/tmp/i18n/cat1.png'});
for(const l of ['de','ja']){ await p.evaluate(l=>{ setLang(l); catalog(); },l); await p.screenshot({path:`/tmp/i18n/cat_${l}.png`}); }
await p.evaluate(()=>setLang('pt')); await p.close();
// sala: o anfitrião elimina os dois do convidado
const h=await nova(), c=await nova();
await h.click('#create'); await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code'); const code=await h.textContent('.code');
await c.click('#join'); await c.fill('#nick','Ana'); await c.fill('#code',code); await c.click('#go'); await c.waitForSelector('[data-c]'); await c.click('[data-c="3"]'); await h.waitForTimeout(400); await c.click('[data-c="4"]'); await h.waitForTimeout(400); await h.click('#go'); await c.waitForSelector('#cv'); await h.click('.modal [data-x="0"]'); await c.waitForTimeout(400);
for(const q of [h,c]) await q.evaluate(()=>{ const g=S.g,[a,b,d]=g.surv, alvo=neighbors(g,a.c)[0]; b.c=d.c=alvo; b.hp=d.hp=1; a.inv[0]='granada'; g.zombies=[{id:1,t:'w',c:alvo}]; render(); });
await h.evaluate(()=>act({t:'throw',s:0,slot:0,c:neighbors(S.g,S.g.surv[0].c)[0]}));
for(let i=0;i<6;i++){ await c.waitForTimeout(600); for(const q of [h,c]){ const bt=await q.$('#cards:not([hidden]) button'); if(bt) await bt.click().catch(()=>{}); } }
console.log('convidado:',(await c.evaluate(()=>modalEl?.innerText||'sem aviso')).replace(/\n+/g,' | ')); console.log('anfitrião tem aviso:',await h.evaluate(()=>!!modalEl));
await c.screenshot({path:'/tmp/i18n/caiu.png'}); await c.click('.modal [data-x="0"]'); await h.evaluate(()=>act({t:'noise',s:0})); await c.waitForTimeout(700);
console.log('depois:',await c.evaluate(()=>[!!modalEl,$('card').innerText.split('\n')[0]]));
console.log('erros',err.slice(0,4)); await br.close()})();
