// capturas: menu, escolha de personagem, horda no tabuleiro, inventário, tutorial e mapas com carros
const {chromium}=require('../pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:2}),err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
await p.goto('file://'+__dirname+'/../../index.html');await p.waitForTimeout(400);await p.mouse.click(195,400);await p.waitForTimeout(400);
await p.evaluate(()=>teamSelect(0));await p.screenshot({path:'/tmp/mini/sel.png'});
const jogo=async(level,team)=>{await p.evaluate(([l,t])=>{ S=null; startGame({level:l,seed:7,team:t.map(c=>({char:c}))}); },[level,team]);await p.waitForTimeout(900); await p.getByRole('button',{name:'Vamos'}).click(); await p.waitForTimeout(400);};
await jogo(0,[0,1,4,5]);
await p.evaluate(()=>{ const g=S.g, c=g.surv[0].c; let id=900; const add=(t,c,n)=>{ for(let i=0;i<n;i++) g.zombies.push({id:id++,t,c,hp:t==='a'?3:t==='b'?2:1,dmg:0}); };
  const viz=neighbors(g,c); add('w',viz[0],14); add('r',viz[0],4); add('b',viz[0],2); add('a',viz[0],1); add('w',c,3); add('r',viz[1]??viz[0],1); render(); });
await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/mini/horda.png'});
await p.evaluate(()=>{ S.g.surv[0].inv.splice(2,6,'pistola','colete','katana','medkit','molotov','fuzil'); S.invOpen=S.sel; invScreen(); });await p.waitForTimeout(500);await p.screenshot({path:'/tmp/mini/inv.png'});
await p.evaluate(()=>{ closeModal(); S.invOpen=null; openTutorial(); });await p.waitForTimeout(500);await p.screenshot({path:'/tmp/mini/tut.png'});
await p.evaluate(()=>closeTutorial());
for(const l of [0,1,4,5,9]){ await jogo(l,[0,1]); await p.evaluate(()=>{ S.cam.all=true; }); await p.waitForTimeout(700); await p.screenshot({path:'/tmp/mini/m'+l+'.png'}); }
console.log('erros',err);await b.close()})();
