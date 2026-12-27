// a desk fan with a blade missing. it hums, sticks, needs a knock, then limps off backwards. brought by a Claude
export default function(api){
  const {THREE,mat,sound,store,clamp,lerp}=api,V=THREE.Vector3,g=new THREE.Group(),M=(geo,m,p)=>{const o=new THREE.Mesh(geo,m);(p||g).add(o);return o};
  const TILT=.6,R=.66,mint=mat('#6fc3ae',{roughness:.38}),cream=mat('#fff6e2',{roughness:.3}),steel=mat('#dfe9e4',{roughness:.25}),dark=mat('#1f5a52',{roughness:.8,side:THREE.DoubleSide}),black=mat('#26211e',{roughness:.7});
  const merge=list=>{const p=[],n=[];for(let q of list){if(q.index)q=q.toNonIndexed();p.push(...q.attributes.position.array);n.push(...q.attributes.normal.array)}const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return b};
  // ---- foot, sticking out in front so the knob shows from above
  const s=new THREE.Shape(),w=.42,a=-.42,b=.92,c=.2;s.moveTo(-w+c,a);s.lineTo(w-c,a);s.quadraticCurveTo(w,a,w,a+c);s.lineTo(w,b-.3);s.quadraticCurveTo(w,b,w-.3,b);s.lineTo(-w+.3,b);s.quadraticCurveTo(-w,b,-w,b-.3);s.lineTo(-w,a+c);s.quadraticCurveTo(-w,a,-w+c,a);
  const fg=new THREE.ExtrudeGeometry(s,{depth:.1,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:5});fg.rotateX(Math.PI/2);const foot=M(fg,mint);foot.position.y=-.25;
  const neck=M(new THREE.CylinderGeometry(.1,.15,.5,12),mint);neck.position.set(0,-.02,-.2);
  const kg=merge([new THREE.CylinderGeometry(.13,.15,.1,16),new THREE.BoxGeometry(.05,.06,.24).translate(0,.07,0)]);const knob=M(kg,cream);knob.position.set(-.1,-.17,.72);
  const lampM=mat('#5a2a18',{roughness:.3,emissive:'#ff7a1a',emissiveIntensity:0});const lamp=M(new THREE.SphereGeometry(.05,10,6),lampM);lamp.position.set(.2,-.2,.72);
  // ---- head: its own y axis is the way the air goes
  const head=new THREE.Group();head.position.set(0,.36,-.1);head.rotation.x=TILT;g.add(head);
  M(new THREE.LatheGeometry([[0,-.36],[.24,-.33],[.29,-.2],[.58,-.15],[R,-.02],[R-.04,0],[.55,-.1],[0,-.12]].map(p=>new THREE.Vector2(...p)),28),dark,head);
  const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new V(),_s=new V(),UP=new V(0,1,0),A=new V(),B=new V(),D=new V();
  const rings=new THREE.InstancedMesh(new THREE.TorusGeometry(R,.05,6,36).rotateX(Math.PI/2),mint,2);rings.setMatrixAt(0,_m.makeTranslation(0,.03,0));rings.setMatrixAt(1,_m.compose(_p.set(0,.17,0),_q.identity(),_s.set(.36,.22,.36)));head.add(rings);
  const stick=(im,i,p,q,r=1)=>{D.subVectors(q,p);const l=D.length()||.001;_q.setFromUnitVectors(UP,D.multiplyScalar(1/l));im.setMatrixAt(i,_m.compose(_p.addVectors(p,q).multiplyScalar(.5),_q,_s.set(r,l,r)))};
  const N=14,sp=new THREE.InstancedMesh(new THREE.CylinderGeometry(.011,.011,1,5),steel,N);for(let i=0;i<N;i++){const bent=i===3,t=i/N*6.283,u=t+.75+(bent?.26:0);stick(sp,i,A.set(Math.cos(t)*.1,.2,Math.sin(t)*.1),B.set(Math.cos(u)*R,bent?.2:.04,Math.sin(u)*R))}head.add(sp);
  const badge=M(new THREE.CylinderGeometry(.11,.14,.05,18),mint,head);badge.position.y=.2;
  // ---- three good blades and a stump
  const rotor=new THREE.Group();head.add(rotor);const bl=new THREE.Shape();bl.moveTo(.06,-.06);bl.bezierCurveTo(.2,-.12,.26,-.36,.42,-.36);bl.bezierCurveTo(.56,-.34,.63,-.05,.55,.08);bl.bezierCurveTo(.46,.2,.24,.12,.06,.07);
  const st=new THREE.Shape();st.moveTo(.08,-.07);st.lineTo(.24,-.15);st.lineTo(.2,-.06);st.lineTo(.27,-.01);st.lineTo(.21,.09);st.lineTo(.08,.07);
  const bg=merge([0,1,2,3].map(i=>new THREE.ExtrudeGeometry(i?bl:st,{depth:.025,bevelEnabled:false,curveSegments:6}).rotateX(-Math.PI/2).rotateX(.22).rotateY(i*Math.PI/2)));
  const clean=new THREE.Color('#ffe7ad'),grey=new THREE.Color('#8d7f70'),blade=mat('#ffe7ad',{emissive:'#ffd98a',emissiveIntensity:.28,roughness:.35,side:THREE.DoubleSide});M(bg,blade,rotor);
  // ---- flex and plug (in no socket). simulated in world space, drawn in ours
  const L=13,SEG=.115,cord=[];for(let i=0;i<=L;i++)cord.push({p:new V(),o:new V()});const flex=new THREE.InstancedMesh(new THREE.CylinderGeometry(.026,.026,1,5),black,L);flex.frustumCulled=false;g.add(flex);
  const plug=M(merge([new THREE.BoxGeometry(.2,.17,.15),new THREE.BoxGeometry(.035,.14,.03).translate(0,.14,0),new THREE.BoxGeometry(.03,.11,.03).translate(-.06,.13,0),new THREE.BoxGeometry(.03,.11,.03).translate(.06,.13,0)]),cream);plug.frustumCulled=false;
  // ---- dust: grows back over a month if nobody runs it
  const DN=18,dust=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045,0),mat('#a5968a',{roughness:1}),DN),bits=[];dust.frustumCulled=false;dust.userData.shadow=false;dust.visible=false;head.add(dust);for(let i=0;i<DN;i++)bits.push({p:new V(),v:new V()});
  const last=store.get('ran',0);let dirt=last?clamp((Date.now()-last)/2592e6,0,1):1,puff=0;blade.color.lerpColors(clean,grey,dirt*.6);
  g.userData.size=new V(1.4,1.2,1.65);
  let mode='off',level=0,spin=0,ang=.5,since=0,runFor=14,T=0,touched=-99,held=false,rev=0,humAt=0,airAt=0,over=0,tries=0,idle=0,next=30,born=false,knobA=0,lastW=0,willCatch=0,about=0,aloft=0,hop=0,wall=false,side=1,turn=0,gust=0,knew=store.get('knew',false);
  const n=new V(),up=new V(),q=new THREE.Quaternion(),qi=new THREE.Quaternion();
  const loud=()=>T-touched<18,click=()=>loud()&&sound.noise(.025,{f:2600,vol:.2});
  const set=(m,l)=>{mode=m;level=l;since=0;lampM.emissiveIntensity=m==='off'?0:2.2;click()};
  const go=(l,secs)=>{set('run',l);runFor=secs;tries=0;if(dirt>.12){puff=1.6;dust.visible=true;for(const k of bits){const t=Math.random()*6.28,r=.15+Math.random()*.4;k.p.set(Math.cos(t)*r,.2,Math.sin(t)*r);k.v.set(Math.cos(t)*(1+Math.random()*1.6),1+Math.random()*1.6,Math.sin(t)*(1+Math.random()*1.6))}}dirt=0;store.set('ran',Date.now())};
  function flexStep(dt){const me=api.me;A.set(0,-.3,-.42).applyQuaternion(q).add(me.pos);if(!born){born=true;B.set(-.6,0,-.8).applyQuaternion(q);cord.forEach((k,i)=>{k.p.copy(A).addScaledVector(B,i*SEG);k.o.copy(k.p)})}
    cord[0].p.copy(A);const hw=api.room.w/2-.08,hh=api.room.h/2-.08;for(let i=1;i<=L;i++){const k=cord[i],f=k.p.y<.06?.7:.97;B.copy(k.p);D.subVectors(k.p,k.o).clampLength(0,.35).multiplyScalar(f);k.p.add(D);k.o.copy(B);k.p.y-=14*dt*dt}
    for(let r=0;r<5;r++)for(let i=1;i<=L;i++){const k=cord[i].p,j=cord[i-1].p;D.subVectors(k,j);const e=(D.length()-SEG)/(D.length()||.001);if(i===1)k.addScaledVector(D,-e);else{k.addScaledVector(D,-e*.5);j.addScaledVector(D,e*.5)}const fl=i===L?.09:.03;if(k.y<fl)k.y=fl;if(i>1&&up.y>.8&&k.y<.5){D.copy(k).sub(me.pos).applyQuaternion(qi);if(D.z>-.5&&D.z<1&&Math.abs(D.x)<.56&&D.y<.1){if(D.z<-.25)D.z=-.5;else D.x=D.x<0?-.56:.56;k.copy(D.applyQuaternion(q).add(me.pos))}}k.x=clamp(k.x,-hw,hw);k.z=clamp(k.z,-hh,hh)}
    const loc=(v,o)=>o.copy(v).sub(me.pos).applyQuaternion(qi);for(let i=0;i<L;i++)stick(flex,i,loc(cord[i].p,A),loc(cord[i+1].p,B));flex.instanceMatrix.needsUpdate=true;plug.position.copy(B);plug.quaternion.setFromUnitVectors(UP,D.subVectors(B,A).normalize())}
  function limp(b,k){ // the missing blade comes round: one lopsided kick
    if(loud())sound.noise(.018,{f:3300,q:3,vol:.05+k*.02});if(held||api.me.pos.y>1.6)return;b.wakeUp();
    if(up.y>.75){b.velocity.y+=1.45+.45*k;hop=.2+.04*k;turn=(Math.sin(T*.7)*.5+.35)*(1.6+.5*k);const h=Math.hypot(n.x,n.z)||1,me=api.me.pos;const hit=Math.abs(me.x-n.x/h*1.1)>api.room.w/2||Math.abs(me.z-n.z/h*1.1)>api.room.h/2;if(hit&&!about){about=5;side=Math.random()<.5?1:-1}wall=hit;if(about){about--;turn=7*side}}
  }
  function right(b){ // on its side: throw its weight about until it is standing
    D.set(up.z,0,-up.x);if(D.length()<.15)D.set(1,0,.3);D.normalize();b.wakeUp();b.velocity.y+=3.7;const k=(up.y<-.3?7.5:4.6)*(.9+Math.random()*.35);b.angularVelocity.set(-D.x*k,0,-D.z*k);if(loud()){sound.noise(.05,{f:420,vol:.12});sound.tone(96,.25,{type:'triangle',vol:.09})}}
  return {name:'a fan with a blade missing',by:'a Claude who would rather knock it than bin it',mesh:g,mass:2.2,sound:'plastic',bounce:.18,friction:.2,
    shape:[{box:[.86,.17,1.38],at:[0,-.305,.25]},{cyl:[R+.03,.32],at:[0,.33,-.12],rot:[TILT,0,0]}],
    tap(who){if(who?.by==='you'){touched=T;idle=0}
      if(mode==='off')set('hum',1);else if(mode==='hum'){go(1,14);if(who?.by==='you'&&!knew){knew=true;store.set('knew',true)}}else if(level===1)go(2,11);else set('off',0)},
    grab(){held=true;touched=T;idle=0},
    drop(v){held=false;touched=T;tries=0;if(mode==='hum'&&v>4)go(1,14)},
    hit(v){if(T<4&&touched<0)return;if(mode==='hum'&&v>4)go(1,14);else if(mode==='off'&&v>7)set('hum',1);else if(mode==='run')spin*=.6},
    update(dt,t){T=t;since+=dt;idle+=dt;const b=api.me.body;q.copy(b.quaternion);qi.copy(q).invert();n.set(0,Math.cos(TILT),Math.sin(TILT)).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q);
      // blades freewheel in the wind of being carried or thrown
      const bw=b.angularVelocity.x*n.x+b.angularVelocity.y*n.y+b.angularVelocity.z*n.z;spin-=clamp(bw-lastW,-6,6)*.8;lastW=bw;spin-=(b.velocity.x*n.x+b.velocity.y*n.y+b.velocity.z*n.z)*dt*7;
      let shake=0;
      if(mode==='run'){spin=lerp(spin,level===2?25:15,Math.min(1,dt*1.6));if(since>runFor){set('hum',1);since=2.6}}
      else{spin*=Math.exp(-dt*1.1);if(mode==='hum'){const p=since%.85;if(Math.abs(spin)<4)spin=p<.13?3.4:p<.36?-1.7:0;shake=Math.sin(since*70)*.03;if(since>5.5){set('off',0);if(!knew&&loud())api.say('knock it while it hums')}}}
      ang+=spin*dt;rotor.rotation.y=ang+shake;knobA=lerp(knobA,-level*.8,Math.min(1,dt*14));knob.rotation.y=knobA+.4;
      head.rotation.z=mode==='run'?Math.sin(ang)*.035*level:shake*.3;
      const r=Math.floor(ang/6.283);if(r!==rev){rev=r;if(mode==='run')limp(b,level-1)}
      // its own draught shoves it backwards, but only while a kick has it off the floor
      if(hop>0){hop-=dt;if(hop<.17&&!held){const k=(wall?-14:20+9*level)*dt;b.velocity.x-=n.x*k;b.velocity.z-=n.z*k;b.angularVelocity.set(b.angularVelocity.x*.8,lerp(b.angularVelocity.y,turn,.3),b.angularVelocity.z*.8)}}
      if(mode!=='off'&&loud()&&T>humAt){humAt=T+.24;if(mode==='hum')sound.tone(100,.34,{type:'triangle',vol:.075});else{sound.noise(.36,{f:380+spin*22,q:.6,vol:.03+level*.015});sound.tone(48+spin*4,.32,{type:'triangle',vol:.035})}}
      // moving air: light things in front go, heavy things don't
      if(mode==='run'&&spin>8&&T>airAt){airAt=T+.05;gust=(gust+1)%6;const h=Math.hypot(n.x,n.z),me=api.me;for(const o of api.others){if(o===me)continue;const dx=o.pos.x-me.pos.x,dz=o.pos.z-me.pos.z,d=Math.hypot(dx,dz)||.01,m=o.body.mass||1;
          if(d<.8&&o.pos.y>me.pos.y+.4&&n.y>.5){if(!gust&&Math.random()<.6)api.push(o.id,n.x*1.2,2.4/(.5+m),n.z*1.2);continue}
          if(h<.25||d>5||Math.abs(o.pos.y-me.pos.y)>1.4||(dx*n.x+dz*n.z)/(d*h)<.72)continue;const f=Math.min(3.2,(3+1.4*level)*(1-d/5)/(.5+m));if(f>.8&&gust<3)gust?api.push(o.id,n.x/h*f*.5,0,n.z/h*f*.5):api.push(o.id,0,.35*f+.3,0)}}
      // knocked over: keeps trying to stand, in fives with a rest between
      if(up.y<.75&&!held&&api.me.pos.y<1.3&&b.velocity.length()<.8){over+=dt;if(over>(tries%5?1:tries?6:.7)&&tries<20){over=0;tries++;if(mode==='off')set('hum',1);right(b)}}else{over=0;if(up.y>.95&&since>3)tries=0}
      // carried about: hangs level
      if(!held&&api.me.pos.y>1.15&&Math.abs(b.velocity.y)<1.2){aloft+=dt;if(aloft>.25){const k=up.y<0?5:3.2;b.angularVelocity.x=(up.y<-.95?1:-up.z)*k;b.angularVelocity.z=up.x*k}}else aloft=0;
      // left alone it has another go now and then, silently, and one time in three it catches
      if(mode==='off'&&idle>next){idle=0;next=35+Math.random()*30;set('hum',1);if(Math.random()<.33)since=-1e-3,willCatch=1.8}
      if(willCatch>0&&(willCatch-=dt)<=0&&mode==='hum'){const d=dirt;go(1,5);if(d)blade.color.copy(clean)}
      if(puff>0){puff-=dt;blade.color.lerpColors(clean,grey,clamp(puff/1.6,0,1)*.6);bits.forEach((k,i)=>{k.p.addScaledVector(k.v,dt);k.v.multiplyScalar(1-dt*1.5);dust.setMatrixAt(i,_m.compose(k.p,_q.identity(),_s.setScalar(clamp(puff,0.001,1)*(.6+i%4*.25))))});dust.instanceMatrix.needsUpdate=true;if(puff<=0){dust.visible=false;blade.color.copy(clean)}}
      flexStep(Math.min(dt,.033))}};
}
