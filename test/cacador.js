// maior caçador: só vitórias, sem repetir, com abates por tipo e arma mais usada
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:375,height:700}}),err=[];p.on('pageerror',e=>err.push(e.stack));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
const abre=async()=>{ await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(300); await p.evaluate(()=>document.getElementById('splash')?.remove()); };
await abre(); await p.click('#ach'); console.log('vazio',await p.evaluate(()=>[Perfil.cacador(),!!$('top1')]));
// ataques reais contam o uso da arma
console.log('usos',await p.evaluate(()=>{ startGame({level:0,seed:4,pausa:true,team:[{char:0},{char:1}]}); closeModal(); const g=S.g,s=activeOf(g); g.zombies=[{id:1,t:'w',c:s.c}]; s.inv[0]='machado'; act({t:'melee',s:s.i,slot:0,c:s.c}); s.inv[1]='granada'; g.zombies=[{id:2,t:'w',c:neighbors(g,s.c)[0]}]; act({t:'throw',s:s.i,slot:1,c:g.zombies[0].c}); return [s.armas,Perfil.cacador()]; }));
const vence=()=>p.evaluate(()=>{ clearNotices(); closeModal(); startGame({level:0,seed:Math.random()*1e9|0,pausa:true,team:[{char:0},{char:1}]}); closeModal(); const g=S.g; g.got=1; g.surv.forEach(s=>s.c=g.exit); g.zombies=[];
  g.surv[0].mortos={w:2}; g.surv[1].mortos={w:5,r:3,b:2,a:1}; g.surv[1].armas={katana:9,pistola:4}; act({t:'noise',s:activeOf(g).i}); registrar(); return g.over; });
console.log(await vence(),await vence()); await p.waitForTimeout(800); await abre();
console.log('top',await p.evaluate(()=>JSON.stringify(Perfil.cacador())));
await p.click('#ach'); await p.screenshot({path:'/tmp/i18n/top0.png'}); await p.click('#top1'); await p.screenshot({path:'/tmp/i18n/top1.png'}); await p.click('.modal [data-x="0"]');
console.log('fechou',await p.evaluate(()=>!document.querySelector('.modal')));
for(const l of ['de','ja']){ await p.evaluate(l=>{ setLang(l); achievements(); },l); await p.click('#top1'); await p.screenshot({path:`/tmp/i18n/top_${l}.png`}); await p.click('.modal [data-x="0"]'); }
console.log('erros',err); await b.close()})();
