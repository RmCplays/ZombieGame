// abre com o servidor no ar, desliga o servidor e abre de novo
const {chromium}=require('./pw'), http=require('http'), fs=require('fs'), path=require('path');
const dist=path.join(__dirname,'..'), tipo={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{ let f=decodeURIComponent(q.url.split('?')[0]); if(f.endsWith('/')) f+='index.html'; try{ const d=fs.readFileSync(path.join(dist,f)); r.writeHead(200,{'content-type':tipo[path.extname(f)]||'application/octet-stream'}); r.end(d); }catch(e){ r.writeHead(404); r.end(); } });
(async()=>{ await new Promise(ok=>srv.listen(8766,ok)); const b=await chromium.launch(), p=await b.newPage({locale:'pt-BR'}), err=[]; p.on('pageerror',e=>err.push(e.message));
await p.goto('http://localhost:8766/'); await p.evaluate(()=>navigator.serviceWorker.ready); await p.waitForTimeout(1500);
srv.closeAllConnections(); await new Promise(ok=>srv.close(ok));
await p.reload(); await p.waitForTimeout(800);
console.log('sem servidor:',await p.evaluate(()=>[VERSAO,!!document.getElementById('create'),LEVELS.length,typeof SONS==='object'?'com gravações':'FALHOU: sem gravações']));
await p.evaluate(()=>{ document.getElementById('splash')?.remove(); startGame({level:0,seed:3,pausa:true,team:[{char:0}]}); });
console.log('partida:',await p.evaluate(()=>!!document.getElementById('cv')),'erros',err); await b.close(); })();
