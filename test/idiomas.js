// passa pelas telas em cada idioma: erros, textos em português que sobraram e imagens
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),err=[];
for(const l of ['pt','en','es','fr','it','de','zh','ja']){
  const p=await b.newPage({viewport:{width:375,height:700},deviceScaleFactor:1});p.on('pageerror',e=>err.push(l+' '+e.stack));
  await p.addInitScript(l=>{localStorage.setItem('qm_tutVisto','1');localStorage.setItem('qm_lang',JSON.stringify(l));},l);
  await p.goto('file://'+__dirname+'/../index.html');await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('splash')?.remove());
  const shot=n=>p.screenshot({path:`/tmp/i18n/${l}_${n}.png`});
  const largos=async n=>{ const r=await p.evaluate(()=>[...document.querySelectorAll('button,.dstats span,#top .info b')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&!e.closest('#inv,.row3,#team')).map(e=>e.innerText.replace(/\n/g,' '))); if(r.length) console.log(l,n,'estourou',r); };
  await shot('menu'); await largos('menu');
  await p.click('#lang'); await shot('lang'); await p.click(`.langs button[lang^="${l}"]`);
  await p.evaluate(()=>startGame({level:0,seed:7,team:[0,1,4,5].map(c=>({char:c}))})); await p.click('.modal [data-x="0"]'); await p.waitForTimeout(500); await shot('game'); await largos('game');
  await p.evaluate(()=>{ S.invOpen=activeOf(S.g).i; render(); S.pick={o:S.invOpen,i:0}; render(); }); await shot('inv'); await largos('inv'); await p.evaluate(()=>{S.invOpen=null;S.pick=null;closeModal();render();});
  await p.evaluate(()=>{ const g=S.g,c=g.surv[0].c; g.zombies.push({id:900,t:'w',c},{id:901,t:'b',c:neighbors(g,c)[0]}); for(let i=0;i<4;i++) act({t:'end',s:activeOf(g).i}); }); await p.waitForTimeout(600); await shot('cards'); await p.evaluate(()=>clearNotices());
  for(let i=0,n=await p.evaluate(()=>TUTORIAL.length);i<n;i++){ await p.evaluate(i=>{ openTutorial(i===0); tutGo(i); },i); await shot('tut'+i); await largos('tut'+i); }
  await p.evaluate(()=>{ closeTutorial(); levelSelect(); }); await shot('fases');
  if(l!=='pt'){ const sobra=await p.evaluate(()=>{ const txt=[...TRADUZIVEIS.map(([o,k])=>o[k]),...TUTORIAL.flatMap(t=>[T(t.t),T(t.p)])]; return txt.filter(t=>/ção|ões|não|você|zumbi /i.test(t)&&!(LANG==='es'&&/zumbi/i.test(t))); }); if(sobra.length) console.log(l,'sobrou',sobra); }
  await p.close();
}
console.log('erros',err.slice(0,6));await b.close()})();
