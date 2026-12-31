# Gera index.html, sw.js e sons.js na raiz (é o que o GitHub Pages publica) a partir de src/. Rode: python3 build.py
import pathlib, shutil
r=pathlib.Path(__file__).parent; src=r/'src'
css=(src/'style.css').read_text(encoding='utf-8')
js='\n'.join((src/f).read_text(encoding='utf-8') for f in ['data.js','i18n.js','engine.js','net.js','mini.js','art.js','ui.js','voz.js','profile.js','tutorial.js','music.js','lobby.js'])
js=js.replace("if(typeof module!=='undefined') module.exports={newGame,apply};\n",'')
html=f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Quarteirão Morto</title>
<meta name="claude:search" content="Jogo tático cooperativo de sobrevivência zumbi, em turnos, visto de cima, com 10 fases e 8 sobreviventes. Jogue sozinho ou em sala com código. Estilo dungeon crawler de tabuleiro.">
<meta name="theme-color" content="#24180f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Quarteirão Morto">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script>if(location.protocol.startsWith('http')&&!window.QM_APP){{const l=document.createElement('link');l.rel='manifest';l.href='icons/manifest.webmanifest';document.head.appendChild(l); navigator.serviceWorker?.register('sw.js').catch(()=>{{}});}}</script>
<style>
{css}</style>
</head>
<body>
<div id="app"></div>
<script>
'use strict';
{js}
</script>
<script async src="sons.js"></script>
</body>
</html>
'''
(r/'index.html').write_text(html,encoding='utf-8'); [shutil.copy(src/f,r/f) for f in ('sw.js','sons.js')]; print(len(html),'caracteres')
