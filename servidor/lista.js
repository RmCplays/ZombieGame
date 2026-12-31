/* Lista de quem quer testar o jogo: o jogo manda o e-mail para /testador; o autor vê em /testadores, com senha.
   Os e-mails ficam só no banco deste servidor, nunca no repositório, que é público.
   Aqui só está o resumo (SHA-256) da senha. Ela é sorteada, com 25 letras e números (uns 124 bits), e não dá para descobrir pelo resumo.
   Para trocar: sorteie outra do mesmo tamanho e ponha o resumo dela em SENHA. */
import { DurableObject } from 'cloudflare:workers';

const SENHA = '6a6f75ae1b0df32d7cd591e77df7715e062a20a63be0bf5a107e3bf1fb5adce5';
const EMAIL = /^[a-z0-9_][a-z0-9._%+'-]{0,63}@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const MAX_LISTA = 5000, MAX_POR_HORA = 10; // pedidos por hora de cada endereço de internet
const MAX_PAGINAS = 20; // páginas do autor ligadas ao mesmo tempo

const lista = env => env.TESTADORES.get(env.TESTADORES.idFromName('lista'));
const json = (d, status = 200, extra = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });
const corpo = async req => { try { const t = await req.text(); return t.length < 1000 ? Object(JSON.parse(t)) : {}; } catch (e) { return {}; } };
const confere = async senha => { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto(senha, 60).toUpperCase()))); return [...b].map(x => x.toString(16).padStart(2, '0')).join('') === SENHA; };
const texto = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';

/* pedido do jogo: { email, k, sis, lang } entra na lista (sis: 'android' ou 'ios'); { email, k, sair: true } sai. k é uma chave guardada só no aparelho de quem pediu */
export async function pedeTeste(req, env, origens) {
  const de = req.headers.get('Origin') || '';
  if (!origens.some(o => o.test(de))) return json({ erro: 'origem' }, 403);
  const cors = { 'access-control-allow-origin': de, vary: 'Origin' };
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405, cors);
  const d = await corpo(req), email = texto(d.email, 255).toLowerCase(), k = texto(d.k, 40);
  if (email.length > 254 || !EMAIL.test(email)) return json({ erro: 'email' }, 400, cors);
  if (k.length < 8) return json({ erro: 'chave' }, 400, cors);
  const ip = (req.headers.get('CF-Connecting-IP') || '').split(':').slice(0, 4).join(':'); // no IPv6, a rede da casa
  const erro = await lista(env).pede(ip, email, k, texto(d.lang, 5).replace(/[^a-z-]/gi, ''), d.sair === true, d.sis === 'ios' ? 'ios' : 'android');
  return erro ? json({ erro }, erro === 'ritmo' ? 429 : 503, cors) : json({ ok: true }, 200, cors);
}

/* página do autor: o GET traz só a página vazia; os e-mails vêm no POST, que exige a senha.
   Depois a página fica ligada por WebSocket e recebe a lista a cada mudança, em vez de perguntar de tempo em tempo:
   aberta o dia todo, quase não gasta o limite grátis, que é dividido com as salas (mensagem enviada daqui e sinal de vida não contam). */
export async function verLista(req, env) {
  const url = new URL(req.url);
  if (req.headers.get('Upgrade') === 'websocket') return req.headers.get('Origin')?.replace(/^https?:\/\//, '') === url.host ? lista(env).fetch(req) : json({ erro: 'origem' }, 403);
  if (req.method === 'GET') return new Response(PAGINA, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer',
    'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' ws://" + url.host + ' wss://' + url.host + "; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" } });
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
  const d = await corpo(req);
  if (!await confere(d.senha)) return json({ erro: 'senha' }, 401);
  if (d.apaga) await lista(env).apaga(texto(d.apaga, 255));
  return json({ lista: await lista(env).todos() });
}

export class Testadores extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.pedidos = new Map(); // endereços só na memória: não são gravados
    this.sql.exec('CREATE TABLE IF NOT EXISTS testadores (email TEXT PRIMARY KEY, lang TEXT, em INTEGER, k TEXT)');
    // até a 0.1.76 a tela só falava do teste no Android: quem entrou por ela fica como Android
    if (!this.sql.exec('PRAGMA table_info(testadores)').toArray().some(c => c.name === 'sis')) this.sql.exec("ALTER TABLE testadores ADD COLUMN sis TEXT NOT NULL DEFAULT 'android'");
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('?', '!')); // sinal de vida: não acorda a lista
  }
  /* páginas do autor abertas agora: a primeira mensagem é a senha; antes dela, nada é enviado */
  fetch() {
    const abertas = this.ctx.getWebSockets(), sobra = abertas.length >= MAX_PAGINAS && (abertas.find(w => !w.deserializeAttachment()?.autor) || abertas[0]);
    if (sobra) try { sobra.close(4000, 'muitas'); } catch (e) { }
    const [cliente, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w);
    return new Response(null, { status: 101, webSocket: cliente });
  }
  async webSocketMessage(w, msg) {
    if (w.deserializeAttachment()?.autor) return;
    if (typeof msg !== 'string' || msg.length > 100 || !await confere(msg)) { try { w.send(JSON.stringify({ erro: 'senha' })); w.close(4001, 'senha'); } catch (e) { } return; }
    w.serializeAttachment({ autor: true }); w.send(JSON.stringify({ lista: this.todos() }));
  }
  webSocketClose(w) { try { w.close(1000); } catch (e) { } }
  webSocketError() { }
  mudou() {
    const autores = this.ctx.getWebSockets().filter(w => w.deserializeAttachment()?.autor); if (!autores.length) return;
    const msg = JSON.stringify({ lista: this.todos() }); for (const w of autores) try { w.send(msg); } catch (e) { }
  }
  pede(ip, email, k, lang, sair, sis) {
    const agora = Date.now(); for (const [i, p] of this.pedidos) if (agora - p.t > 3600000) this.pedidos.delete(i);
    const p = this.pedidos.get(ip) || { t: agora, n: 0 }; this.pedidos.set(ip, p);
    if (++p.n > MAX_POR_HORA) return 'ritmo';
    if (sair) { this.sql.exec('DELETE FROM testadores WHERE email = ? AND k = ?', email, k); this.mudou(); return ''; }
    if (this.sql.exec('SELECT count(*) n FROM testadores').one().n >= MAX_LISTA) return 'cheia';
    // quem pede de novo (outro aparelho, por exemplo) continua no lugar, com o celular marcado por último, e passa a poder sair por ali
    this.sql.exec('INSERT INTO testadores (email, lang, em, k, sis) VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO UPDATE SET k = excluded.k, sis = excluded.sis', email, lang, agora, k, sis);
    this.mudou();
    return '';
  }
  todos() { return this.sql.exec('SELECT email, lang, em, sis FROM testadores ORDER BY em').toArray(); }
  apaga(email) { this.sql.exec('DELETE FROM testadores WHERE email = ?', email); this.mudou(); }
}

const PAGINA = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Testadores · Quarteirão Morto</title>
<style>*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0 auto;max-width:560px;padding:20px 16px;background:#1b1410;color:#f4ead2;font:16px/1.45 system-ui,sans-serif}h1{font-size:22px;margin:0 0 4px}h2{font-size:19px;margin:22px 0 6px}ul+h2{margin-top:36px}p:empty{display:none}#x{margin-top:36px}p{color:#c9b691;margin:0 0 14px}
input,button{font:inherit;width:100%;padding:13px;border-radius:10px;border:1px solid #8b6b43;background:#2b2018;color:inherit}button{font-weight:700;cursor:pointer}button:disabled{opacity:.45}.pri{background:#b3261e;border-color:#b3261e;color:#fff}form,.acoes{display:grid;gap:10px;margin-bottom:12px}
ul{list-style:none;margin:0;padding:0}li{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #4a3624}li div{flex:1;min-width:0;overflow-wrap:anywhere}small{display:block;color:#c9b691}li button{width:auto;padding:8px 12px;font-weight:400}
#vivo{font-size:14px;margin:0}#vivo::before{content:'';display:inline-block;width:9px;height:9px;margin-right:7px;border-radius:50%;background:#8b6b43}#vivo.on::before{background:#7fbf5a}.novo{animation:novo 6s ease-out}@keyframes novo{from,40%{background:#4d6b2f}}</style></head><body>
<h1>Quero ser um testador</h1><p id="m">Digite a senha para ver a lista.</p>
<form id="f"><input type="text" name="username" value="testadores" autocomplete="username" hidden><input id="s" type="password" autocomplete="current-password" aria-label="Senha" placeholder="Senha" required><button class="pri">Ver a lista</button></form>
<div id="v" hidden><p id="vivo" role="status"></p>
<h2>Android <span id="na"></span></h2><p id="fa"></p><div class="acoes"><button class="pri" id="b">Baixar para o Google Play (CSV)</button><button id="ca">Copiar e-mails de Android</button></div><ul id="la"></ul>
<h2>iOS <span id="ni"></span></h2><p id="fi"></p><div class="acoes"><button id="ci">Copiar e-mails de iOS</button></div><ul id="li"></ul>
<button id="x">Sair</button></div>
<script>
const $=i=>document.getElementById(i), CHAVE='senha'; let senha='', todos=[]; const de=s=>todos.filter(t=>t.sis===s).map(t=>t.email);
async function busca(apaga){
  $('m').textContent='Carregando…'; let r, d;
  try{ r=await fetch('/testadores',{method:'POST',body:JSON.stringify({senha,apaga})}); d=await r.json(); }catch(e){ $('m').textContent='Sem conexão. Tente de novo.'; return; }
  if(!d.lista){ localStorage.removeItem(CHAVE); $('f').hidden=false; $('v').hidden=true; $('m').textContent=d.erro==='senha'?'Senha errada.':'Não deu certo. Tente de novo.'; return; }
  localStorage.setItem(CHAVE,senha); $('f').hidden=true; $('v').hidden=false; $('s').value=''; mostra(d.lista); if(!ws) liga();
}
/* cada pessoa mantém a mesma linha entre uma atualização e outra; quem acabou de entrar fica destacado por uns segundos */
const linhas=new Map(); let vistos=null;
function mostra(l){
  const linhaDe=t=>{ const id=t.sis+' '+t.email; let li=linhas.get(id); if(!li){ linhas.set(id,li=linha(t)); if(vistos&&!vistos.has(id)) li.className='novo'; } return li; };
  todos=l; const ids=new Set(l.map(t=>t.sis+' '+t.email)); for(const id of linhas.keys()) if(!ids.has(id)) linhas.delete(id);
  document.title=(l.length?'('+l.length+') ':'')+'Testadores · Quarteirão Morto';
  $('m').textContent=todos.length?'':'Ninguém se inscreveu ainda.';
  for(const [i,s] of [['a','android'],['i','ios']]){ const n=de(s).length; $('n'+i).textContent='('+n+')'; $('c'+i).disabled=!n;
    const ul=$('l'+i), quer=todos.filter(t=>t.sis===s).map(linhaDe); if(quer.length!==ul.children.length||quer.some((li,j)=>li!==ul.children[j])) ul.replaceChildren(...quer); }
  vistos=ids;
  const na=de('android').length; $('b').disabled=!na; const tem=n=>' Você tem '+n+'. ';
  $('fa').textContent='O Google Play pede 12.'+tem(na)+(na<12?(na===11?'Falta 1.':'Faltam '+(12-na)+'.'):'Não falta ninguém.');
  $('fi').textContent='A App Store não pede um número mínimo.'+tem(de('ios').length)+'Não falta ninguém.';
}
/* ligação ao vivo: religa sozinha se cair, esperando cada vez mais (até 1 min), ou na hora em que a internet ou a aba voltam */
let ws=null, pausa=2000, relogio=0, vida=0, mudo=false;
function liga(){
  clearTimeout(relogio); clearInterval(vida); const w=ws=new WebSocket(location.href.replace(/^http/,'ws').split('#')[0]);
  const caiu=()=>{ if(w!==ws) return; ws=null; clearInterval(vida); try{ w.close(); }catch(e){} $('vivo').className=''; $('vivo').textContent='Sem conexão. Tentando de novo…'; clearTimeout(relogio); relogio=setTimeout(liga,pausa); pausa=Math.min(pausa*2,60000); };
  mudo=true; vida=setInterval(()=>{ if(mudo) return caiu(); mudo=true; w.send('?'); },25000);
  w.onopen=()=>w.send(senha); w.onclose=caiu;
  w.onmessage=e=>{ if(w!==ws) return; mudo=false; if(e.data==='!') return; const d=JSON.parse(e.data);
    if(d.erro){ localStorage.removeItem(CHAVE); return location.reload(); }
    pausa=2000; $('m').textContent=''; $('vivo').className='on'; $('vivo').textContent='Ao vivo: os e-mails aparecem aqui sozinhos.'; mostra(d.lista); };
}
const volta=()=>{ if(senha&&!ws&&!$('v').hidden&&document.visibilityState==='visible') liga(); };
addEventListener('online',volta); document.addEventListener('visibilitychange',volta);
function linha(t){
  const li=document.createElement('li'), a=document.createElement('div'), q=document.createElement('small'), b=document.createElement('button');
  a.textContent=t.email; q.textContent=new Date(t.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+' · idioma: '+t.lang; a.append(q);
  b.textContent='Apagar'; b.onclick=()=>{ if(b.dataset.certo) return busca(t.email); b.dataset.certo=1; b.textContent='Apagar mesmo?'; setTimeout(()=>{ delete b.dataset.certo; b.textContent='Apagar'; },4000); }; li.append(a,b); return li;
}
$('f').onsubmit=e=>{ e.preventDefault(); senha=$('s').value.trim(); busca(); };
for(const [i,s,n] of [['ca','android','Android'],['ci','ios','iOS']]) $(i).onclick=async()=>{ try{ await navigator.clipboard.writeText(de(s).join(', ')); $(i).textContent='Copiado'; }catch(e){ $(i).textContent='Não deu para copiar'; } setTimeout(()=>$(i).textContent='Copiar e-mails de '+n,2000); };
$('b').onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([de('android').join('\\n')+'\\n'],{type:'text/csv'})); a.download='testadores-android.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); };
$('x').onclick=()=>{ localStorage.removeItem(CHAVE); location.reload(); };
if(senha=localStorage.getItem(CHAVE)||'') busca();
</script></body></html>`;
