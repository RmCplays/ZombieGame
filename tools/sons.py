# Monta src/sons.js com as gravações do jogo (precisa de ffmpeg e numpy; só para desenvolver, o jogo não depende disto).
# Fonte: pacote npm game-sound-effects 0.2.6, sons CC0 1.0 (Kenney, OpenGameArt e Freesound). Créditos em CREDITOS.md.
#   npm pack game-sound-effects@0.2.6 && tar xf game-sound-effects-0.2.6.tgz && python3 tools/sons.py package/public/sounds
# Cada som tem uma ou mais variações; cada variação é uma soma de camadas (arquivo, opções):
#   n = qual batida do arquivo (0 = a primeira), em = atraso, vel = velocidade (tom), v = volume, d = duração, de = início, sat = distorção
import sys,json,base64,subprocess,pathlib,tempfile
import numpy as np
SR=32000
O,F,K,R,C,E='opengameart/','freesound/','impact-sounds/','rpg-audio/','casino-audio/','sci-fi-sounds/'
def L(f,**o): return (f,o)
SONS={
 # tiros: estalo gravado + corpo grave
 'tiro':[[L(O+'gunshot-2',n=i,d=.5),L(K+f'impactPunch_medium_00{i}',v=.5)] for i in range(3)],
 'fuzil':[[L(O+'gunshot-4',n=(a+b)%4,em=.1*b+.01*a,d=.4) for b in range(3)]+[L(K+'impactPunch_medium_003',v=.4)] for a in range(2)],
 'rifle':[[L(O+'gunshot-2',n=i,vel=.75,d=.9),L(E+'explosionCrunch_002',v=.35,d=.7)] for i in range(2)],
 'escopeta':[[L(O+'gunshot-3',n=i,vel=.7,d=.7),L(E+'explosionCrunch_000',v=.8,vel=1.15,d=.6)] for i in range(2)],
 'besta':[[L(O+'arrow-1',d=.35),L(O+'arrow-2',n=1,em=.12,d=.4,v=.7)]],
 'boom':[[L(E+'explosionCrunch_002'),L(E+'lowFrequency_explosion_000',v=.8,d=1.9)],[L(E+'explosionCrunch_002',vel=.8),L(E+'explosionCrunch_003',v=.7)]],
 # corpo a corpo e dano
 'lamina':[[L(R+'knifeSlice',d=.4),L(O+f'squish-{i}',em=.12,v=.7)] for i in (1,3)]+[[L(R+'knifeSlice2',d=.4),L(O+'squish-4',em=.14,v=.7)]],
 'hit':[[L(K+f'impactPunch_heavy_00{i}'),L(O+f'squish-{s}',v=.45),L(K+f'impactPunch_medium_00{i}',v=.6)] for i,s in ((0,3),(1,4),(2,5))],
 'hurt':[[L(K+f'impactPunch_medium_00{i}'),L(K+f'impactSoft_heavy_00{i}',v=.7),L(R+'chop',v=.3)] for i in (0,2,4)],
 'motosserra':[[L(F+'generator-2',de=2,vel=[1.0,1.9,2.1],d=1.5,sat=4)]],
 # casa, dado e busca
 'porta':[[L(R+'doorOpen_1',d=.6),L(R+'creak1',vel=.75,em=.22)],[L(R+'doorOpen_2',d=.6),L(R+'creak2',vel=.8,em=.25)]],
 'step':[[L(C+'die-throw-1',d=.2)],[L(C+'die-throw-4',d=.2)],[L(C+'die-throw-2',d=.2)]],
 'found':[[L(R+'clothBelt2'),L(R+'handleSmallLeather',em=.35,v=.7)],[L(R+'handleSmallLeather'),L(R+'clothBelt',em=.15)],[L(R+'dropLeather'),L(R+'beltHandle1',em=.2,v=.6),L(R+'cloth3',em=.35,v=.8)]],
 'phase':[[L(O+'sting-3',d=2.6)],[L(O+'sting-3',vel=.88,d=2.8)]],
 # zumbis (os outros tipos usam estes, mais graves ou mais agudos) e o Colosso
 'w_grunhido':[[L(O+'zombie-1')],[L(O+'zombie-2')]],
 'w_ataque':[[L(O+'zombie-4')],[L(O+'zombie-3')]],
 'w_dor':[[L(O+'zombie-5')],[L(O+'zombie-3',vel=1.12)]],
 'w_morte':[[L(O+'zombie-2',vel=.8)],[L(O+'zombie-1',vel=.85)]],
 'a_grunhido':[[L(O+'roar-2',vel=.9,d=2.4)]],
 'a_ataque':[[L(O+'roar-4',vel=.85)],[L(O+'roar-5',vel=.9)]],
 'a_dor':[[L(O+'roar-5')]],
 'a_morte':[[L(O+'roar-1',vel=.8,d=2.6)]],
}
def main(pasta):
    pasta=pathlib.Path(pasta).resolve(); cache={}
    def le(f):
        if f not in cache:
            r=subprocess.run(['ffmpeg','-loglevel','error','-i',str(pasta/(f+'.mp3')),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
            a=np.frombuffer(r.stdout,'<f4').astype(float); cache[f]=a/abs(a).max()
        return cache[f]
    def batidas(a):  # começo de cada batida: sai do quase silêncio para perto do pico
        w=SR//100; e=np.array([abs(a[i:i+w]).max() for i in range(0,len(a),w)]); r=[]; quieto=True
        for i,v in enumerate(e):
            if quieto and v>.4: r.append(max(0,i*w-w)); quieto=False
            elif not quieto and v<.12: quieto=True
        return r
    def camada(f,n=None,em=0,vel=1,v=1,d=None,de=0,sat=0):
        a=le(f); i0=int(de*SR)
        if n is not None: b=batidas(a); i0=b[n%len(b)]; prox=b[n%len(b)+1] if n%len(b)+1<len(b) else len(a); a=a[:prox]
        elif not de: i0=max(0,int(np.argmax(abs(a)>.03))-60)
        a=a[i0:]
        dur=min(d or 9,len(a)/SR/(np.mean(vel))); m=int(dur*SR)
        passo=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(vel)),vel) if isinstance(vel,list) else np.full(m,vel)
        x=np.interp(np.cumsum(passo)-passo[0],np.arange(len(a)),a,right=0)
        if sat: x=np.tanh(x*sat)
        s=min(m//3,int(SR*.12)); x[-s:]*=np.linspace(1,0,s)**2
        return np.concatenate([np.zeros(int(em*SR)),x*v])
    fora={}; total=0
    with tempfile.TemporaryDirectory() as tmp:
        for nome,vs in SONS.items():
            for cs in vs:
                xs=[camada(f,**o) for f,o in cs]; m=np.zeros(max(map(len,xs)))
                for x in xs: m[:len(x)]+=x
                m=np.fft.irfft(np.fft.rfft(m)*(np.fft.rfftfreq(len(m),1/SR)>35),len(m))  # tira o que nenhum alto-falante toca
                m*=.95/abs(m).max(); o=f'{tmp}/a.mp3'; total+=len(m)/SR
                subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',o],input=m.astype('<f4').tobytes(),check=True)
                fora.setdefault(nome,[]).append(base64.b64encode(pathlib.Path(o).read_bytes()).decode())
    js='/* Gerado por tools/sons.py: não edite à mão. Gravações CC0 usadas em voz.js; créditos no CREDITOS.md. */\nconst SONS='+json.dumps(fora,indent=1)+';\n'
    (pathlib.Path(__file__).resolve().parent.parent/'src/sons.js').write_text(js,encoding='utf-8')
    print(sum(map(len,fora.values())),'gravações,',round(total),'s,',len(js)//1024,'KB')
main(sys.argv[1])
