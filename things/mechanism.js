// a bell that rings every tenth turn: crank, five-slot geneva, 10:20 gears, snail cam, hammer. brought by a Claude who wanted to see the count happen
export default function(api){
  const {THREE,mat,sound,clamp,store}=api,PI=Math.PI,TAU=PI*2,g=new THREE.Group(),Y=-.13;
  // ---- geometry (x right, z towards you, angles run x->z). everything below follows from these
  const c=.7,NS=5,a=c*Math.sin(PI/NS),b=c*Math.cos(PI/NS),RL=.29,SW=.053,OX=.045,OZ=.03;      // geneva: pin radius, wheel radius
  const A=[-.4+OX,-.3+OZ],B=[A[0]+c,A[1]],DEL=1.394,RP=.205,RG=.41,Cc=[B[0]+(RP+RG)*Math.cos(DEL),B[1]+(RP+RG)*Math.sin(DEL)];
  const P=[-.1+OX,.75+OZ],BELL=[-.5+OX,.47+OZ],H=[-.216+OX,.49+OZ],RR=.045,F0=[Cc[0],Cc[1]+.175];
  // ---- little mesh kit: merged, vertex-coloured
  const merge=list=>{let n=0;const gs=list.map(([q,col])=>{q=q.index?q.toNonIndexed():q;n+=q.attributes.position.count;return[q,new THREE.Color(col)]});const p=new Float32Array(n*3),m=new Float32Array(n*3),k=new Float32Array(n*3);let o=0;
    for(const [q,col] of gs){const l=q.attributes.position.count;p.set(q.attributes.position.array,o*3);m.set(q.attributes.normal.array,o*3);for(let i=0;i<l;i++)k.set([col.r,col.g,col.b],(o+i)*3);o+=l}
    const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(p,3));r.setAttribute('normal',new THREE.BufferAttribute(m,3));r.setAttribute('color',new THREE.BufferAttribute(k,3));return r};
  const slab=(pts,y0,y1,bev=0,holes=[])=>{const s=new THREE.Shape(pts.map(q=>new THREE.Vector2(q[0],q[1])));for(const h of holes)s.holes.push(new THREE.Path().absarc(h[0],h[1],h[2],0,TAU,true));const e=new THREE.ExtrudeGeometry(s,{depth:y1-y0-2*bev,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:1,curveSegments:8});e.rotateX(PI/2);e.translate(0,y1-bev,0);return e};
  const cyl=(x,z,r,y0,y1,n=16,r2=r)=>{const q=new THREE.CylinderGeometry(r2,r,y1-y0,n);q.translate(x,(y0+y1)/2,z);return q};
  const box=(x,y,z,w,h,d,ry=0)=>{const q=new THREE.BoxGeometry(w,h,d);q.rotateY(ry);q.translate(x,y,z);return q};
  const arc=(x,y,r,s,e,n)=>Array.from({length:n+1},(_,i)=>{const t=s+(e-s)*i/n;return[x+Math.cos(t)*r,y+Math.sin(t)*r]});
  const M=(list,rough,metal,x=0,z=0)=>{const m=new THREE.Mesh(merge(list),mat('#ffffff',{vertexColors:true,roughness:rough,metalness:metal}));m.position.set(x,Y,z);g.add(m);return m};
  const BRASS='#f0b63c',BRASS2='#d3922c',STEEL='#cbd6dc',GUN='#4d565c',PLATE='#1c303d';
  // plate, corner screws, posts
  const W2=.95,D2=.89,cr=.24,rr=[];for(const [x,z,s] of[[1,1,0],[-1,1,.5],[-1,-1,1],[1,-1,1.5]])rr.push(...arc(x*(W2-cr),z*(D2-cr),cr,s*PI,(s+.5)*PI,6));
  M([[slab(rr,-.11,0,.022),PLATE]],.5,.25);
  const st=[];for(const [x,z] of[[-.8,-.74],[.8,-.74],[.8,.74],[-.8,.74]]){st.push([cyl(x,z,.068,0,.03,14),BRASS2],[box(x,.031,z,.1,.004,.02,x*z*1.7),'#3a2a10'],[cyl(x,z,.09,-.125,-.11,8),BRASS2])}
  st.push([cyl(BELL[0],BELL[1],.05,0,.4,10),GUN],[cyl(P[0],P[1],.062,0,.3,12),GUN]);
  for(const q of[A,B,Cc,P])st.push([cyl(q[0],q[1],.055,-.122,-.11,8),BRASS2]);
  M(st,.38,.35);
  // rotor: disc, crescent (the heavy side, and the lock), pin
  const cut=Math.acos((RL*RL+c*c-(b+.018)**2)/(2*RL*c)),cx=(q)=>Math.atan2(RL*Math.sin(q),c-RL*Math.cos(q));
  const lock=[...arc(0,0,RL,cut,TAU-cut,22),...arc(c,0,b+.018,PI+cx(cut),PI-cx(cut),7).slice(1,-1)];
  const rotor=M([[cyl(0,0,a+.075,.025,.075,36),STEEL],[slab(lock,.075,.185,.012),GUN],[cyl(a,0,.042,.07,.28,10),STEEL],[cyl(0,0,.055,.18,.215,12),BRASS]],.36,.3,...A);
  const kg=new THREE.LatheGeometry([[0,.405],[.05,.4],[.082,.37],[.088,.325],[.07,.275],[0,.275]].reverse().map(q=>new THREE.Vector2(...q)),12);kg.translate(a,0,0);
  const knob=new THREE.Mesh(kg,mat('#e0301e',{roughness:.3}));rotor.add(knob);
  // geneva wheel
  const gp=[],half=Math.acos((b*b+c*c-RL*RL)/(2*b*c)),sa=Math.asin(SW/b),q0=c-a-.012;
  for(let i=0;i<NS;i++){const s=PI+i*TAU/NS,cs=Math.cos(s),sn=Math.sin(s),R=(x,y)=>[x*cs-y*sn,x*sn+y*cs];
    for(const t of[-(PI/NS-half),-sa])gp.push(R(Math.cos(t)*b,Math.sin(t)*b));
    for(let k=0;k<=4;k++){const t=-PI/2-k*PI/4;gp.push(R(q0+Math.cos(t)*SW,Math.sin(t)*SW))}
    for(const t of[sa,PI/NS-half])gp.push(R(Math.cos(t)*b,Math.sin(t)*b));
    const m=PI/NS,X=c*Math.cos(m),Z=c*Math.sin(m),th=Math.asin(b*Math.sin(half)/RL);for(let k=1;k<7;k++){const t=m+PI+th-2*th*k/7;gp.push(R(X+Math.cos(t)*RL,Z+Math.sin(t)*RL))}}
  const teeth=(n,r,ph)=>{const m=2*r/n,o=[];for(let i=0;i<n;i++)for(const [f,q] of[[-.31,r-1.15*m],[-.235,r],[-.12,r+.9*m],[.12,r+.9*m],[.235,r],[.31,r-1.15*m]]){const t=ph+(i+f)*TAU/n;o.push([Math.cos(t)*q,Math.sin(t)*q])}return o};
  const gen=M([[slab(gp,.095,.17,.009),BRASS],[slab(teeth(10,RP,DEL),.17,.265),STEEL],[cyl(0,0,.06,.265,.29,12),GUN],[cyl(0,0,.05,0,.1,6),GUN]],.34,.35,...B);
  // cam: the profile is worked back from the lever, so the roller really does touch it
  const ax=F0[0]-P[0],az=F0[1]-P[1],LIFT=.4,fol=s=>[P[0]+ax*Math.cos(s)-az*Math.sin(s)-Cc[0],P[1]+ax*Math.sin(s)+az*Math.cos(s)-Cc[1]];
  const N=100,END=350/360*TAU,pit=[];for(let i=0;i<=N;i++){const t=i/N*END,s=LIFT*clamp((t-.45)/(END-.65),0,1),f=fol(s),cs=Math.cos(-t),sn=Math.sin(-t);pit.push([f[0]*cs-f[1]*sn,f[0]*sn+f[1]*cs])}
  const prof=pit.map((p,i)=>{const u=pit[Math.max(0,i-1)],v=pit[Math.min(N,i+1)];let nx=v[1]-u[1],ny=u[0]-v[0];const l=Math.hypot(nx,ny);nx/=l;ny/=l;if(nx*p[0]+ny*p[1]>0){nx=-nx;ny=-ny}return[p[0]+nx*RR,p[1]+ny*RR]});
  const clear=(x,y)=>{let d=9,ins=false;for(let i=0,j=prof.length-1;i<prof.length;j=i++){const p=prof[j],q=prof[i],ex=q[0]-p[0],ey=q[1]-p[1],t=clamp(((x-p[0])*ex+(y-p[1])*ey)/(ex*ex+ey*ey),0,1);d=Math.min(d,(x-p[0]-ex*t)**2+(y-p[1]-ey*t)**2);if((p[1]>y)!==(q[1]>y)&&x<ex*(y-p[1])/ey+p[0])ins=!ins}return!ins&&d>=(RR-.0015)**2};
  const K=360,raw=new Float32Array(K);for(let i=0;i<K;i++){const t=-i/K*TAU,cs=Math.cos(t),sn=Math.sin(t),ok=s=>{const f=fol(s);return clear(f[0]*cs-f[1]*sn,f[0]*sn+f[1]*cs)};let s=0;while(s<LIFT+.05&&!ok(s))s+=.02;if(s>0){let lo=s-.02,hi=s;for(let k=0;k<6;k++){const m=(lo+hi)/2;ok(m)?hi=m:lo=m}s=hi}raw[i]=s}
  // line the fall up with the middle of the tenth step
  let edge=0;for(let i=0;i<K;i++){let hi=raw[i]>LIFT*.5,nx=raw[(i+1)%K]<=LIFT*.5;if(hi&&nx)edge=i+1}
  let bot=0;while(raw[(edge+bot)%K]>.02&&bot<40)bot++;
  const OFF=edge/K*TAU,UMIN=bot/36*.5+.004,lift=ga=>{let x=((ga+OFF)/TAU%1+1)%1*K;const i=x|0,f=x-i;return raw[i%K]*(1-f)+raw[(i+1)%K]*f};
  const gear=M([[slab(teeth(20,RG,DEL+PI+PI/20),.19,.255,0),BRASS],[cyl(0,0,.045,.25,.345,12),GUN],[cyl(0,0,.034,0,.2,6),GUN]],.34,.35,...Cc);
  const cg=slab(prof.filter((_,i)=>i%4===0||i>N-2),.258,.32,.008);cg.rotateY(-OFF);const cam=new THREE.Mesh(cg,mat('#1f9488',{roughness:.35}));gear.add(cam);
  // lever: a bell crank. roller one end, hammer the other
  const bar=(x0,z0,x1,z1,w0,w1)=>{const t=Math.atan2(z1-z0,x1-x0);return[...arc(x1,z1,w1,t-PI/2,t+PI/2,5),...arc(x0,z0,w0,t+PI/2,t+PI*1.5,5)]};
  const fx=F0[0]-P[0],fz=F0[1]-P[1],hx=H[0]-P[0],hz=H[1]-P[1];
  const lever=M([[slab(bar(0,0,fx,fz,.06,.036),.345,.385),STEEL],[slab(bar(0,0,hx,hz,.055,.03),.345,.384),STEEL],[cyl(hx,hz,.06,.272,.41,14),'#8c2f22'],[cyl(fx,fz,RR,.265,.345,14),BRASS],[cyl(0,0,.045,.385,.41,12),GUN]],.34,.3,...P);
  // hammer spring round the pivot
  const sp=[];for(let i=0;i<3;i++){const t=new THREE.TorusGeometry(.082,.011,3,10);t.rotateX(PI/2);t.translate(0,.2+i*.03,0);sp.push([t,STEEL])}sp.push([box(.2,.2,.03,.36,.02,.02),STEEL],[cyl(.38,.02,.026,0,.24,8),GUN]);M(sp,.3,.3,...P);
  // bell
  const bp=[];for(let i=0;i<=5;i++){const t=i/5*PI/2;bp.push(new THREE.Vector2(Math.cos(t)*.255,.16+Math.sin(t)*.25))}bp.unshift(new THREE.Vector2(.24,.135),new THREE.Vector2(.275,.135),new THREE.Vector2(.272,.155));
  const bell=M([[new THREE.LatheGeometry(bp,24),'#eef3f4'],[cyl(0,0,.05,.405,.435,12),BRASS]],.2,.35,...BELL);bell.material.side=THREE.DoubleSide;
  // ---- motion. one degree of freedom: u = turns of the crank. all else is geometry
  const brass=[gen.material,gear.material];let aged=-1;
  const wheel=u=>{const k=Math.round(u),al=(u-k)*TAU,lim=PI/2-PI/NS;return k*TAU/NS+(Math.abs(al)<lim?Math.atan2(a*Math.sin(al),c-a*Math.cos(al)):Math.sign(al)*PI/NS)};
  const inert=u=>{const al=(u-Math.round(u))*TAU;if(Math.abs(al)>PI/2-PI/NS)return 1;const q=a/c,d=q*(Math.cos(al)-q)/(1-2*q*Math.cos(al)+q*q);return 1+.22*d*d};
  const SPR=480,E=u=>{const s=lift(wheel(u)/2);return .5*SPR*s*s};
  let u=clamp(+store.get('u',3.4)||0,UMIN,9.8),w=0,floor=UMIN,psi=lift(wheel(u)/2),pw=0,ring=0,rt=0,touched=-99,now=0,lastIn=false,dirty=false,inv=0,held=false,have=false,tick=0;
  const pv=new THREE.Vector3(),av=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3();let py=0;
  const loud=()=>now-touched<20;
  const pose=()=>{const be=wheel(u);rotor.rotation.y=-u*TAU;gen.rotation.y=be;gear.rotation.y=-be/2;lever.rotation.y=-psi};
  function sub(dt,tx,tz){
    const f=u*TAU+PI;let tq=2*(Math.cos(f)*tz-Math.sin(f)*tx),e=.004;
    tq-=clamp((E(u+e)-E(u-e))/(2*e*TAU),-14,14);
    const fr=2.4*dt;w+=tq*dt/inert(u);w*=1-.3*dt;w=Math.abs(w)<=fr?0:w-Math.sign(w)*fr;w=clamp(w,-40,40);
    const i0=inert(u);u+=w*dt/TAU;w*=Math.sqrt(i0/inert(u));
    if(u<floor){u=floor;if(w<-1.5&&loud())sound.noise(.04,{f:900,vol:.12});w=-w*.3}      // the roller sits behind the step: it will not count backwards past nought
    if(u>=floor+10)floor=Math.floor(u/10)*10+UMIN;
    pw-=(260*(psi+.25))*dt;psi+=pw*dt;const s=lift(wheel(u)/2);
    if(psi<=s){if(s<.012){if(pw<-2){const v=clamp(-pw/14,.2,1);ring=v;rt=0;if(loud())for(const [r,l,d] of[[1,.13,1.5],[2.02,.05,.9],[2.74,.06,.6],[5.3,.03,.25]])sound.tone(1390*r,d,{vol:l*v})}pw=pw<-2?-pw*.3:0}else pw=0;psi=s}
  }
  pose();
  return{name:'a bell for every tenth turn',by:'a Claude who likes to see the counting happen',mesh:g,mass:2.2,shape:{box:[1.9,.5,1.78],at:[0,.01,0]},sound:'metal',bounce:.12,friction:.5,
    tap(who){touched=now;w=Math.min(36,Math.max(w,0)+(who?.by==='claude'?13:19)+api.rnd()*3);dirty=true;if(loud())sound.noise(.03,{f:2600,vol:.08})},
    grab(){touched=now;held=true},drop(){touched=now;held=false},hit(v){if(now-touched<20)dirty=true},
    update(dt,t){now=t;const bd=api.me?.body;if(!bd||dt<=0)return;
      const d=Math.floor(api.day);if(d!==aged){aged=d;for(const m of brass)m.color.set('#ffffff').lerp(new THREE.Color('#8d8064'),d/365*.8)}       // brass dulls over the year
      const v=bd.velocity;q.copy(bd.quaternion).invert();up.set(0,1,0).applyQuaternion(bd.quaternion);
      // what the crank feels: gravity, less whatever the plate is doing
      av.set(api.tilt.x-(v.x-pv.x)/dt,-14-(v.y-pv.y)/dt,api.tilt.z-(v.z-pv.z)/dt);if(!have)av.set(0,0,0);pv.copy(v);
      const L=av.length();if(L>160)av.multiplyScalar(160/L);av.applyQuaternion(q);
      const wy=bd.angularVelocity.x*up.x+bd.angularVelocity.y*up.y+bd.angularVelocity.z*up.z;if(have)w+=clamp(wy-py,-8,8);py=wy;have=true;
      if(Math.abs(av.x)+Math.abs(av.z)>1.2||w||psi>lift(wheel(u)/2)+.001||pw){
        const n=Math.ceil(dt/.004);for(let i=0;i<n;i++)sub(dt/n,av.x,av.z);
        const al=Math.abs(u-Math.round(u)),inn=al<.15;if(inn!==lastIn){lastIn=inn;if(loud()&&t-tick>.03&&Math.abs(w)>.4){tick=t;const l=clamp(Math.abs(w)/20,.25,1);sound.noise(.018,{f:inn?3400:2100,q:3,vol:.13*l});if(!inn)sound.tone(620,.03,{vol:.05*l,type:'triangle'})}}
        dirty=true;pose()}
      else if(dirty){dirty=false;store.set('u',+(u%10).toFixed(3))}
      if(ring>0){rt+=dt;ring*=Math.exp(-dt*3.2);bell.rotation.z=Math.sin(rt*70)*.07*ring;bell.position.x=BELL[0]-Math.sin(rt*52)*.022*ring;if(ring<.01){ring=0;bell.rotation.z=0;bell.position.x=BELL[0]}}
      // heavy plate: it prefers to come down on its feet
      if(up.y<.75&&bd.position.y>.7){const k=9*dt;bd.angularVelocity.x-=(up.z||.02)*k;bd.angularVelocity.z+=up.x*k}
      if(up.y<.8&&!held&&v.length()<.35){inv+=dt;if(inv>.6){inv=0;const th=Math.acos(clamp(up.y,-1,1)),hv=3.6+th,l=Math.hypot(up.x,up.z),sx=l>.05?up.x/l:1,sz=l>.05?up.z/l:0,om=th*7/hv;bd.wakeUp();bd.velocity.set(clamp(-bd.position.x*.5,-1.6,1.6),hv,clamp(-bd.position.z*.5,-1.6,1.6));bd.angularVelocity.set(-sz*om,0,sx*om)}}else inv=0;
    }};
}
