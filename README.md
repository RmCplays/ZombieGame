# Quarteirão Morto

Jogar: https://rmcplays.github.io/ZombieGame/ (ou abra `index.html`). Gerar de novo: `python3 build.py`. Testes rápidos: `npm test`.

`index.html`, `sw.js` e `sons.js` na raiz são gerados a partir de `src/`: não edite à mão. Guia de trabalho: `CLAUDE.md`.

## Onde mexer
- `src/data.js` — sobreviventes, armas, baralho, habilidades, zumbis e mapas das 10 fases
- `src/engine.js` — regras (sem DOM, determinístico)
- `src/ui.js`, `src/lobby.js`, `src/style.css` — telas, desenho, som e salas
- `src/art.js` — cenário (só estética): destroços, veículos, corpos, fogo e neblina
- `src/music.js` — trilha ambiente original, gerada em tempo real
- `src/net.js` — multiplayer (servidor das salas, com PeerJS de reserva)
- `servidor/` — servidor das salas (Cloudflare Workers, plano grátis)

## Regras do jogo
As regras decididas estão no `CLAUDE.md`. Níveis em 5/12/24 XP (fases curtas); reorganizar custa 1 ação; a regra
"uma morte perde a fase" é opcional; zumbis se dividem entre caminhos empatados.

## Regra 4 (0.1.66)
Zumbis, níveis, habilidades e baralho com nomes e números próprios. Partidas começadas antes seguem com as regras delas:
`DECK3` e as escolhas `orange`/`red` em `src/data.js` existem só para isso.

## Caminho para as lojas
1. **Web**: já publicado no GitHub Pages, com multiplayer por PeerJS.
2. **Android**: app pronto em `android/`, com o jogo e o PeerJS dentro (como gerar: `android/LEIAME.md`). **iOS**: app pronto em `ios/`, compilado e testado num Mac grátis do GitHub (`ios/LEIAME.md`). Falta a conta da Apple.
3. **Steam**: programa de Windows pronto em `steam/`, com as mesmas salas do site (como gerar: `steam/LEIAME.md`). Faltam a conta no Steamworks e, depois dela, as conquistas da Steam.
4. **Antes de publicar**: servidor das salas no ar (veja abaixo), ícones e telas de loja,
   trocar emojis por ícones próprios, classificação indicativa e busca de marca do nome. A política de privacidade é `privacidade.html`
   e os textos e imagens da loja saem de `android/loja/textos.md` e `tools/loja.js` (iOS: `ios/loja/textos.md` e `ios/teste/roda.js`; Steam: `steam/loja/textos.md`, `tools/loja-steam.js` e `tools/trailer-steam.js`).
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
No iOS, o app guarda uma cópia do `localStorage` e a devolve se o sistema o apagar (`guardaCopia`, em `ios/Jogo/Jogo.swift`).

## Catálogo (4.9)
`g.itens` (engine) anota os itens que passaram pelo grupo; só ao vencer eles vão para o perfil (`Perfil.catalogar`) e aparecem na aba Catálogo.

## Ícones (0.1.51)
`tools/icons.js` gera `icons/` (iOS 1024, Android e adaptável, favicon, `windows.ico`). `icons/` é publicado junto do `index.html`.

## Offline (0.1.53)
`src/sw.js` guarda o jogo no aparelho (rede primeiro, cópia quando sem internet). Publique `sw.js` e `sons.js` junto do `index.html`.

## Salas, apelidos e quedas (0.1.59)
- Cada jogador entra com um apelido; "Continuar" de um vale para a sala toda.
- Quem cai tem 1 minuto para reconectar; depois os sobreviventes são divididos (ação `share`).
- Quem cai e quem volta aparece num aviso no alto da tela, para todos, na sala de espera e na partida (vale também para quem assiste).
- Se o anfitrião cai, o próximo jogador assume a sala após o mesmo prazo. Teste: `node test/sala.js`.

## Servidor das salas, sem custo (0.1.70)
`servidor/worker.js` só repassa mensagens entre o anfitrião e os convidados; as regras continuam nos aparelhos. Como tudo passa por uma conexão comum (WSS, porta 443), funciona no 4G/5G e dispensa TURN.
- **Onde está:** projeto `quarteirao-morto-salas` na conta Cloudflare do autor (plano Free), ligado a este repositório. Cada envio à `main` pode publicar o servidor de novo. O endereço fica em `SERVIDOR`, no começo de `src/net.js`; vazio, o jogo usa só o PeerJS.
- **Refazer em outra conta:** em Workers & Pages, importe este repositório com Project name `quarteirao-morto-salas`, Build command vazio, Deploy command `npx wrangler deploy -c servidor/wrangler.jsonc`, Root directory `/` e Preview builds desligado. Depois, em Domains, ligue a chave "Production" do endereço `workers.dev`, abra o endereço (deve aparecer "servidor das salas no ar") e ponha-o em `SERVIDOR` com `wss://`.
- **Limite grátis:** 100 mil pedidos por dia, e 20 mensagens recebidas contam como 1 pedido. Pela conta, dá umas 300 partidas de meia hora por dia. Passou do limite, a Cloudflare recusa em vez de cobrar, e o jogo cai no PeerJS. A cobrança só existe se alguém mudar a conta para o plano pago.
- **Origens aceitas:** o site e os apps (`ORIGENS` em `worker.js`). Mudou o endereço do jogo, mude lá.
- A Cloudflare recomenda domínio próprio em vez de `workers.dev` para projetos críticos; isso é pago e não é necessário para funcionar.
- **Não usar:** TURN da Cloudflare (cobra depois de 1.000 GB).
- **Teste:** `node test/servidor.js` sobe o servidor e um PeerJS no computador e simula quedas (cerca de 1 min).

## Lista de testadores (0.1.76)
O botão "Quero ser um testador", no menu, só aparece no navegador (no app, `window.QM_APP` o esconde). O e-mail vai para o mesmo servidor das salas (`servidor/lista.js`), num banco que só ele acessa; nunca para este repositório, que é público.
- **Ver a lista:** abra `/testadores` no endereço do servidor e digite a senha. Cada pessoa marca Android ou iOS, e a página mostra uma lista de cada (0.1.77). A página se atualiza sozinha, por uma ligação que quase não gasta o limite grátis. Dá para copiar os e-mails de cada um, baixar o CSV do Google Play (só Android) e apagar. A senha não está no repositório, só o resumo dela (`SENHA`, em `lista.js`, onde também está como trocar).
- **Quem se inscreve** pode sair pelo mesmo botão. O que é guardado está em `privacidade.html`.
- **Teste:** `node test/testador.js`.

## Sons gravados (0.1.64)
`src/sons.js` traz as gravações em MP3. Desde a 0.1.74 é um arquivo separado do `index.html`, carregado depois que o jogo abre; o `sw.js` guarda uma cópia, então funciona offline. Se ele não chegar, o som é sintetizado. Para trocar ou acrescentar, edite a lista `SONS` em `tools/sons.py` e rode o comando que está no começo dele.
Todas vêm do pacote npm [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) 0.2.6, que as declara CC0 1.0 (uso comercial livre, sem crédito obrigatório): sons de [Kenney](https://kenney.nl) e de autores do OpenGameArt e do Freesound. Autor e link de cada um estão em [CREDITOS.md](CREDITOS.md).
As vozes dos sobreviventes, o aviso de vez e o de nível continuam sintetizados em `src/voz.js`.
Use só sons com licença que permita vender o jogo. O plano grátis do ElevenLabs não permite.

## Dados
O ataque só acontece quando o jogador solta o dado; a animação mostra o resultado calculado pelo motor.
