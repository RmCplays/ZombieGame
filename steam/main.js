/* Programa de PC (Steam): abre, sem internet, uma cópia do jogo da raiz do repositório. Como gerar: steam/LEIAME.md */
const { app, BrowserWindow, Menu, ipcMain, protocol, screen, session, shell } = require('electron');
const fs = require('fs'), path = require('path');

/* origem aceita pelo servidor das salas (ORIGENS em servidor/worker.js). Não mude: a partida salva e os recordes ficam presos a ela */
const HOST = 'localhost', INICIO = `http://${HOST}/index.html`, JOGO = path.join(__dirname, 'jogo');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };

/* pasta fixa e sem acento: o Steam Cloud é configurado com este caminho (ver LEIAME.md) */
const DADOS = process.env.QM_DADOS || path.join(app.getPath('appData'), 'QuarteiraoMorto');
app.setPath('userData', DADOS);
const NUVEM = path.join(DADOS, 'nuvem'), PERFIL = path.join(NUVEM, 'perfil.json'), JANELA = path.join(DADOS, 'janela.json');
const naSteam = !!(process.env.SteamAppId || process.env.SteamGameId); // a Steam define isto quando é ela que abre o jogo

const le = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
/* grava num arquivo ao lado e troca no fim: se faltar luz no meio, o anterior continua inteiro */
function grava(f, texto) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', texto); fs.renameSync(f + '.tmp', f); }

let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); });
  app.whenReady().then(abre);
  app.on('window-all-closed', () => app.quit());
}

function servir(req) {
  const nada = () => new Response('', { status: 404 }), u = new URL(req.url);
  if (u.host !== HOST) return nada();
  const f = path.join(JOGO, path.normalize(decodeURIComponent(u.pathname))), tipo = TIPOS[path.extname(f)];
  if (!f.startsWith(JOGO + path.sep) || !tipo) return nada();
  return fs.promises.readFile(f).then(b => new Response(b, { headers: { 'content-type': tipo } }), nada);
}

/* só o quadro principal do jogo fala com o programa */
const doJogo = e => win && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame;
ipcMain.on('steam?', e => { e.returnValue = naSteam; });
ipcMain.on('sair', e => { if (doJogo(e)) win.close(); });
ipcMain.on('telaCheia', e => { if (doJogo(e)) telaCheia(); });
ipcMain.handle('perfil:le', e => {
  if (!doJogo(e) || !fs.existsSync(PERFIL)) return null;
  const texto = fs.readFileSync(PERFIL, 'utf8');
  try { JSON.parse(texto); return texto; } catch (x) { fs.renameSync(PERFIL, path.join(DADOS, 'perfil-ruim.json')); return null; } // estragado: guarda à parte e começa outro
});
ipcMain.handle('perfil:grava', (e, texto) => { if (doJogo(e) && typeof texto === 'string' && texto.length < 1e6) { JSON.parse(texto); grava(PERFIL, texto); } });

function telaCheia() { win.setFullScreen(!win.isFullScreen()); }

function abre() {
  protocol.handle('http', servir); // nada de http sai para a internet; as salas usam wss e https
  session.defaultSession.setPermissionRequestHandler((w, p, ok) => ok(false));
  session.defaultSession.setSpellCheckerEnabled(false); // senão ele baixa dicionários do Google ao abrir
  Menu.setApplicationMenu(null);
  const area = screen.getPrimaryDisplay().workAreaSize, j = le(JANELA) || {};
  const n = (v, min, max, d) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : Math.min(max, d);
  win = new BrowserWindow({
    width: n(j.w, 900, area.width, 1280), height: n(j.h, 560, area.height, 760), minWidth: 900, minHeight: 560,
    fullscreen: j.cheia !== false, show: false, backgroundColor: '#121413', title: 'Quarteirão Morto', icon: path.join(__dirname, 'icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false,
      devTools: !app.isPackaged, backgroundThrottling: false } // minimizado, o anfitrião continua atendendo a sala
  });
  const w = win.webContents;
  /* o desenho do jogo foi pensado para uns 720 pontos de altura: em telas maiores, tudo cresce junto */
  const zoom = () => { const [l, a] = win.getContentSize(); w.setZoomFactor(Math.max(1, Math.min(l / 1280, a / 720))); };
  win.on('resize', zoom); w.on('did-finish-load', zoom);
  win.once('ready-to-show', () => { if (j.max) win.maximize(); win.show(); });
  win.on('close', () => { const b = win.getNormalBounds(); try { grava(JANELA, JSON.stringify({ w: b.width, h: b.height, max: win.isMaximized(), cheia: win.isFullScreen() })); } catch (e) { /* disco cheio: abre no tamanho padrão */ }
    session.defaultSession.flushStorageData(); });
  win.on('closed', () => { win = null; });
  win.on('page-title-updated', e => e.preventDefault());
  /* o jogo nunca sai desta página; links (política de privacidade) abrem no navegador */
  w.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.on('will-navigate', e => { if (e.url !== INICIO) e.preventDefault(); });
  w.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && (k.key === 'F11' || (k.alt && k.key === 'Enter'))) { e.preventDefault(); telaCheia(); } });
  /* a página pode cair (placa de vídeo, memória): abre de novo, e o jogo oferece continuar a partida */
  let quedas = 0; w.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit' && win && ++quedas < 4) win.loadURL(INICIO); });
  win.loadURL(INICIO);
}
