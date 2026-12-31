# App de Android
O app abre uma cópia do jogo guardada dentro dele (`index.html`, `sons.js`, ícones e o PeerJS), então funciona sem internet; só as salas precisam de conexão. Não há código do jogo aqui: tudo vem da raiz do repositório na hora de gerar.

- **Tela:** `app/src/main/java/com/quarteiraomorto/jogo/Jogo.java`, sem bibliotecas. O botão de voltar chama `voltarTela()`, em `src/ui.js`.
- **Origem:** o jogo roda em `https://localhost`, que o servidor das salas aceita (`ORIGENS`). Mudar isso apaga os recordes de quem já joga.
- **Identificador:** `com.quarteiraomorto.jogo`. Não pode mudar depois da primeira publicação.
- **Versão:** sai de `VERSAO`, em `src/data.js`. A 0.1.75 vira o código 1075; o código só pode subir.
- **Nível de API:** 36 (Android 16), o exigido pela Google Play desde 31/08/2026. O mínimo é o Android 8 (API 26). [O Google sobe a exigência todo ano](https://developer.android.com/google/play/requirements/target-sdk).

## Gerar
Precisa de JDK 17 ou mais, Gradle 8.13 ou mais (da série 8) e do Android SDK (`platforms;android-36` e `build-tools;36.0.0`), com `ANDROID_HOME` apontando para ele.

    python3 build.py
    cd android
    QM_CHAVE=/caminho/quarteirao-morto.p12 QM_SENHA=... gradle assembleRelease bundleRelease

- `app/build/outputs/apk/release/app-release.apk`: para instalar direto no aparelho.
- `app/build/outputs/bundle/release/app-release.aab`: para enviar à Google Play.

**A chave e a senha nunca vão para o repositório**, que é público. Elas ficam com o autor do jogo.

## Página da loja
`node tools/loja.js` gera ícone, capa e telas em `/tmp/loja`. Os textos estão em `loja/textos.md`. A política de privacidade é `privacidade.html`, na raiz; se o jogo passar a enviar algum dado novo, atualize-a e refaça o formulário "Segurança dos dados".

## Testar
`node test/app.js` confere o jogo como ele roda dentro do app (com `REDE=1`, abre uma sala no servidor de verdade).
