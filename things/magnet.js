// a hairdryer, lying on its side. blows whatever is in front of it. brought by a Claude who was asked for something with pull
export default function(api){
  const {THREE,mat,sound,clamp,lerp,rnd}=api, V=THREE.Vector3, g=new THREE.Group(), PI=Math.PI, CX=-.3, CZ=-.3, TIP=.92;
  // several primitives into one mesh
  const join=(...gs)=>{const p=[],n=[];for(let a of gs){a=a.index?a.toNonIndexed():a;for(const v of a.attributes.position.array)p.push(v);for(const v of a.attributes.normal.array)n.push(v)}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return o};
  const add=(geo,m)=>{const o=new THREE.Mesh(geo,m);g.add(o);return o}, box=(w,h,d,x,y,z,ry=0)=>new THREE.BoxGeometry(w,h,d).rotateY(ry).translate(x,y,z);
  const shell=mat('#48c2a6',{roughness:.32}), black=mat('#1d1c1f',{roughness:.6}), chrome=mat('#e9e6dc',{roughness:.22,metalness:.25}), lintM=mat('#b9b2ab',{roughness:1});

  // drum: a thick ring, open both faces, so either side can be up
  const prof=[[.36,-.2],[.38,-.285],[.42,-.3],[.47,-.285],[.515,-.22],[.53,-.1],[.53,.1],[.515,.22],[.47,.285],[.42,.3],[.38,.285],[.36,.2]].map(a=>new THREE.Vector2(...a));
  const barrel=new THREE.CylinderGeometry(.2,.29,.62,20,1,true).rotateZ(-PI/2).translate(.36,0,CZ);
  const grip=new THREE.CapsuleGeometry(.19,.62,4,12).rotateX(PI/2).scale(1,1.1,1).rotateY(-.13).translate(CX-.07,0,.5);
  add(join(new THREE.LatheGeometry(prof,32).translate(CX,0,CZ),barrel,grip),shell);
  // black: wall behind the fan, flared nozzle, cord grip
  add(join(new THREE.CylinderGeometry(.4,.4,.03,24).translate(CX,0,CZ),new THREE.CylinderGeometry(.27,.2,.3,20,1).rotateZ(-PI/2).scale(1,.85,1.15).translate(TIP-.15,0,CZ),new THREE.CylinderGeometry(.1,.07,.16,10).rotateX(-PI/2).translate(CX-.13,0,.99)),black);
  // fan, on both sides of that wall
  const bl=[];for(let i=0;i<7;i++)for(const s of[-1,1]){const a=i/7*PI*2;bl.push(new THREE.BoxGeometry(.25,.02,.12).rotateX(.5*s).translate(.21,s*.13,0).rotateY(a))}
  const fan=add(join(...bl,new THREE.CylinderGeometry(.09,.09,.34,12)),mat('#f0a53a',{roughness:.5}));fan.position.set(CX,0,CZ);
  // grille and nozzle ring
  const gr=[new THREE.TorusGeometry(.215,.02,6,24).rotateY(PI/2).translate(.65,0,CZ)];
  for(const s of[-1,1]){gr.push(new THREE.TorusGeometry(.2,.014,5,24).rotateX(PI/2).translate(CX,s*.26,CZ),new THREE.TorusGeometry(.38,.022,5,32).rotateX(PI/2).translate(CX,s*.285,CZ));for(let i=0;i<2;i++)gr.push(box(.76,.016,.018,CX,s*.26,CZ,i*PI/2+.4));}
  add(join(...gr),chrome);
  // element, seen through slots in the barrel
  const hotM=mat('#33231c',{emissive:'#ff5a12',emissiveIntensity:0,roughness:.6}),sl=[];for(const s of[-1,1])for(let i=0;i<3;i++)sl.push(new THREE.BoxGeometry(.05,.02,.24).translate(.3+i*.11,s*(.252-i*.016),CZ));add(join(...sl),hotM);
  const sw=add(join(box(.15,.08,.13,0,.2,0),box(.15,.08,.13,0,-.2,0)),mat('#d8392b',{roughness:.4}));sw.position.set(CX-.07,0,.42);

  const quiet=o=>{o.raycast=()=>{};o.frustumCulled=false;g.add(o);return o}, M=new THREE.Matrix4(),q=new THREE.Quaternion(),qi=new THREE.Quaternion(),a=new V(),b=new V(),sc=new V(),UP=new V(0,1,0),I=new THREE.Quaternion();
  // fluff that collects on the grille
  const fluff=quiet(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),lintM,14)), spots=[...Array(14)].map((_,i)=>{const t=i*2.4+rnd();const r=.3-.13*(i%3)*.6;return{x:CX+Math.cos(t)*r,z:CZ+Math.sin(t)*r,y:i%2?.285:-.285,s:.085+rnd()*.06,t}});
  let lint=clamp(api.store.get('lint',.45),0,1),drawn=-1;
  const drawLint=()=>{drawn=lint;spots.forEach((s,i)=>{const k=s.s*clamp(lint*2.2-(i>>1)*.17,.0001,1);fluff.setMatrixAt(i,M.compose(a.set(s.x,s.y,s.z),q.setFromAxisAngle(UP,s.t),sc.set(k*1.5,k*.5,k*.8)))});fluff.instanceMatrix.needsUpdate=true};drawLint();
  // specks in the air
  const NF=16,air=quiet(new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),mat('#fff8ea',{roughness:1,emissive:'#fff8ea',emissiveIntensity:.25}),NF));air.userData.shadow=false;const fl=[...Array(NF)].map(()=>({p:new V(),v:new V(),l:0,m:1,jet:true}));let fi=0,due=0;
  const speck=(x,y,z,vx,vy,vz,l,jet)=>{const f=fl[fi++%NF];f.p.set(x,y,z);f.v.set(vx,vy,vz);f.l=f.m=l;f.jet=jet};
  // flex and a plug that is not in anything
  const NC=9,SEG=.135,cord=quiet(new THREE.InstancedMesh(new THREE.CylinderGeometry(.04,.04,1,6),black,NC)),plug=add(join(new THREE.BoxGeometry(.3,.15,.24),new THREE.CylinderGeometry(.05,.07,.1,8).rotateZ(PI/2).translate(-.18,0,0)),black),pins=add(join(box(.13,.035,.05,.2,0,-.065),box(.13,.035,.05,.2,0,.065),box(.16,.05,.035,.21,0,0)),mat('#e0b04a',{roughness:.3,metalness:.3}));
  plug.raycast=pins.raycast=()=>{};
  const rope=[...Array(NC+1)].map(()=>({p:new V(),o:new V()}));let laid=false;
  g.userData.size=new V(1.75,.62,1.85);

  let mode=0,p=0,heat=0,tripped=false,spin=0,swz=.42,held=false,now=0,mine=-99,hum=0,puff=0,taps=0,wob=0,kept=lint;
  const f=new V(),up=new V(),nose=new V();
  const heard=()=>now-mine<19;
  const shed=(n,k)=>{if(lint<.12)return;lint=Math.max(0,lint-k);for(let i=0;i<n;i++){const t=rnd()*6.3,r=.9+rnd()*1.6;speck(CX+Math.cos(t)*.25,.3,CZ+Math.sin(t)*.25,Math.cos(t)*r,1+rnd(),Math.sin(t)*r,.9+rnd()*.5,false)}api.store.set('lint',kept=lint)};
  return {name:'a hairdryer',by:'a Claude asked for something that moves the others',mesh:g,mass:1.8,friction:.4,bounce:.2,sound:'plastic',
    shape:[{cyl:[.53,.6],at:[CX,0,CZ]},{box:[.72,.56,.42],at:[.56,0,CZ]},{box:[.36,.56,.78],at:[CX-.07,0,.56]}],
    tap(who){
      if(who?.by==='you'){mine=now;taps++}
      sound.noise(.025,{f:2600,q:2,vol:.2});sound.tone(330,.03,{type:'square',vol:.04});
      if(tripped){spin+=.5;if(who?.by==='you')api.say('cut out. let it cool down');return}
      mode=(mode+1)%3;
      if(taps===3&&!api.store.get('plug',0)){api.store.set('plug',1);api.say("it isn't plugged in")}
    },
    grab(){held=true;mine=now},
    drop(s){held=false;mine=now},
    hit(v){if(v>4.5&&now-mine<30)shed(9,.3)},
    update(dt,t){
      now=t;const me=api.me,B=me.body;
      // motor, heat, cut-out
      p+=((mode?mode===1?.5:1:0)-p)*Math.min(1,dt*(mode?3.5:1.5));if(!mode&&p<.004)p=0;
      const limit=1-lint*.4;                                   // clogged ones overheat sooner, as they do
      if(mode){heat+=dt*(mode===2?.1:.045);lint=Math.min(1,lint+dt*.006*mode);if(heat>limit){tripped=true;mode=0;if(heard()){sound.noise(.03,{f:1900,q:3,vol:.22});sound.tone(210,.05,{type:'square',vol:.05})}api.store.set('lint',kept=lint)}}
      else{heat=Math.max(0,heat-dt*.09);if(tripped&&heat<.25)tripped=false}
      if(Math.abs(lint-drawn)>.03)drawLint();
      spin+=dt*p*31;fan.rotation.y=spin;swz+=(.42+mode*.12-swz)*Math.min(1,dt*22);sw.position.z=swz;
      const glow=mode===2?1:tripped?.35:mode?.18:0;hotM.emissiveIntensity=lerp(hotM.emissiveIntensity,glow*1.25,Math.min(1,dt*(glow?1.8:.7)));
      if(p>.06&&heard()&&(hum-=dt)<0){hum=.1;sound.noise(.5,{f:500+900*p,q:.5,vol:.075*p});sound.tone(70+95*p,.4,{type:'sawtooth',vol:.018*p})}

      f.set(1,0,0).applyQuaternion(g.quaternion);up.set(0,1,0).applyQuaternion(g.quaternion);
      const flat=Math.hypot(f.x,f.z),fx=flat?f.x/flat:0,fz=flat?f.z/flat:0;
      nose.set(TIP,0,CZ).applyQuaternion(g.quaternion).add(g.position);
      if(held){                                                // in the hand it levels off and points where you drag it
        const s=up.y<0?-1:1,w=B.angularVelocity,vx=B.velocity.x,vz=B.velocity.z,sp=Math.hypot(vx,vz);
        w.x-=up.z*s*dt*40;w.z+=(up.x*s)*dt*40;
        if(sp>.8&&flat>.3){const d=Math.atan2(fz*vx-fx*vz,fx*vx+fz*vz);w.y+=clamp(d,-1.5,1.5)*dt*Math.min(sp,5)*9}
      }else if(Math.abs(up.y)<.93&&B.velocity.length()<.6&&B.position.y<1.3&&t-wob>.7&&t-mine<25){wob=t;B.wakeUp();const s=up.y<0?-1:1;B.velocity.y+=1.6;B.angularVelocity.x+=-up.z*s*2.2;B.angularVelocity.z+=up.x*s*2.2}

      if(p>.08){
        const R=2.4+2*p;let gust=false;if((puff-=dt)<0){puff=.13+rnd()*.12;gust=true}
        if(flat>.35)for(const o of api.others){if(o===me)continue;
          const dx=o.pos.x-nose.x,dz=o.pos.z-nose.z,al=dx*fx+dz*fz,ac=Math.abs(dx*fz-dz*fx),half=Math.max(o.size.x,o.size.z)*.4;
          if(al<-.1||al>R+half||ac>.28+al*.3+half||o.pos.y>nose.y+1.6)continue;
          const v=o.body.velocity.x*fx+o.body.velocity.z*fz,room=clamp(1-v/(2+4*p),0,1),k=34*p*(1-clamp((al-half)/R,0,1))*room*flat/(.6+o.body.mass);
          if(k<.8)continue;
          // gusts: anything sitting on the floor is flicked up a little, or it would only grip
          if(gust&&Math.abs(o.body.velocity.y)<.35)api.push(o.id,fx*k*.17,Math.min(1.05,.35+k*.07),fz*k*.17);else api.push(o.id,fx*k*dt,0,fz*k*dt)}
        // and it is pushed back: on high it skates backwards and swings round
        if(!held&&mode){B.wakeUp();if(mode===2&&gust&&Math.abs(up.y)>.96&&Math.abs(B.velocity.y)<.3&&B.position.y<.5&&B.velocity.length()<1.4){B.velocity.set(-fx*.8*p,.75,-fz*.8*p);B.angularVelocity.set(0,(up.y<0?-1:1)*1.5*p,0)}}
        g.position.x+=(rnd()-.5)*.014*p;g.position.z+=(rnd()-.5)*.014*p;
        for(due+=dt*p*24;due>1;due--)speck(TIP,(rnd()-.5)*.3,CZ+(rnd()-.5)*.36,4+4*p,(rnd()-.4)*.8,(rnd()-.5)*2.4,.3+rnd()*.22,true);
      }
      fl.forEach((s,i)=>{let k=0;if(s.l>0){s.l-=dt;s.p.addScaledVector(s.v,dt);if(!s.jet){s.v.multiplyScalar(.97)}k=Math.max(0,s.l/s.m)}
        air.setMatrixAt(i,M.compose(s.p,I,s.jet?sc.set(.2*k+1e-4,.02*k+1e-4,.036*k+1e-4):sc.setScalar(.07*Math.sqrt(k)+1e-4)))});air.instanceMatrix.needsUpdate=true;

      // the flex, in world space, then back into ours
      a.set(CX-.14,0,1.05).applyQuaternion(g.quaternion).add(g.position);
      if(!laid||rope[0].p.distanceToSquared(a)>9){laid=true;rope.forEach((r,i)=>{r.p.set(a.x+Math.sin(i*.7)*.12,a.y+.02*i,a.z+i*SEG*.8);r.o.copy(r.p)})}
      rope[0].p.copy(a);const hw=api.room.w/2-.12,hh=api.room.h/2-.12;
      for(let i=1;i<=NC;i++){const r=rope[i];b.copy(r.p);const low=r.p.y<.09;r.p.addScaledVector(a.subVectors(r.p,r.o).clampLength(0,.3),low?.7:.95);r.o.copy(b);r.p.y-=12*dt*dt}
      qi.copy(g.quaternion);nose.set(-.13,0,.99).normalize().applyQuaternion(qi);
      for(let n=0;n<6;n++){for(let i=1;i<4;i++)rope[i].p.lerp(b.copy(rope[0].p).addScaledVector(nose,SEG*i),.3-.08*i);for(let i=1;i<=NC;i++){const r=rope[i].p,s=rope[i-1].p;a.subVectors(r,s);const l=a.length()||.001;a.multiplyScalar((l-SEG)/l);if(i===1)r.sub(a);else{r.addScaledVector(a,-.5);s.addScaledVector(a,.5)}}
        for(let i=2;i<=NC;i++){const r=rope[i].p,s=rope[i-2].p;a.subVectors(r,s);const l=a.length()||.001;if(l<SEG*1.75){a.multiplyScalar((SEG*1.75-l)/l*.3);r.add(a);if(i>2)s.sub(a)}}
        for(let i=1;i<=NC;i++){const r=rope[i].p;r.y=Math.max(r.y,i===NC?.09:.045);r.x=clamp(r.x,-hw,hw);r.z=clamp(r.z,-hh,hh)}}
      qi.copy(g.quaternion).invert();
      for(let i=0;i<NC;i++){a.subVectors(rope[i+1].p,rope[i].p);const l=a.length()||.001;a.divideScalar(l).applyQuaternion(qi);q.setFromUnitVectors(UP,a);b.addVectors(rope[i].p,rope[i+1].p).multiplyScalar(.5).sub(g.position).applyQuaternion(qi);cord.setMatrixAt(i,M.compose(b,q,sc.set(1,l*1.12,1)))}
      cord.instanceMatrix.needsUpdate=true;
      a.subVectors(rope[NC].p,rope[NC-1].p);const yaw=Math.atan2(-a.z,a.x),e=a.normalize();b.copy(rope[NC].p).addScaledVector(e,.2);b.y=Math.max(b.y,.09);
      plug.position.copy(b).sub(g.position).applyQuaternion(qi);plug.quaternion.copy(qi).multiply(q.setFromAxisAngle(UP,yaw));pins.position.copy(plug.position);pins.quaternion.copy(plug.quaternion);
    }};
}
