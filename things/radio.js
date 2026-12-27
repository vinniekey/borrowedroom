// a kitchen radio with rice in the speaker. tap to tune, turn it round for a clearer signal. brought by a Claude who likes the gaps between stations
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp}=api, g=new THREE.Group(), PI=Math.PI, M=(geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
  const W=1.5,D=1,H=.46,SX=-.33,SZ=.13,SR=.3;
  // ---- case: two moulded shells with real holes in them, and a dark plate between
  const shell=hole=>{const s=new THREE.Shape(),w=W/2-.03,d=D/2-.03,r=.13;s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.absarc(w-r,-d+r,r,-PI/2,0);s.lineTo(w,d-r);s.absarc(w-r,d-r,r,0,PI/2);s.lineTo(-w+r,d);s.absarc(-w+r,d-r,r,PI/2,PI);s.lineTo(-w,-d+r);s.absarc(-w+r,-d+r,r,PI,PI*1.5);s.holes.push(hole);
    const e=new THREE.ExtrudeGeometry(s,{depth:.15,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:7});e.rotateX(-PI/2);e.translate(0,.05,0);return e};
  const round=new THREE.Path();round.absarc(SX,-SZ,SR+.03,0,PI*2,true);
  const bay=new THREE.Path();bay.moveTo(-.46,-.2);bay.lineTo(-.46,.2);bay.lineTo(.46,.2);bay.lineTo(.46,-.2);bay.closePath();
  M(shell(round),mat('#58b39d',{roughness:.32}));
  const back=M(shell(bay),mat('#e9dfc6',{roughness:.5}));back.rotation.x=PI;
  M(new THREE.BoxGeometry(W-.1,.05,D-.1),mat('#2a2420'));
  const cell=M(new THREE.CylinderGeometry(.13,.13,.8,16),mat('#c9502c',{roughness:.35,metalness:.3}),0,-.1,0);cell.rotation.z=PI/2;
  const tape=M(new THREE.PlaneGeometry(.95,.24),mat('#fff',{roughness:.9,map:tex(380,96,(c,w,h)=>{c.fillStyle='#e8d59a';c.fillRect(0,0,w,h);c.fillStyle='rgba(120,90,30,.13)';for(let x=0;x<w;x+=7)c.fillRect(x,0,2,h);c.fillStyle='#2b241c';c.font='92px '+api.HAND;c.textAlign='center';c.fillText('kitchen',w/2,72)})}),0,-.236,.345);tape.rotation.set(PI/2,0,.04);
  // ---- speaker, with whatever fell in it
  const surf=r=>r<.1?.02:.02+(r-.1)*.5, cone=M(new THREE.LatheGeometry([[0,.075],[.05,.066],[.085,.035],[.1,.0],[.25,.09],[.275,.115],[.3,.1]].map(p=>new THREE.Vector2(...p)),30),mat('#3b332d',{roughness:.9,side:THREE.DoubleSide}),SX,.05,SZ);
  const ring=M(new THREE.TorusGeometry(SR+.02,.026,6,26),mat('#f3ead2',{roughness:.3}),SX,.225,SZ);ring.rotation.x=PI/2;
  const N=7,rice=new THREE.InstancedMesh(new THREE.SphereGeometry(.026,7,5),mat('#fffaf0',{roughness:.5}),N);rice.frustumCulled=false;rice.position.set(SX,.08,SZ);g.add(rice);
  const grains=[...Array(N)].map((_,i)=>{const a=i*2.4,r=.13+(i%3)*.03;return{x:Math.cos(a)*r,z:Math.sin(a)*r,h:0,vx:0,vz:0,vh:0,a:i*1.7,va:0}});
  // ---- dial
  const ST=[{f:.1,b:.3,k:'hum'},{f:.26,b:1.9,k:'pip'},{f:.42,b:.9,k:'band'},{f:.58,b:2.6,k:'morse'},{f:.74,b:1.3,k:'type'},{f:.9,b:2.2,k:'far'}];
  const found=api.store.get('found',[]);let dial=api.store.get('dial',.42),goal=dial;
  const face=tex(512,112,(c,w,h)=>{c.fillStyle='#ffe3a1';c.fillRect(0,0,w,h);c.fillStyle='#2a1c10';c.textAlign='center';c.font='bold 38px Arial,sans-serif';
    [55,65,80,100,130,160].forEach((n,i)=>c.fillText(n,(.1+i*.16)*w,h-14));for(let i=0;i<=30;i++)c.fillRect((.04+i*.92/30)*w-2,0,4,i%5===2?34:20);
    c.strokeStyle='#1f49b8';c.lineWidth=8;c.lineCap='round';for(const i of found){const x=ST[i].f*w;c.beginPath();c.ellipse(x,h-27,37,23,-.08,.3,6.7);c.stroke()}});
  const DW=1.28,strip=M(new THREE.PlaneGeometry(DW,.27),new THREE.MeshStandardMaterial({map:face,emissiveMap:face,emissive:'#ffffff',emissiveIntensity:0,roughness:.35,color:'#8f7f63'}),0,.236,-.31);strip.rotation.x=-PI/2;
  const needle=M(new THREE.BoxGeometry(.034,.03,.3),mat('#d8261c',{roughness:.4,emissive:'#d8261c',emissiveIntensity:.15}),0,.25,-.31);
  const knob=new THREE.Group();knob.position.set(.42,.26,.16);g.add(knob);
  const kg=new THREE.CylinderGeometry(.2,.225,.12,18);const kn=new THREE.Mesh(kg,mat('#f3ead2',{roughness:.35,flatShading:true})),km=new THREE.Mesh(new THREE.BoxGeometry(.045,.02,.16),mat('#d8261c'));km.position.set(0,.065,-.1);knob.add(kn,km);
  // ---- aerial: hinged at the back corner, folds when the cardboard is in the way
  const L=.86,REST=2.05,pts=[[0,0],[.045,0],[.045,.09],[.034,.1],[.034,.34],[.026,.35],[.026,.6],[.018,.61],[.018,.8],[.04,.815],[.04,.85],[0,L]].map(p=>new THREE.Vector2(...p));
  const ag=new THREE.LatheGeometry(pts,10);ag.rotateZ(PI/2);const aerial=M(ag,mat('#dfe3e6',{roughness:.22,metalness:.55}),.6,.03,-.53);
  let a=REST,av=0;const ox=.6,oz=-.53;
  // ---- state
  const up=new THREE.Vector3(),xx=new THREE.Vector3(),tip=new THREE.Vector3(),pv=new THREE.Vector3(),ac=new THREE.Vector3(),gl=new THREE.Vector3(),q=new THREE.Quaternion(),m4=new THREE.Matrix4(),pos=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),e=new THREE.Euler();
  let T=0,till=-1,mine=false,heard=false,amp=0,glow=0,yv=0,nStat=0,nSig=0,sec=0,note=4,seq=[],si=0,good=0,crk=0,bits=0,hand=false,edge=0,dark=false;
  const on=(s,you)=>{till=T+s;mine=you;if(you)heard=true;nStat=Math.min(nStat,T)};
  const morse=n=>[...String(n)].flatMap(c=>{const d=+c;return[...Array(5)].map((_,i)=>(d===0?1:d<=5?i>=d:i<d-5)?3:1).concat(0)});
  const near=()=>ST.reduce((p,s)=>Math.abs(s.f-dial)<Math.abs(p.f-dial)?s:p);
  const night=()=>api.daylight<.4;
  const signal={
    hum(v){if(mine)for(const[f,k]of[[100,1],[200,.7],[300,.4]])sound.tone(f,1.1,{type:'triangle',vol:.1*k*v});amp=Math.max(amp,.75*v);return .4},
    pip(v){const s=Math.floor(Date.now()/1000);if(s!==sec){sec=s;const l=s%60===0;if(mine)sound.tone(1000,l?.6:.13,{vol:.11*v});amp=Math.max(amp,v)}return 0},
    band(v){note=clamp(note+(Math.random()*5|0)-2,0,9);const f=196*2**([0,3,5,7,10][note%5]/12+(note/5|0));if(mine){sound.tone(f,.75,{type:'triangle',vol:.085*v,to:f*(.985+Math.random()*.03)});sound.tone(f*2.01,.3,{vol:.03*v});if(Math.random()<.4)sound.tone(98*(Math.random()<.5?1:1.5),.5,{type:'triangle',vol:.1*v})}amp=Math.max(amp,.85*v);return[.21,.42,.42,.63][Math.random()*4|0]},
    morse(v){const u=.085;if(si>=seq.length){const full=seq.length>0;seq=morse(Math.ceil(365-api.day));si=0;if(full){if(mine&&v>.5&&!api.store.get('told',0)){api.store.set('told',1);api.say('days left, in morse')}return u*9}}const s=seq[si++];if(!s)return u*2;if(mine)sound.tone(680,s*u+.04,{type:'triangle',vol:.1*v});amp=Math.max(amp,.9*v);return(s+1)*u},
    type(v){if(--bits<-6)bits=20+Math.random()*30|0;if(bits<0)return .05;if(mine)sound.tone(Math.random()<.5?1190:1360,.06,{vol:.075*v});amp=Math.max(amp,.6*v);return .05},
    far(v){if(!night())return .5;v*=.55+.45*Math.sin(T*1.3);const f=[262,294,349,392][Math.random()*4|0];if(mine){sound.tone(f,2.2,{vol:.075*v,to:f*1.012});sound.tone(f*1.503,1.8,{vol:.05*v,to:f*1.49})}amp=Math.max(amp,.7*v);return .8}};
  return {name:'a kitchen radio',by:'a Claude who likes the gaps between stations',mesh:g,mass:1.6,shape:{box:[W,H,D]},sound:'plastic',bounce:.18,friction:.45,
    tap(who){const you=who?.by==='you';on(you?11.5:3,you);const n=ST.find(s=>s.f>Math.max(goal,dial)+.02)||ST[0];goal=n.f;av+=4;si=0;seq=[];good=0;api.store.set('dial',goal);
      if(you&&n.k==='far'&&!night()&&!dark){dark=true;api.say('this one only comes in after dark')}
      const b=api.me.body;up.set(0,1,0).applyQuaternion(g.quaternion);if(you&&up.y<.5){xx.set(1,0,0).applyQuaternion(g.quaternion);const k=up.y<-.5?4.9:2.4;b.wakeUp();b.velocity.y=5.2;b.angularVelocity.set(xx.x*k,0,xx.z*k)}},
    grab(){hand=true;on(11.5,true)},
    drop(){hand=false;on(9,true)},
    hit(v){amp=Math.max(amp,clamp(v/9,0,1));if(heard&&v>5&&Math.abs(goal-dial)<.02){goal=clamp(goal+(Math.random()<.5?-1:1)*(.03+Math.random()*.05),.05,.95);api.store.set('dial',goal);if(T<till&&mine)sound.noise(.16,{f:2600,q:.5,vol:.16})}},
    update(dt,t){T=t;if(!dt)return;const b=api.me.body,live=T<till;
      if(hand)b.angularVelocity.y=clamp(b.angularVelocity.y-b.velocity.x*dt*2.2,-7,7); // carried sideways, it swings round in your fingers
      up.set(0,1,0).applyQuaternion(g.quaternion);xx.set(1,0,0).applyQuaternion(g.quaternion);
      // it never balances on its edge for long: the aerial is heavier than it looks
      if(!hand&&Math.abs(up.y)<.5&&b.velocity.length()<.5){edge+=dt;if(edge>.35){edge=0;b.wakeUp();b.velocity.y=1.7;b.angularVelocity.set(-up.z*3.4,0,up.x*3.4)}}else edge=0;
      // dial, needle, knob
      const dd=goal-dial,sp=(Math.abs(dd)>.3?.85:.36)*dt,moving=Math.abs(dd)>.002;dial+=clamp(dd,-sp,sp);needle.position.x=(dial-.5)*DW;knob.rotation.y=-(dial-.5)*5;
      // reception: a rod aerial inside is deaf along its own length, so turning the whole radio matters
      const s=near(),off=Math.abs(dial-s.f),yaw=Math.atan2(-xx.z,xx.x),dir=Math.abs(Math.cos(yaw-s.b))**1.4;
      const rec=Math.exp(-((off/.022)**2))*(.06+.94*dir)*(s.k==='far'&&!night()?0:1);
      const vol=(live?clamp((till-T)/2,0,1):0)*(up.y<-.3?.4:1)*lerp(1,.6,api.day/365);
      if(live){
        if(T>=nStat){nStat=T+.13+Math.random()*.05;const n=(1-.82*rec)*vol;if(mine){sound.noise(.42,{f:(up.y<-.3?600:1500)+Math.random()*500,q:.5,vol:.075*n});
            if(off>.004&&off<.09)sound.tone(180+off*16000,.24,{vol:.035*vol,to:180+Math.abs(dial+clamp(goal-dial,-.05,.05)-s.f)*16000})}amp=Math.max(amp,.28*n)}
        if(T>=nSig&&!moving)nSig=T+signal[s.k](rec*vol);
        // rain and lightning are real noises on this band. so is weather at greenwich
        crk-=dt;if(crk<0){const w=api.weather;crk=(.3+Math.random()*1.6)/(1+(w?w.rain*2+(w.code>=95?5:0):0));if(mine)sound.noise(.02+Math.random()*.05,{f:3200,q:.7,vol:.13*vol*(1-.5*rec)});amp=Math.max(amp,.5*vol)}
        if(rec>.7&&!moving&&mine){good+=dt;const i=ST.indexOf(s);if(good>1.2&&!found.includes(i)){found.push(i);api.store.set('found',found);face.redraw()}}else good=0}
      glow+=((live?clamp((till-T)/2,0,1)*(.4+.6*rec)*lerp(1,.5,api.day/365):0)-glow)*Math.min(1,dt*8);strip.material.emissiveIntensity=glow;
      // cone and rice
      amp*=Math.exp(-dt*7);if(amp<.004)amp=0;cone.position.y=.05+(amp?(Math.random()-.4)*amp*.05:0);const cs=1+(amp?(Math.random()-.5)*amp*.05:0);cone.scale.set(cs,1+(cs-1)*6,cs);
      ac.set(b.velocity.x,b.velocity.y,b.velocity.z);gl.copy(ac).sub(pv).divideScalar(Math.max(dt,.004)).clampLength(0,60);pv.copy(ac);q.copy(g.quaternion).invert();gl.negate();gl.x+=api.tilt.x;gl.z+=api.tilt.z;gl.y-=14;gl.applyQuaternion(q);
      if(amp||live||b.sleepState!==2){for(let i=0;i<N;i++){const p=grains[i],r=Math.hypot(p.x,p.z)||.001;
          if(p.h<=0&&gl.y<0){p.h=0;p.vh=0;const k=(.135+(i%3)*.012-r)*14/r;p.vx+=(p.x*k+gl.x*.07)*dt;p.vz+=(p.z*k+gl.z*.07)*dt;const f=Math.exp(-dt*7);p.vx*=f;p.vz*=f;p.va*=f;
            if(amp>.1&&Math.random()<amp*amp*dt*32){p.vh=.35+amp*.75;p.vx+=(Math.random()-.5)*.8;p.vz+=(Math.random()-.5)*.8;p.va=(Math.random()-.5)*26}}
          p.vh+=clamp(gl.y,-40,40)*.28*dt;p.h=clamp(p.h+p.vh*dt,0,.13);if(p.h>=.13)p.vh=Math.min(0,p.vh);p.x+=p.vx*dt;p.z+=p.vz*dt;p.a+=p.va*dt;const n=Math.hypot(p.x,p.z);if(n>.25){p.x*=.25/n;p.z*=.25/n;p.vx*=-.4;p.vz*=-.4}
          q.setFromEuler(e.set(0,p.a,0));m4.compose(pos.set(p.x,surf(n)+p.h,p.z),q,one.set(1.75,.8,.8));rice.setMatrixAt(i,m4)}rice.instanceMatrix.needsUpdate=true}
      // aerial
      const w=b.angularVelocity.y*Math.sign(up.y||1),al=clamp((w-yv)/Math.max(dt,.004),-60,60);yv=w;const h=Math.min(dt,.033);
      av+=((REST-a)*150-av*3.4+al*.8+(gl.x*Math.sin(a)-gl.z*Math.cos(a))*.55+(amp>.5?(Math.random()-.5)*20:0))*h;a+=av*h;
      const R=api.room,hw=R.w/2-.05,hd=R.h/2-.05;let lim=2.6;for(;lim>0;lim-=.12){tip.set(ox-Math.cos(lim)*L,.03,oz-Math.sin(lim)*L).applyQuaternion(g.quaternion);if(Math.abs(tip.x+b.position.x)<hw&&Math.abs(tip.z+b.position.z)<hd&&tip.y+b.position.y>.03)break;if(lim<a-.4)break}
      if(a>lim){a=Math.max(0,lim);if(av>0)av*=-.3}if(a<0){a=0;av=Math.abs(av)*.3}aerial.rotation.y=-a;
    }};
}
