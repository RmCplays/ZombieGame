/* Perfil do jogador: conquistas, recordes de tempo e zumbis abatidos.
   Sempre salva no aparelho. Quem empacotar o jogo (App Store, Google Play, Steam) liga a conta assim:

     Perfil.conectar({
       nome: 'Game Center',            // aparece na tela de Conquistas
       usuario: 'id-do-jogador',       // para não misturar contas diferentes no mesmo aparelho
       load: async () => textoOuNull,  // lê o save da nuvem (iCloud, Play Games, Steam Cloud)
       save: async texto => {},        // grava o save na nuvem
       unlock: async id => {},         // opcional: conquista da plataforma ('fase_1' ... 'fase_10')
     });

   Sem login, nada muda: fica tudo só no aparelho. */
const Perfil=(()=>{
  const TIPOS=['w','r','b','a'];
  let conta=null, fila=Promise.resolve();
  const num=v=>Number.isFinite(v)&&v>0?v:0;
  const conta0=()=>({w:0,r:0,b:0,a:0});
  const personagem=(pers,aparelho,c)=>{ const d=pers[aparelho]||(pers[aparelho]={}); return d[c]||(d[c]={...conta0(),armas:{}}); };
  /* aceita qualquer coisa (save antigo ou corrompido) e devolve um perfil válido */
  function limpar(p){
    const r={v:2,dono:typeof p?.dono==='string'?p.dono:null,aparelho:typeof p?.aparelho==='string'?p.aparelho:null,fases:{},abates:{},pers:{},itens:[],partidas:[]};
    for(const [k,cs] of Object.entries(p?.pers||{})) for(const [c,x] of Object.entries(cs||{})){ if(!CHARS[c]) continue;
      const y=personagem(r.pers,k,c); TIPOS.forEach(t=>y[t]=num(x?.[t]));
      for(const [w,n] of Object.entries(x?.armas||{})) if(Object.hasOwn(ITEMS,w)&&num(n)) y.armas[w]=n; }
    if(Array.isArray(p?.itens)) r.itens=[...new Set(p.itens.filter(k=>Object.hasOwn(ITEMS,k)))];
    for(const [k,f] of Object.entries(p?.fases||{})) if(LEVELS[k]&&num(f?.ms)) r.fases[k]={ms:f.ms,sobreviventes:num(f.sobreviventes),quando:num(f.quando)};
    // a versão 1 contava fases não vencidas: os abates dela são descartados
    if(p?.v!==1) for(const [k,a] of Object.entries(p?.abates||{})){ r.abates[k]=conta0(); TIPOS.forEach(t=>r.abates[k][t]=num(a?.[t])); }
    if(p?.v!==1&&Array.isArray(p?.partidas)) r.partidas=p.partidas.filter(x=>x&&x.id&&x.visto).slice(-8);
    return r;
  }
  /* junta dois perfis sem perder nem contar em dobro: menor tempo por fase, e cada aparelho tem o seu contador */
  function juntar(a,b){
    const r=limpar(a), o=limpar(b);
    for(const [k,f] of Object.entries(o.fases)) if(!r.fases[k]||f.ms<r.fases[k].ms) r.fases[k]=f;
    for(const [k,v] of Object.entries(o.abates)){ const m=r.abates[k]||(r.abates[k]=conta0()); TIPOS.forEach(t=>m[t]=Math.max(m[t],v[t])); }
    r.itens=[...new Set([...r.itens,...o.itens])];
    for(const [k,cs] of Object.entries(o.pers)) for(const [c,x] of Object.entries(cs)){ const y=personagem(r.pers,k,c);
      TIPOS.forEach(t=>y[t]=Math.max(y[t],x[t])); for(const [w,n] of Object.entries(x.armas)) y.armas[w]=Math.max(y.armas[w]||0,n); }
    return r;
  }
  let dados=limpar(store.get('perfil',null));
  dados.aparelho=dados.aparelho||Math.random().toString(36).slice(2,10);
  store.set('perfil',dados);
  function salvar(){
    store.set('perfil',dados);
    if(!conta) return;
    const c=conta, texto=JSON.stringify({v:2,fases:dados.fases,abates:dados.abates,pers:dados.pers,itens:dados.itens});
    fila=fila.then(()=>c.save(texto)).catch(()=>{}); // sem internet: o aparelho guarda e envia na próxima
  }
  async function conectar(c){
    let nuvem=null;
    try{ const t=await c.load(); nuvem=t?JSON.parse(t):null; }catch(e){ return false; } // não grava por cima do que não conseguiu ler
    const outro=dados.dono&&c.usuario&&dados.dono!==c.usuario; // outra conta: não herda o progresso da anterior
    const base=outro?limpar({aparelho:dados.aparelho}):dados;
    dados=nuvem?juntar(base,nuvem):base; conta=c; dados.dono=c.usuario||null; salvar();
    Object.keys(dados.fases).forEach(k=>desbloquear(+k));
    return true;
  }
  function desbloquear(fase){ try{ conta?.unlock?.('fase_'+(fase+1))?.catch?.(()=>{}); }catch(e){} }
  /* soma os abates dos meus sobreviventes; guarda o que já contou para não repetir ao recarregar a partida */
  function contar(id,surv,meu){
    let p=dados.partidas.find(x=>x.id===id);
    if(!p){ p={id,visto:{}}; dados.partidas.push(p); dados.partidas=dados.partidas.slice(-8); }
    const total=dados.abates[dados.aparelho]||(dados.abates[dados.aparelho]=conta0()); let mudou=false;
    for(const s of surv){ const v=p.visto[s.i]||(p.visto[s.i]=conta0());
      for(const t of TIPOS){ const n=s.mortos[t]||0; if(n<=v[t]) continue;
        if(meu(s)) total[t]+=n-v[t]; // o de outro jogador só é marcado como visto
        v[t]=n; mudou=true; } }
    if(!p.pers){ p.pers=true; mudou=true; // por personagem: uma vez por partida vencida
      for(const s of surv) if(meu(s)){ const y=personagem(dados.pers,dados.aparelho,s.char);
        TIPOS.forEach(t=>y[t]+=s.mortos[t]||0); for(const [w,n] of Object.entries(s.armas||{})) y.armas[w]=(y.armas[w]||0)+n; } }
    if(mudou) salvar();
  }
  /* devolve true se bateu um recorde que já existia */
  function concluir(fase,ms,sobreviventes){
    const antes=dados.fases[fase];
    if(!antes||ms<antes.ms){ dados.fases[fase]={ms,sobreviventes,quando:Date.now()}; salvar(); }
    desbloquear(fase);
    return !!antes&&ms<antes.ms;
  }
  function catalogar(lista){ const n=dados.itens.length; dados.itens=[...new Set([...dados.itens,...lista.filter(k=>Object.hasOwn(ITEMS,k))])]; if(dados.itens.length>n) salvar(); }
  /* o personagem com mais abates, somando os aparelhos; null se ninguém matou nada */
  function cacador(){ const soma={};
    for(const cs of Object.values(dados.pers)) for(const [c,x] of Object.entries(cs)){ const y=personagem({s:soma},'s',c);
      TIPOS.forEach(t=>y[t]+=x[t]); for(const [w,n] of Object.entries(x.armas)) y.armas[w]=(y.armas[w]||0)+n; }
    const l=Object.entries(soma).map(([c,y])=>{ const arma=Object.entries(y.armas).sort((a,b)=>b[1]-a[1])[0];
      return {char:+c,...y,total:TIPOS.reduce((n,t)=>n+y[t],0),arma:arma?.[0]||null,usos:arma?.[1]||0}; }).filter(x=>x.total).sort((a,b)=>b.total-a.total||a.char-b.char);
    return l[0]||null; }
  function abates(){ const r=conta0(); Object.values(dados.abates).forEach(a=>TIPOS.forEach(t=>r[t]+=a[t])); r.total=TIPOS.reduce((n,t)=>n+r[t],0); return r; }
  return { conectar, contar, concluir, catalogar, cacador, tem:k=>dados.itens.includes(k), abates, recorde:f=>dados.fases[f]||null, conta:()=>conta?.nome||null };
})();
/* a casca nativa pode definir window.QM_CONTA antes de o jogo abrir */
if(window.QM_CONTA) Perfil.conectar(window.QM_CONTA);

/* chamado a cada mudança na partida; só grava quando a fase é vencida */
function registrar(){
  const g=S?.g; if(!g||isSpec()) return;
  if(g.over==='win'&&!S.registrado){ S.registrado=true; S.dur??=played(); S.recorde=Perfil.concluir(g.level,S.dur,g.surv.length); Perfil.catalogar(Object.keys(g.itens)); Perfil.contar(S.cfg.seed+':'+S.cfg.level,g.surv,mine); } // abates e itens só valem com vitória
}

/* ---------- tela de conquistas ---------- */
function achievements(){
  const feitas=LEVELS.filter((L,i)=>Perfil.recorde(i)).length, a=Perfil.abates(), conta=Perfil.conta(), top=Perfil.cacador();
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Conquistas')}</h2></div>
  <h3>${T('Zumbis mortos')}</h3>
  <div class="abates">${['w','r','b','a'].map(t=>`<div><img alt="" src="${fig(t)}"><b>${a[t]}</b><small>${ZTYPES[t].n}</small></div>`).join('')}</div>
  <p class="total">${T('Total')}: <b>${a.total}</b><br><small class="msg">${T('Só contam os abates de fases vencidas.')}</small></p>
  <h3>${T('Maior caçador')}</h3>${top?`<button class="cacador" id="top1"><img alt="" src="${purl[top.char]}"><span><b>${CHARS[top.char].n}</b><small>${T(top.total===1?'{0} zumbi morto':'{0} zumbis mortos',top.total)}</small></span><span class="seta">›</span></button>`
    :`<p class="msg">${T('Vença uma fase para registrar o seu maior caçador.')}</p>`}
  <h3>${T('Fases concluídas: {0}/{1}',feitas,LEVELS.length)}</h3>
  <div class="conqs">${LEVELS.map((L,i)=>{ const r=Perfil.recorde(i);
    return `<div class="conq ${r?'ok':''}"><span class="med">${r?'🏆':'🔒'}</span><div><b>${i+1}. ${L.name}</b><small>${r?`⏱️ ${T('Recorde: {0}',fmtTime(r.ms))} · ${T(r.sobreviventes===1?'{0} sobrevivente':'{0} sobreviventes',r.sobreviventes)}`:T('Ainda não concluída')}</small></div></div>`; }).join('')}</div>
  <p class="msg">${conta?T('Sincronizado com {0}',esc(conta)):T('Salvo neste aparelho')}</p>`);
  on('bk',menu);
  if(top) on('top1',()=>modal(`<div class="cacador sem"><img alt="" src="${purl[top.char]}"><span><b>${CHARS[top.char].n}</b><small>${T(top.total===1?'{0} zumbi morto':'{0} zumbis mortos',top.total)}</small></span></div>
    <div class="abates">${TIPOS_Z.map(t=>`<div><img alt="" src="${fig(t)}"><b>${top[t]}</b><small>${ZTYPES[t].n}</small></div>`).join('')}</div>
    <h3>${T('Arma mais usada')}</h3>${top.arma?`<div class="conq ok">${ico(top.arma)}<div><b>${ITEMS[top.arma].n}</b><small>${T(top.usos===1?'{0} vez':'{0} vezes',top.usos)}</small></div></div>`:'<p class="msg">—</p>'}
    <button class="pri" data-x="0">${T('Fechar')}</button>`,[closeModal]));
}
const TIPOS_Z=['w','r','b','a'];

/* ---------- catálogo de itens ---------- */
const TIPO_ITEM={melee:'Corpo a corpo',ranged:'Arma de fogo ou distância',throw:'Arremessável',use:'Consumível',armor:'Armadura',passive:'Equipamento',part:'Componente'};
function catalog(){
  const todos=Object.keys(ITEMS), n=todos.filter(Perfil.tem).length;
  screen(`<div class="bar"><button id="bk">←</button><h2>${T('Catálogo')}</h2></div>
  <p>${T('Itens descobertos: {0}/{1}',n,todos.length)}<br><small class="msg">${T('Vença uma fase para registrar os itens que passaram pelo seu grupo.')}</small></p>
  <div class="conqs">${Object.entries(TIPO_ITEM).map(([tipo,nome])=>`<h3>${T(nome)}</h3>`+todos.filter(k=>ITEMS[k].k===tipo).map(k=>{
    if(!Perfil.tem(k)) return `<div class="conq"><span class="med">❓</span><div><b>???</b><small>${T('Ainda não descoberto')}</small></div></div>`;
    const info=itemStats({skills:[],inv:[k,null]},k).full;
    return `<div class="conq ok cat">${ico(k)}<div><b>${ITEMS[k].n}</b><div class="tags">${info.map(t=>`<span>${t}</span>`).join('')}</div></div></div>`; }).join('')).join('')}</div>`);
  on('bk',menu);
}
