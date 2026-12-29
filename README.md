# Quarteirão Morto

Jogar: https://rmcplays.github.io/ZombieGame/ (ou abra `index.html`). Gerar de novo: `python3 build.py`. Testes rápidos: `npm test`.

`index.html` e `sw.js` na raiz são gerados a partir de `src/`: não edite à mão. Guia de trabalho: `CLAUDE.md`.

## Onde mexer
- `src/data.js` — sobreviventes, armas, baralho, habilidades, zumbis e mapas das 10 fases
- `src/engine.js` — regras (sem DOM, determinístico)
- `src/ui.js`, `src/lobby.js`, `src/style.css` — telas, desenho, som e salas
- `src/art.js` — cenário (só estética): destroços, veículos, corpos, fogo e neblina
- `src/music.js` — trilha ambiente original, gerada em tempo real
- `src/net.js` — multiplayer (sala do claude.ai ou PeerJS)

## Regras do jogo
As regras decididas estão no `CLAUDE.md`. Níveis em 5/12/24 XP (fases curtas); reorganizar custa 1 ação; a regra
"uma morte perde a fase" é opcional; zumbis se dividem entre caminhos empatados.

## Regra 4 (0.1.66)
Zumbis, níveis, habilidades e baralho com nomes e números próprios. Partidas começadas antes seguem com as regras delas:
`DECK3` e as escolhas `orange`/`red` em `src/data.js` existem só para isso.

## Caminho para as lojas
1. **Web**: já publicado no GitHub Pages, com multiplayer por PeerJS.
2. **iOS e Android**: empacote com Capacitor (`webDir` apontando para uma pasta só com `index.html`, `sw.js` e `icons/`). Inclua o PeerJS no app em vez de baixar do CDN.
3. **Steam**: empacote com Electron ou Tauri; para salas, troque o transporte em `net.js` por Steamworks.
4. **Antes de publicar**: servidor PeerJS próprio e TURN (o público não tem garantia), ícones e telas de loja,
   trocar emojis por ícones próprios, política de privacidade, classificação indicativa e busca de marca do nome.
   Nome, arte e personagens são próprios; mantenha assim.

## Mapas (3.0)
Cada fase em `src/data.js` tem planta (`map`), paredes internas (`walls`) e a parte visual (`floors`, `blocks`, `deco`). Os desenhos dos objetos ficam em `src/art.js`. Confira com `node test/maps.js` e `node test/mapshots.js`.

## Miniaturas (4.0)
`src/mini.js` monta modelos 3D low-poly (sobreviventes, zumbis, itens e veículos) e desenha cada um uma vez num sprite. Arma nova: acrescente em `ITEM3D` com a mesma chave de `ITEMS`. Veículos em `deco` bloqueiam movimento, mas não a linha de tiro.

## Baralho de busca (4.1)
`DECK` tem 60 cartas em proporções próprias, com `susto` (surge um zumbi). Ao acabar, o baralho é remontado sem as cartas que o grupo carrega.

## Conquistas e conta do jogador (4.8)
`src/profile.js` guarda recordes por fase e abates por tipo de zumbi no aparelho (`localStorage`, chave `qm_perfil`).
Ainda não há login. Para ligar uma conta, o app empacotado chama `Perfil.conectar(adaptador)` (ou define `window.QM_CONTA`)
com `nome`, `usuario`, `load`, `save` e, opcionalmente, `unlock` (conquistas `fase_1` a `fase_10` da plataforma).
Os dados do aparelho e da nuvem são juntados: menor tempo por fase e um contador de abates por aparelho, sem contar em dobro.
Falta por plataforma: o plugin nativo do Game Center, do Google Play Games e do Steamworks, e o cadastro das conquistas em cada loja.
No app, confirme que o armazenamento local persiste (no iOS, considere salvar também em Preferences do Capacitor).

## Catálogo (4.9)
`g.itens` (engine) anota os itens que passaram pelo grupo; só ao vencer eles vão para o perfil (`Perfil.catalogar`) e aparecem na aba Catálogo.

## Ícones (0.1.51)
`tools/icons.js` gera `icons/` (iOS 1024, Android e adaptável, favicon, `windows.ico`). `icons/` é publicado junto do `index.html`.

## Offline (0.1.53)
`src/sw.js` guarda o jogo no aparelho (rede primeiro, cópia quando sem internet). Publique `sw.js` junto do `index.html`.

## Salas, apelidos e quedas (0.1.59)
- Cada jogador entra com um apelido; "Continuar" de um vale para a sala toda.
- Quem cai tem 1 minuto para reconectar; depois os sobreviventes são divididos (ação `share`).
- Se o anfitrião cai, o próximo jogador assume a sala após o mesmo prazo. Teste: `node test/sala.js`.

## Sons gravados (0.1.64)
`src/sons.js` traz as gravações em MP3 dentro do próprio jogo, então funcionam offline. Para trocar ou acrescentar, edite a lista `SONS` em `tools/sons.py` e rode o comando que está no começo dele.
Todas vêm do pacote npm [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) 0.2.6, que as declara CC0 1.0 (uso comercial livre, sem crédito obrigatório): sons de [Kenney](https://kenney.nl) e de autores do OpenGameArt e do Freesound. Autor e link de cada um estão em [CREDITOS.md](CREDITOS.md).
As vozes dos sobreviventes, o aviso de vez e o de nível continuam sintetizados em `src/voz.js`.
Use só sons com licença que permita vender o jogo. O plano grátis do ElevenLabs não permite.

## Dados
O ataque só acontece quando o jogador solta o dado; a animação mostra o resultado calculado pelo motor.
