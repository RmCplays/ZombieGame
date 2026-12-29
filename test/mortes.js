// dois aliados mortos por fogo amigo/explosão: o jogo tem de continuar ou mostrar a derrota
const {chromium}=require('./pw');
(async()=>{const b=await chromium.launch(),p=await b.newPage({locale:'pt-BR',viewport:{width:375,height:700}}),err=[];p.on('pageerror',e=>err.push(e.message+' '+e.stack.split('\n')[1]));
await p.addInitScript(()=>localStorage.setItem('qm_tutVisto','1'));
await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(300); await p.evaluate(()=>document.getElementById('splash')?.remove());
let seed=1;
for(const n of [3,4,6]) for(const classic of [false,true]) for(const atirador of [0,n-1]) for(const ap of [3,1]) for(const arma of ['smg','facas','granada','molotov']){
  const vit=[0,1,2,3,4,5].slice(0,n).filter(i=>i!==atirador).slice(0,2);
  let ok=false;
  for(let t=0;t<60&&!ok;t++){ ok=await p.evaluate(([n,classic,atirador,ap,arma,vit,seed])=>{
      clearNotices(); closeModal(); startGame({level:0,classic,pausa:true,seed,team:[0,1,2,3,4,5].slice(0,n).map(c=>({char:c}))}); closeModal();
      const g=S.g; for(let i=0;i<atirador;i++) g.surv[i].done=true;
      const s=g.surv[atirador]; s.ap=ap; s.skills=s.skills.filter(k=>k!=='mira');
      const c=(arma==='granada'||arma==='molotov')?s.c:neighbors(g,s.c)[0];
      vit.forEach(i=>{ g.surv[i].c=c; g.surv[i].hp=1; }); g.zombies=[{id:1,t:'b',c}];
      s.inv=s.inv.map(()=>null); if(arma==='molotov'){ s.inv[2]='gasolina'; s.inv[3]='garrafa'; } else s.inv[arma==='smg'?0:2]=arma;
      S.sel=s.i;
      const a=arma==='smg'?{t:'ranged',s:s.i,slot:0,c}:{t:'throw',s:s.i,slot:2,c};
      if(!act(a)) return false; return vit.every(i=>g.surv[i].hp<=0); },[n,classic,atirador,ap,arma,vit,seed++]);
    if(arma==='smg'&&t>8&&!ok) break; }
  if(!ok) continue;
  let fechados=0;
  for(let k=0;k<40;k++){ const btn=await p.$('#dice:not([hidden]) button, #cards:not([hidden]) button');
    if(btn&&await btn.isVisible()){ await btn.click({timeout:2000}).catch(e=>err.push('clique '+e.message.split('\n')[0])); fechados++; k=0; }
    await p.waitForTimeout(150); if(!btn&&k>8) break; }
  const st=await p.evaluate(()=>{ const g=S.g,v=activeOf(g); return {over:g.over,fase:g.fase,vez:v?.i,sel:S.sel,invAberto:S.invOpen,modal:modalEl?.innerText.slice(0,40).replace(/\n/g,' '),veu:!$('veu').hidden,ocupado:ocupado(),botoes:[...document.querySelectorAll('#acts button:not([disabled])')].map(b=>b.id).join()}; });
  const ruim=st.veu||st.ocupado||(st.over&&!st.modal)||(!st.over&&!st.modal&&!st.botoes.includes('aEnd'));
  if(ruim) console.log('TRAVOU',JSON.stringify({n,classic,atirador,ap,arma,fechados,...st}));
  else if(process.env.V) console.log(n,classic,atirador,ap,arma,st.over,st.modal||st.botoes);
}
console.log('erros',[...new Set(err)].slice(0,8));await b.close()})();
