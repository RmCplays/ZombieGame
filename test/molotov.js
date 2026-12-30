// material de Molotov: aparece no chão sem o antigo foguinho, dá para pegar, vira Molotov e está explicado no tutorial
const {chromium}=require('./pw'), fs=require('fs');
(async()=>{
  fs.mkdirSync('/tmp/molotov',{recursive:true});
  const b=await chromium.launch(), p=await b.newPage({viewport:{width:390,height:760},deviceScaleFactor:2}), erros=[]; p.on('pageerror',e=>erros.push(e.message));
  const ok=(n,v)=>console.log(v?'ok':'FALHOU',n), foto=n=>p.screenshot({path:`/tmp/molotov/${n}.png`});
  await p.addInitScript(()=>{ localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang','"pt"');
    const f=CanvasRenderingContext2D.prototype.fillText; window.escritos=new Set(); CanvasRenderingContext2D.prototype.fillText=function(t,...r){ escritos.add(String(t)); return f.call(this,t,...r); }; });
  await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(200);
  const fase=await p.evaluate(()=>{ document.getElementById('splash')?.remove(); const n=LEVELS.findIndex(l=>l.supply?.length); startGame({level:n,seed:7,regra:4,team:[0,1,4].map(c=>({char:c}))}); closeModal(); clearNotices(); return n; });
  ok('há fase com material',fase>=0);
  await p.waitForTimeout(500); ok('sem foguinho na borda',!(await p.evaluate(()=>escritos.has('🔥')))); await foto('borda');
  const cena=async(nome,zs,junto)=>{ await p.evaluate(([zs,junto])=>{ const g=S.g, s=activeOf(g), o=g.objs.find(o=>o.supply&&!o.taken); g.zombies.length=0; zs.forEach((t,i)=>g.zombies.push({id:900+i,t,c:o.c}));
      s.c=junto?o.c:neighbors(g,o.c)[0]; S.sel=s.i; S.cam.key=null; S.vis.clear(); render(); },[zs,junto]); await p.waitForTimeout(700); await foto(nome); };
  await cena('vazia',[],false); await cena('lerdo',['w'],false); await cena('colosso',['a'],false); await cena('bando',['w','w','r','b','w'],false); await cena('misto',['w','b'],true);
  ok('com zumbi não pega',await p.evaluate(()=>document.getElementById('aTake').disabled));
  await cena('dentro',[],true); ok('sem foguinho no chão',!(await p.evaluate(()=>escritos.has('🔥'))));
  await p.click('#aTake'); await p.waitForTimeout(300);
  ok('pegou as duas',await p.evaluate(()=>{ const s=S.g.surv[S.sel], t=[...s.inv,...s.pend]; return t.includes('gasolina')&&t.includes('garrafa'); })); await foto('pegou');
  ok('queima até o colosso',await p.evaluate(()=>{ const g=S.g, s=g.surv[S.sel], i=s.inv.indexOf('gasolina'), c=targetsFor(g,s,i).find(c=>c!==s.c); s.ap=3; g.zombies.push({id:990,t:'a',c}); act({t:'throw',s:s.i,slot:i,c}); return !g.zombies.some(z=>z.id===990)&&!s.inv.includes('gasolina')&&!s.inv.includes('garrafa'); }));
  await p.evaluate(()=>{ clearNotices(); openTutorial(); tutGo(TUTORIAL.findIndex(t=>t.t==='Material de Molotov')); }); ok('página no tutorial',(await p.textContent('#tTit'))==='Material de Molotov'); await foto('tutorial');
  ok('página traduzida',await p.evaluate(()=>{ const r=DICT_ROWS.find(r=>r[0]==='Material de Molotov'), q=TUTORIAL.find(t=>t.t===r[0]).p; return r.length===8&&DICT_ROWS.some(r=>r[0]===q&&r.length===8); }));
  console.log('erros',erros); await b.close();
})();
