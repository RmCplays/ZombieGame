/* Gera o programa de PC em saida/. Rode: npm install && npm run gera (ver LEIAME.md). Opções: --linux (para testar em Linux), --so-copia */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const aqui = __dirname, raiz = path.join(aqui, '..'), saida = path.join(aqui, 'saida'), pasta = path.join(saida, 'app'), jogo = path.join(pasta, 'jogo');
const versao = /VERSAO = '(\d+\.\d+\.\d+)'/.exec(fs.readFileSync(path.join(raiz, 'src/data.js'), 'utf8'))[1];
const copia = (de, para) => { fs.mkdirSync(path.dirname(para), { recursive: true }); fs.copyFileSync(path.join(raiz, de), para); };

fs.rmSync(saida, { recursive: true, force: true });
if (!fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').includes(`VERSAO = '${versao}'`)) throw new Error('index.html está velho: rode python3 build.py antes');
for (const f of ['index.html', 'sons.js', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png']) copia(f, path.join(jogo, f));
copia('android/app/peerjs.min.js', path.join(jogo, 'peerjs.min.js'));
copia('icons/icon-512.png', path.join(pasta, 'icone.png'));
for (const f of ['main.js', 'preload.js']) copia('steam/' + f, path.join(pasta, f));
fs.writeFileSync(path.join(pasta, 'package.json'), JSON.stringify({ name: 'quarteirao-morto', productName: 'QuarteiraoMorto', version: versao, main: 'main.js' }));
if (process.argv.includes('--so-copia')) return;

(async () => {
  const { packager } = await import('@electron/packager'), linux = process.argv.includes('--linux');
  const [dir] = await packager({ dir: pasta, out: saida, overwrite: true, platform: linux ? 'linux' : 'win32', arch: 'x64', asar: true, prune: false,
    name: 'QuarteiraoMorto', executableName: 'QuarteiraoMorto', appVersion: versao, appCopyright: 'RmC', icon: path.join(raiz, 'icons/windows.ico'),
    electronVersion: require('./package.json').devDependencies.electron,
    win32metadata: { CompanyName: 'RmC', ProductName: 'Quarteirão Morto', FileDescription: 'Quarteirão Morto', InternalName: 'QuarteiraoMorto', OriginalFilename: 'QuarteiraoMorto.exe' } });
  /* só os idiomas do jogo: o resto são textos de menus que ele não usa */
  const fica = /^(en-US|pt-BR|es|fr|it|de|zh-CN|ja)\.pak$/, loc = path.join(dir, 'locales');
  for (const f of fs.readdirSync(loc)) if (!fica.test(f)) fs.rmSync(path.join(loc, f));
  fs.copyFileSync(path.join(raiz, 'CREDITOS.md'), path.join(dir, 'CREDITOS.md'));
  const zip = path.join(saida, `QuarteiraoMorto-${versao}-${linux ? 'linux' : 'windows'}.zip`);
  if (process.platform === 'win32') execFileSync('tar', ['-a', '-cf', zip, '*'], { cwd: dir, shell: true }); else execFileSync('zip', ['-qry9', zip, '.'], { cwd: dir });
  console.log(zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
