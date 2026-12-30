/* Jogar offline: com internet usa sempre a versão publicada e guarda uma cópia; sem internet abre a cópia. */
const CAIXA='quarteirao-morto';
const BASE=['./','sons.js','icons/manifest.webmanifest','icons/favicon-32.png','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CAIXA).then(c=>c.addAll(BASE))); });
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request, url=new URL(r.url);
  if(r.method!=='GET'||url.origin!==location.origin) return;
  const chave=r.mode==='navigate'?'./':r;
  e.respondWith((async()=>{
    const caixa=await caches.open(CAIXA);
    try{ const res=await fetch(r.url,{cache:'no-cache'}); if(res.ok) e.waitUntil(caixa.put(chave,res.clone())); return res; }
    catch(erro){ const copia=await caixa.match(chave); if(copia) return copia; throw erro; }
  })());
});
