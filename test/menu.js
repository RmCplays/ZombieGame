// menu inicial: todas as funções abrem, tudo cabe sem rolar e nenhum texto estoura, em cada idioma e tamanho de tela
const {chromium}=require('./pw');
(async()=>{
  const b=await chromium.launch(), erros=[], ok=(n,v)=>{ if(!v) console.log('FALHOU',n); else if(!n.includes('/')) console.log('ok',n); };
  const abre=async(vp,l,cheio)=>{ const p=await b.newPage({viewport:vp}); p.on('pageerror',e=>erros.push(l+' '+e.message));
    await p.addInitScript(([l,cheio])=>{ localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l));
      if(cheio){ localStorage.setItem('qm_sala',JSON.stringify({code:'ABCDE',me:'x',name:'Rod',ts:Date.now()})); localStorage.setItem('qm_save15',JSON.stringify({cfg:{level:9,seed:7,regra:4,team:[{char:0,owner:null}]},acts:[],ms:0})); } },[l,cheio]);
    await p.goto('file://'+__dirname+'/../index.html'); await p.waitForTimeout(200); await p.evaluate(()=>document.getElementById('splash')?.remove()); return p; };
  for(const [w,h] of [[320,568],[375,667],[390,760],[740,360],[1280,720]]) for(const l of ['pt','en','es','fr','it','de','zh','ja']) for(const cheio of [false,true]){
    const p=await abre({width:w,height:h},l,cheio), n=[w+'x'+h,l,cheio?'cheio':'novo'].join('/');
    const r=await p.evaluate(()=>{ const s=document.querySelector('.screen'), R=e=>e.getBoundingClientRect(), t=[...document.querySelectorAll('.home button,.home .title,.home .sub')], v=[];
      if(s.scrollHeight>s.clientHeight+1) v.push('rola '+(s.scrollHeight-s.clientHeight));
      for(const e of t) if(e.scrollWidth>e.clientWidth+1||R(e).left<0||R(e).right>innerWidth) v.push('estoura '+(e.id||e.className));
      const g=[...document.querySelectorAll('.canto button')], tx=[...document.querySelectorAll('.home .title,.mesa')];
      for(const a of g) for(const c of tx) for(const f of c.className==='title'?[c.firstChild,c.lastChild.firstChild]:[c]){ const q=document.createRange(); q.selectNode(f); if(f.nodeType===3) q.selectNodeContents(f); const A=R(a),B=q.getBoundingClientRect(); if(A.left<B.right&&A.right>B.left&&A.top<B.bottom&&A.bottom>B.top) v.push(a.id+' sobre '+c.className); }
      return v; });
    ok(n+' '+r,!r.length); await p.close(); }
  const p=await abre({width:390,height:760},'pt',true), volta=()=>p.evaluate(()=>{ closeModal(); closeTutorial(); menu(); });
  for(const [id,sel] of [['solo','[data-l="0"]'],['create','#mk'],['join','#code'],['ach','.abates'],['cat','.conqs'],['how','#tut'],['lang','.langs'],['cfg','#vm'],['test','#mail'],['cont','#cv']]){ await p.click('#'+id); ok('abre '+id,!!(await p.$(sel))); await volta(); }
  ok('oferece reconectar',!!(await p.$('#back2'))); ok('versão no rodapé',(await p.textContent('.by')).includes(await p.evaluate(()=>VERSAO)));
  console.log('erros',erros); await b.close();
})();
