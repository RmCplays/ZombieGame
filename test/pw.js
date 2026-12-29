// playwright instalado no projeto (npm install) ou global; cria as pastas dos prints
const fs=require('fs'), {execSync}=require('child_process');
for(const d of ['/tmp/i18n','/tmp/mini']) fs.mkdirSync(d,{recursive:true});
let p; try{ p=require('playwright'); }catch(e){ p=require(execSync('npm root -g').toString().trim()+'/playwright'); }
module.exports=p;
