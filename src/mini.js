/* ---------- miniaturas 3D: modelos low-poly desenhados uma vez em sprites ---------- */
const MINI = (()=>{
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>mul(a,1/(Math.hypot(...a)||1));
  const rgb=h=>{ if(h.length===4) h='#'+[...h.slice(1)].map(c=>c+c).join(''); const n=parseInt(h.slice(1),16); return [n>>16,(n>>8)&255,n&255]; };
  const H=104, W=96, SS=3, UNIT=34, FEET=88; // px por unidade e linha dos pés

  function model(){
    const tris=[]; let T=null;
    const tri=(p,n,c,glow)=>tris.push(T?{p:p.map(T.p),n:n.map(T.n),c,glow}:{p,n,c,glow});
    // desenha fn num referencial próprio: +x aponta para dir, +y para perto de up
    function hold(o,dir,up,sc,fn){
      const u=norm(dir), w=norm(cross(u,up)), v=cross(w,u), prev=T;
      const R=q=>[u[0]*q[0]+v[0]*q[1]+w[0]*q[2], u[1]*q[0]+v[1]*q[1]+w[1]*q[2], u[2]*q[0]+v[2]*q[1]+w[2]*q[2]];
      T={p:q=>{ const r=add(o,mul(R(q),sc)); return prev?prev.p(r):r; }, n:q=>prev?prev.n(R(q)):R(q)};
      fn(); T=prev;
    }
    // elipsoide: c centro, r [rx,ry,rz]
    function ell(c,r,col,glow,N=10,M=14){
      const k=rgb(col), at=(i,j)=>{ const a=Math.PI*i/N, b=2*Math.PI*j/M, u=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
        return {p:[c[0]+u[0]*r[0],c[1]+u[1]*r[1],c[2]+u[2]*r[2]], n:norm([u[0]/r[0],u[1]/r[1],u[2]/r[2]])}; };
      for(let i=0;i<N;i++) for(let j=0;j<M;j++){ const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];
        for(const t of [[0,1,2],[0,2,3]]) tri(t.map(v=>q[v].p),t.map(v=>q[v].n),k,glow); }
    }
    // cápsula afinada de a até b
    function cap(a,b,ra,rb,col,glow,M=10){
      const d=norm(sub(b,a)), s=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])), t=cross(d,s), k=rgb(col);
      const ring=(c,r,j)=>{ const an=2*Math.PI*j/M, n=add(mul(s,Math.cos(an)),mul(t,Math.sin(an))); return {p:add(c,mul(n,r)),n}; };
      for(let j=0;j<M;j++){ const q=[ring(a,ra,j),ring(b,rb,j),ring(b,rb,j+1),ring(a,ra,j+1)];
        for(const v of [[0,1,2],[0,2,3]]) tri(v.map(i=>q[i].p),v.map(i=>q[i].n),k,glow); }
      ell(a,[ra,ra,ra],col,glow,6,M); ell(b,[rb,rb,rb],col,glow,6,M);
    }
    function box(c,h,col,glow){
      const k=rgb(col);
      for(let ax=0;ax<3;ax++) for(const sg of [-1,1]){ const u=(ax+1)%3, v=(ax+2)%3, n=[0,0,0]; n[ax]=sg;
        const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{ const p=c.slice(); p[ax]+=sg*h[ax]; p[u]+=a*h[u]; p[v]+=b*h[v]; return p; });
        tri([q[0],q[1],q[2]],[n,n,n],k,glow); tri([q[0],q[2],q[3]],[n,n,n],k,glow); }
    }
    return {tris,ell,cap,box,hold};
  }

  function render(build,yaw,o={}){
    const m=model(); build(m);
    const sw=o.w||W, sh=o.h||H, w=sw*SS, h=sh*SS, col=new Uint8ClampedArray(w*h*4), z=new Float32Array(w*h).fill(-1e9);
    const cy=Math.cos(yaw), sy=Math.sin(yaw), pit=o.pit??.5, cp=Math.cos(pit), sp=Math.sin(pit);
    const rot=p=>{ const x=p[0]*cy+p[2]*sy, zz=-p[0]*sy+p[2]*cy; return [x, p[1]*cp-zz*sp, p[1]*sp+zz*cp]; };
    const L=norm([-.55,.75,.6]), R=norm([.8,.25,-.55]);
    let unit=o.unit||UNIT, ox=sw/2, oy=o.feet??FEET;
    if(o.fit){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for(const t of m.tris) for(const p of t.p){ const q=rot(p); x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
      unit=.9*Math.min(sw/(x1-x0),sh/(y1-y0)); ox=sw/2-(x0+x1)/2*unit; oy=sh/2+(y0+y1)/2*unit; }
    for(const t of m.tris){
      const P=t.p.map(rot).map(p=>[(ox+p[0]*unit)*SS, (oy-p[1]*unit)*SS, p[2]]), N=t.n.map(rot);
      const area=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[2][0]-P[0][0])*(P[1][1]-P[0][1]); if(Math.abs(area)<1e-6) continue;
      const x0=Math.max(0,Math.floor(Math.min(P[0][0],P[1][0],P[2][0]))), x1=Math.min(w-1,Math.ceil(Math.max(P[0][0],P[1][0],P[2][0])));
      const y0=Math.max(0,Math.floor(Math.min(P[0][1],P[1][1],P[2][1]))), y1=Math.min(h-1,Math.ceil(Math.max(P[0][1],P[1][1],P[2][1])));
      for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
        const a=((P[1][0]-x)*(P[2][1]-y)-(P[2][0]-x)*(P[1][1]-y))/area, b=((P[2][0]-x)*(P[0][1]-y)-(P[0][0]-x)*(P[2][1]-y))/area, c=1-a-b;
        if(a<-.001||b<-.001||c<-.001) continue;
        const d=a*P[0][2]+b*P[1][2]+c*P[2][2], i=y*w+x; if(d<=z[i]) continue; z[i]=d;
        const nx=a*N[0][0]+b*N[1][0]+c*N[2][0], ny=a*N[0][1]+b*N[1][1]+c*N[2][1], nz=a*N[0][2]+b*N[1][2]+c*N[2][2], nl=Math.hypot(nx,ny,nz)||1;
        let dif=(nx*L[0]+ny*L[1]+nz*L[2])/nl, rim=(nx*R[0]+ny*R[1]+nz*R[2])/nl;
        dif=dif>0?dif:0; rim=rim>0?rim*rim:0;
        const hgt=o.fit?1:Math.min(1,Math.max(0,(oy*SS-y)/(SS*40))); // sombra suave perto do chão
        const lum=t.glow?1.15:(.38+.82*dif)*(.72+.28*hgt);
        col[i*4]=t.c[0]*lum+(t.glow?0:rim*60); col[i*4+1]=t.c[1]*lum+(t.glow?0:rim*85); col[i*4+2]=t.c[2]*lum+(t.glow?0:rim*110); col[i*4+3]=255;
      }
    }
    // contorno escuro: destaca cada miniatura no meio de uma horda
    const out=col.slice(), g=SS+1;
    for(let y=g;y<h-g;y++) for(let x=g;x<w-g;x++){ const i=y*w+x; if(col[i*4+3]) continue;
      if(col[(i-g)*4+3]||col[(i+g)*4+3]||col[(i-g*w)*4+3]||col[(i+g*w)*4+3]){ out[i*4]=8; out[i*4+1]=8; out[i*4+2]=8; out[i*4+3]=235; } }
    const big=document.createElement('canvas'); big.width=w; big.height=h; big.getContext('2d').putImageData(new ImageData(out,w,h),0,0);
    const c=document.createElement('canvas'); c.width=sw*2; c.height=sh*2; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(big,0,0,c.width,c.height);
    return {c, w:sw, h:sh, ax:ox, ay:oy, unit};
  }

  const S=[-1,1];
  // corpo humano genérico; o = medidas, cores e pose
  function human(m,o){
    const {cap,ell,box}=m, hip=o.hip||.78, lean=o.lean||0, ch=hip+(o.torso||.5), w=o.w||1, skin=o.skin, legs=o.legs||[[[-.17,.42,.02],[-.2,.08,0]],[[.17,.42,.02],[.2,.08,0]]];
    legs.forEach(([knee,foot],i)=>{ const h=[S[i]*.13*w,hip,0];
      cap(h,knee,.13*w,.1*w,o.pants); cap(knee,foot,.1*w,.075*w,o.shin||o.pants); cap(add(foot,[0,-.02,-.03]),add(foot,[0,-.02,.14]),.085,.075,o.boot||'#2a2420'); });
    ell([0,hip,0],[.22*w,.15,.16*w],o.pants);
    cap([0,hip+.05,0],[0,ch,lean],.2*w,.27*w,o.shirt);
    const arms=o.arms||[[[-.45,hip+.28,.02],[-.48,hip-.02,.08]],[[.45,hip+.28,.02],[.48,hip-.02,.08]]];
    arms.forEach(([el,hand],i)=>{ const sh=[S[i]*.29*w,ch+.02,lean];
      cap(sh,el,.105*w,.08*w,o.sleeve||o.shirt); cap(el,hand,.075*w,.06*w,o.fore||o.sleeve||o.shirt); ell(hand,[.075,.075,.075],skin); });
    const hd=o.head||[0,ch+.34,lean+.02], r=o.hr||.19;
    cap([0,ch,lean],hd,.09,.08,skin); ell(hd,[r,r*1.08,r],skin);
    const eye=o.eye||'#181210';
    for(const s of S){ ell(add(hd,[s*r*.38,.01,r*.9]),[.042,.04,.03],eye,!!o.eye); }
    return {hd,r,ch,hip,hands:arms.map(a=>a[1]),lean};
  }
  const hair=(m,p,col)=>{ m.ell(add(p.hd,[0,p.r*.32,-p.r*.18]),[p.r*1.08,p.r*.95,p.r*1.05],col); };
  const stick=(m,a,b,col,r=.035)=>m.cap(a,b,r,r,col);

  /* ----- sobreviventes (mesma ordem de CHARS); as armas vêm de loadout() ----- */
  const HEROES=[
    (m,arms)=>{ const p=human(m,{skin:'#c98e63',shirt:'#8c2f26',pants:'#35302a',boot:'#16120f',arms});
      m.ell(add(p.hd,[0,.1,-.01]),[.23,.17,.24],'#d63a2a'); m.ell(add(p.hd,[0,.05,.02]),[.27,.035,.29],'#a82a1e'); hair(m,{hd:add(p.hd,[0,-.16,-.07]),r:.14},'#3a2317');
      m.box([0,1.02,.27],[.23,.035,.015],'#f2d13a'); m.box([0,.83,.22],[.2,.03,.015],'#f2d13a'); },
    (m,arms)=>{ const p=human(m,{skin:'#8d5a3b',shirt:'#2f5596',pants:'#1c2e55',boot:'#111111',arms});
      m.ell(add(p.hd,[0,.13,-.01]),[.205,.11,.21],'#1c2e55'); m.ell(add(p.hd,[0,.09,.17]),[.15,.025,.11],'#10182e'); m.ell(add(p.hd,[0,.15,.19]),[.04,.04,.02],'#f2c230');
      m.ell([-.12,1.14,.25],[.05,.06,.03],'#f2c230'); m.box([0,.82,.17],[.24,.05,.05],'#16181c'); },
    (m,arms)=>{ const p=human(m,{skin:'#e8b894',shirt:'#e9ecee',pants:'#2e7f6b',sleeve:'#e9ecee',w:.92,arms});
      hair(m,p,'#1c130d'); m.ell(add(p.hd,[0,.16,-.19]),[.11,.11,.11],'#1c130d');
      m.cap([0,.86,.01],[0,.62,.01],.24,.28,'#e9ecee'); m.box([0,1.05,.25],[.035,.17,.012],'#39b59a');
      m.box([.3,.7,.16],[.11,.12,.09],'#c63a32'); m.box([.3,.7,.255],[.065,.02,.008],'#ffffff'); m.box([.3,.7,.255],[.02,.065,.008],'#ffffff'); },
    (m,arms)=>{ const p=human(m,{skin:'#6f4429',shirt:'#e8a22a',pants:'#3a4252',boot:'#d9d4c8',arms});
      m.ell(add(p.hd,[0,.1,-.02]),[.21,.14,.22],'#1f8f86'); m.ell(add(p.hd,[0,.12,.02]),[.215,.03,.23],'#146a63');
      m.box([0,1.18,-.4],[.34,.32,.17],'#d94b22'); m.box([0,1.52,-.4],[.35,.035,.18],'#8f2a10');
      for(const s of S) stick(m,[s*.16,1.4,-.05],[s*.18,.95,.2],'#3a3a3a',.03); },
    (m,arms)=>{ const p=human(m,{skin:'#d9a57c',shirt:'#c764b8',pants:'#4a3a55',w:1.18,hip:.68,torso:.46,arms});
      hair(m,p,'#b9b4ad'); m.ell(add(p.hd,[0,.15,-.04]),[.23,.13,.22],'#f2f0ea');
      for(const s of S){ m.ell(add(p.hd,[s*.075,.02,.18]),[.065,.055,.015],'#3b4650'); m.ell(add(p.hd,[s*.075,.02,.192]),[.045,.035,.012],'#bfe0ee'); }
      m.ell([0,.8,.19],[.23,.32,.12],'#f4efe2'); m.ell([0,.72,.31],[.09,.07,.02],'#e2a0d6'); },
    (m,arms)=>{ const p=human(m,{skin:'#a8714c',shirt:'#8a6a47',pants:'#4d5560',boot:'#6a4a22',w:1.3,hip:.82,torso:.56,fore:'#a8714c',arms});
      m.ell(add(p.hd,[0,.13,-.01]),[.23,.15,.23],'#f2c230'); m.ell(add(p.hd,[0,.08,.03]),[.27,.03,.28],'#d9a81a'); m.ell(add(p.hd,[0,-.11,.12]),[.14,.1,.09],'#2b1a10');
      m.box([0,1.2,.33],[.05,.2,.012],'#f2c230'); m.box([0,.9,.22],[.3,.05,.05],'#3a2a18'); },
    (m,arms)=>{ const p=human(m,{skin:'#c28a62',shirt:'#8bc34a',pants:'#22262c',shin:'#c28a62',fore:'#c28a62',boot:'#f2f2f2',w:.9,hip:.82,arms,legs:[[[-.2,.46,.14],[-.26,.08,.18]],[[.2,.42,-.08],[.24,.1,-.24]]]});
      hair(m,p,'#6b3f1d'); m.cap(add(p.hd,[0,.1,-.19]),add(p.hd,[.08,-.24,-.36]),.09,.04,'#6b3f1d'); m.ell(add(p.hd,[0,.1,0]),[.205,.035,.205],'#e8456a');
      m.box([0,1.05,.24],[.2,.025,.012],'#ffffff'); },
    (m,arms)=>{ const p=human(m,{skin:'#e3b08a',shirt:'#6d6db0',pants:'#33334a',boot:'#121212',arms});
      m.ell(add(p.hd,[0,.02,-.09]),[.2,.19,.17],'#cfcfcf'); m.ell(add(p.hd,[0,-.07,.18]),[.1,.03,.03],'#cfcfcf'); m.ell(add(p.hd,[0,.15,0]),[.21,.08,.22],'#2c2c48'); m.ell(add(p.hd,[0,.12,.17]),[.14,.022,.1],'#15151f');
      m.box([0,.83,.17],[.24,.045,.05],'#16181c'); m.ell([.16,1.14,.25],[.05,.06,.03],'#f2c230'); }
  ];

  /* ----- zumbis ----- */
  const RAGS=[['#5c6b4a','#3b3a34'],['#6b4f5e','#34404c'],['#4f6470','#4a3b2c']];
  const wounds=(m,list)=>list.forEach(([p,r])=>m.ell(p,[r,r*1.3,r*.6],'#6e120c'));
  const Z={
    w(m,v){ const [sh,pa]=RAGS[v], skin=['#93a878','#8a9c86','#a3a672'][v];
      const p=human(m,{skin,shirt:sh,pants:pa,boot:'#2a2620',eye:'#f4ee9a',lean:.1,fore:skin,
        arms:[[[-.34,1.1,.38],[-.26,1.08+v*.05,.7]],[[.36,1.02+v*.04,.34],[.3,.92+v*.08,.68]]],
        head:[v===1?.08:-.04,1.56,.2],legs:[[[-.18,.43,.12],[-.2,.09,.1]],[[.18,.4,-.06],[.22,.08,-.2]]]});
      m.ell(add(p.hd,[0,-.1,.15]),[.085,.055,.05],'#2a0604'); wounds(m,[[[-.12,1.12,.34],.07],[[.14,.9,.22],.05]]);
      if(v!==2) hair(m,{hd:add(p.hd,[0,.02,-.04]),r:.15},['#2b251c','#4a4436'][v]); },
    r(m){ const skin='#c2b05a';
      const p=human(m,{skin,shirt:'#8a3b2c',pants:'#3c382f',eye:'#ff4a2a',lean:.42,hip:.74,torso:.42,w:.82,sleeve:skin,fore:skin,
        arms:[[[-.46,1.06,.02],[-.5,1.12,-.4]],[[.44,.94,.5],[.34,1.14,.82]]],head:[0,1.38,.6],
        legs:[[[-.18,.5,.44],[-.2,.1,.3]],[[.2,.42,-.3],[.22,.34,-.72]]]});
      m.ell(add(p.hd,[0,-.09,.15]),[.1,.075,.05],'#2a0604'); m.box(add(p.hd,[0,-.05,.19]),[.06,.014,.01],'#eeeadc');
      wounds(m,[[[0,1.02,.46],.07]]); for(const s of S) for(let i=0;i<3;i++) stick(m,[s>0?.34:-.5,1.13,s>0?.82:-.4],[s>0?.3+i*.06:-.56+i*.06,1.2-i*.05,s>0?.96:-.52],'#e8e0c8',.016); },
    b(m){ const skin='#7d9b76';
      const p=human(m,{skin,shirt:'#56636f',pants:'#38352e',eye:'#f4ee9a',w:1.55,hip:.66,torso:.48,hr:.18,fore:skin,
        arms:[[[-.74,.94,.04],[-.76,.62,.24]],[[.74,.94,.04],[.76,.62,.24]]],head:[0,1.48,.12],
        legs:[[[-.28,.37,.02],[-.32,.09,.02]],[[.28,.37,.02],[.32,.09,.02]]]});
      m.ell([0,.82,.14],[.55,.44,.46],skin); m.ell([0,.78,.59],[.05,.06,.03],'#2e3a2a');
      for(const s of S) m.ell([s*.3,1.1,.12],[.24,.2,.27],'#56636f');
      stick(m,[-.3,.92,.53],[-.1,.66,.6],'#5a1713',.032); m.ell([.22,.95,.52],[.1,.08,.06],'#8f7a5a');
      m.ell(add(p.hd,[0,-.1,.14]),[.1,.055,.05],'#2a0604'); },
    a(m){ const c='#9a4f80', d='#64304f', bone='#e3d6bd', {cap,ell}=m;
      cap([-.3,.95,0],[-.48,.52,.12],.22,.17,d); cap([-.48,.52,.12],[-.5,.1,0],.17,.13,d);
      cap([.3,.95,0],[.46,.55,.18],.28,.22,d); cap([.46,.55,.18],[.52,.12,.04],.22,.18,d);
      for(const x of [-.5,.52]) ell([x,.09,.16],[.18,.09,.26],'#3a1c30');
      ell([0,1.06,0],[.46,.36,.36],d); ell([.04,1.52,-.02],[.66,.56,.5],c); ell([.34,1.86,-.14],[.42,.36,.36],c);
      cap([.5,1.72,.02],[1.0,1.14,.24],.3,.23,c); cap([1.0,1.14,.24],[1.02,.56,.5],.23,.3,c); ell([1.03,.48,.54],[.3,.25,.28],d);
      for(let i=-1;i<2;i++) cap([1.03+i*.15,.42,.72],[1.04+i*.24,.14,.92],.06,.008,bone);
      cap([-.54,1.56,.04],[-.86,1.14,.18],.15,.1,c); cap([-.86,1.14,.18],[-.7,.82,.46],.1,.07,c); ell([-.69,.8,.5],[.09,.09,.09],d);
      for(const [a,b] of [[[-.34,1.92,-.16],[-.62,2.4,-.3]],[[.2,2.1,-.26],[.24,2.6,-.42]],[[.6,2.02,-.16],[.98,2.32,-.24]],[[.0,1.98,-.34],[-.08,2.36,-.66]]]) cap(a,b,.11,.008,bone);
      ell([-.2,1.78,.44],[.26,.25,.24],'#b06a94');
      ell([-.29,1.84,.66],[.075,.075,.045],'#ffe14a',true); ell([-.09,1.79,.66],[.048,.048,.035],'#ff4a2a',true); ell([.32,1.52,.47],[.085,.085,.05],'#ffe14a',true); ell([.33,1.52,.52],[.03,.05,.02],'#201000');
      ell([-.14,1.62,.62],[.17,.09,.07],'#1a0005'); for(let i=0;i<4;i++) cap([-.27+i*.085,1.67,.68],[-.26+i*.085,1.6,.69],.022,.006,'#f0ead8');
      ell([-.44,1.3,.32],[.18,.2,.17],'#c98aae'); ell([.16,1.22,.42],[.13,.1,.08],'#6e120c'); }
  };

  /* ----- armas e itens: +x é a ponta, +y é o alto, o cabo fica na origem ----- */
  const STEEL='#c3cbd3', DARK='#23262c', WOOD='#8a5a2b', RED='#c8372c';
  const bar=(m,a,b,r,c)=>m.cap(a,b,r,r,c,false,8);
  const blade=(m,x0,x1,h,c=STEEL)=>{ m.box([(x0+x1)/2,0,0],[(x1-x0)/2,h,.014],c); m.cap([x1-.02,h*.1,0],[x1+h*2,h*.6,0],h*.8,.004,c,false,6); };
  const gun=(m,len,o={})=>{ const c=o.c||DARK;
    m.box([.06,.05,0],[.14,.055,.04],c); m.cap([0,.02,0],[-.05,-.13,0],.045,.04,o.grip||'#3a2c20',false,8);
    bar(m,[.18,.065,0],[len,.065,0],o.r||.03,o.barrel||'#4a505a'); };
  const stock=(m,c=WOOD)=>{ m.cap([-.08,.03,0],[-.36,-.06,0],.045,.075,c,false,8); };
  const ITEM3D={
    faca:m=>{ m.cap([-.1,0,0],[.06,0,0],.035,.035,DARK); m.box([.07,0,0],[.012,.06,.025],'#777'); blade(m,.08,.34,.04); },
    facao:m=>{ m.cap([-.12,0,0],[.08,0,0],.04,.04,'#4a3020'); blade(m,.09,.55,.055); m.box([.48,.035,0],[.09,.05,.013],STEEL); },
    katana:m=>{ m.cap([-.24,0,0],[.08,0,0],.035,.035,'#1c1c26'); m.ell([.09,0,0],[.015,.085,.085],'#c9a227'); m.cap([.1,0,0],[.55,.025,0],.026,.022,'#e8eef4'); m.cap([.55,.025,0],[.9,.1,0],.022,.004,'#e8eef4'); },
    peDeCabra:m=>{ bar(m,[-.18,0,0],[.6,0,0],.035,'#b23a2a'); bar(m,[.6,0,0],[.7,.09,0],.035,'#b23a2a'); bar(m,[.7,.09,0],[.62,.18,0],.03,'#3d434d'); bar(m,[-.18,0,0],[-.27,.05,0],.025,'#3d434d'); },
    machado:m=>{ bar(m,[-.25,0,0],[.62,0,0],.035,WOOD); m.box([.56,.08,0],[.07,.14,.035],STEEL); m.box([.56,.23,0],[.11,.035,.028],'#eef2f6'); m.box([.56,-.09,0],[.05,.05,.04],RED); },
    marreta:m=>{ bar(m,[-.3,0,0],[.62,0,0],.04,WOOD); m.box([.66,0,0],[.11,.18,.11],'#6a7079'); m.box([.66,0,0],[.12,.04,.12],'#43474f'); },
    taco:m=>{ m.ell([-.22,0,0],[.04,.05,.05],'#c08a4a'); m.cap([-.2,0,0],[.2,0,0],.03,.035,'#c08a4a'); m.cap([.2,0,0],[.66,0,0],.035,.085,'#d9a35c'); },
    frigideira:m=>{ bar(m,[-.14,0,0],[.22,0,0],.03,DARK); m.ell([.44,0,0],[.23,.23,.05],'#3a3e46'); m.ell([.44,0,.035],[.17,.17,.025],'#5c626d'); },
    motosserra:m=>{ m.box([.04,0,0],[.19,.12,.1],'#e8872a'); m.box([.04,.14,0],[.12,.025,.03],DARK); m.box([-.18,0,0],[.05,.08,.05],DARK);
      m.box([.52,-.01,0],[.3,.07,.022],STEEL); m.ell([.82,-.01,0],[.07,.07,.022],STEEL); for(let i=0;i<8;i++) for(const y of [-.09,.07]) m.box([.27+i*.075,y,0],[.02,.018,.026],DARK); },
    pistola:m=>{ gun(m,.3); m.box([.12,.08,0],[.17,.04,.035],'#454b55'); },
    smg:m=>{ gun(m,.48); m.box([.08,.05,0],[.2,.07,.045],DARK); m.box([.12,-.12,0],[.035,.13,.028],'#4a505a'); m.box([-.18,.07,0],[.08,.018,.018],DARK); },
    escopeta:m=>{ gun(m,.78,{r:.032}); bar(m,[.2,.012,0],[.66,.012,0],.028,'#3a3f47'); m.cap([.32,.012,0],[.52,.012,0],.045,.045,WOOD); stock(m); },
    serrada:m=>{ gun(m,.4,{r:.033,grip:WOOD}); bar(m,[.16,.065,.05],[.4,.065,.05],.033,'#4a505a'); m.cap([0,0,.02],[-.1,-.12,.02],.055,.05,WOOD); },
    fuzil:m=>{ gun(m,.82); m.box([.14,.05,0],[.24,.07,.045],'#3c4a34'); m.cap([.18,-.02,0],[.26,-.22,0],.045,.04,DARK); m.box([.16,.15,0],[.1,.025,.025],DARK); stock(m,'#3c4a34'); },
    precisao:m=>{ gun(m,1.0,{r:.024}); m.box([.16,.04,0],[.24,.055,.04],WOOD); bar(m,[.0,.17,0],[.36,.17,0],.04,DARK); m.ell([.37,.17,0],[.02,.045,.045],'#7ec8ff',true); stock(m); },
    besta:m=>{ bar(m,[-.25,0,0],[.55,0,0],.04,'#6b4423'); for(const s of S){ bar(m,[.46,.02,0],[.34,.04,s*.34],.028,DARK); bar(m,[.34,.04,s*.34],[.1,.05,0],.008,'#e8e2d2'); } bar(m,[.05,.07,0],[.66,.07,0],.014,'#d9d2c0'); m.ell([.68,.07,0],[.05,.025,.025],STEEL); m.cap([0,0,0],[-.06,-.13,0],.04,.035,DARK); },
    facas:m=>{ for(const [y,z] of [[-.11,0],[0,.04],[.11,0]]){ bar(m,[-.08,y,z],[.06,y,z],.022,DARK); m.box([.17,y,z],[.11,.026,.01],STEEL); m.cap([.27,y,z],[.36,y,z],.026,.002,STEEL); } },
    granada:m=>{ m.ell([.04,0,0],[.13,.16,.13],'#4f6b32'); for(const y of [-.05,.05]) m.ell([.04,y,0],[.135,.012,.135],'#2f4020'); m.box([.04,.18,0],[.05,.04,.05],'#777'); bar(m,[.06,.21,0],[.17,.06,0],.018,STEEL); m.ell([-.03,.22,0],[.045,.045,.012],'#c9a227'); },
    molotov:m=>{ m.cap([.02,-.14,0],[.02,.07,0],.1,.1,'#3f8f5a'); m.cap([.02,.1,0],[.02,.25,0],.05,.035,'#3f8f5a'); m.cap([.02,.25,0],[.09,.34,0],.03,.02,'#e8e2d2'); m.ell([.11,.4,0],[.07,.1,.06],'#ff8a1f',true); m.ell([.11,.38,.04],[.035,.055,.03],'#ffe14a',true); },
    rojao:m=>{ bar(m,[-.3,0,0],[.2,0,0],.018,WOOD); m.cap([.18,0,0],[.52,0,0],.085,.085,RED); m.cap([.52,0,0],[.68,0,0],.09,.005,'#f2c230'); for(const x of [.26,.42]) m.ell([x,0,0],[.02,.092,.092],'#f4efe2'); },
    bandagem:m=>{ m.ell([0,0,0],[.17,.17,.11],'#efe6d0'); m.ell([0,0,.1],[.06,.06,.02],'#b9ae94'); m.box([.19,-.14,0],[.11,.035,.06],'#efe6d0'); },
    medkit:m=>{ m.box([0,0,0],[.26,.18,.11],RED); m.box([0,0,.115],[.11,.035,.008],'#fff'); m.box([0,0,.115],[.035,.11,.008],'#fff'); m.box([0,.22,0],[.1,.025,.025],DARK); },
    energetico:m=>{ m.cap([0,-.14,0],[0,.14,0],.105,.105,'#2f8fd0'); m.ell([0,.22,0],[.085,.03,.085],STEEL); m.box([0,0,.108],[.03,.09,.006],'#f2d13a'); m.box([.025,.02,.11],[.045,.022,.006],'#f2d13a'); },
    colete:m=>{ m.box([0,-.04,0],[.22,.2,.08],'#3c4a34'); for(const s of S) m.box([s*.13,.21,0],[.06,.07,.07],'#3c4a34'), m.box([s*.1,-.1,.09],[.075,.07,.015],'#55684a'); m.box([0,.04,.09],[.17,.025,.012],DARK); },
    lanterna:m=>{ bar(m,[-.22,0,0],[.16,0,0],.06,DARK); m.cap([.16,0,0],[.28,0,0],.075,.11,'#3d434d'); m.ell([.385,0,0],[.02,.085,.085],'#fff3a8',true); m.box([0,.065,0],[.04,.012,.02],RED); },
    gasolina:m=>{ m.box([0,-.02,0],[.18,.22,.09],RED); m.box([-.05,.23,0],[.09,.03,.03],'#8f221a'); bar(m,[.1,.2,0],[.24,.34,0],.035,DARK); m.box([0,-.02,.095],[.1,.13,.006],'#a82a20'); },
    garrafa:m=>{ m.cap([0,-.14,0],[0,.08,0],.095,.095,'#3f8f5a'); m.cap([0,.11,0],[0,.27,0],.048,.035,'#3f8f5a'); m.ell([0,.31,0],[.042,.025,.042],'#c9a227'); m.box([0,-.04,.097],[.06,.065,.006],'#e8e2d2'); }
  };
  const TWO=['machado','marreta','motosserra','escopeta','fuzil','precisao','besta'], GUNS=['pistola','smg','serrada','escopeta','fuzil','precisao','besta','lanterna'];
  // pose dos braços e posição das armas conforme o que está nas mãos
  function loadout(m,hero,k){
    const big=k.findIndex(v=>TWO.includes(v)), arms=[[[-.46,1.06,.04],[-.48,.8,.16]],[[.46,1.06,.04],[.48,.8,.16]]];
    if(big>=0){ const w=k[big], g=GUNS.includes(w);
      HEROES[hero](m,g?[[[-.4,1.0,.2],[-.2,.98,.42]],[[.42,1.04,.18],[.16,1.0,.52]]]:[[[-.46,1.0,.12],[-.3,.84,.34]],[[.45,1.08,.12],[.26,1.02,.4]]]);
      m.hold(g?[-.2,1.0,.46]:[-.3,.84,.38], g?[.75,.06,.66]:[.82,.56,.1], [0,1,0], 1.15, ()=>ITEM3D[w](m));
      return; }
    k.forEach((w,i)=>{ if(!w) return; const s=S[i];
      arms[i]=GUNS.includes(w)?[[s*.42,1.04,.18],[s*.32,1.06,.46]]:[[s*.48,1.02,.1],[s*.52,.88,.32]]; });
    HEROES[hero](m,arms);
    k.forEach((w,i)=>{ if(!w) return; const s=S[i], h=arms[i][1], g=GUNS.includes(w);
      m.hold(h, g?[s*.55,.04,.84]:[s*.45,.86,.22], g?[0,1,0]:[s,-.3,0], 1.2, ()=>ITEM3D[w](m)); });
  }

  /* ----- veículos (comprimento no eixo z, frente para +z) ----- */
  const PAINT=['#8c3a30','#34588a','#9a968a','#546240','#a07c22','#3a3632'];
  function vehicle(m,kind,v){
    if(kind==='truck'){ for(const x of S) for(const z of [.95,-.35,-.95]){ m.ell([x*.66,.27,z],[.13,.28,.28],'#141414'); m.ell([x*.77,.27,z],[.05,.12,.12],'#8a8f96'); }
      m.box([0,.4,0],[.6,.1,1.45],'#2b2b2b'); m.box([0,.98,-.42],[.7,.48,1.02],'#cfcbbd'); for(const z of [-1.2,-.8,-.4,0,.4]) m.box([0,1.47,z],[.69,.012,.03],'#8f8b80');
      m.box([0,.82,1.02],[.66,.34,.36],'#7c2f2a'); m.box([0,.94,1.385],[.55,.14,.012],'#1c2c38'); m.box([0,1.18,1.0],[.55,.03,.3],'#5e221e');
      for(const x of S) m.box([x*.45,.6,1.39],[.12,.06,.012],'#f4efc8'); return; }
    const bus=kind==='bus', amb=kind==='ambulance', pol=kind==='policecar';
    const col=amb||pol?'#e6e4dc':bus?'#d6a21e':PAINT[v%6], glass='#1c2c38', hw=.66, hl=bus?1.45:1.25;
    for(const x of S) for(const z of S){ m.ell([x*hw,.24,z*hl*.62],[.12,.25,.25],'#141414'); m.ell([x*(hw+.09),.24,z*hl*.62],[.05,.11,.11],'#8a8f96'); }
    m.box([0,.42,0],[hw,.2,hl],col); m.box([0,.3,0],[hw+.02,.06,hl+.03],'#2b2b2b');
    if(bus){ m.box([0,.86,-.03],[hw,.26,hl-.04],col); for(let i=-3;i<=3;i++) for(const x of S) m.box([x*hw,.92,i*.36],[.012,.14,.13],glass);
      m.box([0,.9,hl-.06],[hw-.08,.18,.015],glass); m.box([0,1.13,-.03],[hw-.05,.03,hl-.1],'#e8c04a'); for(const z of [-.75,.05,.8]) m.box([0,1.17,z],[.3,.025,.22],'#8a6e22'); }
    else if(amb){ m.box([0,.9,-.32],[hw,.32,.86],col); m.box([0,.76,.72],[hw-.04,.16,.22],col); m.box([0,.83,.945],[hw-.12,.09,.012],glass);
      m.box([0,1.23,-.32],[.09,.012,.3],'#d23b30'); m.box([0,1.23,-.32],[.3,.012,.09],'#d23b30'); for(const x of S) m.box([x*hw,.9,-.3],[.014,.07,.55],'#d23b30');
      m.box([-.22,.98,.62],[.18,.05,.07],'#3a7ae0',true); m.box([.22,.98,.62],[.18,.05,.07],'#d23b30',true); }
    else { m.box([0,.73,-.14],[hw-.09,.14,.56],glass); m.box([0,.9,-.16],[hw-.12,.045,.45],col);
      for(const x of S) for(const z of [-.62,-.14,.34]) m.box([x*(hw-.085),.73,z],[.02,.15,.035],col);
      if(pol){ m.box([0,.5,-.1],[hw+.012,.1,.6],'#1b1e26'); m.box([-.17,.98,-.14],[.15,.045,.07],'#e0453a',true); m.box([.17,.98,-.14],[.15,.045,.07],'#3a7ae0',true); } }
    for(const x of S){ m.box([x*.42,.47,hl],[.13,.06,.02],'#f4efc8'); m.box([x*.42,.47,-hl],[.13,.06,.02],'#a82a20'); }
    if(!amb&&!pol){ m.ell([.3*(v%2?1:-1),.625,.78],[.22,.02,.2],'#6b3a1a'); m.ell([-.35,.625,-1.0],[.16,.02,.14],'#6b3a1a'); }
  }

  const cache={}, memo=(k,f)=>cache[k]||(cache[k]=f());
  return {
    // zumbi 'w'|'r'|'b'|'a', v = variação
    zombie:(t,v=0)=>(v=(v|0)%6, memo('z'+t+(v%6), ()=>render(m=>Z[t](m,v%3),[-.55,.55,-.15,.15,-.8,.8][v%6],{w:104,h:112,feet:94}))),
    // sobrevivente 0..7 com o que leva nas mãos; vest = colete
    hero:(i,a,b,vest)=>memo('h'+i+':'+a+':'+b+':'+(vest?1:0), ()=>render(m=>{ loadout(m,i,[a||null,b||null]);
      if(vest) m.hold([0,1.07,.2],[1,0,0],[0,1,0],1.15,()=>ITEM3D.colete(m)); },-.3,{w:136,h:120,feet:100})),
    icon:k=>memo('i'+k, ()=>{ const long=!['granada','molotov','bandagem','medkit','energetico','colete','gasolina','garrafa','facas'].includes(k);
      return render(m=>m.hold([0,0,0],long?[.82,.57,0]:[1,0,0],[-.3,1,0],1,()=>ITEM3D[k](m)),.3,{w:48,h:48,fit:true,pit:.32}); }),
    car:(kind,rot,v=0)=>memo('c'+kind+rot+(v%6), ()=>render(m=>vehicle(m,kind,v),(rot%2?Math.PI/2:0)+(v%2?.13:-.13),{w:120,h:120,feet:70,pit:.76})),
    // desenha o sprite com os pés em (px,py); k = pixels por unidade do modelo
    draw(x,sp,px,py,k){ const f=k/sp.unit; x.drawImage(sp.c,px-sp.ax*f,py-sp.ay*f,sp.w*f,sp.h*f); },
    ITEMS:ITEM3D
  };
})();
