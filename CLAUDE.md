# Quarteirão Morto

Jogo tático cooperativo de zumbis em turnos (HTML, canvas, JS puro), solo e multiplayer por código de sala.
No ar em https://rmcplays.github.io/ZombieGame/ pelo GitHub Pages (branch `main`, raiz). O link nunca muda.

## Como trabalhar com o autor
- Responda em português do Brasil, curto e direto; ele costuma ler pelo celular.
- Cada atualização publicada sobe a versão em `src/data.js` (`VERSAO`): 0.1.62, 0.1.63, 0.1.64...
- Ele espera que a atualização pronta vá para a `main`, que publica sozinha. Se a sessão só permitir outra branch, abra o PR e avise que o jogo só muda depois do merge.
- Se um erro relatado não puder ser reproduzido, diga isso.

## Fluxo de uma atualização
1. Edite `src/` (nunca `index.html`, `sw.js` nem `sons.js` da raiz: são gerados).
2. Suba `VERSAO`, rode `python3 build.py`.
3. `npm test` (cerca de 2 min) e os testes de tela ligados à mudança.
4. `node tools/faltam.js` deve sair vazio (textos sem tradução).
5. Commit de `src/` junto com `index.html`, `sw.js` e `sons.js`; push para `main`.

## Arquitetura
`build.py` junta os arquivos de `src/` num só `<script>`, nesta ordem: data, i18n, engine, net, mini, art, ui, voz, profile, tutorial, music, lobby. Os nomes de topo dividem o mesmo escopo e não podem se repetir. `sons.js` fica à parte e carrega depois, para o jogo abrir sem esperar pelos sons.

- `engine.js`: regras, sem DOM e determinístico (sorteio com semente). Todos os aparelhos refazem a partida a partir da lista de ações: nada de `Math.random`, `Date` ou estado de tela aqui.
- Mudança de regra que altere partidas em andamento fica atrás de `cfg.regra` (hoje `regra:4` nos jogos novos).
- Desempenho: `draw()` roda até 60 vezes por segundo (30 com tudo parado). Conta que só muda com jogada, toque ou zoom vai em `cenaDe()`, que `render()` manda refazer; o que se move usa `chega()`.
- `lobby.js`: salas. O anfitrião ordena as ações; há reconexão, troca de anfitrião, espectador e expulsão. Prazos em `TEMPOS` (`volta` = 60 s para reconectar).
- `net.js`: transporte. Usa o servidor das salas (`servidor/`, Cloudflare grátis, endereço em `SERVIDOR`) e o PeerJS de reserva; sem endereço, só PeerJS. O multiplayer não pode ter custo: nada de serviço que cobre ao passar do limite. Os testes trocam por `window.QM_TRANSPORT` e encurtam prazos com `window.QM_TEMPOS`.
- `servidor/lista.js`: e-mails de quem tocou em "Quero ser um testador" (só no navegador, nunca no app). Repositório público: e-mail e senha nunca entram aqui.
- `ui.js`: telas, tabuleiro e dado arrastável. `voz.js`: vozes e efeitos; toca a gravação de `sons.js` se houver e, senão, sintetiza. `sons.js` é gerado por `tools/sons.py` (não editar à mão). `mini.js`: miniaturas 3D. `profile.js`: conquistas e catálogo.
- Textos: `T('texto em português', ...)` com linha em `DICT_ROWS` (`src/i18n.js`), ordem pt, en, es, fr, it, de, zh, ja.
- `android/`: app de Android que abre uma cópia do jogo da raiz (ver `android/LEIAME.md`). Dentro dele `window.QM_APP` vale `'android'`; no navegador não existe. O botão de voltar chama `voltarTela()` (`ui.js`): tela nova precisa do botão `bk`, e modal que pode ser fechado, de um botão "Voltar", "Cancelar" ou "Fechar". A chave de assinatura e a senha nunca entram no repositório, que é público.
- `ios/`: app de iPhone e iPad com a cópia do jogo da raiz (ver `ios/LEIAME.md`); `window.QM_APP` vale `'ios'`. O jogo fala com ele por `noIOS()` (`ui.js`): vibrar e convidar para a sala. Quem compila e testa é o Mac grátis do GitHub (`.github/workflows/ios.yml`), a cada mudança em `ios/`. Certificado, chave e senha nunca entram no repositório.
- `steam/`: programa de Windows para a Steam, em Electron (ver `steam/LEIAME.md`). Dentro dele `window.QM_APP` vale `'steam'` e `window.QM_PC` tem `sair` e `telaCheia`. Mudou algo ali, rode `test/pc.js`; o GitHub testa o `.exe` num Windows.
- `privacidade.html`: política de privacidade, em pt e en. Se o jogo passar a enviar ou guardar algum dado novo, atualize-a junto.
- Gravação local usa o prefixo `qm_`; partida salva em `save15`. Mudou o formato, mude a chave.

## Regras já decididas (não alterar sem pedido)
- Turnos sempre um sobrevivente por vez; a ordem avança 1 a cada rodada. 3 ações por padrão.
- Não se sai de casa com zumbi. Cada dado com sucesso atinge um zumbi; danos não se somam.
- Dado honesto, como um de verdade: cada face sai 1 em 6, sem ajuste escondido. Só habilidades visíveis (ex.: Segunda chance) mudam a chance.
- Lerdo: vida 1, dano 1, 1 ativação. Ligeiro: 1, 1, 2 ativações, mas só morde 1 vez por turno. Parrudo: 2, 2, 1. Colosso: 3, 3, 1.
- Alvo por zona: colosso > parrudo > lerdo > ligeiro.
- Níveis (5, 12 e 24 XP): Novato, Calejado (escolhe 1 de 3 habilidades), Veterano (+1 ação), Lenda (escolhe 1 de 2).
- Baralho de busca próprio, de 60 cartas (`DECK`). Não copiar quantidades, nomes nem textos de outro jogo.
- Zumbis surgem em bandos de 2 ou mais, ou nenhum. Sempre há entrada entre os jogadores e o objetivo. O jogo deve ser difícil.
- Procurar: só em interiores, 1 vez por casa em cada turno, custa 1 ação e permite reorganizar o inventário de graça.
- XP: 1 por abate, 5 por colosso ou objetivo. Abates e catálogo só contam em fase vencida.
- Avisos aparecem um de cada vez, em fila.
- Nome, arte, personagens, zumbis, níveis e habilidades são originais, em todos os idiomas: não usar os de jogos de tabuleiro existentes.
- Todo som, imagem, fonte ou biblioteca novo entra em `CREDITOS.md` com autor, link e licença. Nada de cruz vermelha (emblema protegido; use a verde) nem de nomes de instituições reais.

## Testes
Os de tela usam Playwright (`npm install && npx playwright install chromium`, ou a instalação global; ver `test/pw.js`).
- Regras: `rules`, `regra4` (zumbis, níveis e baralho da regra 4), `corredor`, `bando`, `ordem`, `maps`, `fuzz` (aleatório), `sim` (equilíbrio, muito lento).
- Multiplayer: `multi`, `sala` (3 jogadores, queda e troca de anfitrião), `espec`, `prazo`, `fila`, `servidor` (rede de verdade no computador: servidor das salas, PeerJS e quedas), `testador` (lista de testadores).
- Telas: `browser` (cerca de 5 min, rode sozinho), `menu`, `config`, `idiomas`, `offline`, `voz`, `conquistas`, `catalogo`, `android` (app num aparelho ou simulador; roda sozinho no GitHub Actions quando `android/` muda), `app` (como roda no app de Android; `REDE=1` usa o servidor de verdade), `pc` (programa de PC; precisa ser montado antes), `molotov`, `mochila`, `tabuleiro` (partida no celular: espaço do tabuleiro e parte de baixo).
- Procure `FALHOU` e uma lista `erros` que não esteja vazia. `test/antigos/` é só histórico.

## Próximos passos possíveis
Login Apple, Google e Steam (`Perfil.conectar` em `profile.js` já está preparado), conquistas da Steam (depois do App ID), domínio próprio para o servidor das salas. Detalhes no `README.md`.
