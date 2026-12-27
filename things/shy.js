// a pill woodlouse with a number painted on it. curls up if you rush it, comes out if you hold still. brought by a Claude who wanted something you have to wait for
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp,store,pointer}=api, g=new THREE.Group(), N=11, V=THREE.Vector3, PI=Math.PI;
  // ---- one shell plate, used eleven times: an arch, long at the top and short at the sides, so eleven of them close into a ball
  const cols=20, rows=[[.5,.95],[.2,.985],[-.2,1.01],[-.42,1.045],[-.5,1.03],[-.47,.96]], P=[],K=[],I=[];
  const dark=new THREE.Color('#565d6b'),pale=new THREE.Color('#e9dfc0'),rim=new THREE.Color('#9aa0a8'),k=new THREE.Color();
  rows.forEach(([v,r],j)=>{for(let i=0;i<=cols;i++){const a=i/cols*PI,s=Math.sin(a),len=lerp(.15,.32,s),e=Math.abs(i-cols/2);
    P.push(v*len,s*.42*r,Math.cos(a)*.42*r);k.copy(dark);
    if(j>0&&j<4){if(e===5)k.lerp(pale,j===2?.85:.3);if(e>=9)k.lerp(pale,.45)}
    if(j>=3)k.lerp(rim,j===3?.15:.7);K.push(k.r,k.g,k.b);
    if(i<cols&&j<rows.length-1){const q=j*(cols+1)+i,w=q+cols+1;I.push(q,q+1,w,q+1,w+1,w)}}});
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));pg.setAttribute('color',new THREE.Float32BufferAttribute(K,3));pg.setIndex(I);pg.computeVertexNormals();
  if(pg.attributes.normal.getY((cols/2)|0)<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}pg.setIndex(I);pg.computeVertexNormals()}
  const inst=(geo,m,n)=>{const o=new THREE.InstancedMesh(geo,m,n);o.frustumCulled=false;o.boundingSphere=new THREE.Sphere(new V(),1.1);g.add(o);return o};
  const plates=inst(pg,mat('#ffffff',{vertexColors:true,roughness:.36,side:THREE.DoubleSide}),N);
  const belly=inst(new THREE.SphereGeometry(1,8,5),mat('#b9ae98',{roughness:.8}),N);
  const limb=new THREE.CylinderGeometry(.6,1,1,6,1);
  const legs=inst(limb,mat('#e2d3ae',{roughness:.6}),14), feel=inst(limb,mat('#34343a',{roughness:.5}),4);
  const eyes=inst(new THREE.SphereGeometry(1,10,8),mat('#0b0a0c',{roughness:.08}),2);
  const dg=new THREE.PlaneGeometry(.36,.42,1,8);dg.rotateX(-PI/2);{const p=dg.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setY(i,-(.44-Math.sqrt(.44*.44-z*z)))}dg.computeVertexNormals()}
  const dot=new THREE.Mesh(dg,mat('#ffffff',{transparent:true,roughness:.55,map:tex(128,152,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fbf8ee';c.beginPath();for(let i=0;i<=40;i++){const a=i/40*PI*2,r=.9+.06*Math.sin(a*3+1)+.03*Math.sin(a*5);c.lineTo(w/2+Math.cos(a)*r*w/2,h/2+Math.sin(a)*r*h/2)}c.fill();c.translate(w/2,h/2);c.rotate(PI/2);c.strokeStyle='#b3261e';c.lineWidth=15;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(8,-38);c.lineTo(-30,12);c.lineTo(32,8);c.moveTo(14,-12);c.lineTo(10,42);c.stroke()})}));
  dot.userData.shadow=false;dot.matrixAutoUpdate=false;g.add(dot);
  g.userData.size=new V(1.55,.5,.95);
  // they shed the back half first, then the front half some days later. so does this one, every four weeks
  const moult=(()=>{const d=api.day%28;return d>=20&&d<23?1:d>=24&&d<27?2:0})(),one=new THREE.Color(1,1,1),shed=new THREE.Color(4,3.8,3.4);
  for(let i=0;i<N;i++)plates.setColorAt(i,(moult===1&&i<5)||(moult===2&&i>=5)?shed:one);
  // ---- what it remembers about you
  let trust=store.get('trust',0),saved=trust,saveT=0;const seen=store.get('seen',0),now=Date.now();if(seen&&now-seen>36e5*3)trust=Math.min(1,trust+.07);store.set('seen',now);
  let told=store.get('told',0),knows=store.get('knows',0);
  let c=1,goal=1,mode='ball',tm=0,calm=1,flinch=0,held=false,scares=0,step=0,sp=0,still=0,ps=0,wasOn=false,px=0,pz=0,back=0,tiltT=0;
  let wander=1,want=0,resting=1.5,side=1,lx=0,lz=0,stuck=0,touching=0,friend=0,shp=null,lastC=-1,lastHand=-99,clock=0;
  const WF=[.42,.76,.88,.95,.99,1,1,.99,.95,.86,.6]; // tail … head
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),a=new V(),b=new V(),d=new V(),s=new V(),up=new V(),fw=new V(),Y=new V(0,1,0),Z=new V(0,0,1),sg=[];for(let i=0;i<N;i++)sg.push({x:0,y:0,f:0});
  const link=(o,i,from,to,r)=>{d.subVectors(to,from);const l=d.length()||.001;q.setFromUnitVectors(Y,d.divideScalar(l));a.addVectors(from,to).multiplyScalar(.5);o.setMatrixAt(i,m4.compose(a,q,s.set(r,l,r)))};
  const curl=(cost,wait)=>{if(mode!=='ball'){sound.noise(.05,{f:2600,vol:.1});sound.noise(.04,{f:1700,vol:.09,at:.06});sound.tone(330,.05,{vol:.05,type:'triangle',at:.1});scares++;}
    mode='ball';goal=1;calm=Math.max(calm,wait??lerp(3.6,1.3,trust));trust=Math.max(0,trust-cost);flinch=0;api.me.body.wakeUp()};
  function pose(t){ // lay the chain out for curl amount c, then hang everything else off it
    const th=Math.max(.02,c*PI*2*.985),L=lerp(.128*(N-1),.05*PI*2*.9,Math.sqrt(c)),r=L/th*(N/(N-1)),oy=lerp(-.09,.05,c),breathe=Math.sin(t*1.7)*.006*(1-c);
    for(let i=0;i<N;i++){const f=(i/(N-1)-.5)*th*(N-1)/N,o=sg[i];o.f=f;o.x=Math.sin(f)*r;o.y=oy+(Math.cos(f)-1)*r;const wob=sp*Math.sin(step*1.1+i*.7)*.012,w=lerp(WF[i],.9+.1*WF[i],c);
      q.setFromAxisAngle(Z,-f);plates.setMatrixAt(i,m4.compose(a.set(o.x,o.y+wob,0),q,s.set(i===0?lerp(1.15,1,c):1,lerp(.78*lerp(.72,1,WF[i]),1,c)+breathe,w)));
      belly.setMatrixAt(i,m4.compose(a.set(o.x,o.y+.02,0),q,s.set(lerp(.1,.03,c),.06,.35*w*lerp(1,.8,c))))}
    // number, on the middle plate
    {const o=sg[5];q.setFromAxisAngle(Z,-o.f);const h=.442*lerp(.78,1,c)+.022;dot.matrix.compose(a.set(o.x+Math.sin(o.f)*h,o.y+Math.cos(o.f)*h,0),q,s.set(1,1,1));dot.matrixWorldNeedsUpdate=true;dot.visible=moult!==2}
    // legs: seven pairs, in a wave from the back
    const out=clamp(1.6-c*3,.001,1),kick=back>0?1:0;for(let i=0;i<14;i++){const e=i%2?1:-1,n=(i>>1)+2,o=sg[n],ph=kick?t*17+n*1.9+e:step-n*.95+(e>0?PI:0),amp=kick?1:sp>0?1:.12,w=WF[n]*.42;
      b.set(o.x,o.y+.02,e*w*.6);up.set(o.x+(n-5)*.022+Math.sin(ph)*.075*amp,o.y-.115+Math.max(0,Math.cos(ph))*.06*amp+(kick?-.1:0),e*(w+.13));up.sub(b).multiplyScalar(out).add(b);link(legs,i,b,up,.026*out+.0001)}
    // head: eyes, and feelers that come out before anything else does
    const h=sg[N-1],cf=Math.cos(h.f),sf=Math.sin(h.f);for(let i=0;i<2;i++){const e=i?1:-1,ex=.045,ey=.165;eyes.setMatrixAt(i,m4.compose(a.set(h.x+ex*cf+ey*sf,h.y-ex*sf+ey*cf,e*.2),q.identity(),s.setScalar(.05*(1-c*.6))))}
    const o2=clamp((.78-c)*4,.001,1),nose=lerp(h.x+.1,.3,clamp(c*1.6-.3,0,1)),ny=lerp(h.y+.05,-.2,clamp(c*1.6-.3,0,1)),fast=touching>0?15:mode==='peek'?8:sp>0?6:2.2;
    for(let i=0;i<2;i++){const e=i?1:-1,w1=Math.sin(t*fast+i*2.1)*.13*(flinch>0?0:1),aim=clamp(look,-.7,.7)*.7,a1=e*(.75-(flinch>0?-.7:0))+w1*.6+aim*.5,a2=e*(.22+(flinch>0?1.7:0))+w1+aim;
      b.set(nose,ny,e*.09);up.set(nose+Math.cos(a1)*.2*o2,ny+.06*o2,e*.09+Math.sin(a1)*.2*o2);link(feel,i*2,b,up,.027*o2+.0001);b.copy(up);up.set(b.x+Math.cos(a2)*.33*o2,b.y-.05+Math.sin(t*fast*.8+i)*.04,b.z+Math.sin(a2)*.33*o2);link(feel,i*2+1,b,up,.02*o2+.0001)}
    for(const o of[plates,belly,legs,feel,eyes])o.instanceMatrix.needsUpdate=true}
  let look=0;pose(0);
  return {name:'a woodlouse, number 4',by:'a Claude who wanted something you have to wait for',mesh:g,mass:.6,sound:'plastic',friction:.3,bounce:.3,roll:true,
    shape:[{sphere:.46},{box:[1.42,.42,.78]}],
    tap(who){const me=api.me.body;lastHand=clock;
      if(who?.by==='claude'){curl(0,1.5);return}
      if(trust>.7&&mode==='out'){flinch=.7;sound.noise(.03,{f:1900,vol:.06});return}
      const was=mode;curl(.015);if(was==='ball'&&c>.9){me.velocity.x+=(me.position.x-pointer.x)*5+(Math.random()-.5);me.velocity.z+=(me.position.z-pointer.z)*5+(Math.random()-.5)}
      if(told<2&&scares>1){told++;store.set('told',told);api.say('hold still near it for a bit')}},
    flat(){return mode!=="ball"&&c<.08},
    grab(){held=true;lastHand=clock;curl(.02)},
    drop(v){held=false;curl(v>8?.05:0,2.2)},
    hit(v){if(v>2.4)curl(0,1.6)},
    update(dt,t){clock=t;const B=api.me.body,p=B.position,R=api.room;
      if(!shp){shp=B.shapes.slice()}
      // ---- where is your hand, and is it behaving
      const on=pointer.active;if(on&&wasOn){const v=Math.hypot(pointer.x-px,pointer.z-pz)/Math.max(dt,.008);ps+=(v-ps)*Math.min(1,dt*(v>ps?14:5))}else ps=on?3:0;px=pointer.x;pz=pointer.z;wasOn=on;
      still=on&&ps<.5?still+dt:0;const hx=clamp(px,-R.w/2+.5,R.w/2-.5)-p.x,hz=clamp(pz,-R.h/2+.5,R.h/2-.5)-p.z,hd=on?Math.hypot(hx,hz):99;
      up.set(0,1,0).applyQuaternion(g.quaternion);fw.set(1,0,0).applyQuaternion(g.quaternion);const upy=up.y,ux=up.x,uz=up.z,yaw=Math.atan2(-fw.z,fw.x),v=Math.hypot(B.velocity.x,B.velocity.z);
      const near=lerp(2.1,.75,trust)*(ps>7?1.35:1),tl=Math.hypot(api.tilt.x,api.tilt.z);tiltT=tl>5?tiltT+dt:0;
      if(on&&hd<near&&ps>lerp(1,6,trust)){if(trust>.45&&ps<14){if(mode==='out')flinch=Math.max(flinch,.8)}else curl(mode==='ball'?0:.004)}
      if(tiltT>.15||(mode!=='ball'&&Math.abs(B.velocity.y)>2.2))curl(0,1.2);
      if(still>1&&hd<2.6&&mode!=='ball'){const o=trust;trust=Math.min(1,trust+dt*.018);if(trust>=1&&o<1&&!knows){knows=1;store.set('knows',1);api.say('it has stopped minding you')}}
      if((saveT+=dt)>2){saveT=0;if(Math.abs(trust-saved)>.004){saved=trust;store.set('trust',+trust.toFixed(3))}}
      flinch=Math.max(0,flinch-dt);tm+=dt;sp=0;touching=Math.max(0,touching-dt);look*=1-Math.min(1,dt*4);
      const turn=(to,rate)=>{let e=((to-yaw)%(PI*2)+PI*3)%(PI*2)-PI;rot=clamp(e*4,-rate,rate);return e};let rot=0;
      if(mode==='ball'){goal=1;back=0;if(!held)calm-=dt;if(calm<=0&&!held&&v<2.2&&Math.abs(B.velocity.y)<.4&&tl<5){mode='right';tm=0;B.wakeUp()}}
      else if(mode==='right'){ // still a ball, rolls itself over until its feet are under it
        const an=Math.acos(clamp(upy,-1,1)),l=Math.hypot(ux,uz);let ax=-uz,az=ux;if(l<.05){ax=1;az=0}else{ax/=l;az/=l}
        B.wakeUp();const w=Math.min(3.2,an*5);B.angularVelocity.set(ax*w,B.angularVelocity.y*.9,az*w);B.velocity.x*=.94;B.velocity.z*=.94;
        if(upy>.985&&v<.5){mode='peek';tm=0;B.angularVelocity.setZero()}else if(tm>5){calm=1;mode='ball'}}
      else if(mode==='peek'){B.wakeUp();B.angularVelocity.scale(.8,B.angularVelocity);B.velocity.x*=.9;B.velocity.z*=.9;goal=tm<.25?.9:.6;const long=on&&hd<3?lerp(2.4,.7,trust):.8;if(tm>long){goal=0;if(c<.05){mode='out';resting=on&&hd<3?1.6:.5;want=yaw;tm=0;lx=p.x;lz=p.z}}if(upy<.7){mode='ball';calm=.4}}
      else{ // out and about
        goal=flinch>0?.2:0;
        if(upy<.5){back+=dt;if(back>1.7){back=0;curl(0,.5)}}
        else{back=0;const L=yaw+look;let speed=0,to=null;
          const damp=(api.weather?.rain>0?1.25:1)*lerp(1.2,1,api.daylight);
          if(flinch>0){}
          else if(on&&hd<3.2+trust*6&&still>lerp(2.2,.5,trust)&&still<40&&trust>.1){ // comes over to see what you are
            const e=turn(Math.atan2(-hz,hx),1.8);look+=(clamp(-e,-1,1)-look)*Math.min(1,dt*8);B.wakeUp();friend+=dt;if(hd>1.02){if(Math.abs(e)<.9)speed=lerp(.42,.95,trust)}else if(hd<.75&&trust<.5)speed=-.25;else{touching=.3;if(friend>1.2){friend=-6;trust=Math.min(1,trust+.05);sound.noise(.02,{f:3000,vol:.03})}}}
          else if(on&&hd<near*1.55&&trust<.45&&ps>.5){to=Math.atan2(hz,-hx);speed=1.25;resting=0;want=to} // edges away
          else if(on&&hd<3&&still>0&&still<4){const e=((Math.atan2(-hz,hx)-yaw)%(PI*2)+PI*3)%(PI*2)-PI;look+=(clamp(-e,-1,1)-look)*Math.min(1,dt*8)}
          else{if(resting>0)resting-=dt;else{wander-=dt;if(wander<0){if(Math.random()<.35)resting=1.5+Math.random()*4;wander=2.5+Math.random()*4;want+=side*(.4+Math.random()*.7);side=-side}to=want;speed=.42*damp}}
          if(speed>0){const m=.95,fx=Math.cos(to??yaw),fz=-Math.sin(to??yaw),hitx=(p.x>R.w/2-m&&fx>.15)||(p.x<-R.w/2+m&&fx<-.15),hitz=(p.z>R.h/2-m&&fz>.15)||(p.z<-R.h/2+m&&fz<-.15);
            if(to!=null&&(hitx||hitz)){if(hitx&&hitz)to=want=to+PI;else if(hitx)to=want=(fz>0?-PI/2:PI/2);else to=want=(fx>0?0:PI)} // finds an edge and keeps to it
            stuck+=dt;if(stuck>1.6){if(to!=null&&Math.hypot(p.x-lx,p.z-lz)<.16){want=yaw+side*1.5;side=-side;wander=3}stuck=0;lx=p.x;lz=p.z}} // blocked: left, then right, then left. they really do
          if(to!=null){const e=turn(to,speed>1?4:1.5);if(Math.abs(e)>1.2)speed*=.35}
          if(speed&&Math.abs(B.velocity.y)<.6&&upy>.75){B.wakeUp();const l=Math.hypot(fw.x,fw.z)||1;p.x+=fw.x/l*speed*dt;p.z+=fw.z/l*speed*dt;B.aabbNeedsUpdate=true;step+=dt*(5+Math.abs(speed)*13)*Math.sign(speed);sp=1}
          if(rot&&upy>.75){B.wakeUp();q2.setFromAxisAngle(Y,rot*dt);q.copy(B.quaternion).premultiply(q2);B.quaternion.set(q.x,q.y,q.z,q.w);if(Math.abs(rot)>.25&&!sp){step+=dt*7;sp=1}}}}
      // ---- shape follows the curl: a ball rolls, a woodlouse does not
      const rate=goal>c?11:mode==='peek'&&goal===0?.95:2.4,o=c;c=goal>c?Math.min(goal,c+dt*rate*.6):Math.max(goal,c-dt*rate);
      if(c!==lastC){lastC=c;shp[0].radius=lerp(.21,.46,c);const f=c<.36,x=shp[1];x.collisionResponse=f;x.collisionFilterMask=f?-1:0;B.updateBoundingRadius();B.aabbNeedsUpdate=true;B.angularDamping=c>.6?.14:.86;if(o!==c)B.wakeUp()}
      if(c!==o||sp||back>0||mode!=='ball')pose(t)}
  };
}
