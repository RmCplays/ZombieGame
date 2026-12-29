// conquistas: recordes, abates só na vitória e sem repetir, conta na nuvem e tela
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:375,height:700}}),err=[];p.on('pageerror',e=>err.push(e.stack));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
const abre=async()=>{ await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(300); await p.evaluate(()=>document.getElementById('splash')?.remove()); };
await abre(); await p.click('#ach'); await p.screenshot({path:'/tmp/i18n/conq0.png'}); console.log('vazio',await p.evaluate(()=>JSON.stringify(Perfil.abates())));
// mata dois zumbis com uma granada
await p.evaluate(()=>{ startGame({level:0,seed:4,pausa:true,team:[{char:0},{char:1}]}); closeModal(); const g=S.g,s=activeOf(g); g.zombies=[{id:1,t:'w',c:neighbors(g,s.c)[0]},{id:2,t:'b',c:neighbors(g,s.c)[0]}]; s.inv[2]='granada'; act({t:'throw',s:s.i,slot:2,c:g.zombies[0].c}); });
console.log('abates',await p.evaluate(()=>JSON.stringify(Perfil.abates())));
// recarregar e continuar a partida não conta de novo (o zumbi de teste não existe na repetição; a contagem fica)
await abre(); await p.click('#cont'); await p.waitForTimeout(300); console.log('depois de continuar',await p.evaluate(()=>Perfil.abates().total));
const vence=ms=>p.evaluate(ms=>{ clearNotices(); closeModal(); startGame({level:0,seed:ms,pausa:true,team:[{char:0},{char:1}]},undefined,ms); closeModal(); const g=S.g; g.got=1; g.surv.forEach(s=>s.c=g.exit); g.zombies=[]; g.surv[0].mortos={w:3,a:1}; act({t:'noise',s:activeOf(g).i}); return [g.over,S.recorde,Math.round(Perfil.recorde(0).ms/1000)]; },ms);
console.log('1a vitória',await vence(90000)); console.log('pior',await vence(120000)); console.log('melhor',await vence(45000)); await p.waitForTimeout(1200); await p.screenshot({path:'/tmp/i18n/recorde.png'});
await abre(); console.log('lembrou',await p.evaluate(()=>[Math.round(Perfil.recorde(0).ms/1000),Perfil.abates().total]));
// conta: junta com a nuvem sem dobrar, e libera a conquista da plataforma
console.log('conta',await p.evaluate(async()=>{ let nuvem=JSON.stringify({fases:{0:{ms:200000},2:{ms:5000,sobreviventes:4}},abates:{outro:{w:10,a:1}}}); const liberadas=[];
  const c={nome:'Conta de teste',usuario:'u1',load:async()=>nuvem,save:async t=>{nuvem=t},unlock:async id=>liberadas.push(id)};
  await Perfil.conectar(c); await Perfil.conectar(c); await new Promise(r=>setTimeout(r,100));
  return {total:Perfil.abates().total,fase1:Math.round(Perfil.recorde(0).ms/1000),fase3:Perfil.recorde(2).ms,liberadas:[...new Set(liberadas)],nuvem:Object.keys(JSON.parse(nuvem).fases)}; }));
console.log('outra conta não herda',await p.evaluate(async()=>{ await Perfil.conectar({nome:'B',usuario:'u2',load:async()=>null,save:async()=>{}}); return [Perfil.abates().total,!!Perfil.recorde(0)]; }));
console.log('nuvem fora do ar',await p.evaluate(()=>Perfil.conectar({nome:'C',load:async()=>{throw 1},save:async()=>{ throw 2 }})));
await p.evaluate(()=>{ localStorage.setItem('qm_perfil','{"fases":{"99":{"ms":1}},"abates":null,"partidas":5}'); }); await abre(); console.log('save estragado',await p.evaluate(()=>Perfil.abates().total));
await p.evaluate(()=>{ Perfil.concluir(0,83000,6); Perfil.concluir(3,4000000,1); }); 
for(const l of ['pt','de','ja']){ await p.evaluate(l=>{ setLang(l); achievements(); },l); await p.screenshot({path:`/tmp/i18n/conq_${l}.png`}); }
console.log('erros',err);await b.close()})();
