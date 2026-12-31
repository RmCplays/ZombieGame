/* Quarteirão Morto — dados do jogo (personagens, itens, fases). Edite aqui para balancear. */
const VERSAO = '0.1.78';
const ITEMS = {
  // corpo a corpo: dice, acc (acerta com X+), dmg, noisy, door ('quiet'|'loud')
  faca:      {n:'Faca',          i:'🔪', k:'melee', dice:1, acc:4, dmg:1},
  peDeCabra: {n:'Pé de cabra',   i:'🪝', k:'melee', dice:1, acc:4, dmg:1, door:'quiet'},
  machado:   {n:'Machado',       i:'🪓', k:'melee', dice:1, acc:4, dmg:2, door:'loud'},
  taco:      {n:'Taco',          i:'🏏', k:'melee', dice:1, acc:3, dmg:1},
  frigideira:{n:'Frigideira',    i:'🍳', k:'melee', dice:1, acc:5, dmg:1},
  marreta:   {n:'Marreta',       i:'🔨', k:'melee', dice:1, acc:3, dmg:2, door:'loud', noisy:true},
  facao:     {n:'Facão',         i:'🗡️', k:'melee', dice:2, acc:4, dmg:1, dual:true},
  katana:    {n:'Katana',        i:'⚔️', k:'melee', dice:3, acc:4, dmg:1},
  motosserra:{n:'Motosserra',    i:'🪚', k:'melee', dice:5, acc:5, dmg:2, noisy:true, door:'loud'},
  // armas de fogo / distância: min-max de alcance
  pistola:   {n:'Pistola',       i:'🔫', k:'ranged', min:0, max:1, dice:1, acc:4, dmg:1, noisy:true, dual:true},
  smg:       {n:'Submetralhadora',i:'🔫',k:'ranged', min:0, max:1, dice:3, acc:5, dmg:1, noisy:true, dual:true},
  escopeta:  {n:'Escopeta',      i:'💥', k:'ranged', min:0, max:1, dice:2, acc:4, dmg:2, noisy:true},
  serrada:   {n:'Cano serrado',  i:'💥', k:'ranged', min:0, max:1, dice:2, acc:3, dmg:1, noisy:true, dual:true},
  fuzil:     {n:'Fuzil',         i:'🎖️', k:'ranged', min:0, max:3, dice:3, acc:4, dmg:1, noisy:true},
  precisao:  {n:'Rifle de precisão',i:'🎯',k:'ranged',min:1, max:3, dice:1, acc:3, dmg:2, noisy:true},
  besta:     {n:'Besta',         i:'🏹', k:'ranged', min:1, max:2, dice:2, acc:4, dmg:2},
  // arremessáveis
  facas:     {n:'Facas de arremesso',i:'✴️',k:'throw', min:0, max:1, desc:'2 dados 4+, dano 1, silencioso. Uso único.'},
  granada:   {n:'Granada',       i:'💣', k:'throw', min:0, max:1, desc:'Explode a casa: mata qualquer zumbi, até o Colosso, e fere aliados.'},
  molotov:   {n:'Molotov',       i:'🔥', k:'throw', min:0, max:1, desc:'Queima tudo na zona, até o Colosso e aliados.'},
  rojao:     {n:'Rojão',         i:'🎆', k:'throw', min:1, max:3, desc:'Faz muito barulho longe e atrai zumbis.'},
  // consumíveis e outros
  bandagem:  {n:'Bandagem',      i:'🩹', k:'use', desc:'Recupera 1 de vida.'},
  medkit:    {n:'Kit médico',    i:'🧰', k:'use', desc:'Recupera toda a vida.'},
  energetico:{n:'Energético',    i:'🥤', k:'use', desc:'+2 ações neste turno.'},
  colete:    {n:'Colete',        i:'🦺', k:'armor', desc:'Vista no espaço de armadura: anula 1 de dano e se quebra.'},
  lanterna:  {n:'Lanterna',      i:'🔦', k:'passive', desc:'Na mão: a busca acha 2 itens.'},
  gasolina:  {n:'Gasolina',      i:'⛽', k:'part', desc:'Com uma garrafa vira Molotov.'},
  garrafa:   {n:'Garrafa',       i:'🍾', k:'part', desc:'Com gasolina vira Molotov.'},
};
// baralho de busca: 60 cartas, com proporções próprias do jogo.
// 'susto' não é item: um zumbi lerdo aparece na casa de quem procurou.
const DECK = {susto:5, pistola:3,smg:3,escopeta:3,besta:3,serrada:2,fuzil:1,precisao:1,
  machado:3,faca:3,peDeCabra:2,taco:2,frigideira:2,facao:2,katana:1,marreta:1,motosserra:1,
  gasolina:3,garrafa:3,molotov:1,granada:1,facas:2,rojao:2, bandagem:4,energetico:2,colete:2,medkit:1,lanterna:1};
// baralho das partidas começadas antes da regra 4 (o jogo é refeito pela lista de ações, então ele não pode mudar)
const DECK3 = {susto:4, pistola:1,peDeCabra:1,machado:1,taco:1,frigideira:1,faca:2,facao:4,katana:2,motosserra:1,marreta:1,
  serrada:4,escopeta:2,precisao:2,smg:2,fuzil:1,besta:1, molotov:1,gasolina:2,garrafa:2,granada:1,facas:2,rojao:2,
  bandagem:3,energetico:2,medkit:1,colete:2,lanterna:2};

const SKILLS = {
  porteiro:   {n:'Arrombador',        d:'Abrir portas não gasta ação.'},
  atirador:   {n:'Dedo leve', d:'Rola 1 dado a mais com armas de distância.'},
  medico:     {n:'Socorrista',        d:'1x por turno cura 1 de um aliado na zona (ou de si), sem gastar ação.'},
  livreMov:   {n:'Passo leve',  d:'1 movimento grátis por turno.'},
  vasculha:   {n:'Vasculhadora',      d:'A busca encontra 2 itens.'},
  duro:       {n:'Casca grossa',      d:'Vida máxima +1.'},
  liso:       {n:'Sai de fininho',      d:'Pode sair de casas que têm zumbis.'},
  mira:       {n:'Olho de águia',   d:'Escolhe os alvos e nunca acerta aliados.'},
  dadoCorpo:  {n:'Braço solto', d:'Rola 1 dado a mais corpo a corpo.'},
  danoCorpo:  {n:'Mão pesada', d:'Golpes causam +1 de dano.'},
  danoTiro:   {n:'Chumbo grosso',   d:'Disparos causam +1 de dano.'},
  precCorpo:  {n:'Golpe firme', d:'Soma 1 a cada dado corpo a corpo.'},
  precTiro:   {n:'Pulso firme',   d:'Soma 1 a cada dado à distância.'},
  livreCorpo: {n:'Golpe de sobra',      d:'1 ataque corpo a corpo grátis por turno.'},
  livreTiro:  {n:'Tiro de sobra',    d:'1 ataque à distância grátis por turno.'},
  livreBusca: {n:'Faro fino',      d:'1 busca grátis por turno.'},
  sorte:      {n:'Segunda chance',             d:'Rola de novo, uma vez, os dados que errarem.'},
  acaoExtra:  {n:'Fôlego extra',           d:'Uma ação a mais por turno.'},
};

// blue = habilidade inicial. Calejado escolhe 1 de 3 (cal), Veterano ganha +1 ação, Lenda escolhe 1 de 2 (lenda).
// orange e red são as escolhas das partidas começadas antes da regra 4.
const CHARS = [
  {id:'rafa', n:'Rafa',     role:'Bombeira',   color:'#e5533d', start:['machado'],            blue:'porteiro', cal:['dadoCorpo','livreMov','sorte'], lenda:['danoCorpo','acaoExtra'], orange:['dadoCorpo','livreMov'],  red:['danoCorpo','sorte','acaoExtra']},
  {id:'nunes',n:'Nunes',    role:'Policial',   color:'#4a7fd6', start:['pistola'],            blue:'atirador', cal:['precTiro','livreTiro','duro'], lenda:['danoTiro','acaoExtra'], orange:['precTiro','livreTiro'],  red:['danoTiro','duro','acaoExtra']},
  {id:'lia',  n:'Dra. Lia', role:'Médica',     color:'#39b59a', start:['faca','bandagem'],    blue:'medico', cal:['livreBusca','liso','livreMov'], lenda:['sorte','acaoExtra'],   orange:['livreBusca','liso'],     red:['sorte','livreMov','acaoExtra']},
  {id:'tito', n:'Tito',     role:'Entregador', color:'#e8a22a', start:['peDeCabra'],          blue:'livreMov', cal:['liso','livreCorpo','livreBusca'], lenda:['dadoCorpo','acaoExtra'], orange:['liso','livreCorpo'],     red:['dadoCorpo','livreBusca','acaoExtra']},
  {id:'cida', n:'Dona Cida',role:'Merendeira', color:'#c764b8', start:['frigideira'], blue:'vasculha', cal:['precCorpo','duro','sorte'], lenda:['livreCorpo','danoCorpo'], orange:['precCorpo','duro'],  red:['livreCorpo','danoCorpo','sorte']},
  {id:'marcao',n:'Marcão',  role:'Pedreiro',   color:'#9b7653', start:['peDeCabra'],            blue:'duro', cal:['precCorpo','porteiro','dadoCorpo'], lenda:['danoCorpo','livreCorpo'],     orange:['precCorpo','porteiro'],  red:['danoCorpo','dadoCorpo','livreCorpo']},
  {id:'bia',  n:'Bia',      role:'Atleta',     color:'#8bc34a', start:['taco'],               blue:'liso', cal:['livreMov','dadoCorpo','sorte'], lenda:['livreCorpo','acaoExtra'],     orange:['livreMov','dadoCorpo'],  red:['livreCorpo','sorte','acaoExtra']},
  {id:'jorge',n:'Seu Jorge',role:'Vigia',      color:'#8f8fd9', start:['pistola'],       blue:'mira', cal:['precTiro','atirador','livreTiro'], lenda:['danoTiro','acaoExtra'],     orange:['precTiro','atirador'],   red:['danoTiro','livreTiro','acaoExtra']},
];

const ZTYPES = {
  w:{n:'Lerdo',       hp:1, dmg:1, xp:1, acts:1, max:35, prio:2},
  r:{n:'Ligeiro',    hp:1, dmg:1, xp:1, acts:2, max:14, prio:3},
  b:{n:'Parrudo',      hp:2, dmg:2, xp:1, acts:1, max:10, prio:1},
  a:{n:'Colosso',  hp:3, dmg:3, xp:5, acts:1, max:1,  prio:1},
};

/* Cada fase tem planta própria, desenhada à mão (até 13x13).
   map: '.' área aberta · '#' obstáculo · letra = interior (minúscula = porta para fora) · E saída · @ início
   (as entradas de zumbis são espalhadas automaticamente: ver placeSpawns em engine.js)
   walls: paredes internas ['v',x,y0,y1,[vãos]] (à esquerda da coluna x) ou ['h',y,x0,x1,[vãos]] (acima da linha y)
   floors/blocks: [tipo,x,y,largura,altura] · deco: [tipo,x,y,giro]  (floors, blocks e deco são só visuais) */

/* plantas circulares: interior em anel em volta de (6,6) */
function anel(rMin,rMax,marks){
  const g=Array.from({length:13},(_,y)=>Array.from({length:13},(_,x)=>{ const d=Math.hypot(x-6,y-6); return d>=rMin&&d<=rMax?'A':'.'; }));
  for(const [ch,list] of Object.entries(marks)) for(const [x,y] of list) g[y][x]=ch;
  return g.map(r=>r.join(''));
}
/* parede circular de raio r, com vãos nas casas indicadas */
function paredeRedonda(r,vaos){
  const w=[], dentro=(x,y)=>Math.hypot(x-6,y-6)<=r, livre=(x,y)=>vaos.some(v=>v[0]===x&&v[1]===y);
  for(let y=0;y<13;y++) for(let x=0;x<13;x++){
    if(x<12&&dentro(x,y)!==dentro(x+1,y)&&!livre(x,y)&&!livre(x+1,y)) w.push(['v',x+1,y,y]);
    if(y<12&&dentro(x,y)!==dentro(x,y+1)&&!livre(x,y)&&!livre(x,y+1)) w.push(['h',y+1,x,x]);
  }
  return w;
}
const fila = (t,x,y,n,dx,dy,r) => Array.from({length:n},(_,i)=>[t,x+i*dx,y+i*dy,r||0]);

const LEVELS = [
 {name:'Rua das Acácias', theme:'suburbio', brief:'O alarme tocou. Ache a chave da van em uma das casas e chegue até ela.',
  goal:{collect:1, exit:true}, types:'wr', threat:1,
  map:['E..........',
       '.AAAA...BB.',
       '.AAAa...bB.',
       '.aA.....BB.',
       '...........',
       '...........',
       '.CC.CC.....',
       '.Cc.cC..Dd.',
       '.CCcCC..DD.',
       '...........',
       '.....@.....'],
  walls:[['h',3,1,2,[2]],['v',3,1,2,[2]]],
  floors:[['grass',0,0,7,4],['grass',7,0,4,4],['grass',0,6,7,4],['grass',7,6,4,4],['sidewalk',0,4,11,2],['road',0,4,11,2],['road',6,0,1,11],['path',3,6,1,2],['sidewalk',0,10,11,1]],
  blocks:[],
  deco:[['crosswalk',4,4],['crosswalk',4,5],['car',2,4,1],['car',9,5,1],['car',6,8,0],['tree',5,1],['tree',0,2],['tree',10,8],['tree',7,9],['mailbox',5,3],['trash',0,6],['trash',10,3],
        ...fila('fence',0,9,3,1,0),...fila('fence',7,9,4,1,0),['bush',3,6],['bush',3,7],['swing',7,2],['cone',6,3],['cone',6,6]],
  obj:[[9,1]], objName:'Chave da van'},

 {name:'Posto Beira-Estrada', theme:'posto', brief:'A van está sem combustível. Pegue 2 galões e fuja.',
  goal:{collect:2, exit:true}, types:'wr', threat:0,
  map:['..........E',
       '.AAAAA.....',
       '.AAAAa.....',
       '.Aa....#.#.',
       '...........',
       '.......#.#.',
       '##.........',
       '##.....BBB.',
       '.......bBB.',
       '.......BBB.',
       '@..........'],
  walls:[['v',4,1,2,[2]]],
  floors:[['concrete',0,0,11,9],['canopy',6,2,5,5],['road',0,9,11,2],['oil',7,7,3,3]],
  blocks:[['pump',7,3,1,1],['pump',9,3,1,1],['pump',7,5,1,1],['pump',9,5,1,1],['truck',0,6,2,2]],
  deco:[['shelf',2,1,1],['shelf',3,1,1],['register',5,1],['cooler',1,1],['tools',9,9],['lift',8,8],['tires',9,7],['tires',0,4],['cone',6,3],['cone',6,4],['cone',6,5],
        ['car',8,4,0],['car',4,5,1],['sign',0,2],['barrel',10,6],['barrel',5,7],['car',3,9,1],['crosswalk',5,9],['cone',2,10]],
  obj:[[1,1],[9,9]], objName:'Galão'},

 {name:'Mercadinho Central', theme:'mercado', brief:'O abrigo precisa de comida. Recolha 3 caixas e saia.',
  goal:{collect:3, exit:true}, types:'wrb', threat:2,
  map:['.....E.....',
       '.AAAAaAAAA.',
       '.A##AAA##A.',
       '.AAAAAAAAA.',
       '.a##AAA##a.',
       '.AAAAAAAAA.',
       '.AAAaaAAAA.',
       '...........',
       '..#.....#..',
       '...........',
       '.....@.....'],
  walls:[['v',4,6,6],['v',7,6,6]],
  floors:[['checker',1,1,9,6],['coldfloor',4,1,3,1],['parking',0,7,11,4]],
  blocks:[['shelfFood',2,2,2,1],['shelfFood',7,2,2,1],['shelfFood',2,4,2,1],['shelfFood',7,4,2,1],['dumpster',2,8,1,1],['dumpster',8,8,1,1]],
  deco:[['register',2,6],['register',3,6],['register',7,6],['register',8,6],['cooler',4,1],['cooler',6,1],['fruit',4,3],['fruit',6,3],['fruit',5,4],
        ['cart',5,7],['cart',3,9],['cart',8,7],['car',1,9,0],['car',9,9,0],['car',7,9,0],['crosswalk',4,7],['crosswalk',5,7],['lamp',0,7],['lamp',10,7]],
  obj:[[1,1],[9,1],[9,5]], objName:'Suprimentos'},

 {name:'Escola Municipal', theme:'escola', brief:'Há 3 crianças escondidas. Encontre todas e leve o grupo à saída.',
  goal:{collect:3, exit:true}, types:'wrb', threat:2,
  map:['............E',
       '.AAAAAAAAAAA.',
       '.AAAAAAAAAAA.',
       '.AAAAAAAAAAA.',
       '.aAAAAAAAAAA.',
       '.AAAAAAAAAAa.',
       '.AAAAAAAAAAA.',
       '.AAAAAAAAAAA.',
       '.AAAAAaAAAAA.',
       '.............',
       '.............',
       '.............',
       '......@......'],
  walls:[['h',4,1,11,[2,6,9]],['h',6,1,11,[3,7,10]],['v',5,1,3],['v',9,1,3],['v',5,6,8],['v',9,6,8]],
  floors:[['wood',1,1,11,3],['lino',1,4,11,2],['wood',1,6,11,3],['grass',0,9,13,4],['court',1,9,5,3],['path',6,9,1,4]],
  blocks:[],
  deco:[['board',2,1],['board',6,1],['board',10,1],['board',2,8,2],['board',10,8,2],
        ...[1,2,3].flatMap(x=>[['desk',x+.0,2],['desk',x,3]]),...[6,7].flatMap(x=>[['desk',x,2],['desk',x,3]]),['desk',10,2],['desk',11,2],['desk',10,3],
        ...[2,3].flatMap(x=>[['desk',x,6],['desk',x,7]]),['bookcase',6,7],['bookcase',7,7],['bookcase',8,7],['globe',8,6],['desk',10,7],['desk',11,7],
        ['locker',4,4],['locker',5,4],['locker',8,4],['locker',11,4],['locker',1,5,2],['locker',5,5,2],['locker',6,5,2],['locker',9,5,2],
        ['hoop',1,10,3],['hoop',5,10,1],['bench',8,10],['bench',10,10],['tree',9,11],['tree',11,9],['tree',0,9],['bus',9,12,1]],
  obj:[[2,1],[10,2],[2,7]], objName:'Criança'},

 {name:'Hospital Abandonado', theme:'hospital', brief:'Recupere 4 kits de antibióticos: salas de cirurgia, farmácia e enfermaria.',
  goal:{collect:4, exit:true}, types:'wrb', threat:2,
  map:['.............',
       '.AAAAAAAAAAA.',
       '.aAAAAAAAAAa.',
       '.AAAAAaAAAAA.',
       '.AAAA...AAAA.',
       '.AAAA...AAAA.',
       'EAAAA...AAAA.',
       '.AAAA...AAAA.',
       '.AAAa...aAAA.',
       '.AAAA...AAAA.',
       '.............',
       '.............',
       '......@......'],
  walls:[['v',5,1,3,[2]],['v',8,1,3,[2]],['h',4,1,4,[2]],['h',7,1,4,[3]],['h',4,8,11,[10]],['h',7,8,11,[9]]],
  floors:[['surgery',1,1,4,3],['surgery',8,1,4,3],['reception',5,1,3,3],['whitetile',1,4,4,6],['whitetile',8,4,4,6],['ambulancebay',5,4,3,6],['road',0,10,13,2]],
  blocks:[],
  deco:[['surgery',2,2],['surgery',9,2],['lampo',3,2],['lampo',10,2],['monitor',1,1],['monitor',11,1],['cabinet',4,1],['cabinet',8,1],['meds',4,3],['meds',8,3],
        ['register',6,1],['bench',5,3],['bench',7,3],
        ['bed',1,4,1],['bed',1,5,1],['bed',1,6,1],['bed',4,4,1],['bed',4,6,1],['cabinet',1,7],['cabinet',1,9],['meds',2,9],['meds',3,9],['cabinet',4,9],
        ['bed',11,4,1],['bed',11,5,1],['bed',11,6,1],['bed',8,5,1],['bed',8,6,1],['iv',10,5],['iv',2,5],['bed',9,9],['bed',11,9],['wheelchair',10,8],['meds',11,7],
        ['ambulance',5,6,0],['ambulance',7,7,0],['stretcher',6,4],['cross',6,9],['cone',5,9],['car',2,11,1],['crosswalk',6,10],['crosswalk',6,11],['lamp',0,10]],
  obj:[[1,2],[11,2],[2,8],[10,7]], objName:'Antibiótico'},

 {name:'Delegacia do Bairro', theme:'delegacia', brief:'Elimine 20 zumbis, pegue o rádio nas celas e saia.',
  goal:{kills:20, collect:1, exit:true}, types:'wrb', threat:2,
  map:['.....E.....',
       '.AAAAAAAAA.',
       '.AAAAAAAAA.',
       '.AAAAAAAAa.',
       '.aAAAAAAAA.',
       '.AAAAAAAAA.',
       '.AAAAaAAAA.',
       '...........',
       '.BB....##..',
       '.Bb........',
       '.BBBb..##..',
       '...........',
       '........@..'],
  walls:[['v',3,1,2],['v',5,1,2],['v',7,1,2],['h',3,1,9,[2,4,6,8]],['h',5,1,9,[4,5,6]],['v',4,5,6,[5]],['v',7,5,6,[5]]],
  floors:[['cell',1,1,9,2],['bluetile',1,3,9,2],['wood',1,5,9,2],['concrete',0,7,11,4],['road',0,11,11,2]],
  blocks:[['policecar',7,8,2,1],['policecar',7,10,2,1]],
  deco:[...[1,3,5,7].flatMap(x=>[['bars',x,2,0],['bunk',x,1]]),['bars',2,2],['bars',4,2],['bars',6,2],['bars',8,2],['bars',9,2],['toilet',9,1],
        ['locker',1,3],['desk',7,4],['bench',3,4],['desk',1,5],['desk',2,6],['cabinet',3,5],['register',5,5],['desk',8,6],['desk',9,5],['cabinet',9,6],['flag',4,6],
        ['weapons',1,8],['car',3,8,1],['tape',5,7],['tape',6,7],['barrier',4,11],['barrier',5,11],['barrier',6,11],['policecar',1,12,1],['cone',3,11],['cone',8,11],['lamp',10,7]],
  obj:[[1,1]], objName:'Rádio'},

 {name:'Estação de Metrô', theme:'metro', brief:'Sem luz: a visão é curta. Cruze as plataformas e o trem parado.',
  goal:{collect:2, exit:true}, types:'wrb', threat:3, dark:true,
  map:['E............',
       '.AAA.....BBB.',
       '.AAa.....bBB.',
       '.A#A.....B#B.',
       '.AAA.CCC.BBB.',
       '.AAA.CCC.BBB.',
       '.AAa.cCc.bBB.',
       '.AAA.CCC.BBB.',
       '.AAA.CCC.BBB.',
       '.A#A.....B#B.',
       '.AAa.....bBB.',
       '.AAA.....BBB.',
       '@............'],
  walls:[['h',6,1,3,[2]],['h',6,9,11,[10]]],
  floors:[['ballast',0,0,13,13],['rails',5,0,1,13],['rails',7,0,1,13],['platform',1,1,3,11],['platform',9,1,3,11],['traincar',5,4,3,5]],
  blocks:[['pillar',2,3,1,1],['pillar',2,9,1,1],['pillar',10,3,1,1],['pillar',10,9,1,1]],
  deco:[['yellow',3,1,1],['yellow',3,3,1],['yellow',3,4,1],['yellow',3,5,1],['yellow',3,7,1],['yellow',3,9,1],['yellow',3,11,1],['yellow',9,1,3],['yellow',9,3,3],['yellow',9,4,3],['yellow',9,5,3],['yellow',9,7,3],['yellow',9,9,3],['yellow',9,11,3],
        ['seats',5,4,1],['seats',7,4,3],['seats',5,8,1],['seats',7,8,3],['pole',6,5],['pole',6,7],
        ['bench',1,2,1],['bench',1,8,1],['bench',11,4,1],['bench',11,10,1],['turnstile',1,6],['turnstile',3,6],['turnstile',9,6],['turnstile',11,6],['metromap',1,1],['metromap',11,1],['vending',1,11],['vending',11,11],
        ['bumper',5,0],['bumper',7,12],['trash',11,7],['trash',1,4]],
  obj:[[11,1],[6,4]], objName:'Fusível'},

 {name:'Porto de Cargas', theme:'porto', brief:'Um Colosso domina o cais. Use fogo ou explosivo. Destrua-o.',
  goal:{boss:true, exit:true}, types:'wrb', threat:1, boss:true,
  map:['#####.E.#####',
       '.............',
       '..##...##....',
       '.....#....##.',
       '.##..#..#....',
       '........#....',
       '..........##.',
       '.AAA..##.....',
       '.AAa.....BBB.',
       '.AA......bBB.',
       '.AAAAa...B...',
       '.AaAAA...B...',
       '##....@....##'],
  walls:[['h',10,1,2,[1]],['v',10,8,9,[9]]],
  floors:[['concrete',0,0,13,13],['planks',5,0,3,3],['warehouse',1,7,5,5],['warehouse',9,8,3,4],['hazard',0,1,13,1]],
  blocks:[['water',0,0,5,1],['water',8,0,5,1],['water',0,12,2,1],['water',11,12,2,1],['container',2,2,2,1],['container2',7,2,2,1],['container',5,3,1,2],['container3',10,3,2,1],['container2',1,4,2,1],['container3',8,4,1,2],['container',10,6,2,1],['container2',6,7,2,1]],
  deco:[['crane',11,2],['crane',0,6],['crates',1,7],['crates',2,9],['crates',4,11],['forklift',4,10],['crates',11,8],['crates',9,11],['barrel',3,7],['barrel',11,9],['barrel',12,4],['rope',4,0],['rope',8,0],
        ['bollard',5,0],['bollard',7,0],['boat',1,0,1],['boat',11,0,1],['forklift',4,5],['truck',11,11,0],['chain',6,5]],
  obj:[], supply:[[2,7],[11,8]]},

 {name:'Shopping Redondo', theme:'shopping', brief:'O resgate chega no turno 8. Resista na galeria circular e corra para a saída.',
  goal:{survive:8, exit:true}, types:'wrb', threat:2,
  map:anel(2.3,5.3,{a:[[6,1],[6,11],[1,6],[11,6],[6,3],[6,9],[3,6],[9,6]], '#':[[6,6],[3,3],[9,3],[3,9],[9,9]], E:[[6,0]], '@':[[6,12]]}),
  walls:[['v',6,1,2,[2]],['v',7,10,11,[10]],['h',6,1,2,[2]],['h',7,10,11,[10]]], // divisórias entre lojas
  floors:[['parking',0,0,13,13],['marble',1,1,11,11],['atrium',4,4,5,5]],
  blocks:[['fountain',6,6,1,1],['kiosk',3,3,1,1],['kiosk',9,3,1,1],['kiosk',3,9,1,1],['kiosk',9,9,1,1]],
  deco:[['ring',6,6],['mannequin',2,4],['mannequin',2,3],['clothes',4,2],['clothes',3,2],['clothes',8,2],['clothes',10,4],['tvs',9,2],['tvs',10,3],['shelf',2,8,1],['shelf',3,10],['table',8,10],['table',9,10],['table',10,8],['escalator',5,2],['escalator',7,10],
        ['plant',5,5],['plant',7,5],['plant',5,7],['plant',7,7],['bench',6,4],['bench',6,8],['cart',4,6],['car',0,3],['car',0,9],['car',12,2],['car',12,8],['car',3,12,1],['car',9,0,1],['lamp',1,1],['lamp',11,11]],
  obj:[]},

 {name:'Laboratório Subterrâneo', theme:'lab', brief:'A origem de tudo. Colete 2 amostras, mate o Colosso e escape.',
  goal:{collect:2, boss:true, exit:true}, types:'wrb', threat:2, boss:true,
  map:anel(1.5,5.3,{a:[[6,1],[6,11],[1,6],[11,6]], '#':[[6,6],[5,6],[7,6],[6,5],[6,7],[5,5],[7,5],[5,7],[7,7]], E:[[6,0]], '@':[[6,12]]}),
  walls:[...paredeRedonda(3.2,[[6,3],[6,9],[3,6],[9,6]]),['h',4,1,2,[2]],['h',9,10,11,[10]],['v',9,1,2,[2]],['v',4,10,11,[10]]],
  floors:[['grate',0,0,13,13],['labtile',1,1,11,11],['biofloor',3,3,7,7]],
  blocks:[['reactor',5,5,3,3]],
  deco:[['reactorcore',6,6],['tank',4,4],['tank',8,4],['tank',4,8],['tank',8,8],['console',6,4],['console',6,8],['server',2,3],['server',2,4],['server',10,8],['server',10,9],['bench2',3,2],['bench2',9,2],['bench2',3,10],['bench2',9,10],
        ['bio',5,1],['bio',7,11],['capsule',1,5],['capsule',1,7],['capsule',11,5],['capsule',11,7],['generator',1,1],['generator',11,1],['generator',1,11],['generator',11,11],['barrel',0,3],['barrel',12,9],['tape',5,12],['tape',7,12]],
  obj:[[4,6],[8,6]], objName:'Amostra', supply:[[3,2],[9,10]]},
];
const LEVELS_XP = [0, 5, 12, 24];
const LEVEL_NAMES = ['Novato','Calejado','Veterano','Lenda'];
const LEVEL_COLORS = ['#b9b3a4','#4cc2ac','#a58af0','#f07fb8'];
