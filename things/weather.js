// a pine cone, the oldest weather instrument going: open when Greenwich is dry, shut when it is wet, frosted when it freezes. brought by a Claude who has never been outside
export default function(api){
  const {THREE,mat,sound,clamp,lerp,store}=api,V=THREE.Vector3,g=new THREE.Group(),PI=Math.PI,R=Math.random;
  const sky=()=>api.weather;
  // ---- one woody scale, lofted along +z, built once and drawn 58 times
  const N=58,H=6,P=[],F=[];
  const rings=[[0,.1,.05,0],[.45,.24,.05,.0],[.8,.36,.085,.03],[.97,.25,.1,.07]]; // z, half width, half thickness, lift
  for(const [z,w,t,l] of rings)for(let i=0;i<H;i++){const a=i/H*PI*2;P.push(Math.cos(a)*w,Math.sin(a)*t+l,z)}
  P.push(0,.13,1.07);
  for(let r=0;r<3;r++)for(let i=0;i<H;i++){const a=r*H+i,b=r*H+(i+1)%H;F.push(a,b,a+H,b,b+H,a+H)}
  for(let i=0;i<H;i++)F.push(3*H+i,3*H+(i+1)%H,4*H);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(P.length),3));sg.setIndex(F);sg.computeVertexNormals();
  const sm=mat('#ffffff',{vertexColors:true,flatShading:true,roughness:.8}),scales=new THREE.InstancedMesh(sg,sm,N);
  scales.boundingSphere=new THREE.Sphere(new V(),1.1);g.add(scales);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),mat('#3a2112',{roughness:1}));core.scale.set(3.1,1,1);g.add(core);
  const twig=new THREE.Mesh(new THREE.CylinderGeometry(.065,.085,.26,7),mat('#7d6a55',{roughness:1}));twig.rotation.z=PI/2+.18;twig.position.set(-.76,.01,0);g.add(twig);
  const cut=new THREE.Mesh(new THREE.CircleGeometry(.07,7),mat('#d9b88a'));cut.rotation.y=-PI/2;cut.position.set(-.891,-.012,0);g.add(cut);
  const grip=new THREE.Mesh(new THREE.SphereGeometry(.5,8,6),mat('#000'));grip.scale.x=1.6;grip.visible=false;g.add(grip); // fingers find the gaps otherwise
  const S=[];for(let i=0;i<N;i++){const t=i/(N-1),a=i*2.39996,l=lerp(.36,.6,Math.sin(Math.min(1,t/.36)*PI/2))*(1-.62*Math.pow(clamp((t-.36)/.64,0,1),1.5));
    S.push({x:lerp(-.6,.5,t),r:.13*(1-t*.7),a,l,w:l*lerp(1.02,.9,t),shut:lerp(.98,.2,Math.pow(t,.8)),open:lerp(1.72,.62,Math.pow(t,1.15)),o:.5,v:0,to:.5,at:0,ph:R()*6.3})}
  // ---- what the weather asks for
  let T=0,want=.5,seen='',touched=-99,lastTick=0,busy=2,damp=0,frost=0,snow=0,gust=9,rad=-1,taps=0,shutTill=0;
  const wetCode=c=>c>=51;
  function read(){const w=sky();if(!w)return;const k=[w.temp,w.code,w.wind,w.rain,w.cloud].join();if(k===seen)return;seen=k;
    const wet=w.rain>0||wetCode(w.code),fog=w.code===45||w.code===48;snow=(w.code>=71&&w.code<=77)||w.code===85||w.code===86?1:0;
    want=wet?.03:fog?.3:lerp(1,.62,clamp((w.cloud||0)/100,0,1));damp=wet&&!snow?1:fog?.5:0;frost=w.temp<=0?1:clamp((3-w.temp)/6,0,.5);paint();release(.2,3.5)}
  const c1=new THREE.Color(),c2=new THREE.Color();
  function paint(){const c=sg.attributes.color,age=clamp(api.day/365,0,1)*.45;
    const stops=['#24130a','#472612','#85491f','#c98a50','#f0c592'];
    for(let r=0;r<5;r++){c1.set(stops[r]).lerp(c2.set('#8d8780'),age*(r/4));if(damp)c1.multiplyScalar(1-.42*damp);const f=Math.max(frost,snow)*[0,.05,.45,1,1][r];c1.lerp(c2.set('#eef5fa'),f*.92);
      for(let i=0;i<(r<4?H:1);i++)c.setXYZ(r*H+i,c1.r,c1.g,c1.b)}
    c.needsUpdate=true;sm.roughness=lerp(.8,.28,damp)}
  // every scale lets go in its own time, the way a real one creaks open on a radiator
  function release(delay,span){for(const s of S){s.to=want;s.at=T+delay+R()*span}busy=T+delay+span+2}
  function clench(){for(const s of S){s.to=0;s.at=T+(s.x+.6)*.16}shutTill=T+1.5;busy=T+3;sound.noise(.16,{f:900,vol:.16});for(let i=0;i<5;i++)sound.noise(.018,{f:2200+i*260,q:4,vol:.13,at:.03+i*.028})}
  // ---- layout of the scales
  const M=new THREE.Matrix4(),d=new V(),u=new V(),w=new V(),p=new V(),wm=new THREE.Matrix4(),im=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new V(1,1,1);
  function lay(sh){let m=0;for(let i=0;i<N;i++){const s=S[i],o=s.o+(sh?Math.sin(T*(17+s.ph)+s.ph)*sh:0),k=lerp(s.shut,s.open,o),cy=Math.cos(s.a),cz=Math.sin(s.a),ca=Math.cos(k),sa=Math.sin(k);m+=s.o;
      d.set(ca,sa*cy,sa*cz);u.set(-sa,ca*cy,ca*cz).negate();w.crossVectors(u,d);p.set(s.x,s.r*cy,s.r*cz);
      M.makeBasis(w.multiplyScalar(s.w),u.multiplyScalar(s.l),d.multiplyScalar(s.l)).setPosition(p);scales.setMatrixAt(i,M)}
    scales.instanceMatrix.needsUpdate=true;return m/N}
  // ---- winged seeds. there are twelve, and twelve is all there ever were
  const K=12,sd=new THREE.BufferGeometry();{const pp=[],cc=[],ff=[];const pt=(x,y,z,h)=>{c1.set(h);pp.push(x,y,z);cc.push(c1.r,c1.g,c1.b);return pp.length/3-1};
    const o=pt(-.03,.012,0,'#c98f4e'),r=[[.02,.05],[.14,.09],[.27,.085],[.36,.03],[.35,-.03],[.22,-.055],[.05,-.035]].map(([x,z])=>pt(x,.012,z,'#f0d3a0'));for(let i=0;i<r.length-1;i++)ff.push(o,r[i],r[i+1]);
    const top=pt(-.03,.05,0,'#4a2a16'),n=[];for(let i=0;i<6;i++)n.push(pt(-.03+Math.cos(i*PI/3)*.075,.008,Math.sin(i*PI/3)*.052,'#2c170b'));for(let i=0;i<6;i++)ff.push(top,n[(i+1)%6],n[i]);
    sd.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));sd.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));sd.setIndex(ff);sd.computeVertexNormals()}
  const seeds=new THREE.InstancedMesh(sd,mat('#fff',{vertexColors:true,side:THREE.DoubleSide,roughness:.6}),K);seeds.frustumCulled=false;seeds.raycast=()=>{};seeds.count=0;g.add(seeds);
  const fallen=(store.get('seeds',[])||[]).slice(0,K).map(a=>({x:a[0],y:.02,z:a[1],yaw:a[2],vx:0,vy:0,vz:0,down:true,ph:0}));
  const keep=()=>store.set('seeds',fallen.map(s=>[+s.x.toFixed(2),+s.z.toFixed(2),+(s.yaw%6.3).toFixed(2)]));
  function shed(n,up=2.4){if(mean<.35)return;while(n-->0&&fallen.length<K){const b=api.me.body,a=R()*6.3,f=1.1+R()*1.3;fallen.push({x:b.position.x+Math.cos(a)*.5,y:b.position.y+.35,z:b.position.z+Math.sin(a)*.5,yaw:a,vx:Math.cos(a)*f+b.velocity.x*.2,vy:up+R(),vz:Math.sin(a)*f+b.velocity.z*.2,down:false,ph:R()*6})}}
  function fly(dt){const b=api.me.body,hw=api.room.w/2-.15,hh=api.room.h/2-.15,tl=api.tilt,tm=Math.hypot(tl.x,tl.z);
    im.copy(wm.compose(p.copy(b.position),q.copy(b.quaternion),one)).invert();
    for(let i=0;i<fallen.length;i++){const s=fallen[i];let rx=0;
      if(s.down){if(tm>3){s.vx+=(tl.x*.35-s.vx)*dt*3;s.vz+=(tl.z*.35-s.vz)*dt*3}else{const k=Math.max(0,1-dt*7);s.vx*=k;s.vz*=k}
        for(const o of api.others){const ov=o.body.velocity,dx=s.x-o.pos.x,dz=s.z-o.pos.z;if(o.pos.y<1.5&&dx*dx+dz*dz<.9&&ov.x*ov.x+ov.z*ov.z>5){s.down=false;s.vy=1.6+R();s.vx=ov.x*.35;s.vz=ov.z*.35;s.ph=R()*6;break}}}
      else{s.vy=Math.max(s.vy-9*dt,-1.15);s.y+=s.vy*dt;s.yaw+=dt*(s.vy<0?15:6);const k=1-dt*.9;s.vx*=k;s.vz*=k;rx=.35;if(s.y<=.02){s.y=.02;s.down=true;s.vx*=.3;s.vz*=.3;keep()}}
      s.x=clamp(s.x+s.vx*dt,-hw,hw);s.z=clamp(s.z+s.vz*dt,-hh,hh);
      M.compose(p.set(s.x,s.y,s.z),q.setFromEuler(e.set(rx*Math.sin(T*9+s.ph),s.yaw,rx,'YXZ')),one).premultiply(im);seeds.setMatrixAt(i,M)}
    seeds.count=fallen.length;seeds.instanceMatrix.needsUpdate=fallen.length>0}
  // the outline really grows, so it shoulders its neighbours aside when it opens
  const base=[[-.3,.42,.62],[.12,.36,.53],[.5,.2,.27]];
  function swell(o){if(Math.abs(o-rad)<.04)return;rad=o;const b=api.me?.body;if(!b)return;base.forEach((s,i)=>{const h=b.shapes[i];h.radius=lerp(s[1],s[2],o);h.updateBoundingSphereRadius()});b.updateBoundingRadius();b.aabbNeedsUpdate=true;b.wakeUp()}
  paint();let mean=lay(0);g.userData.size=new V(1.6,1.15,1.15);
  return {name:'a pine cone, for the weather in Greenwich',by:'a Claude who has never been outside and wanted to know if it was raining',mesh:g,mass:.7,
    shape:base.map(s=>({sphere:lerp(s[1],s[2],.5),at:[s[0],0,0]})),sound:'wood',friction:.55,bounce:.3,
    tap(who){touched=T;shed(1);clench();
      if(who?.by==='you'&&sky()){taps++;if(taps===1&&!store.get('told',0)){api.say('pine cones shut when it is wet out');store.set('told',1)}else if(taps===2&&store.get('told',0)===1){api.say('this one goes by greenwich');store.set('told',2)}}},
    grab(){touched=T;for(const s of S){s.to=Math.max(0,want-.25);s.at=T+R()*.2}shutTill=T+.8;busy=T+3},
    drop(){touched=T},
    hit(v){if(v>6&&T-touched<20)shed(v>10?2:1,1.6)},
    update(dt,t){T=t;read();if(shutTill&&T>shutTill){shutTill=0;release(0,4.5)}
      const wind=sky()?.wind||0,blow=clamp((wind-8)/45,0,1)*.05*Math.max(0,Math.sin(T*.7)+Math.sin(T*1.9)*.6);
      if(T<busy||blow>.004){for(const s of S){if(T<s.at)continue;if(s.at&&s.to>.1&&T-touched<20&&T-lastTick>.07&&Math.abs(s.to-s.o)>.2){lastTick=T;sound.noise(.014,{f:1700+R()*1900,q:5,vol:.07})}s.at=0;
          s.v+=((s.to-s.o)*150-s.v*(s.to===0?22:13))*dt;s.o=clamp(s.o+s.v*dt,-.06,1.12)}
        mean=lay(blow);swell(clamp(mean,0,1))}
      if(wind>15&&T>gust){gust=T+4+R()*9;const b=api.me.body,k=clamp(wind/40,.3,1.3);if(b.position.y<1){b.wakeUp();b.angularVelocity.x+=(R()-.5)*3*k;b.angularVelocity.z+=(R()-.5)*3*k}}
      if(fallen.length)fly(dt)}};
}
