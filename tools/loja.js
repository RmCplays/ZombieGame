// Imagens da página do jogo na Google Play, tiradas do próprio jogo. Rode: node tools/loja.js [pasta] (padrão /tmp/loja)
const path=require('path'), fs=require('fs'), {chromium}=require('../test/pw'), OUT=process.argv[2]||'/tmp/loja', raiz=path.join(__dirname,'..');
const robo=/function bot\(g\)\{[\s\S]*?\n\}\n/.exec(fs.readFileSync(path.join(raiz,'test/sim.js'),'utf8'))[0]
  .replace('function bot(g)','function roboLoja(g,apply,fim)').replace('while(!g.over','while(!fim(g)&&!g.over');
/* o robô joga até achar uma situação movimentada, com todos vivos */
const acha=([level,team,min,tipo])=>{ let melhor=null;
  for(let seed=1;seed<400;seed++){ const cfg={level,seed,regra:4,team:team.map(char=>({char,owner:null}))}, g=newGame(cfg), acts=[], ap=apply;
    const nota=()=>g.surv.every(s=>s.hp>0&&!s.pend.length&&!pendingSkill(s))&&activeOf(g)?.ap>0&&g.zombies.length>=min&&(!tipo||g.zombies.some(z=>z.t===tipo))&&g.zombies.filter(z=>{ const s=activeOf(g),a=g.cells[z.c],b=g.cells[s.c]; return Math.abs(a.x-b.x)<4&&Math.abs(a.y-b.y)<5; }).length>=Math.min(6,min);
    try{ roboLoja(g,(q,a)=>{ const r=ap(q,a); if(r) acts.push(a); return r; },q=>q.turn>14||nota()); }catch(e){ continue; }
    if(!g.over&&nota()&&(!melhor||g.zombies.length>melhor.n)){ melhor={cfg,acts,n:g.zombies.length}; if(melhor.n>=min+4) break; } }
  return melhor; };
(async()=>{
  const b=await chromium.launch(), erros=[], partidas={};
  const abre=async(lang,w,h,k)=>{ const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:k}); p.on('pageerror',e=>erros.push(e.message));
    await p.addInitScript(l=>{ localStorage.setItem('qm_tutVisto','1'); localStorage.setItem('qm_lang',JSON.stringify(l)); },lang);
    await p.goto('file://'+raiz+'/index.html'); await p.addScriptTag({content:robo}); await p.evaluate(()=>document.getElementById('splash')?.remove()); await p.waitForTimeout(1500); return p; };
  const joga=async(p,q,extra)=>{ const m=await (partidas[q]??=p.evaluate(acha,q)); if(!m) throw new Error('sem partida para '+q);
    await p.evaluate(([m,extra])=>{ S=null; startGame(m.cfg,m.acts,60000*9); closeIntro(); closeModal(); clearNotices(); S.sel=activeOf(S.g).i; if(extra==='mochila') S.invOpen=S.sel; if(extra==='tudo'){ S.cam.all=true; S.cam.follow=true; } render(); },[m,extra]); await p.waitForTimeout(1500); };
  const CENAS=[
    ['1-partida',p=>joga(p,[2,[0,1,3,5],10,'b'])],
    ['2-colosso',p=>joga(p,[7,[0,1,5,6],10,'a'])],
    ['3-menu',p=>p.evaluate(()=>{ closeModal(); menu(); })],
    ['4-noite',p=>joga(p,[p.escuro,[0,1,2,5],8])],
    ['5-equipe',p=>p.evaluate(()=>{ menu(); teamSelect(2); })],
    ['6-mochila',p=>joga(p,[7,[0,1,5,6],10,'a'],'mochila')],
    ['7-mapa',p=>joga(p,[7,[0,1,5,6],10,'a'],'tudo')],
    ['8-fases',p=>p.evaluate(()=>{ menu(); levelSelect(); })]];
  await Promise.all(['pt','en'].flatMap(l=>[['celular',360,640,3],['tablet',720,1280,2,/^[1247]/],['tablet-deitado',1280,720,2,/^[1247]/]].map(t=>[l,...t])).map(async([lang,tipo,w,h,k,so])=>{
    const dir=path.join(OUT,lang,tipo); fs.mkdirSync(dir,{recursive:true}); const p=await abre(lang,w,h,k); p.escuro=await p.evaluate(()=>LEVELS.findIndex(l=>l.dark));
    for(const [nome,faz] of CENAS){ if(so&&!so.test(nome)) continue; await faz(p); await p.waitForTimeout(700); await p.screenshot({path:path.join(dir,nome+'.png')}); } await p.close(); }));
  /* capa 1024 x 500, com os sobreviventes e zumbis do jogo */
  { const p=await abre('pt',1024,500,1);
    await p.evaluate(()=>{ menu(); document.body.innerHTML='<canvas id="capa" width="1024" height="500" style="display:block"></canvas>'; const x=$('capa').getContext('2d');
      const g=x.createRadialGradient(330,190,20,430,250,760); g.addColorStop(0,'#5d6f49'); g.addColorStop(.5,'#27301f'); g.addColorStop(1,'#0c0f0a'); x.fillStyle=g; x.fillRect(0,0,1024,500);
      const chao=x.createLinearGradient(0,330,0,500); chao.addColorStop(0,'#0000'); chao.addColorStop(1,'#000c'); x.fillStyle=chao; x.fillRect(0,330,1024,170);
      const poe=(m,cx,cy,k)=>{ x.fillStyle='#0008'; x.beginPath(); x.ellipse(cx,cy,k*.5,k*.15,0,0,7); x.fill(); MINI.draw(x,m,cx,cy,k); };
      [['w',0,560,235,74],['r',1,640,215,70],['w',2,722,232,76],['b',0,815,238,88],['w',3,905,225,74],['r',3,978,240,74],['w',4,600,300,92],['r',2,690,305,94],['w',1,965,318,98]].forEach(([t,v,cx,cy,k])=>poe(MINI.zombie(t,v),cx,cy,k));
      poe(MINI.zombie('a',0),835,372,150); x.filter='brightness(1.3)';
      [[6,80,452,118],[3,178,462,124],[0,292,470,138],[1,412,468,134],[5,528,458,130]].forEach(([c,cx,cy,k])=>poe(MINI.hero(c,CHARS[c].start[0],CHARS[c].start[1]),cx,cy,k)); x.filter='none';
      x.textBaseline='alphabetic'; x.shadowColor='#000c'; x.shadowBlur=16; x.shadowOffsetY=5; x.font='900 92px Impact,"Arial Narrow",system-ui,sans-serif';
      x.fillStyle='#a9c48b'; x.fillText('QUARTEIRÃO',44,132,500); x.fillStyle='#dd3d30'; x.fillText('MORTO',44,222,500); });
    await p.screenshot({path:path.join(OUT,'capa-1024x500.png')}); await p.close(); }
  fs.copyFileSync(path.join(raiz,'icons/icon-512.png'),path.join(OUT,'icone-512.png'));
  console.log('erros',erros,JSON.stringify(Object.fromEntries(await Promise.all(Object.entries(partidas).map(async([k,v])=>[k,(await v)?.n]))))); await b.close();
})();
