// volume em barras, XP, cartas da fase dos zumbis
const {chromium}=require('../pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:390,height:780},deviceScaleFactor:2}),err=[];p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.addInitScript(()=>{ if(!localStorage.getItem('qm_tutVisto')) localStorage.setItem('qm_tutVisto','1'); });
await p.goto('file://'+__dirname+'/../../index.html');await p.waitForTimeout(400);await p.mouse.click(195,400);await p.waitForTimeout(400);
const set=(id,v)=>p.$eval(id,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
await set('#vm',30);await set('#vs',0);await p.waitForTimeout(500);await p.screenshot({path:'/tmp/mini/menu.png'});
console.log('volumes', await p.evaluate(()=>[volMus,volSfx,MUS&&+MUS.bus.gain.value.toFixed(2)]));
await set('#vm',0); console.log('mudo', await p.evaluate(()=>MUS.bus.gain.value)); await set('#vm',70);
await p.reload();await p.waitForTimeout(400); console.log('lembrou', await p.evaluate(()=>[volMus,volSfx])); await p.mouse.click(195,400);
await p.evaluate(()=>startGame({level:0,seed:7,team:[0,1,4,5].map(c=>({char:c}))}));await p.getByRole('button',{name:'Vamos'}).click();
await p.evaluate(()=>{ const g=S.g, c=g.surv[0].c; g.zombies.push({id:900,t:'w',c},{id:901,t:'r',c:neighbors(g,c)[0]}); for(let i=0;i<4;i++) act({t:'end',s:activeOf(g).i}); });
await p.waitForTimeout(700);await p.screenshot({path:'/tmp/mini/cartas.png'});
console.log('cartas', await p.$$eval('#cards .zc',l=>l.map(e=>e.innerText.replace(/\n/g,' '))));
await p.click('#cards button'); console.log('fechou', await p.$eval('#cards',e=>e.hidden));
await p.click('#back');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/mini/pausa.png'});
console.log('erros',err);await b.close()})();
