# Copia o jogo da raiz para ios/www e escreve a versão. Rode antes de abrir ou compilar o projeto: python3 ios/prepara.py
import os, pathlib, re, shutil
ios=pathlib.Path(__file__).resolve().parent; raiz=ios.parent; www=ios/'www'
shutil.rmtree(www,ignore_errors=True); (www/'icons').mkdir(parents=True)
html=(raiz/'index.html').read_text(encoding='utf-8'); marca='<head>\n'
if html.count(marca)!=1: raise SystemExit('index.html mudou: não achei <head>')
(www/'index.html').write_text(html.replace(marca,marca+"<script>window.QM_APP='ios'</script>\n"),encoding='utf-8')
shutil.copy(raiz/'sons.js',www); shutil.copy(raiz/'android/app/peerjs.min.js',www)
for f in ('favicon-32.png','icon-192.png','apple-touch-icon.png'): shutil.copy(raiz/'icons'/f,www/'icons')
v=re.search(r"VERSAO = '(\d+)\.(\d+)\.(\d+)'",(raiz/'src/data.js').read_text(encoding='utf-8')).groups()
n=int(v[0])*1000000+int(v[1])*1000+int(v[2]); envio=os.environ.get('QM_ENVIO') # QM_ENVIO: número do envio, para mandar a mesma versão mais de uma vez
(ios/'Versao.xcconfig').write_text(f"MARKETING_VERSION = {'.'.join(v)}\nCURRENT_PROJECT_VERSION = {n}{'.'+envio if envio else ''}\n")
print('.'.join(v),n)
