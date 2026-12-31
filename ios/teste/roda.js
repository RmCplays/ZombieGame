// Testa o app no simulador e tira as fotos da loja. Só no Mac: node ios/teste/roda.js <QuarteiraoMorto.app> <pasta de saída> [iphone|ipad]
const fs=require('fs'), path=require('path'), {execFileSync,spawnSync}=require('child_process'), {robo,acha}=require('../../tools/cenas');
const [app,saida]=process.argv.slice(2,4).map(p=>path.resolve(p)), so=process.argv[4], ID='com.quarteiraomorto.jogo';
const sim=(...a)=>execFileSync('xcrun',['simctl',...a],{encoding:'utf8',maxBuffer:1e8}), dorme=s=>spawnSync('sleep',[String(s)]);
const prova=fs.readFileSync(path.join(__dirname,'prova.js'),'utf8'); let ruim=0;
const todos=Object.entries(JSON.parse(sim('list','devices','available','-j')).devices).filter(([k])=>/iOS-/.test(k)).sort(([a],[b])=>b.localeCompare(a,'en',{numeric:true}));
const acha1=re=>{ for(const [k,l] of todos){ const d=l.find(d=>re.test(d.name)); if(d) return {...d,ios:k.split('.').pop()}; } throw new Error('sem simulador '+re); };
for(const [tipo,re,fotos] of [['iphone',/^iPhone \d+ Pro Max$/,'12345678'],['ipad',/^iPad Pro 13/,'1247']].filter(([t])=>!so||t===so)){
  const d=acha1(re); const t0=Date.now(), hora=()=>Math.round((Date.now()-t0)/1000)+' s'; console.log('==',d.name,d.ios); sim('boot',d.udid); sim('bootstatus',d.udid,'-b'); console.log('simulador ligado',hora());
  const roda=(fase,lang,segundos=240)=>{
    const dir=path.join(saida,lang,tipo), js=path.join(saida,'prova.js'); fs.mkdirSync(dir,{recursive:true}); fs.rmSync(dir+'/resultado.json',{force:true});
    fs.writeFileSync(js,`const FASE=${JSON.stringify(fase)}, FOTOS=${JSON.stringify(fotos)}, IDIOMA='${lang}', TELEFONE=${tipo==='iphone'};\n${robo}\nconst acha=${acha};\n${prova}`);
    execFileSync('xcrun',['simctl','launch','--terminate-running-process',d.udid,ID,'-AppleLanguages',lang==='pt'?'(pt-BR)':'(en)','-AppleLocale',lang==='pt'?'pt_BR':'en_US'],{env:{...process.env,SIMCTL_CHILD_QM_TESTE:js,SIMCTL_CHILD_QM_SAIDA:dir},stdio:'inherit'});
    for(let i=0;i<segundos&&!fs.existsSync(dir+'/resultado.json');i++) dorme(1); dorme(.3);
    const r=fs.existsSync(dir+'/resultado.json')?JSON.parse(fs.readFileSync(dir+'/resultado.json','utf8')):{'terminou a tempo':'FALHOU'};
    for(const [n,v] of Object.entries(r)){ if(n.startsWith('info')){ console.log(tipo,lang,n,v); continue; } if(v!==true) ruim++; console.log(v===true?'ok':'FALHOU',`${tipo} ${lang} ${fase}: ${n}`,v===true?'':v); }
    console.log('fim de',fase,lang,hora());
    if(!fs.existsSync(dir+'/resultado.json')){ sim('io',d.udid,'screenshot',path.join(dir,'travou-'+fase+'.png')); console.log('parou: a página não respondeu em',segundos,'s'); process.exit(1); } };
  sim('install',d.udid,app); roda('abre','pt'); sim('io',d.udid,'screenshot',path.join(saida,tipo+'-tela.png'));
  sim('launch',d.udid,'com.apple.Preferences'); dorme(4); sim('terminate',d.udid,ID); roda('volta','pt'); // ir para outro app grava a cópia
  sim('terminate',d.udid,ID); const dados=sim('get_app_container',d.udid,ID,'data').trim();
  const copia=dados+'/Library/Application Support/gravacoes.json'; if(!fs.existsSync(copia)){ ruim++; console.log('FALHOU',tipo,'cópia das gravações não existe'); }
  fs.rmSync(dados+'/Library/WebKit',{recursive:true,force:true}); console.log('localStorage apagado'); roda('volta','pt');
  roda('fotos','pt'); roda('fotos','en'); sim('terminate',d.udid,ID); sim('uninstall',d.udid,ID); sim('install',d.udid,app); roda('abre','en'); sim('shutdown',d.udid);
}
console.log(ruim?ruim+' FALHOU':'tudo certo'); process.exitCode=ruim?1:0;
