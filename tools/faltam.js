// lista textos T('...') sem tradução em src/i18n.js (saída vazia = tudo certo)
const fs=require('fs'), dir=__dirname+'/../src/';
const i=fs.readFileSync(dir+'i18n.js','utf8');
eval(i.slice(i.indexOf('const DICT_ROWS'), i.indexOf('\n];')+3).replace('const DICT_ROWS','global.R'));
const have=new Set(R.map(r=>r[0])), miss=new Set();
for(const f of ['ui.js','lobby.js','engine.js']) for(const m of fs.readFileSync(dir+f,'utf8').matchAll(/\bT\(\s*'((?:[^'\\]|\\.)*)'/g)) if(!have.has(m[1])) miss.add(m[1]);
console.log([...miss].join('\n'));
