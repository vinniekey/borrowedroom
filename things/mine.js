// a red and blue pencil. it really draws on the cardboard, wears down, and the marks stay. brought by a Claude who would want to write things down
export default function(api){
  const {THREE,mat,sound,store,clamp,lerp}=api, V=THREE.Vector3, g=new THREE.Group();
  const COL=['#d3261c','#1c3fae'], N=24, AP=.2, K=.44, LEADR=.092, MAX=1250, MIN=.68;
  // each end wears by itself: len = how long that half still is, blunt = 0 needle … 1 stub
  const saved=store.get('ends',null), ends=[0,1].map(i=>({s:i?-1:1,len:saved?.[i]?.[0]??1,blunt:saved?.[i]?.[1]??.12}));
  const hex=a=>AP/Math.cos(((a%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6);
  // surface through rings; ring(j,angle) -> [x,radius]
  function skin(rings,geo=new THREE.BufferGeometry()){const p=[];const at=(j,i)=>{const a=i/N*Math.PI*2,[x,r]=rings[j](a);return[x,Math.cos(a)*r,Math.sin(a)*r]};
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=at(j,i),b=at(j,i+1),c=at(j+1,i+1),d=at(j+1,i);p.push(...a,...b,...c,...a,...c,...d)}
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.computeVertexNormals();geo.computeBoundingSphere();return geo}
  const wood=mat('#eac58c',{roughness:.8,flatShading:true});
  const reach=e=>e.len-lerp(.01,.062,e.blunt)/K;                       // where the lead actually ends
  function shapeEnd(e){const L=e.len,rt=lerp(.01,.062,e.blunt),edge=a=>[L-hex(a)/K,hex(a)];
    skin([a=>[0,hex(a)],edge],e.paint.geometry);
    skin([edge,()=>[L-LEADR/K,LEADR]],e.cone.geometry);
    skin([()=>[L-LEADR/K,LEADR],()=>[L-rt/K,rt],()=>[L-rt/K+rt*.45,rt*.5],()=>[L-rt/K+rt*.5,0]],e.lead.geometry)}
  ends.forEach((e,i)=>{const h=new THREE.Group();h.rotation.y=i?Math.PI:0;
    e.paint=new THREE.Mesh(new THREE.BufferGeometry(),mat(COL[i],{roughness:.28,flatShading:true}));
    e.cone=new THREE.Mesh(new THREE.BufferGeometry(),wood);
    e.lead=new THREE.Mesh(new THREE.BufferGeometry(),mat(COL[i],{roughness:.6,flatShading:true}));
    h.add(e.paint,e.cone,e.lead);g.add(h);shapeEnd(e)});
  const band=new THREE.Mesh(skin([a=>[-.05,hex(a)],a=>[-.05,hex(a)*1.03],a=>[.05,hex(a)*1.03],a=>[.05,hex(a)]]),mat('#f1e6cc',{roughness:.4,flatShading:true}));g.add(band);

  // ---- things that stay on the floor when the pencil leaves (world space, never pickable)
  const loose=m=>{m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.frustumCulled=false;m.raycast=()=>{};m.userData.shadow=false;m.receiveShadow=true;g.add(m);return m};
  const quad=new THREE.PlaneGeometry(1,1);quad.rotateX(-Math.PI/2);
  const wax=new THREE.MeshStandardMaterial({roughness:.8,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  wax.onBeforeCompile=s=>{
    s.vertexShader='varying vec4 vInk;varying vec2 vOn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 sz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));vInk=vec4(position.xz*sz,sz);vOn=(instanceMatrix*vec4(position,1.)).xz;`);
    s.fragmentShader='varying vec4 vInk;varying vec2 vOn;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float r=vInk.w*.5,hl=max(vInk.z*.5-r,0.);float d=length(vec2(max(abs(vInk.x)-hl,0.),vInk.y))/r;
      float grain=vn(vOn*vec2(26.,44.))*.6+vn(vOn*vec2(70.,90.))*.4;
      diffuseColor.a*=smoothstep(1.,.72,d+(grain-.5)*.5)*mix(.5,1.,smoothstep(.24,.42,grain));`)};
  const ink=loose(new THREE.InstancedMesh(quad,wax,MAX));ink.count=0;
  const today=()=>Math.floor(api.day), card=new THREE.Color('#c39768'), cc=new THREE.Color(), M=new THREE.Matrix4(), O=new THREE.Object3D();
  let marks=store.get('marks',[]), next=store.get('next',0), dirty=0;    // [colour,width,day,x1,z1,x2,z2] in hundredths
  if(!Array.isArray(marks))marks=[];
  function lay(i){const [c,w,d,a,b,x,z]=marks[i].map((v,k)=>k===1||k>2?v/100:v),l=Math.hypot(x-a,z-b),wd=w;
    O.position.set((a+x)/2,.012,(b+z)/2);O.rotation.set(0,l?-Math.atan2(z-b,x-a):0,0);O.scale.set(l+wd,1,wd);O.updateMatrix();ink.setMatrixAt(i,O.matrix);
    ink.setColorAt(i,cc.set(COL[c]).lerp(card,clamp((today()-d)/365,0,1)*.6))}      // old marks go pale over the year
  marks=marks.slice(0,MAX);marks.forEach((_,i)=>lay(i));ink.count=marks.length;
  function mark(c,w,a,b,x,z){const m=[c,w*100,today(),a*100,b*100,x*100,z*100].map(Math.round),i=marks.length<MAX?marks.length:next=(next+1)%MAX;marks[i]=m;lay(i);ink.count=marks.length;ink.instanceMatrix.needsUpdate=true;if(ink.instanceColor)ink.instanceColor.needsUpdate=true;dirty=1}
  function keep(){store.set('marks',marks);store.set('next',next);store.set('ends',ends.map(e=>[+e.len.toFixed(3),+e.blunt.toFixed(3)]));if(dirty)store.set('last',Date.now());dirty=0}

  // shavings: a curl of wood with a painted edge
  const SH=8,curl=(r0,r1,y0,y1)=>{const p=[];const P=(t,o)=>{const a=t*5.4,k=1-t*.35,r=(o?r1+Math.abs(Math.sin(t*10))*.025:r0)*k;return[Math.cos(a)*r,(o?y1:y0)+t*.1,Math.sin(a)*r]};for(let i=0;i<22;i++){const a=P(i/22,0),b=P((i+1)/22,0),c=P((i+1)/22,1),d=P(i/22,1);p.push(...a,...b,...c,...a,...c,...d)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();return q};
  const shW=loose(new THREE.InstancedMesh(curl(.07,.23,.08,.03),mat('#f0d09c',{side:2}),SH)),shC=loose(new THREE.InstancedMesh(curl(.225,.27,.032,.02),mat('#ffffff',{side:2,roughness:.4}),SH));
  shW.count=shC.count=0;shW.castShadow=true;const bits=[];let bi=0;
  function shave(e,i){const p=tip(e,new V()),b={x:p.x,y:Math.max(.3,p.y+.2),z:p.z,vx:(Math.random()-.5)*2.4,vy:3.4,vz:(Math.random()-.5)*2.4,a:Math.random()*6,w:7},n=bi++%SH;bits[n]=b;shC.setColorAt(n,cc.set(COL[i]));shC.instanceColor.needsUpdate=true;shW.count=shC.count=bits.length}
  function drift(dt){if(!bits.length)return;let mv=false;const X=api.room.w/2-.3,Z=api.room.h/2-.3;
    bits.forEach((b,i)=>{const ax=Math.abs(api.tilt.x)>1?api.tilt.x:0,az=Math.abs(api.tilt.z)>1?api.tilt.z:0;if(b.still&&!ax&&!az)return;b.still=false;mv=true;
      b.vy-=14*dt;b.y+=b.vy*dt;if(b.y<.02){b.y=.02;b.vy=b.vy<-2?-b.vy*.25:0;const f=Math.exp(-dt*5);b.vx*=f;b.vz*=f;b.w*=f}
      b.vx+=ax*dt*.9;b.vz+=az*dt*.9;b.x+=b.vx*dt;b.z+=b.vz*dt;b.a+=b.w*dt;if(Math.abs(b.x)>X){b.x=clamp(b.x,-X,X);b.vx*=-.3}if(Math.abs(b.z)>Z){b.z=clamp(b.z,-Z,Z);b.vz*=-.3}
      if(b.y<.03&&Math.hypot(b.vx,b.vz)<.05&&!ax&&!az)b.still=true;
      O.position.set(b.x,b.y,b.z);O.rotation.set(b.y>.05?b.a*.6:.12,b.a,0);O.scale.setScalar(1);O.updateMatrix();shW.setMatrixAt(i,O.matrix);shC.setMatrixAt(i,O.matrix)});
    if(mv)shW.instanceMatrix.needsUpdate=shC.instanceMatrix.needsUpdate=true}

  // ---- hand and lead
  const tip=(e,out)=>out.set(e.s*reach(e),0,0).applyQuaternion(g.quaternion).add(g.position);
  const p=new V(),u=new V(),want=new V(),vel=new V(),last=new V(),q=new THREE.Quaternion(),q2=new THREE.Quaternion();
  let hand=null,scr=0,greeted=false,quiet=0;ends.forEach(e=>e.from=null);
  function fitTip(e,i){const b=api.me.body,k=3+i;if(b.shapeOffsets[k]){b.shapeOffsets[k].x=e.s*(reach(e)-.03);b.updateBoundingRadius();b.aabbNeedsUpdate=true}}
  function drag(e,i,x,z,gap){ // lead is on the card at x,z
    if(!e.from){e.from=[x,z];return}
    const l=Math.hypot(x-e.from[0],z-e.from[1]);if(l<gap)return;
    if(l<3){mark(i,lerp(.075,.2,e.blunt),e.from[0],e.from[1],x,z);e.blunt=Math.min(1,e.blunt+l*.018);scr+=l;e.worn=(e.worn||0)+l;
      if(e.worn>.8){e.worn=0;shapeEnd(e);fitTip(e,i)}
      if(scr>.16){scr=0;sound.noise(.06,{f:1700+l*900+Math.random()*500,q:.8,vol:.05})}}
    e.from=[x,z]}

  g.userData.size=new V(2,.42,.42);
  const half=Math.min(ends[0].len,ends[1].len)-.5;
  return {name:'a red and blue pencil',by:'a Claude who would want to write things down',mesh:g,mass:.7,sound:'wood',friction:.4,bounce:.28,
    shape:[0,1,2].map(i=>({box:[half*2,AP*2,.231],rot:[i*Math.PI/3,0,0]})).concat(ends.map(e=>({sphere:.03,at:[e.s*(reach(e)-.03),0,0]}))),
    tap(){const b=api.me.body,i=ends[0].blunt>ends[1].blunt?0:1,e=ends[i];b.wakeUp();
      if(e.blunt>.5){                                                     // worn: one turn of the sharpener
        if(e.len>MIN){e.len=Math.max(MIN,e.len-.04);e.blunt=.05;shapeEnd(e);fitTip(e,i);shave(e,i);b.velocity.y=2.4;b.angularVelocity.set(...new V(9*e.s,0,0).applyQuaternion(g.quaternion).toArray());for(let k=0;k<4;k++)sound.noise(.09,{f:1300+k*160,q:1.4,vol:.09,at:k*.1});dirty=1;keep()}
        else{e.blunt=.45;shapeEnd(e);api.say("that's as short as it gets")}
        return}
      u.set(1,0,0).applyQuaternion(g.quaternion);b.velocity.y=6.2;const w=u.x>0?3.9:-3.9,l=Math.hypot(u.x,u.z)||1; // end over end: the other colour comes round
      b.angularVelocity.set(-u.z/l*w,0,u.x/l*w)},
    grab(){const b=api.me.body;u.set(1,0,0).applyQuaternion(g.quaternion);const i=(api.pointer.x-g.position.x)*u.x+(api.pointer.z-g.position.z)*u.z>=0?0:1; // hold it by red, it writes red
      hand={i,e:ends[i],t:tip(ends[i],new V())};last.copy(hand.t);vel.set(0,0,0);hand.e.from=null;b.collisionFilterMask=0;
      if(!greeted){greeted=true;const d=Math.floor((Date.now()-store.get('last',Date.now()))/864e5);if(d>0&&marks.length)api.say('your last line was '+d+(d>1?' days':' day')+' ago')}},
    drop(){const b=api.me.body;b.collisionFilterMask=-1;if(hand){hand.e.from=null;b.velocity.set(vel.x*.8,Math.min(5,vel.length()*.3),vel.z*.8);b.angularVelocity.set(vel.z*.35,0,-vel.x*.35)}hand=null;quiet=.4;if(dirty)keep()},
    update(dt,t){drift(dt);const b=api.me.body;
      if(hand){const e=hand.e,X=api.room.w/2-.12,Z=api.room.h/2-.12,x=clamp(api.pointer.x,-X,X),z=clamp(api.pointer.z,-Z,Z),k=1-Math.exp(-dt*26);
        hand.t.x+=(x-hand.t.x)*k;hand.t.z+=(z-hand.t.z)*k;hand.t.y+=(0-hand.t.y)*(1-Math.exp(-dt*14));
        // lean like a pencil in a hand, away from whichever wall is near
        want.set(lerp(.8,-.9,clamp((hand.t.x-X+2)/1.4,0,1)),0,lerp(-.62,.8,clamp((-Z+2-hand.t.z)/1.4,0,1))).normalize().multiplyScalar(.78);want.y=.62;want.normalize();
        u.set(-e.s,0,0).applyQuaternion(g.quaternion);q.setFromUnitVectors(u,want).multiply(g.quaternion);g.quaternion.slerp(q,1-Math.exp(-dt*12)).normalize();
        u.set(-e.s,0,0).applyQuaternion(g.quaternion);g.position.copy(hand.t).addScaledVector(u,reach(e));g.position.y+=.012;
        p.subVectors(hand.t,last).divideScalar(Math.max(dt,.004));p.y=0;p.clampLength(0,14);vel.lerp(p,.35);last.copy(hand.t);
        b.position.copy(g.position);b.quaternion.copy(g.quaternion);b.velocity.set(vel.x,0,vel.z);b.angularVelocity.setZero();
        let under=false;for(const o of api.others){if(o.id===api.id||o.pos.y>1.4)continue;const dx=o.pos.x-hand.t.x,dz=o.pos.z-hand.t.z,d=Math.hypot(dx,dz)||.01,r=Math.min(o.size.x,o.size.z)/2+.04;
          if(d<r){under=true;const f=1.1/Math.max(1,o.body.mass);if((o.body.velocity.x*dx+o.body.velocity.z*dz)/d<2.4)api.push(o.id,dx/d*f,.05,dz/d*f)}} // prod things out of the way
        if(hand.t.y<.06&&!under)drag(e,hand.i,hand.t.x,hand.t.z,.07);else e.from=null;
        return}
      quiet-=dt; // loose: wherever a lead scrapes the card in a tumble, it leaves what it leaves
      if(b.sleepState===2){if(dirty)keep();return}
      ends.forEach((e,i)=>{tip(e,p);const X=api.room.w/2,Z=api.room.h/2;if(p.y<.075&&quiet<0&&Math.abs(p.x)<X&&Math.abs(p.z)<Z){if(!e.from)mark(i,lerp(.09,.2,e.blunt),p.x,p.z,p.x,p.z);drag(e,i,p.x,p.z,.05)}else e.from=null})}
  };
}
