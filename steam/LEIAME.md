# Programa de PC (Steam)
Abre uma cópia do jogo guardada dentro dele (`index.html`, `sons.js`, ícones e o PeerJS), então funciona sem internet; só as salas precisam de conexão. Não há código do jogo aqui: tudo vem da raiz do repositório na hora de gerar. Usa o [Electron](https://www.electronjs.org).

- **Origem:** o jogo roda em `http://localhost`, que o servidor das salas aceita (`ORIGENS`), servido de dentro do programa. Mudar isso apaga os recordes e a partida salva de quem já joga.
- **Diferenças para o navegador:** `window.QM_APP` vale `'steam'` (sem botão de testador); `window.QM_PC` liga "Sair do jogo", "Tela cheia" (também F11 ou Alt+Enter) e a tecla Esc, que chama `voltarTela()`, em `src/ui.js`.
- **Tamanho:** em telas grandes tudo cresce junto; o desenho é feito para 1280 x 720.
- **Versão:** sai de `VERSAO`, em `src/data.js`. O programa não se atualiza com o site: cada versão nova precisa ser gerada e enviada à Steam.
- **Só Windows.** No Linux e no Steam Deck, a Steam costuma abrir o programa de Windows pelo Proton, mas isso ainda não foi testado.

## Gerar
Precisa de Node 22 ou mais. Funciona em Windows e em Linux.

    python3 build.py
    cd steam
    npm install
    npm run gera

Sai em `steam/saida/`: a pasta `QuarteiraoMorto-win32-x64` (é ela que vai para a Steam) e um `.zip` dela, para testar. Sem assinatura digital, o Windows pode avisar "aplicativo não reconhecido" em quem baixa o `.zip` fora da Steam.

## Testar
- `node gera.js --linux` e depois, na raiz, `node test/pc.js` (com `REDE=1`, abre uma sala no servidor de verdade).
- A cada envio que mexe em `steam/`, o GitHub monta e testa o `.exe` num Windows (`.github/workflows/pc.yml`).

## Progresso e Steam Cloud
Recordes, abates e catálogo também ficam em `%APPDATA%\QuarteiraoMorto\nuvem\perfil.json`; o jogo junta esse arquivo com o do aparelho ao abrir. A partida em andamento fica só no computador. Para sincronizar, não é preciso código: no painel da Steam, em Cloud, ative o Auto-Cloud com
raiz `WinAppDataRoaming`, subpasta `QuarteiraoMorto/nuvem`, padrão `perfil.json`, 1 MB e 5 arquivos por usuário.
Duas contas da Steam no mesmo usuário do Windows dividem o progresso.

## O que ainda falta
- **Conquistas da Steam:** só dá para ligar depois de existir o App ID, e o SDK só é baixado com a conta do Steamworks. O jogo já chama `unlock('fase_1')` a `unlock('fase_10')` em quem ele recebe em `QM_CONTA` (`preload.js`).
- **Painel da Steam (Shift+Tab):** pode não aparecer por cima do jogo; só dá para testar com o App ID.
- **Controle:** não há suporte.

## Página da loja
`node tools/loja-steam.js` gera capas, ícones e telas em `/tmp/steam`; depois, `node tools/trailer-steam.js /tmp/steam pt` (e `en`) grava o trailer. Textos e respostas dos formulários: `loja/textos.md`. Se o programa passar a enviar algum dado novo, atualize `privacidade.html`.
