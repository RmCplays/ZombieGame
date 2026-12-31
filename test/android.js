// app de Android num aparelho (ou simulador) ligado pelo adb: node test/android.js [pasta das fotos]. Precisa da versão de teste: cd android && gradle assembleDebug
const {execFileSync}=require('child_process'), fs=require('fs'), path=require('path'), OUT=process.argv[2]||'/tmp/android', PKG='com.quarteiraomorto.jogo';
const APK=path.join(__dirname,'../android/app/build/outputs/apk/debug/app-debug.apk'), espera=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>execFileSync('adb',a,{maxBuffer:1e8}), sh=c=>String(adb('shell',c)).trim(), falhas=[];
const ok=(n,v)=>{ console.log((v?'ok ':'FALHOU ')+n); if(!v){ falhas.push(n); process.exitCode=1; } if(process.env.CI) console.log(`::${v?'notice':'error'}::${v?'ok':'FALHOU'} ${n}`); };
const foto=async n=>{ await espera(process.env.CI?5000:800); fs.writeFileSync(path.join(OUT,n+'.png'),adb('exec-out','screencap','-p')); }; // o simulador sem placa de vídeo demora a pintar
const foco=()=>/mCurrentFocus=(.*)/.exec(sh('dumpsys window | grep mCurrentFocus'))?.[1]||'', naFrente=()=>foco().includes(PKG);
const ate=async(f,ms=15000)=>{ const t=Date.now(); for(;;){ let v; try{ v=await f(); }catch(e){} if(v||Date.now()-t>ms) return v; await espera(400); } };
const abre=()=>sh(`am start -W -n ${PKG}/.Jogo`), voltar=async()=>{ sh('input keyevent 4'); await espera(1200); };
(async()=>{
  fs.mkdirSync(OUT,{recursive:true}); const api=+sh('getprop ro.build.version.sdk'); console.log('Android API',api);
  adb('install','-r',APK); sh(`pm clear ${PKG}`); sh('logcat -c || true'); abre(); ok('abre',await ate(naFrente,40000)); await espera(1500); fs.writeFileSync(path.join(OUT,'0-abrindo.png'),adb('exec-out','screencap','-p')); await espera(12000); await foto('1-abriu');
  const velho=await ate(()=>{ sh('uiautomator dump /sdcard/t.xml'); return sh('cat /sdcard/t.xml').includes('System WebView'); },6000);
  if(velho){ console.log('WebView antigo:',sh('dumpsys webviewupdate | grep "Current WebView package"')); ok('WebView antigo demais: o app explica o que atualizar',true); await voltar(); await voltar(); ok('voltar sai do app',!naFrente()); ok('sem queda',!/FATAL EXCEPTION/.test(sh('logcat -d -b crash'))); return; }
  const {_android}=require('playwright'); let [d]=await _android.devices(), p;
  const liga=async()=>{ let w; for(let i=0;!w;i++) try{ w=await d.webView({pkg:PKG}); }catch(e){ if(i>1||!naFrente()) throw e; console.log('a ferramenta não achou a página; ligando de novo'); await d.close(); [d]=await _android.devices(); } // às vezes o Playwright perde o aviso de que a página abriu
    p=await w.page(); p.setDefaultTimeout(20000); await p.waitForFunction(()=>typeof voltarTela==='function'); };
  const ev=f=>p.evaluate(f), tem=s=>p.evaluate(s=>!!document.querySelector(s),s), clica=s=>p.evaluate(s=>document.querySelector(s).click(),s);
  await liga(); console.log(await ev(()=>[VERSAO,navigator.userAgent,innerWidth+'x'+innerHeight,devicePixelRatio].join(' | ')));
  const pinta=()=>ev(()=>performance.getEntriesByType('paint').map(e=>e.name+' '+Math.round(e.startTime)+' ms').join(', ')+' | carregou em '+Math.round(performance.timing.loadEventEnd-performance.timing.navigationStart)+' ms'); console.log('primeira abertura:',await pinta(),'|',sh('logcat -d | grep "Displayed '+PKG+'"').split('ActivityTaskManager:').pop());
  await ev(()=>{ document.getElementById('splash')?.remove(); closeTutorial(); }); ok('sabe que está no app',await ev(()=>window.QM_APP==='android'&&location.origin==='https://localhost'));
  ok('gravações carregam',await ate(()=>ev(()=>typeof SONS==='object'))); ok('nada de rolagem no menu',await ev(()=>{ const s=document.querySelector('.screen'); return s.scrollHeight<=s.clientHeight+1; })); await foto('2-menu');
  await clica('#cfg'); ok('configurações com a política',await tem('.priv')); await foto('3-config'); await voltar(); ok('voltar fecha as configurações',!(await tem('.modal'))&&naFrente());
  await clica('#create'); await espera(500); const h0=await ev(()=>innerHeight); const c=await ev(()=>{ const r=$('nick').getBoundingClientRect(); return [(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio]; });
  const ins=/bounds="\[(\d+),(\d+)\]/.exec((sh('uiautomator dump /sdcard/t.xml'),sh('cat /sdcard/t.xml').split('<node').find(n=>n.includes('class="android.webkit.WebView"'))||''))||[0,0,0]; console.log('jogo começa em',ins[1],ins[2]);
  sh(`input tap ${Math.round(c[0]+ +ins[1])} ${Math.round(c[1]+ +ins[2])}`); await espera(2500); await foto('4-teclado');
  const tec=/mInputShown=true/.test(sh('dumpsys input_method | grep mInputShown')); if(tec) ok('o jogo encolhe com o teclado aberto',await ev(()=>innerHeight)<h0-80); else console.log('teclado não apareceu no simulador: não conferido');
  sh('input text Ana'); await espera(800); ok('dá para digitar o apelido',(await ev(()=>$('nick').value)).toLowerCase()==='ana'); if(tec) await voltar(); ok('voltar só fecha o teclado',await tem('#nick'));
  await clica('#mk'); const cod=await ate(()=>ev(()=>document.querySelector('.code')?.textContent),30000); ok('abre sala no servidor de verdade',/^[A-Z0-9]{5}$/.test(cod||'')); await foto('5-sala'); await voltar(); ok('voltar sai da sala',await tem('#solo'));
  await ev(()=>{ startGame({level:0,seed:7,regra:4,team:[0,1,2,5].map(c=>({char:c,owner:null}))}); closeIntro(); }); await espera(2500); await foto('6-partida');
  const v=await ev(()=>new Promise(r=>{ let n=0,t0=performance.now(); const f=t=>{ n++; t-t0>2000?r(Math.round(n/2)):requestAnimationFrame(f); }; requestAnimationFrame(f); })); console.log('quadros por segundo (simulador):',v);
  await voltar(); ok('voltar abre a pausa',await tem('.modal [data-x="2"]')); await voltar(); ok('voltar fecha a pausa',!(await tem('.modal'))&&await tem('#cv'));
  await ev(()=>{ act({t:'end',s:activeOf(S.g).i}); }); await espera(1000); const n=await ev(()=>S.acts.length);
  sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); await espera(3500); ok('deitar o aparelho não reinicia a partida',await ev(()=>innerWidth>innerHeight&&!!S?.g)&&await ev(()=>S.acts.length)===n); await foto('7-deitado'); sh('settings put system user_rotation 0'); await espera(3000);
  sh('input keyevent 3'); await espera(2500); ok('sai para a tela inicial',!naFrente()); abre(); await espera(1500); ok('volta para a mesma partida',await ev(()=>S?.acts.length)===n);
  sh('input keyevent 3'); await espera(1500); sh(`am force-stop ${PKG}`); await d.close(); sh('cmd connectivity airplane-mode enable || true'); sh('svc wifi disable; svc data disable'); await espera(1500); abre(); await espera(4000);
  [d]=await _android.devices(); await liga(); console.log('segunda abertura:',await pinta()); ok('abre sem internet e oferece continuar a partida salva',await ate(()=>tem('#cont'))); await foto('8-sem-internet'); await ev(()=>document.getElementById('splash')?.remove());
  sh('cmd connectivity airplane-mode disable || true; svc wifi enable; svc data enable'); await clica('#cont'); await espera(1500); ok('continua do mesmo ponto',await ev(()=>S?.acts.length)===n); await ev(()=>{ closeModal(); menu(); });
  await voltar(); ok('no menu, voltar sai do app sem fechar o processo',!naFrente()&&!!sh(`pidof ${PKG}`)); abre(); await espera(1500);
  await clica('#cfg'); await clica('.priv'); await espera(4000); ok('a política abre fora do jogo',!naFrente()&&await tem('#solo')); await foto('9-politica');
  ok('sem queda',!sh('logcat -d -b crash').includes(PKG)); await d.close();
})().catch(e=>ok('teste interrompido: '+String(e.message).split('\n')[0],false)).finally(()=>{ console.log('falhas',falhas); setTimeout(()=>process.exit(),500); });
