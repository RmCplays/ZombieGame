# Monta src/sons.js a partir de uma pasta de gravações (fora do repositório).
# Uso: python3 tools/sons.py PASTA   Nome dos arquivos: <som>.<variação>.<ext>, ex.: tiro.1.wav, w_grunhido.2.mp3, v0_dor.1.mp3
# Corta o silêncio, limita a duração, iguala o pico e grava em MP3 mono dentro do JS (o jogo continua num arquivo só).
import sys,re,json,base64,subprocess,pathlib,tempfile
MAX={'boom':2.5,'porta':2.2,'phase':2.5,'motosserra':1.8,'level':1.8}
def ff(*a): return subprocess.run(['ffmpeg','-hide_banner','-nostdin','-y',*a],capture_output=True,text=True,check=True).stderr
def main(pasta):
    fora={}
    with tempfile.TemporaryDirectory() as tmp:
        for f in sorted(pathlib.Path(pasta).resolve().iterdir()):
            m=re.fullmatch(r'(\w+)\.(\d+)\.(wav|mp3|flac|ogg|m4a)',f.name)
            if not m: continue
            nome=m[1]; dur=MAX.get(nome,1.8); w=f'{tmp}/a.wav'; o=f'{tmp}/a.mp3'
            ff('-i',str(f),'-af',f'aformat=channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-42dB,atrim=0:{dur},afade=t=out:st={dur-.35:.2f}:d=0.35','-ar','32000',w)
            pico=float(re.search(r'max_volume: (-?[\d.]+) dB',ff('-i',w,'-af','volumedetect','-f','null','-'))[1])
            ff('-i',w,'-af',f'volume={-pico-.3}dB','-c:a','libmp3lame','-b:a','56k','-map_metadata','-1',o)
            fora.setdefault(nome,[]).append(base64.b64encode(pathlib.Path(o).read_bytes()).decode())
    js='/* Gerado por tools/sons.py: não edite à mão. Gravações usadas em voz.js. */\nconst SONS='+json.dumps(fora,indent=1)+';\n'
    (pathlib.Path(__file__).resolve().parent.parent/'src/sons.js').write_text(js,encoding='utf-8')
    for k,v in fora.items(): print(k,len(v))
    print(len(js)//1024,'KB')
main(sys.argv[1])
