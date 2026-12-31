# App de iPhone e iPad
O app abre uma cópia do jogo guardada dentro dele (`index.html`, `sons.js`, ícones e o PeerJS), então funciona sem internet; só as salas precisam de conexão. Não há código do jogo aqui: `prepara.py` copia tudo da raiz do repositório.

- **Tela:** `Jogo/Jogo.swift`, sem bibliotecas. Desvia da câmera e da barra de baixo, vibra com os dados e os golpes, abre a tela de compartilhar no botão "Convidar" e abre links no Safari.
- **Origem:** o jogo roda em `capacitor://localhost`, que o servidor das salas aceita (`ORIGENS`). Mudar isso apaga os recordes de quem já joga.
- **Gravações:** ao sair do app, ele guarda uma cópia dos recordes e da partida e a devolve se o iOS apagar os dados da página.
- **Identificador:** `com.quarteiraomorto.jogo`. Não pode mudar depois do primeiro envio.
- **Versão:** sai de `VERSAO`, em `src/data.js`. A 0.1.80 vira a compilação 1080.
- **Sistema:** iOS 16 ou mais. A Apple exige [Xcode 26 e o SDK do iOS 26](https://developer.apple.com/news/upcoming-requirements/) desde 28/04/2026 e costuma subir a exigência todo ano; o Mac usado é o `macos-26-intel`, em `.github/workflows/ios.yml`.

## Compilar e testar sem Mac
O GitHub compila e testa num Mac dele, grátis em repositório público, a cada mudança em `ios/`. Também dá para pedir em **Actions > iOS > Run workflow**. O teste (`teste/roda.js` e `teste/prova.js`) roda no iPhone e no iPad simulados: abre o jogo, cria uma sala no servidor de verdade, confere se os recordes continuam e tira as fotos da loja. Leva uns 20 minutos por aparelho. As imagens saem nos arquivos `ios-iphone` e `ios-ipad`, no fim da página da execução, e também no registro, em linhas `FOTO`. Se o trabalho ficar na fila por falta de Mac, rode de novo ou troque `macos-26-intel` por `macos-26` em `ios.yml`.

Num Mac: `python3 build.py && python3 ios/prepara.py`, depois abra `ios/QuarteiraoMorto.xcodeproj`.

## Enviar à Apple
Precisa da conta paga do [Apple Developer Program](https://developer.apple.com/programs/). No GitHub, em **Settings > Secrets and variables > Actions**, crie quatro segredos:

| Segredo | Onde achar |
|---|---|
| `ASC_KEY_P8` | conteúdo do arquivo `.p8` da chave criada em App Store Connect > Usuários e acesso > Integrações > Chaves de equipe, com função Admin |
| `ASC_KEY_ID` | ID da chave, na mesma tela |
| `ASC_ISSUER_ID` | Issuer ID, na mesma tela |
| `ASC_TEAM_ID` | Team ID, em developer.apple.com/account |

Crie o app na App Store Connect com o identificador acima e rode **Actions > iOS > Run workflow** com "Enviar" marcado. A versão aparece no TestFlight. **A chave nunca vai para o repositório**, que é público: só para os segredos. Este envio ainda não foi testado, porque depende da conta.

## Página da loja
Os textos estão em `loja/textos.md` e as imagens saem do teste acima. A política de privacidade é `privacidade.html`, na raiz; se o jogo passar a enviar algum dado novo, atualize-a, junto com `Jogo/PrivacyInfo.xcprivacy` e as respostas de privacidade na App Store Connect.
