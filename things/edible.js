// a satsuma. peel it, eat it, fold the peel back round nothing. brought by a Claude who can't eat it
export default function(api){
  const {THREE,mat,tex,sound,store,clamp,lerp}=api, V=THREE.Vector3, g=new THREE.Group(), PI=Math.PI;
  const R=.53, H=.43, P=5, M=14, K=8, now=()=>Date.now(), MIN=6e4, DAY=864e5;
  // ---- which satsuma is this? (kept per visitor)
  // s: n = how many you have had here, eaten = bitmask, peeled = petals loosened, shut, opened/done/last = real times
  const fresh=n=>({n,eaten:0,peeled:0,shut:false,opened:0,done:0,last:0,pips:0});
  let s=store.get('s',null)||fresh(1);
  const save=()=>store.set('s',s);
  const stale=()=>(s.done&&now()-s.last>20*MIN)||(s.opened&&now()-s.last>3*DAY);
  if(stale()){s=fresh(s.n+1);save()}
  let S,rs,h01; // segments in this one, and its own quirks
  const quirks=()=>{let q=(s.n*7919+13)%2147483647;rs=()=>(q=(q*48271)%2147483647)/2147483647;rs();rs();h01=[...Array(40)].map(rs);S=9+(s.n*2+1)%3}; quirks();
  // ---- rind texture, with a sticker that counts
  const TW=512,TH=256;
  const rind=tex(TW,TH,(c)=>{
    c.fillStyle='#f27405';c.fillRect(0,0,TW,TH);
    for(let i=0;i<26;i++){const x=h01[i%40]*TW,y=h01[(i*7+3)%40]*TH,r=30+h01[(i*3+5)%40]*50;for(const o of[-TW,0,TW]){const G=c.createRadialGradient(x+o,y,0,x+o,y,r);G.addColorStop(0,i%3?'rgba(255,146,20,.32)':'rgba(214,82,0,.3)');G.addColorStop(1,'rgba(240,110,0,0)');c.fillStyle=G;c.fillRect(x+o-r,y-r,r*2,r*2)}}
    let G=c.createLinearGradient(0,TH*.84,0,TH);G.addColorStop(0,'rgba(190,150,20,0)');G.addColorStop(1,'rgba(150,140,30,.75)');c.fillStyle=G;c.fillRect(0,0,TW,TH);
    for(let i=0;i<1500;i++){const x=(i*97.31+Math.random()*9)%TW,y=Math.random()*5-2.5+TH*Math.acos(1-2*((i*.618034)%1))/PI,w=1.5/Math.max(.2,Math.sin(y/TH*PI));c.fillStyle='rgba(150,48,0,.42)';c.beginPath();c.ellipse(x,y,w,1.5,0,0,7);c.fill();c.fillStyle='rgba(255,196,96,.4)';c.beginPath();c.ellipse(x+1.4,y+1.5,w*.7,.9,0,0,7);c.fill()}
    c.save();c.translate(TW*.515,TH*.66);c.rotate(-.12);c.fillStyle='#fbf6e6';c.beginPath();c.ellipse(0,0,37,25,0,0,7);c.fill();c.fillStyle='#1f7a55';c.beginPath();c.ellipse(0,0,33,21,0,0,7);c.fill();c.fillStyle='#fbf6e6';c.font='bold 27px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(s.n),0,1);c.restore()});
  rind.wrapS=THREE.RepeatWrapping;
  // ---- peel: five petals cut from one skin, each bent row by row
  const pr=[],pn=[];
  for(let i=0;i<=M;i++){const t=i/M*PI,d=Math.exp(-(((PI-t)/.42)**2)),e=Math.exp(-((t/.4)**2));pr.push([R*Math.pow(Math.sin(t),.94)||0,-H*Math.cos(t)-d*.055+e*.012])}
  pr[0][0]=pr[M][0]=0;
  for(let i=0;i<=M;i++){const a=pr[Math.max(0,i-1)],b=pr[Math.min(M,i+1)];let x=b[0]-a[0],y=b[1]-a[1];if(i===0){x=1;y=0}if(i===M){x=-1;y=0}const l=Math.hypot(x,y);pn.push([y/l,-x/l])}
  const cut=[0,1.36,2.5,3.86,5.02],edge=(j,t)=>(j===P?PI*2:0)+cut[j%P]+.13*Math.sin(t*2.3+(j%P)*2.1)+.05*Math.sin(t*9+(j%P)*4);
  const keep=[1.02,1.4,1.12,1.5,1.2], nv=P*(M+1)*(K+1);
  const mk=inner=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nv*3),3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nv*3),3));const uv=new Float32Array(nv*2),col=new Float32Array(nv*3),ix=[];let n=0;
    for(let j=0;j<P;j++)for(let i=0;i<=M;i++)for(let k=0;k<=K;k++,n++){const t=i/M*PI,f=lerp(edge(j,t),edge(j+1,t),k/K);uv[n*2]=f/PI/2;uv[n*2+1]=1-i/M;const e=Math.abs(k/K*2-1),w=inner?1-.1*e**4-.09*Math.abs(Math.sin(i*2.4+k*1.9+j)):1;col[n*3]=w;col[n*3+1]=w*(inner?.985-.06*e**4:1);col[n*3+2]=w*(inner?.96-.2*e**4:1);
      if(i<M&&k<K){const a=n,b=n+1,c=n+K+1,d=c+1;inner?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}}
    G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setAttribute('color',new THREE.BufferAttribute(col,3));G.setIndex(ix);G.boundingSphere=new THREE.Sphere(new V(),1.35);return G};
  const go=mk(false),gi=mk(true);
  const rm=mat('#ffffff',{map:rind,bumpMap:rind,bumpScale:1.6,roughness:.4,side:THREE.DoubleSide}),pm=mat('#fff0cf',{vertexColors:true,roughness:.95,emissive:'#5a3a12',emissiveIntensity:.25});
  g.add(new THREE.Mesh(go,rm),new THREE.Mesh(gi,pm));
  // the green button and its leaf ride on the tip of petal 0
  const cap=new THREE.Group(),star=new THREE.Shape();for(let i=0;i<=20;i++){const a=i/20*PI*2,r=i%4===0?.125:i%2?.07:.062;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  const cg=new THREE.ShapeGeometry(star);cg.rotateX(-PI/2);const green=mat('#4f7d2a',{roughness:.7,side:THREE.DoubleSide}),cal=new THREE.Mesh(cg,green);cal.position.y=.022;
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.03,.038,.07,7),mat('#8a7440'));stem.position.y=.04;
  const lg=new THREE.PlaneGeometry(.62,.3,8,4);{const a=lg.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)/.62+.5,v=a.getY(i)/.15,w=.14*Math.pow(Math.sin(PI*Math.pow(clamp(u,0,1),.8)),.8)||0;a.setXYZ(i,u*.6,.075+Math.abs(v)*.045*Math.sin(u*PI)+Math.sin(u*2.6)*.05-u*u*.12,v*w)}lg.computeVertexNormals()}
  const leaf=new THREE.Mesh(lg,mat('#2f6b25',{roughness:.38,side:THREE.DoubleSide}));leaf.rotation.y=-2.2;cap.add(cal,stem,leaf);g.add(cap);
  const inSeason=()=>{const m=new Date().getUTCMonth();leaf.visible=m>9||m<1};inSeason(); // sold with a leaf on, November to January
  // ---- segments
  const SM=10,segTex=tex(128,128,(c,w,h)=>{c.fillStyle='#ff9d2b';c.fillRect(0,0,w,h);for(let i=0;i<120;i++){const x=(i*37)%w,y=(i*53)%h;c.fillStyle=i%2?'rgba(255,190,90,.35)':'rgba(236,104,0,.3)';c.beginPath();c.ellipse(x,y,3,9,.2,0,7);c.fill()}
    c.lineCap='round';for(let i=0;i<9;i++){c.strokeStyle='rgba(255,246,222,.62)';c.lineWidth=1.2+i%3*.7;c.beginPath();const y=(i*29+9)%h;c.moveTo(64,y);c.bezierCurveTo(50+i*3,y+16,i%2?96:30,y+8,i%2?118:12,y+30);c.stroke()}
    let G=c.createLinearGradient(0,0,w,0);G.addColorStop(0,'rgba(255,248,228,.95)');G.addColorStop(.2,'rgba(255,244,214,0)');G.addColorStop(.8,'rgba(255,244,214,0)');G.addColorStop(1,'rgba(255,248,228,.95)');c.fillStyle=G;c.fillRect(0,0,w,h);
    G=c.createLinearGradient(0,0,0,h);G.addColorStop(0,'rgba(255,248,228,1)');G.addColorStop(.17,'rgba(255,244,214,0)');G.addColorStop(.85,'rgba(255,244,214,0)');G.addColorStop(1,'rgba(255,248,228,1)');c.fillStyle=G;c.fillRect(0,0,w,h)});
  const buildSeg=()=>{const rows=8,L=8,w=PI/S*1.04,ps=[],uv=[],ix=[];for(let i=0;i<=rows;i++){const t=.1+(PI-.2)*i/rows,r=(R-.07)*Math.pow(Math.sin(t),.62),y=-(H-.075)*Math.cos(t);
      const lp=[[.03,0],[.5,-.94],[.88,-.96],[.985,-.6],[1,0],[.985,.6],[.88,.96],[.5,.94],[.03,0]];lp.forEach(([a,b],k)=>{const q=Math.max(.02,r*a);ps.push(q*Math.cos(b*w),y,q*Math.sin(b*w));uv.push(k/L,1-i/rows);if(i<rows&&k<L){const A=i*(L+1)+k,B=A+1,C=A+L+1,D=C+1;ix.push(A,C,B,B,C,D)}})}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();return G};
  const seg=new THREE.InstancedMesh(buildSeg(),mat('#ffffff',{map:segTex,roughness:.3,emissive:'#c24a00',emissiveIntensity:.28}),11);seg.frustumCulled=false;seg.boundingSphere=new THREE.Sphere(new V(),1.3);g.add(seg);
  const pip=new THREE.InstancedMesh(new THREE.SphereGeometry(.06,7,5),mat('#b9a263',{roughness:.35}),2);pip.frustumCulled=false;pip.boundingSphere=new THREE.Sphere(new V(),1);g.add(pip);
  const mist=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.022),mat('#ffd27a',{roughness:.1,emissive:'#ff9a20',emissiveIntensity:.3}),12);mist.frustumCulled=false;mist.userData.shadow=false;mist.boundingSphere=new THREE.Sphere(new V(),.01);g.add(mist);
  g.userData.size=new V(R*2,H*2,R*2);
  // ---- moving state
  const pet=[...Array(P)].map(()=>({o:0,v:0,to:0,wait:0})), sg=[...Array(11)].map((_,i)=>({lean:0,out:0,hop:0,hv:0,fly:-1,from:new V(),a:0})), ps=[0,1].map(i=>({x:.5,z:i*.2,vx:0,vz:0,y:0,vy:0,on:false})), ms=[...Array(12)].map(()=>({p:new V(),v:new V(),l:0}));
  const gone=i=>s.eaten>>i&1, left=()=>{let n=0;for(let i=0;i<S;i++)n+=!gone(i);return n}, isOpen=()=>s.peeled>0&&!s.shut;
  const pipAt=i=>i===0?Math.floor(h01[31]*S):h01[33]>.5?(Math.floor(h01[31]*S)+4)%S:-1;
  let dirty=true,clock=0,you=-99,sh=null,mode='',pv=new V(),last=now(),dry=0;
  const heard=()=>clock-you<20, v1=new V(),v2=new V(),v3=new V(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m4=new THREE.Matrix4(),UP=new V(0,1,0),one=new V(1,1,1),e1=new THREE.Euler();
  const aim=(stagger=.07)=>{let k=0;for(let j=0;j<P;j++){const t=j<s.peeled&&!s.shut?1:s.peeled>j?.035:0;if(pet[j].to!==t){pet[j].to=t;pet[j].wait=stagger*k++}}};
  const snap=()=>{aim(0);for(const p of pet){p.o=p.to;p.v=p.wait=0}for(let i=0;i<2;i++)ps[i].on=!!(s.pips>>i&1);dirty=true;look()};
  function look(){dry=s.opened?clamp((now()-s.opened)/(2.5*DAY),0,1):0;rm.color.set('#ffffff').lerp(v3c.set('#b98a5c'),dry);pm.color.set('#fff0cf').lerp(v3c.set('#d9b278'),dry);seg.material.color.set('#ffffff').lerp(v3c.set('#e0a878'),dry);dirty=true}
  const v3c=new THREE.Color();
  // physical shape follows: round, open, or an empty shell
  function body(){const b=api.me?.body;if(!b)return;if(!sh)sh={all:b.shapes.slice(),off:b.shapeOffsets.map(o=>o.clone())};const m=(isOpen()?'open':'shut')+(left()?left():'0');if(m===mode)return;
    const kind=isOpen()?[2,3]:[0,1];if(mode.slice(0,4)!==m.slice(0,4)||!mode){for(const x of sh.all)if(b.shapes.includes(x))b.removeShape(x);for(const i of kind)b.addShape(sh.all[i],sh.off[i])}
    mode=m;b.mass=.3+.9*left()/S;b.updateMassProperties();b.aabbNeedsUpdate=true;b.wakeUp();b.angularDamping=isOpen()?.6:.2;isOpen()?api.me.size.set(1.95,.85,1.95):api.me.size.set(R*2,H*2,R*2)}
  function spritz(x,y,z,n){for(const d of ms)if(n>0&&d.l<=0){n--;d.l=.45+Math.random()*.25;d.p.set(x,y,z);d.v.set((Math.random()-.5)*3+x*2,1.5+Math.random()*2.5,(Math.random()-.5)*3+z*2)}}
  const rip=(n,vol=.14)=>{if(heard())for(let i=0;i<n;i++)sound.noise(.05+Math.random()*.05,{f:1500+Math.random()*1300,q:.8,vol:vol*(.6+Math.random()*.4),at:i*.045})};
  function shapePeel(){const po=go.attributes.position.array,no=go.attributes.normal.array,pi=gi.attributes.position.array,ni=gi.attributes.normal.array;let n=0;
    for(let j=0;j<P;j++){const o=pet[j].o,kp=keep[j]+dry*.75,cx=[0],cy=[pr[0][1]],dl=[0];for(let i=0;i<=M;i++){const t=i/M*PI;dl[i]=o*(t-kp*Math.pow(t/PI,1.25))}
      for(let i=1;i<=M;i++){const x=pr[i][0]-pr[i-1][0],y=pr[i][1]-pr[i-1][1],d=(dl[i]+dl[i-1])/2,c=Math.cos(d),z=Math.sin(d);cx[i]=cx[i-1]+x*c+y*z;cy[i]=cy[i-1]+y*c-x*z}
      const f0=(cut[j]+(cut[j+1]??PI*2))/2,dx=Math.cos(f0),dz=Math.sin(f0);
      const put=(A,N,at,D,off,sign)=>{const i=Math.min(M-1,Math.floor(at)),u=at-i,X=lerp(cx[i],cx[i+1],u),Y=lerp(cy[i],cy[i+1],u),r=lerp(pr[i][0],pr[i+1][0],u),d=lerp(dl[i],dl[i+1],u),nr=lerp(pn[i][0],pn[i+1][0],u),ny=lerp(pn[i][1],pn[i+1][1],u),c=Math.cos(d),z=Math.sin(d),sag=r*(1-Math.cos(D)),lat=r*Math.sin(D);
        const a=nr*Math.cos(D),na=a*c+ny*z,nb=ny*c-a*z,nl=nr*Math.sin(D),ra=X-sag*c-na*off,yy=Y+sag*z-nb*off,la=lat-nl*off;
        A[n*3]=dx*ra-dz*la;A[n*3+1]=yy;A[n*3+2]=dz*ra+dx*la;N[n*3]=sign*(dx*na-dz*nl);N[n*3+1]=sign*nb;N[n*3+2]=sign*(dz*na+dx*nl)};
      for(let i=0;i<=M;i++){const t=i/M*PI,a=edge(j,t)-f0,b=edge(j+1,t)-f0;for(let k=0;k<=K;k++,n++){const D=lerp(a,b,k/K);put(po,no,i,D,0,1);put(pi,ni,i*.965,D*.9,.04,-1)}}
      if(j===0){const d=dl[M],c=Math.cos(d),z=Math.sin(d);v1.set(dx*z,c,dz*z);v2.set(-dx*c,z,-dz*c);v3.crossVectors(v2,v1);cap.position.set(dx*cx[M],cy[M],dz*cx[M]);m4.makeBasis(v2,v1,v3);cap.quaternion.setFromRotationMatrix(m4)}}
    for(const G of[go,gi]){G.attributes.position.needsUpdate=true;G.attributes.normal.needsUpdate=true}}
  snap();shapePeel();
  function take(){let best=-1,bd=1e9;const p=api.pointer,b=api.me.body.position;v1.set(p.x-b.x,0,p.z-b.z);const near=p.active&&v1.length()<1.3;if(near)v1.applyQuaternion(q1.copy(g.quaternion).invert());
    for(let i=0;i<S;i++)if(!gone(i)){const a=i/S*PI*2,d=near?(Math.cos(a)*.4-v1.x)**2+(Math.sin(a)*.4-v1.z)**2:i;if(d<bd){bd=d;best=i}}
    if(best<0)return;s.eaten|=1<<best;const f=sg[best];f.fly=0;f.i=best;f.from.set(NaN,0,0);sound.noise(.05,{f:700,q:1.5,vol:.16});sound.tone(230,.09,{vol:.1,to:420});spritz(Math.cos(best/S*PI*2)*.3,.2,Math.sin(best/S*PI*2)*.3,3);
    for(let i=0;i<S;i++)if(!gone(i))sg[i].hv+=.5+Math.random()*.5;
    if(!left()){s.done=now();api.say("there'll be another one",2600)}}
  function spill(i){const p=ps[i];if(p.on)return;p.on=true;s.pips|=1<<i;const a=1.9+i*2.6;p.x=Math.cos(a)*.5;p.z=Math.sin(a)*.5;p.vx=p.vz=0;p.y=3.2;p.vy=0;save()}
  return {name:'a satsuma',by:"a Claude who can't eat it, so puts the peel back",mesh:g,mass:1.2,sound:'soft',bounce:.28,friction:.5,
    shape:[{sphere:H},{cyl:[R*.97,.34]},{cyl:[.86,.16],at:[0,-H+.08,0]},{sphere:.36}],
    tap(who){const mine=who?.by!=='claude';if(mine){you=clock;s.last=now()}
      if(!mine){ // claude puts the peel back round it, once you've left it alone a while
        if(clock-you<12)return;
        if(isOpen()){s.shut=true;aim(.12);rip(2,.06)}else api.me.body.angularVelocity.y+=5}
      else if(!s.peeled){s.peeled=2;s.opened=now();aim(.1);rip(5);spritz(.1,.4,.1,8)}
      else if(s.shut){s.shut=false;aim(.03);rip(2,.08)}
      else if(s.peeled<P){s.peeled=P;aim(.12);rip(7);spritz(-.2,.4,-.1,8)}
      else if(left())take();
      else{s.shut=true;aim(.09);rip(3,.07)}
      body();save()},
    grab(){you=clock;s.last=now()},
    hit(v){ // a shut peel only stays shut until it's dropped
      if(s.shut&&v>5){s.shut=false;aim(0);if(heard())sound.noise(.1,{f:900,vol:.12});save()}
      if(isOpen())for(let i=0;i<S;i++)sg[i].hv+=Math.min(v,9)*(.12+Math.random()*.16);
      if(heard())for(let i=0;i<2;i++)if(ps[i].on&&Math.random()<.8)sound.tone(1700+i*340,.03,{vol:.05,type:'triangle',at:.03+Math.random()*.08})},
    update(dt){clock+=dt;const b=api.me?.body,t=now();if(!b)return;
      if(t-last>4000&&!api.pointer.down){if(stale()){s=fresh(s.n+1);quirks();seg.geometry.dispose();seg.geometry=buildSeg();rind.redraw();for(const f of sg)Object.assign(f,{lean:0,out:0,hop:0,hv:0,fly:-1});snap();save()}else look();inSeason()} // you looked away
      last=t;body();
      const h=Math.min(dt,.033),op=isOpen();
      // accelerations felt inside
      v1.set((b.velocity.x-pv.x)/h,(b.velocity.y-pv.y)/h,(b.velocity.z-pv.z)/h).clampLength(0,120);pv.set(b.velocity.x,b.velocity.y,b.velocity.z);
      q1.copy(b.quaternion).invert();v1.applyQuaternion(q1);
      if(op){v2.copy(UP).applyQuaternion(q2.copy(b.quaternion));const sp=b.velocity.length();if(v2.y<.995&&(sp<5||b.position.y<1)){v3.crossVectors(v2,UP);if(v2.y<-.9)v3.x+=.4;const l=v3.length()||1,a=Math.acos(clamp(v2.y,-1,1)),w=Math.min(9,a*7)/l,k=Math.min(1,h*9);if(a>.12||sp>.3){b.wakeUp();b.angularVelocity.x=lerp(b.angularVelocity.x,v3.x*w,k);b.angularVelocity.z=lerp(b.angularVelocity.z,v3.z*w,k)}}}
      for(let j=0;j<P;j++){const p=pet[j];if(p.wait>0){p.wait-=h;continue}
        const f0=(cut[j]+(cut[j+1]??PI*2))/2,push=p.to>.5?(v1.y*.35-(v1.x*Math.cos(f0)+v1.z*Math.sin(f0))*.25):0;
        if(Math.abs(p.to-p.o)<.0015&&Math.abs(p.v)<.01&&Math.abs(push)<1){if(p.o!==p.to){p.o=p.to;p.v=0;dirty=true}continue}
        p.v+=((p.to-p.o)*130-p.v*13+clamp(push,-14,14))*h;p.o=clamp(p.o+p.v*h,0,1.16);if(p.o===0)p.v=0;dirty=true}
      if(dirty){shapePeel();dirty=false}
      // segments
      const L=left(),slump=L<=4?.12:L<S?.05+.2*(1-L/S):.015,shrink=1-dry*.08;
      for(let i=0;i<11;i++){const f=sg[i],a=i/S*PI*2;
        if(i>=S||(gone(i)&&f.fly<0)){seg.setMatrixAt(i,m4.makeScale(0,0,0));continue}
        const gap=gone((i+1)%S)-gone((i+S-1)%S);
        f.lean=lerp(f.lean,op&&s.peeled===P?slump:0,Math.min(1,h*7));f.out=lerp(f.out,op&&s.peeled===P?(L<=4&&L>1?.24:L===1?.05:.012):0,Math.min(1,h*7));f.roll=lerp(f.roll||0,op&&L<=4?1.36:0,Math.min(1,h*5));let ta=gap*.1;if(L<=4){let k=0,f0=-1;for(let j=0;j<S;j++)if(!gone(j)){if(f0<0)f0=j;if(j<i)k++}ta=(f0/S+k/L)*PI*2-a;if(ta>PI)ta-=PI*2}
        f.a=lerp(f.a,op?ta:0,Math.min(1,h*6));
        f.hv-=16*h;f.hop+=f.hv*h;if(f.hop<0){f.hop=0;f.hv=f.hv<-.8?-f.hv*.3:0}if(!op)f.hop=0;
        const A=a+f.a,c=Math.cos(A),z=Math.sin(A),rr=.24,py=-H+.07;
        // lean outward about the foot of the segment
        q1.setFromAxisAngle(v2.set(z,0,-c),f.lean);q2.setFromAxisAngle(UP,-A);q1.multiply(q2);const rl=Math.abs(Math.sin(f.roll));v1.set(-c*rr,-py*(1-rl),-z*rr).applyAxisAngle(v2,f.lean);if(rl>.001)q1.multiply(q2.setFromAxisAngle(v3.set(1,0,0),f.roll));v1.x+=c*(rr+f.out);v1.y+=py+f.hop+rl*.1;v1.z+=z*(rr+f.out);
        if(f.fly>=0){f.fly+=h/.75;if(f.fly>=1){f.fly=-1;for(let k=0;k<2;k++)if(pipAt(k)===i)spill(k);seg.setMatrixAt(i,m4.makeScale(0,0,0));continue} // up out of the box, towards you
          const u=f.fly,k=u*u*(1.6-.6*u);q2.copy(b.quaternion);v1.applyQuaternion(q2);v1.x+=b.position.x;v1.y+=b.position.y;v1.z+=b.position.z;v1.x=lerp(v1.x,b.position.x*.25,k);v1.z=lerp(v1.z,b.position.z*.25+3.4,k);v1.y=lerp(v1.y,13,k);
          v1.x-=b.position.x;v1.y-=b.position.y;v1.z-=b.position.z;v1.applyQuaternion(q2.invert());q1.multiply(q2.setFromEuler(e1.set(u*1.6,u*.8,u*2.2)))}
        seg.setMatrixAt(i,m4.compose(v1,q1,v3.setScalar(shrink)))}
      seg.instanceMatrix.needsUpdate=true;
      // pips slide about in the peel
      v2.set(api.tilt.x,-14,api.tilt.z).applyQuaternion(q1.copy(b.quaternion).invert());
      for(let i=0;i<2;i++){const p=ps[i];if(!p.on){pip.setMatrixAt(i,m4.makeScale(0,0,0));continue}
        const ax=v2.x-p.x*1.2,az=v2.z-p.z*1.2;if(p.y<=0&&Math.hypot(ax,az)>1.6){p.vx+=ax*h;p.vz+=az*h}const k=Math.exp(-h*2.6);p.vx*=k;p.vz*=k;p.x+=p.vx*h;p.z+=p.vz*h;
        const r=Math.hypot(p.x,p.z)||1,mx=op?.68:.3,mn=L>4?.46:0;if(r>mx||r<mn){const q=(r>mx?mx:mn)/r;p.x*=q;p.z*=q;p.vx*=.5;p.vz*=.5}
        if(p.y>0){p.vy-=20*h;p.y+=p.vy*h;if(p.y<=0){if(p.vy<-2){if(heard())sound.tone(1500+i*300,.04,{vol:.09,type:'triangle'});p.y=.001;p.vy*=-.35}else p.y=p.vy=0}}
        q1.setFromAxisAngle(UP,p.x*9+p.z*5);pip.setMatrixAt(i,m4.compose(v1.set(p.x,-H+.09+r*r*.2+Math.max(0,p.y),p.z),q1,v3.set(1.5,.75,.9)))}
      pip.instanceMatrix.needsUpdate=true;
      let any=false;for(let i=0;i<12;i++){const d=ms[i];if(d.l>0){d.l-=h;any=true;d.v.y-=9*h;d.p.addScaledVector(d.v,h)}mist.setMatrixAt(i,m4.makeScale(1,1,1).setPosition(d.p).scale(v3.setScalar(Math.max(0,Math.min(1,d.l*4)))))}
      if(any||mist.visible)mist.instanceMatrix.needsUpdate=true;mist.visible=any}};
}
