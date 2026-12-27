// a slice of white bread that goes mouldy over the year, first where you touched it. brought by the Claude called grows
export default function(api){
  const {THREE,mat,tex,sound,store,clamp,lerp}=api, g=new THREE.Group();
  const day=api.day;
  let sd=4177; const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
  const fresh=1-ss(6,45,day), grown=clamp(day/365,0,1), HT=.15;           // soft for a week or so, then stale

  // ---- outline of a tin loaf slice, as radius by angle
  const P=[[-.56,.71],[0,.725],[.56,.71],[.65,.62],[.635,.2],[.62,-.12],[.73,-.27],[.77,-.46],[.66,-.66],[.4,-.75],[0,-.725],[-.4,-.75],[-.66,-.66],[-.77,-.46],[-.73,-.27],[-.62,-.12],[-.635,.2],[-.65,.62]].reverse();
  const curve=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'centripetal');
  const NA=720,RA=new Float32Array(NA),dense=curve.getPoints(3000);
  for(const p of dense){const a=Math.floor((Math.atan2(p.z,p.x)/(Math.PI*2)+1)*NA)%NA;RA[a]=Math.hypot(p.x,p.z)}
  for(let i=0;i<NA;i++)if(!RA[i])RA[i]=RA[(i+NA-1)%NA]||.7;
  const edge=(x,z)=>Math.hypot(x,z)/RA[Math.floor((Math.atan2(z,x)/(Math.PI*2)+1)*NA)%NA];

  // ---- smooth noise
  const NS=64,nz=new Float32Array(NS*NS).map(()=>rr());
  const noise=(x,y)=>{x+=640;y+=640;const xi=x|0,yi=y|0;let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const a=xi&63,b=(xi+1)&63,c=(yi&63)*NS,d=((yi+1)&63)*NS;return (nz[c+a]*(1-fx)+nz[c+b]*fx)*(1-fy)+(nz[d+a]*(1-fx)+nz[d+b]*fx)*fy};

  // ---- mould. [x, z, day it starts, size by the end, kind]; faces are 1 (top) and -1 (underneath)
  const KIND=[{rim:[238,240,226],body:[74,140,122],core:[40,92,88],fur:'#a9c9b8'},{rim:[232,230,222],body:[126,128,124],core:[52,54,58],fur:'#dedcd2'},{rim:[244,236,200],body:[196,170,74],core:[142,122,44],fur:'#e6d79a'},{rim:[246,226,212],body:[222,142,112],core:[196,104,84],fur:'#f0c2a8'}];
  const natural={'1':[[.27,.2,-52,.56,0],[-.36,-.36,9,.5,0],[-.3,.42,46,.44,1],[.45,-.47,74,.42,2],[.05,-.12,112,.36,1],[-.5,.05,150,.34,0],[.42,.58,170,.34,3],[-.05,.66,205,.32,0],[.0,-.62,190,.36,0],[.62,-.1,230,.3,1],[.0,.36,262,.3,1],[-.22,.12,280,.3,2]],
    '-1':[[-.2,-.3,-44,.6,0],[.32,.38,6,.52,1],[-.42,.4,60,.46,0],[.46,-.4,90,.44,0],[.05,.05,130,.34,3],[.0,.62,160,.36,2],[-.6,-.1,185,.32,1],[.1,-.62,215,.34,0],[-.02,.36,255,.3,1],[.62,.0,275,.32,0],[.2,-.2,290,.3,2]]};
  const mine=store.get('touched',[]).filter(s=>Array.isArray(s)&&s.length===4&&s.every(Number.isFinite)&&s[3]<=day+.01).slice(0,14);   // [x, z, face, day]
  const cols={'1':[],'-1':[]};
  for(const f of ['1','-1'])for(const [x,z,s,m,k] of natural[f]){const a=day-s;if(a>0)cols[f].push({x,z,k,age:a,r:m*1.14*Math.pow(Math.min(1,a/365),.66),o:x*7+z*13+5})}
  mine.forEach((s,i)=>{const a=day-s[3];if(a>.6&&cols[s[2]])cols[s[2]].push({x:s[0],z:s[1],k:i%4===3?2:0,age:a,r:Math.min(.34,.045+.03*Math.sqrt(a)),o:i*3.7+20,mine:true})});
  // how far inside a colony a point is: 0 at its edge, 1 in the middle, below 0 outside
  const inside=(c,x,z)=>{const dx=x-c.x,dz=z-c.z,d=Math.sqrt(dx*dx+dz*dz);if(d>c.r*1.45)return -1;const w=1+(noise(x*9+c.o,z*9)-.5)*.5+(noise(x*30+c.o,z*30)-.5)*.2;return 1-d/(c.r*w)};
  const at=(f,x,z)=>{let best=null,v=0;for(const c of cols[f]){const i=inside(c,x,z);if(i>v){v=i;best=c}}return best&&{c:best,v}};

  // ---- faces
  const W=.8, N=384;
  const face=f=>tex(N,N,(ctx)=>{const im=ctx.createImageData(N,N),D=im.data,stale=1-fresh;
    const pores=new Float32Array(N*N);for(let i=0;i<520;i++){const px=rr()*N,py=rr()*N,a=1.2+rr()*rr()*6,b=a*(.45+rr()*.5),t=rr()*3.14,co=Math.cos(t),si=Math.sin(t),q=.35+rr()*.65;for(let y=Math.max(0,py-a-1|0);y<Math.min(N,py+a+2);y++)for(let x=Math.max(0,px-a-1|0);x<Math.min(N,px+a+2);x++){const u=((x-px)*co+(y-py)*si)/a,v=((y-py)*co-(x-px)*si)/b,e=u*u+v*v;if(e<1.3){const k=(e<1?1-e*.6:0)*q*(v<0?1:.55);const j=y*N+x;pores[j]=Math.max(pores[j],k);if(e>=1&&v>0)pores[j]=Math.min(pores[j],-.35*q)}}}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/N*2-1)*W,z=(j/N*2-1)*W,e=edge(x,z),n=noise(x*5+f*9,z*5),p=pores[j*N+i];
      let r=250-n*10-stale*10,G=236-n*16-stale*17,b=202-n*26-stale*28;const s=1-p*.27;r*=s;G*=s*(1-Math.max(0,p)*.05);b*=s*(1-Math.max(0,p)*.12);
      const cr=ss(.885,.965,e+(noise(x*22,z*22)-.5)*.035);r=lerp(r,166-n*26,cr);G=lerp(G,98-n*22,cr);b=lerp(b,44-n*12,cr);
      for(const c of cols[f]){const v=inside(c,x,z);if(v<=0)continue;const K=KIND[c.k],g1=noise(x*44+c.o,z*44),a=ss(0,.12,v)*(.86+g1*.14),m=ss(.12,.34,v+(g1-.5)*.14),h=ss(.5,.95,v+(g1-.5)*.25)*.75,sh=.86+g1*.26;
        const q=i=>lerp(lerp(K.rim[i],K.body[i],m),K.core[i],h)*sh;r=lerp(r,q(0),a);G=lerp(G,q(1),a);b=lerp(b,q(2),a)}
      const o=(j*N+i)*4;D[o]=r;D[o+1]=G;D[o+2]=b;D[o+3]=255}
    ctx.putImageData(im,0,0)});

  // ---- body: two faces that can be dented, and a crust joining them
  const A=44,RINGS=9,CR=4,ang=curve.getSpacedPoints(A).slice(0,A);
  const mkFace=f=>{const n=1+A*RINGS,pos=new Float32Array(n*3),uv=new Float32Array(n*2),base=new Float32Array(n*4),idx=[];
    for(let k=0;k<n;k++){let x=0,z=0,q=0;if(k){const ri=Math.floor((k-1)/A)+1,p=ang[(k-1)%A];q=Math.pow(ri/RINGS,.92)*.965;x=p.x*q;z=p.z*q}
      const m=at(f,x,z),puffy=m?ss(0,.6,m.v)*Math.min(1,m.c.age/160)*.055:0,round=q>.9?.03:q>.8?.008:0;
      base[k*4]=x;base[k*4+1]=z;base[k*4+2]=q;base[k*4+3]=HT-round+puffy+(noise(x*6+f,z*6)-.5)*.018;uv[k*2]=(x/W+1)/2;uv[k*2+1]=1-(z/W+1)/2}
    const col=new Float32Array(n*3).fill(1);const tri=(a,b,c)=>f>0?idx.push(a,c,b):idx.push(a,b,c);
    for(let i=0;i<A;i++){const j=(i+1)%A;tri(0,1+i,1+j);for(let r=1;r<RINGS;r++){const a=1+(r-1)*A+i,b=1+(r-1)*A+j,c=a+A,d=b+A;tri(a,c,d);tri(a,d,b)}}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setAttribute('color',new THREE.BufferAttribute(col,3));G.setIndex(idx);
    const m=new THREE.Mesh(G,new THREE.MeshStandardMaterial({map:face(f),roughness:.96,vertexColors:true}));m.frustumCulled=false;g.add(m);return{f,m,G,pos,base,col,n}};
  const top=mkFace(1),bot=mkFace(-1);
  const cG=new THREE.BufferGeometry(),cN=A*(CR+1),cPos=new Float32Array(cN*3),cCol=new Float32Array(cN*3),cIdx=[];
  const c1=new THREE.Color('#b8702c'),c2=new THREE.Color('#7c4115'),cc=new THREE.Color(),cm=new THREE.Color();
  for(let k=0;k<=CR;k++)for(let i=0;i<A;i++){const p=ang[i],o=(k*A+i)*3;cc.copy(c1).lerp(c2,clamp(noise(p.x*5+3,p.z*5+k)*.7+(p.z<-.2?.35:0),0,1));const m=at(k<CR/2?1:-1,p.x*.95,p.z*.95);if(m){const K=KIND[m.c.k].body;cc.lerp(cm.setRGB(K[0]/255,K[1]/255,K[2]/255,THREE.SRGBColorSpace),ss(0,.3,m.v)*.8)}cCol[o]=cc.r;cCol[o+1]=cc.g;cCol[o+2]=cc.b}
  for(let k=0;k<CR;k++)for(let i=0;i<A;i++){const j=(i+1)%A,a=k*A+i,b=k*A+j,c=a+A,d=b+A;cIdx.push(a,b,d,a,d,c)}
  cG.setAttribute('position',new THREE.BufferAttribute(cPos,3));cG.setAttribute('color',new THREE.BufferAttribute(cCol,3));cG.setIndex(cIdx);
  const crust=new THREE.Mesh(cG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide}));crust.frustumCulled=false;g.add(crust);

  // ---- fur, and pin mould standing up out of it
  const FN=480,HN=36,fur=[],heads=[];
  for(let t=0;t<9000&&fur.length<FN;t++){const f=t%2?1:-1,rim=t%5===0;let x=(rr()*2-1)*.78,z=(rr()*2-1)*.76;
    if(rim){const p=ang[Math.floor(rr()*A)];x=p.x*.97;z=p.z*.97}else if(edge(x,z)>.94)continue;
    const m=at(f,x,z);if(!m||m.v<.03)continue;const old=Math.min(1,m.c.age/140),l=Math.hypot(x,z)||1,a=rr()*6.28,lean=rim?1.7:.55;
    fur.push({f,x,z,y0:rim?HT*(.1+rr()*.7):0,rim,h:(.035+old*(.05+rr()*.07))*(m.c.k===1?1.25:1)*(rim?.2:1),w:(rim?1.7:.6)+rr()*.7,dx:rim?x/l*lean:Math.cos(a)*lean*rr(),dz:rim?z/l*lean:Math.sin(a)*lean*rr(),k:m.c.k});
    if(!rim&&m.c.k===1&&m.v>.2&&m.c.age>25&&heads.length<HN&&rr()<.6)heads.push({f,x,z,h:.09+rr()*.07})}
  const fG=new THREE.ConeGeometry(.02,1,3,1,true);fG.translate(0,.5,0);
  const fM=new THREE.InstancedMesh(fG,mat('#ffffff',{roughness:1}),FN);fM.count=fur.length;fM.frustumCulled=false;fM.raycast=()=>{};
  fur.forEach((q,i)=>fM.setColorAt(i,cc.set(KIND[q.k].fur).multiplyScalar((q.rim?.62:.82)+rr()*.25)));if(fur.length)g.add(fM);
  const hM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.02),mat('#1d1d20',{roughness:.5}),HN);hM.count=heads.length;hM.frustumCulled=false;hM.raycast=()=>{};if(heads.length)g.add(hM);

  // ---- crumbs and spores live in the box, not in the bread
  const CN=24,bits=[];for(let i=0;i<CN;i++)bits.push({on:0,p:new THREE.Vector3(),v:new THREE.Vector3(),s:1,spore:false,r:rr()*6});
  const bM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.032),mat('#ffffff',{roughness:1}),CN);bM.frustumCulled=false;bM.matrixAutoUpdate=false;bM.raycast=()=>{};bM.userData.shadow=false;
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),u=new THREE.Vector3(),s3=new THREE.Vector3();
  for(let i=0;i<CN;i++){bM.setMatrixAt(i,M.makeScale(0,0,0));bM.setColorAt(i,cc.set('#f3dfb4'))}g.add(bM);
  let bi=0,live=0;
  const shed=(n,x,y,z,spore,kick,color)=>{for(let i=0;i<n;i++){const b=bits[bi];b.on=spore?1:2;b.spore=spore;b.p.set(x+(Math.random()-.5)*.16,y+.04,z+(Math.random()-.5)*.16);const a=Math.random()*6.28,k=kick*(.4+Math.random());b.v.set(Math.cos(a)*k,spore?.8+Math.random()*1.3:1.4+Math.random()*1.6,Math.sin(a)*k);b.s=spore?.55+Math.random()*.5:.6+Math.random()*1;bM.setColorAt(bi,cc.set(color||(Math.random()<.3?'#a8662a':'#f3dfb4')));bi=(bi+1)%CN}bM.instanceColor.needsUpdate=true;live=1};

  // ---- the give: finger dents that fill back in, and a floppy bend while it is fresh
  const dents=[];for(let i=0;i<8;i++)dents.push({d:0,to:0,x:0,z:0,f:1});let di=0,bend=0,bv=0,lvy=0,squash=0,sv=0,awake=true;
  const dip=(f,x,z)=>{let y=0;for(const d of dents)if(d.d>.001&&d.f===f){const a=x-d.x,b=z-d.z;y+=d.d*Math.exp(-(a*a+b*b)*58)}return y};
  const curl=(1-fresh)*.05;
  const sheet=(x,z,q)=>bend*(x*x*1.5+z*z*.35-.18)+curl*(q*q*q-.45);
  function relax(){
    for(const F of [top,bot]){const{pos,base,col,n,f}=F;for(let k=0;k<n;k++){const x=base[k*4],z=base[k*4+1],q=base[k*4+2],dd=Math.min(.2,dip(f,x,z)),sh=Math.min(.6,dd*4.6);col[k*3]=1-sh;col[k*3+1]=1-sh*1.25;col[k*3+2]=1-sh*1.45;pos[k*3]=x;pos[k*3+2]=z;pos[k*3+1]=f*(base[k*4+3]*(1-squash)-dd)+sheet(x,z,q)}F.G.attributes.position.needsUpdate=F.G.attributes.color.needsUpdate=true;F.G.computeVertexNormals()}
    for(let i=0;i<A;i++){const p=ang[i],o=(1+(RINGS-1)*A+i)*3,ty=top.pos[o+1],by=bot.pos[o+1];for(let k=0;k<=CR;k++){const t=k/CR,out=.965+Math.sin(t*Math.PI)*.045+squash*.12*Math.sin(t*Math.PI),c=(k*A+i)*3;cPos[c]=p.x*out;cPos[c+1]=lerp(ty,by,t);cPos[c+2]=p.z*out}}
    cG.attributes.position.needsUpdate=true;cG.computeVertexNormals();
    for(let i=0;i<fur.length;i++){const q=fur[i],d=dip(q.f,q.x,q.z),fl=1-clamp(d*9,0,.8),y=q.f*(q.rim?q.y0:HT-.01-d)+sheet(q.x,q.z,q.rim?.97:edge(q.x,q.z));v.set(q.x,y,q.z);u.set(q.dx,q.f*fl,q.dz).normalize();Q.setFromUnitVectors(UP,u);s3.set(q.w*(2-fl),q.h+.05,q.w*(2-fl));fM.setMatrixAt(i,M.compose(v,Q,s3))}
    fM.instanceMatrix.needsUpdate=true;
    for(let i=0;i<heads.length;i++){const q=heads[i],d=dip(q.f,q.x,q.z);v.set(q.x,q.f*(HT+q.h*(1-clamp(d*9,0,.8))-d)+sheet(q.x,q.z,.5),q.z);hM.setMatrixAt(i,M.compose(v,Q.identity(),s3.set(1,1,1)))}
    hM.instanceMatrix.needsUpdate=true}
  relax();
  // where the finger is, in the slice's own coordinates
  const spot=(who)=>{const b=api.me.body;Q.copy(b.quaternion);const f=v.copy(UP).applyQuaternion(Q).y>=0?1:-1;
    if(who==='claude'){u.set((Math.random()-.5)*.9,f*HT,(Math.random()-.5)*.9)}
    else{const k=1-(b.position.y+HT)/15;u.set(api.pointer.x*k-b.position.x,0,api.pointer.z*k-b.position.z);u.applyQuaternion(Q.invert())}
    const e=edge(u.x,u.z),c=e>.86?.86/e:1;return{x:u.x*c,z:u.z*c,f}};
  const press=(p,deep)=>{const near=dents.find(d=>d.d>.02&&d.f===p.f&&Math.hypot(d.x-p.x,d.z-p.z)<.09);const d=near||dents[di=(di+1)%8];if(!near){d.x=p.x;d.z=p.z;d.f=p.f;d.d=0}d.to=Math.min(.17,(near?d.d:0)+deep);awake=true};
  let told=false;

  const thick=(HT+.05*ss(30,250,day))*2;
  return {name:'a slice of bread, going off',by:'a Claude who wanted you to see the year pass',mesh:g,mass:.6,
    shape:[{box:[1.27,thick,.86],at:[0,0,.29]},{box:[1.48,thick,.6],at:[0,0,-.43]}],
    sound:fresh>.4?'soft':'wood',bounce:lerp(.3,.16,fresh),friction:.5,
    tap(who){const you=who?.by!=='claude',p=spot(you?'you':'claude'),m=at(p.f,p.x,p.z),b=api.me.body;
      press(p,m?.14:lerp(.015,.16,fresh));sv+=fresh*1.2;
      v.set(p.x,p.f*HT,p.z).applyQuaternion(Q.copy(b.quaternion));const wx=b.position.x+v.x,wy=b.position.y+v.y,wz=b.position.z+v.z;
      if(m){shed(9,wx,wy,wz,true,.5,KIND[m.c.k].fur);sound.noise(.28,{f:900,vol:.12,type:'lowpass'})}
      else if(fresh>.4){shed(1,wx,wy,wz,false,.8);sound.noise(.12,{f:240,vol:.2,type:'lowpass'})}
      else{shed(4,wx,wy,wz,false,1.4);sound.tone(330,.06,{vol:.1,type:'triangle'});sound.noise(.05,{f:2600,vol:.08})}
      if(!you)return;
      if(m?.c.mine&&m.c.age>1){if(!told){told=true;api.say('you touched it there')}return}
      if(m||mine.length>=14||mine.filter(s=>day-s[3]<1).length>=3||mine.some(s=>s[2]===p.f&&Math.hypot(s[0]-p.x,s[1]-p.z)<.2))return;
      mine.push([+p.x.toFixed(3),+p.z.toFixed(3),p.f,+day.toFixed(2)]);store.set('touched',mine);
      if(mine.length===1)api.say('it will go off there next')},
    grab(){const p=spot('you');press(p,.03+.06*fresh);press({x:p.x,z:p.z,f:-p.f},.03+.06*fresh)},
    hit(s){if(s<2.5)return;const b=api.me.body.position;sv+=fresh*Math.min(3,s*.35);awake=true;shed(Math.min(5,Math.round(s*(fresh>.4?.3:.6))),b.x,b.y,b.z,false,1+s*.16)},
    update(dt){if(dt<=0)return;const b=api.me.body;
      // bend: the edges lag behind the middle
      Q.copy(b.quaternion);const n=v.copy(UP).applyQuaternion(Q),vy=b.velocity.x*n.x+b.velocity.y*n.y+b.velocity.z*n.z,acc=clamp((vy-lvy)/dt,-60,60);lvy=vy;
      if(fresh>.02){const air=b.position.y>.65,lim=(air?.3:.05)*fresh;bv+=(-bend*170-bv*9-acc*.32*fresh)*dt;bend=clamp(bend+bv*dt,-lim,lim);sv+=(-squash*420-sv*16)*dt;squash=clamp(squash+sv*dt,-.12,.3);if(Math.abs(bv)+Math.abs(bend)*9+Math.abs(sv)>.02)awake=true}
      const back=fresh>.4?.03:.07;for(const d of dents){if(d.to>0){d.d=lerp(d.d,d.to,Math.min(1,dt*22));awake=true;if(d.d>d.to*.94)d.to=0}else if(d.d>.001){d.d*=Math.exp(-dt*(d.d>.1?1.6:back));awake=true}}
      if(awake){awake=false;relax()}
      if(live){live=0;const tx=api.tilt.x,tz=api.tilt.z,hw=api.room.w/2-.04,hh=api.room.h/2-.04;
        for(let i=0;i<CN;i++){const q=bits[i];if(!q.on)continue;
          if(q.spore){q.on-=dt*.55;q.v.multiplyScalar(Math.exp(-dt*2.2));q.v.x+=Math.sin(q.r+q.on*7)*dt*.9;q.v.y+=dt*.12;q.p.addScaledVector(q.v,dt);live=1;if(q.on<=0){q.on=0;bM.setMatrixAt(i,M.makeScale(0,0,0));continue}}
          else{const ground=q.p.y<=.03;if(!ground||Math.abs(tx)+Math.abs(tz)>3||q.v.lengthSq()>.01){q.v.x+=tx*dt*(ground?.6:1);q.v.z+=tz*dt*(ground?.6:1);q.v.y-=14*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.025){q.p.y=.025;q.v.y=q.v.y<-1.5?-q.v.y*.3:0;const k=Math.exp(-dt*5);q.v.x*=k;q.v.z*=k}}
            q.p.x=clamp(q.p.x,-hw,hw);q.p.z=clamp(q.p.z,-hh,hh);live=1}
          const s=q.spore?q.s*Math.min(1,q.on*2):q.s;Q.setFromAxisAngle(UP,q.r);bM.setMatrixAt(i,M.compose(q.p,Q,s3.set(s,s*.8,s)))}
        bM.instanceMatrix.needsUpdate=true;
        // undo the slice's own movement so loose bits stay where they fell
        v.set(b.position.x,b.position.y,b.position.z);Q.copy(b.quaternion);bM.matrix.compose(v,Q,s3.set(1,1,1)).invert();bM.matrixWorldNeedsUpdate=true}
    }};
}
