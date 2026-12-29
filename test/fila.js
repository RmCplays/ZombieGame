// ordem na tela: dados -> fogo amigo -> turno passa -> cartas; um de cada vez (solo e em sala)
const {chromium}=require('./pw');
const FAKE=`window.QM_TRANSPORT=async(code,host,onMsg)=>{const b=new BroadcastChannel('qm'+code);b.onmessage=e=>onMsg(e.data);return{send:d=>b.postMessage(JSON.parse(JSON.stringify(d))),close:()=>b.close()}}`;
const visto=p=>p.evaluate(()=>`turno ${S.g.turn} | dados ${$('dice').hidden?'-':'SIM'} | aviso ${$('cards').hidden?'-':$('cards').querySelector('.dtitle').innerText} | veu ${$('veu').hidden?'-':'SIM'}`);
// prepara: último sobrevivente da rodada atira na própria casa, erra um dado e acerta o aliado
const arma=()=>{ const g=S.g; for(let n=1;n<400;n++){ const t=JSON.parse(JSON.stringify(g)); const [a,b]=t.surv; a.done=true; a.ap=0; b.ap=1; b.inv[0]='pistola'; a.c=b.c; a.hp=a.max=3; t.zombies=[{id:999,t:'w',c:b.c}]; t.seed=n; t.rng=n;
    Object.assign(t,{}); if(apply(t,{t:'ranged',s:1,slot:0,c:b.c}) && t.fx.some(e=>e.k==='friendly')) return n; } return 0; };
(async()=>{ const br=await chromium.launch(), errs=[];
 const nova=async(ctx)=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.stack)); await p.goto('file://'+__dirname+'/../index.html'); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
 const ctx=await br.newContext({locale:'pt-BR',viewport:{width:390,height:760}}); await ctx.addInitScript(FAKE); await ctx.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
 // cenário igual nos aparelhos: aliado na casa e zumbi, atirando até haver erro
 const tiro=async(p,todos,dono)=>{ for(let n=0;n<40;n++){ for(const q of todos) await q.evaluate(n=>{ clearNotices(); const g=S.g,[a,b]=g.surv; g.over=null; g.fase=false; a.done=true; a.ap=0; b.done=false; b.ap=1; b.inv[0]='pistola'; b.inv[1]=null; a.c=b.c; a.hp=a.max=3; b.hp=3; g.zombies=[{id:999,t:'w',c:b.c}]; render(); },n);
     const h=await dono.evaluate(()=>{ const c=JSON.parse(JSON.stringify(S.g)); apply(c,{t:'ranged',s:1,slot:0,c:c.surv[1].c}); return c.fx.some(e=>e.k==='friendly'); });
     if(h){ await p.evaluate(()=>act({t:'ranged',s:1,slot:0,c:S.g.surv[1].c})); return true; }
     for(const q of todos) await q.evaluate(()=>{ const c=S.g; for(const k of ['seed','rs','rng']) if(typeof c[k]==='number') c[k]+=7919; }); } return false; };
 const roteiro=async(p,rot)=>{ await p.waitForTimeout(300); console.log(rot,'rolando    ',await visto(p)); await p.waitForTimeout(2400); console.log(rot,'resultado  ',await visto(p)); await p.screenshot({path:`/tmp/i18n/${rot}_1.png`});
   await p.click('#dice button'); await p.waitForTimeout(400); console.log(rot,'fechou dado',await visto(p)); await p.screenshot({path:`/tmp/i18n/${rot}_2.png`});
   await p.click('#cards button'); await p.waitForTimeout(700); console.log(rot,'fechou fogo',await visto(p)); await p.screenshot({path:`/tmp/i18n/${rot}_3.png`});
   await p.click('#cards button'); await p.waitForTimeout(300); console.log(rot,'fechou tudo',await visto(p)); };
 const s=await nova(ctx); await s.evaluate(()=>{ startGame({level:0,seed:4,pausa:true,team:[{char:0},{char:1}]}); closeModal(); });
 console.log('tiro solo',await tiro(s,[s],s)); await roteiro(s,'solo'); await s.close();
 const h=await nova(ctx), c=await nova(ctx);
 await h.click('#create'); await h.fill('#nick','Rod'); await h.click('#mk'); await h.waitForSelector('.code'); const code=await h.textContent('.code');
 await c.click('#join'); await c.fill('#nick','Ana'); await c.fill('#code',code); await c.click('#go'); await c.waitForSelector('[data-c]'); await c.click('[data-c="3"]'); await h.waitForTimeout(400); await h.click('#go'); await c.waitForSelector('#cv');
 await h.click('.modal [data-x="0"]'); await c.waitForTimeout(500);
 // rodada real: anfitrião encerra, convidado encerra por último
 await h.evaluate(()=>act({t:'end',s:0})); await c.waitForTimeout(500); await c.evaluate(()=>act({t:'end',s:1})); await c.waitForTimeout(1500);
 const est=q=>q.evaluate(()=>JSON.stringify([S.g.turn,S.g.fase,S.g.zombies,S.g.surv.map(s=>[s.c,s.ap,s.hp])]));
 console.log('sala: turno passou e iguais',await h.evaluate(()=>S.g.turn),(await est(h))===(await est(c)));
 console.log('erros',errs.slice(0,5)); await br.close(); })();
