# Origem do que está no jogo
Conferido em 29/12/2026, na versão 0.1.67. Ao acrescentar som, imagem, fonte ou biblioteca, anote aqui o autor, o link e a licença.

## Feito para este jogo
- **Desenhos:** tabuleiro, sobreviventes, zumbis, itens e ícones são desenhados por código (`src/art.js`, `src/mini.js`, `src/ui.js` e `tools/icons.js`). Não há imagem de terceiros.
- **Música, vozes e os demais efeitos:** sintetizados por código (`src/music.js` e `src/voz.js`).
- **Textos, mapas, personagens e baralho:** escritos para o jogo (`src/data.js` e `src/i18n.js`).

## Fontes e emojis
O jogo usa só as fontes e os emojis do aparelho de quem joga. Nenhuma fonte vai dentro dele.
O letreiro das capas da Steam usa [Anton](https://github.com/googlefonts/AntonFont), de The Anton Project Authors, licença SIL OFL 1.1; ela aparece só nas imagens.

## Biblioteca
- [PeerJS](https://github.com/peers/peerjs) 1.5.4, licença MIT, carregada do jsDelivr para as salas. Nos apps de Android e iOS e no programa de PC, vai dentro deles (`android/app/peerjs.min.js`).
- [Electron](https://www.electronjs.org), licença MIT: só no programa de PC (`steam/`). As licenças dele e do Chromium vão na pasta do programa.

## Sons gravados
Todos declarados CC0 1.0: uso comercial livre, sem crédito obrigatório. Vieram pelo pacote npm [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) 0.2.6. A lista de quais arquivos formam cada som está em `tools/sons.py`.

| Arquivos no pacote | Obra | Autor |
|---|---|---|
| `casino-audio`, `impact-sounds`, `rpg-audio`, `sci-fi-sounds` | [Casino Audio](https://kenney.nl/assets/casino-audio), [Impact Sounds](https://kenney.nl/assets/impact-sounds), [RPG Audio](https://kenney.nl/assets/rpg-audio), [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds) | Kenney |
| `arrow-1`, `arrow-2` | [Medieval sound effects - Weapon Textures](https://opengameart.org/content/medieval-sound-effects-weapon-textures) | MedicineStorm |
| `gunshot-2`, `gunshot-3`, `gunshot-4` | [Gunshots](https://opengameart.org/content/gunshots) | kurt |
| `roar-1`, `roar-2` | [Monster or beast sounds](https://opengameart.org/content/monster-or-beast-sounds) | pauliuw |
| `roar-4` | [80 CC0 creture SFX #2](https://opengameart.org/content/80-cc0-creture-sfx-2) | rubberduck |
| `roar-5` | [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) | rubberduck |
| `squish-1`, `squish-3`, `squish-4`, `squish-5` | [Squish Sounds Effects](https://opengameart.org/content/squish-sounds-effects) | EZduzziteh |
| `sting-3` | [Horror Hit Soundpack 1](https://opengameart.org/content/horror-hit-soundpack-1) | psychhead_ |
| `zombie-1` | [Zombie noises and moans](https://opengameart.org/content/zombie-noises-and-moans) | ianzazz |
| `zombie-2`, `zombie-3`, `zombie-4`, `zombie-5` | [Zombies Sound Pack](https://opengameart.org/content/zombies-sound-pack) | artisticdude |
| `generator-2` | [Freesound 367175](https://freesound.org/s/367175/) | DiscoveryME |

A licença dos sons do OpenGameArt foi conferida na [cópia do acervo no GitHub](https://github.com/zuujis-cc0), não na página original. Antes de vender o jogo, abra cada link e guarde uma captura mostrando "CC0".
