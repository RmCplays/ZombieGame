// Gera os ícones do jogo (zumbi e dados) em icons/. Rode: node tools/icons.js
const path=require('path'), fs=require('fs');
const {chromium}=require('../test/pw');
const OUT=path.join(__dirname,'..','icons');
// modo: full (quadrado cheio), mask (margem de segurança p/ recorte redondo), frente/fundo (ícone adaptável do Android)
function desenha([size,modo]){
  const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d');
  const gr=(cx,cy,r0,r1,a,b)=>{ const g=x.createRadialGradient(cx,cy,r0,cx,cy,r1); g.addColorStop(0,a); g.addColorStop(1,b); return g; };
  const el=(cx,cy,rx,ry,f)=>{ x.fillStyle=f; x.beginPath(); x.ellipse(cx,cy,rx,ry,0,0,7); x.fill(); };
  if(modo!=='frente'){ x.fillStyle=gr(470,360,40,800,'#6f8259','#1d2617'); x.fillRect(0,0,1024,1024);
    x.fillStyle=gr(512,500,330,760,'#0000','#000a'); x.fillRect(0,0,1024,1024); }
  if(modo!=='fundo'){
    const k={full:1,mask:.78,frente:.58}[modo]; x.translate(512,512); x.scale(k,k); x.translate(-512,-512);
    for(const ex of [300,724]){ el(ex,355,188,188,gr(ex,364,100,188,'#0b1006ee','#0b100600')); el(ex,355,122,122,gr(ex-30,325,10,155,'#fff6a8','#b8921f')); }
    el(512,762,256,176,gr(512,762,115,256,'#0b1006cc','#0b100600')); el(512,756,208,128,gr(512,808,20,220,'#430d08','#0a0101'));
    const dado=(cx,cy,s,a,claro,escuro,n)=>{ x.save(); x.translate(cx,cy); x.rotate(a); x.shadowColor='#000b'; x.shadowBlur=34*k; x.shadowOffsetY=16*k;
      x.fillStyle=gr(-s*.25,-s*.3,4,s*1.1,claro,escuro); x.beginPath(); x.roundRect(-s/2,-s/2,s,s,s*.24); x.fill(); x.shadowColor='transparent';
      const q=s*.23, P={5:[[-q,-q],[q,-q],[0,0],[-q,q],[q,q]],6:[[-q,-q],[q,-q],[-q,0],[q,0],[-q,q],[q,q]]}[n];
      P.forEach(([a,b])=>el(a,b,s*.082,s*.082,'#f6ecd8')); x.restore(); };
    dado(222,806,186,-.24,'#cf3b2e','#74140d',6); dado(804,792,172,.3,'#cf3b2e','#74140d',5);
  }
  // reduz em etapas para não serrilhar
  let a=c; while(a.width/2>=size){ const h=document.createElement('canvas'); h.width=h.height=a.width/2; h.getContext('2d').drawImage(a,0,0,h.width,h.height); a=h; }
  const f=document.createElement('canvas'); f.width=f.height=size; const y=f.getContext('2d'); y.imageSmoothingQuality='high'; y.drawImage(a,0,0,size,size);
  return f.toDataURL();
}
(async()=>{ const b=await chromium.launch(), p=await b.newPage(); await p.setContent('<canvas></canvas>');
  const lista=[['icon-1024.png',1024,'full'],['icon-512.png',512,'full'],['icon-192.png',192,'full'],['apple-touch-icon.png',180,'full'],['favicon-32.png',32,'full'],
    ['maskable-512.png',512,'mask'],['android-foreground.png',432,'frente'],['android-background.png',432,'fundo']];
  for(const [nome,size,modo] of lista) fs.writeFileSync(path.join(OUT,nome),Buffer.from((await p.evaluate(desenha,[size,modo])).split(',')[1],'base64'));
  await b.close(); })();
