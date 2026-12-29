// robô "correr reto": nunca ataca nem busca
const fs=require('fs'), path=require('path'), vm=require('vm');
const sim=fs.readFileSync(path.join(__dirname,'sim.js'),'utf8')
  .replace('for(let sl=0;sl<2&&!ok;sl++)','for(let sl=0;sl<0;sl++)').replace('const m=molotovSlots(s);','const m=null;').replace('<.3) ok','<0) ok');
new Function('require','__dirname','process',sim)(require,__dirname,process);
