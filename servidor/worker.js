/* Servidor das salas do Quarteirão Morto (Cloudflare Workers, plano grátis).
   Não conhece as regras do jogo: só repassa mensagens entre o anfitrião e os convidados da mesma sala.
   Cada sala é um Durable Object. Mensagens do jogo são JSON; as deste servidor começam com "!".
   Também guarda a lista de quem quer testar o jogo (lista.js). */
import { DurableObject } from 'cloudflare:workers';
import { pedeTeste, verLista } from './lista.js';
export { Testadores } from './lista.js';

const ORIGENS = [/^https:\/\/rmcplays\.github\.io$/, /^https?:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/, /^(capacitor|ionic|tauri):\/\/localhost$/]; // site e apps das lojas
const VIVO = 10000;          // sem sinal por mais tempo que isso, o anfitrião pode ser substituído
const GUARDA = 15 * 60000;   // tempo em que a sala espera o anfitrião voltar
const MAX_CONVIDADOS = 9, MAX_TAMANHO = 65536, MAX_RITMO = 200; // mensagens a cada 5 s por aparelho

export default {
  async fetch(req, env) {
    const caminho = new URL(req.url).pathname, m = /^\/sala\/([A-HJKMNP-Z2-9]{5})$/.exec(caminho);
    if (caminho === '/testador') return pedeTeste(req, env, ORIGENS);
    if (caminho === '/testadores') return verLista(req, env);
    if (!m) return new Response('Quarteirao Morto: servidor das salas no ar.');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Use WebSocket.', { status: 426 });
    if (!ORIGENS.some(o => o.test(req.headers.get('Origin') || ''))) return new Response('Origem recusada.', { status: 403 });
    return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(req);
  }
};

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.visto = new Map(); this.ritmo = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('?', '!')); // sinal de vida: não acorda a sala
  }
  abertos(papel) { return this.ctx.getWebSockets(papel).filter(w => w.readyState === 1); }
  sinal(w) { return Math.max(this.visto.get(w) || 0, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0); }
  async fetch(req) {
    const q = new URL(req.url).searchParams, papel = q.get('p') === 'anf' ? 'anf' : 'conv', k = (q.get('k') || '').slice(0, 24);
    const [cliente, w] = Object.values(new WebSocketPair()), agora = Date.now();
    const resposta = () => new Response(null, { status: 101, webSocket: cliente });
    const recusa = motivo => { w.accept(); w.send('!' + motivo); w.close(4000, motivo); return resposta(); };
    let anf = this.abertos('anf');
    if (papel === 'anf') {
      if (anf.some(a => a.deserializeAttachment()?.k !== k && agora - this.sinal(a) < VIVO)) return recusa('ocupado');
      for (const a of anf) fecha(a, a.deserializeAttachment()?.k === k ? 'trocou' : 'ocupado');
      await this.ctx.storage.put('vista', agora);
    } else {
      let conv = this.abertos('conv');
      if (conv.length >= MAX_CONVIDADOS) for (const c of conv) if (agora - this.sinal(c) > 30000) fecha(c, 'sumiu');
      if (this.abertos('conv').length >= MAX_CONVIDADOS) return recusa('cheia');
      if (!anf.length && !(agora - (await this.ctx.storage.get('vista') || 0) < GUARDA)) return recusa('vazia');
      anf = this.abertos('anf');
    }
    this.ctx.acceptWebSocket(w, [papel]); w.serializeAttachment({ k, papel }); this.visto.set(w, agora);
    w.send('!ola ' + (papel === 'anf' || anf.length ? 1 : 0));
    return resposta();
  }
  webSocketMessage(w, msg) {
    const agora = Date.now(), r = this.ritmo.get(w);
    if (!r || agora - r.t > 5000) this.ritmo.set(w, { t: agora, n: 1 });
    else if (++r.n > MAX_RITMO) return fecha(w, 'ritmo');
    if (typeof msg !== 'string' || msg.length > MAX_TAMANHO || msg[0] !== '{') return;
    this.visto.set(w, agora);
    for (const d of this.abertos(w.deserializeAttachment()?.papel === 'anf' ? 'conv' : 'anf')) try { d.send(msg); } catch (e) { }
  }
  async webSocketClose(w, codigo) {
    try { w.close(codigo >= 3000 || codigo === 1000 ? codigo : 1000); } catch (e) { }
    await this.saiu(w);
  }
  webSocketError(w) { return this.saiu(w); }
  async saiu(w) {
    this.visto.delete(w); this.ritmo.delete(w);
    if (w.deserializeAttachment()?.papel !== 'anf' || this.abertos('anf').some(a => a !== w)) return;
    await this.ctx.storage.put('vista', Date.now()); await this.ctx.storage.setAlarm(Date.now() + GUARDA);
  }
  /* sala vazia não deixa nada guardado */
  async alarm() {
    if (this.abertos().length) await this.ctx.storage.setAlarm(Date.now() + GUARDA); else await this.ctx.storage.deleteAll();
  }
}
function fecha(w, motivo) { try { w.send('!' + motivo); w.close(4000, motivo); } catch (e) { } }
