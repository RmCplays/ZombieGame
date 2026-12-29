// amostra: armas, sobreviventes armados, zumbis e veículos
const {chromium}=require('./pw'), fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>console.log(m.text()));
await p.setContent('<canvas id=c></canvas>');
await p.addScriptTag({content:fs.readFileSync(__dirname+'/../src/mini.js','utf8')+';window.MINI=MINI'});
const url=await p.evaluate(()=>{ const t0=performance.now(), c=document.getElementById('c'); c.width=1080; c.height=1600; const x=c.getContext('2d');
  x.fillStyle='#23272a'; x.fillRect(0,0,1080,1600); x.fillStyle='#eee'; x.font='22px sans-serif'; x.textAlign='center';
  Object.keys(MINI.ITEMS).forEach((k,i)=>{ const px=(i%7)*154+17, py=((i/7)|0)*150+10; x.drawImage(MINI.icon(k).c,px,py,120,120); x.fillStyle='#eee'; x.fillText(k,px+60,py+138); });
  const w=[['machado'],['pistola'],['faca','bandagem'],['peDeCabra'],['frigideira','energetico'],['marreta'],['taco'],['besta','faca'],['katana','lanterna'],['smg','smg'],['fuzil'],['motosserra'],['precisao'],['escopeta'],['molotov','granada'],['rojao','facas']];
  w.forEach((e,i)=>{ MINI.draw(x,MINI.hero(i%8,e[0],e[1],i===8),135+(i%4)*270,800+((i/4)|0)*190,75); });
  ['car','ambulance','policecar','bus'].forEach((k,i)=>{ x.drawImage(MINI.car(k,0,i).c,i*270+10,1390,190,190); });
  console.log('ms '+Math.round(performance.now()-t0)); return c.toDataURL(); });
fs.writeFileSync('/tmp/mini/a.png',Buffer.from(url.split(',')[1],'base64'));console.log(err);await b.close()})();
