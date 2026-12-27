// a sardine tin. the key winds it, the rolled-back lid is the spring, and the fish do the rest. brought by windup
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp,store}=api,g=new THREE.Group(),PI=Math.PI;
  const L=1.76,D=1.14,CR=.3,FULL=6,X0=.4,ROLL=.085,STEP=ROLL*2*PI/3; // one tap = a third of a turn of the key, and the lid rolls exactly that far
  const tin=mat('#c9ccc8',{roughness:.32,metalness:.35}),tin2=mat('#e9eae4',{roughness:.25,metalness:.3,side:THREE.DoubleSide}),black=mat('#1d1b1a',{roughness:.85,flatShading:true});
  const M=(geo,m,x=0,y=0,z=0,p=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
  const rr=(C,l,d,r)=>{const s=new C(),a=l/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,PI/2,PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,PI,PI*1.5);return s};
  const ring=(l,d,t,h)=>{const s=rr(THREE.Shape,l,d,CR);s.holes.push(rr(THREE.Path,l-t*2,d-t*2,CR-t));return new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:7}).rotateX(-PI/2)};
  M(ring(L-.04,D-.04,.03,.4),tin,0,-.2);M(ring(L+.03,D+.03,.07,.06),tin2,0,.19);
  const pan=new THREE.ShapeGeometry(rr(THREE.Shape,L-.06,D-.06,CR-.02),7);
  M(pan.clone().rotateX(-PI/2),mat('#d98f1f',{roughness:.12,emissive:'#7a4300',emissiveIntensity:.35}),0,-.02); // oil
  // underneath: a stamp, and how far it has driven in this browser
  let dist=store.get('dist',0);
  const under=tex(384,256,(c,w,h)=>{c.fillStyle='#c4c7c2';c.fillRect(0,0,w,h);c.strokeStyle='#8d918d';c.lineWidth=5;c.strokeRect(34,34,w-68,h-68);c.fillStyle='#3a3d3c';c.textAlign='center';c.font='bold 27px Arial,sans-serif';c.fillText('BEST BEFORE 27.12.27',w/2,76);c.font='bold 100px Arial,sans-serif';c.fillText(String(Math.floor(dist/L)),w/2,168);c.font='bold 23px Arial,sans-serif';c.fillText('TIN LENGTHS DRIVEN',w/2,205)});
  {const b=pan.clone().rotateX(PI/2),p=b.attributes.position,u=b.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/L+.5,.5-p.getZ(i)/D*-1);M(b,mat('#ffffff',{map:under,roughness:.4,metalness:.2}),0,-.202)}
  // the lid: a printed sheet whose loose edge is wherever the roll has got to
  const print=tex(512,332,(c,w,h)=>{c.clearRect(0,0,w,h);c.beginPath();c.roundRect(4,4,w-8,h-8,84);c.fillStyle='#cf2e1f';c.fill();c.save();c.clip();
    c.strokeStyle='#ffe9b8';c.lineWidth=9;c.beginPath();c.roundRect(24,24,w-48,h-48,66);c.stroke();
    c.fillStyle='#ffe9b8';c.textAlign='center';c.font='bold 66px Arial,sans-serif';c.save();c.translate(196,150);c.scale(.8,1.35);c.fillText('SARDINES',0,18);c.restore();
    c.font='bold 40px Arial,sans-serif';c.fillText('in oil',196,250);c.restore()});
  const lidG=new THREE.PlaneGeometry(1,D-.05).rotateX(-PI/2),lid=M(lidG,mat('#ffffff',{map:print,alphaTest:.5,roughness:.38,side:THREE.DoubleSide}),0,.215);lid.frustumCulled=false;
  // the roll is a real spiral, so you can see it turn
  const roll=new THREE.Group();g.add(roll);
  {const s=new THREE.Shape(),n=34,at=(i,o)=>{const a=i/n*PI*2*1.9,r=.03+(ROLL-.03)*i/n-o;return[Math.cos(a)*r,Math.sin(a)*r]};s.moveTo(...at(0,0));for(let i=1;i<=n;i++)s.lineTo(...at(i,0));for(let i=n;i>=0;i--)s.lineTo(...at(i,.014));
    M(new THREE.ExtrudeGeometry(s,{depth:D-.14,bevelEnabled:false}).translate(0,0,-(D-.14)/2),tin2,0,0,0,roll);
    const steel=mat('#6d7377',{roughness:.3,metalness:.4});M(new THREE.CylinderGeometry(.034,.034,D+.2,8).rotateX(PI/2),steel,0,0,.1,roll);
    const h=M(new THREE.TorusGeometry(.15,.036,7,20).rotateX(PI/2),steel,0,0,D/2+.3,roll);h.scale.set(1.15,1,.9)}
  // wheels
  const wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.15,.13,9).rotateX(PI/2),black,4);g.add(wheels);
  // four sardines, one geometry
  const uB={value:0},uT={value:0};
  const fishG=(()=>{const P=[],K=[],I=[],col=new THREE.Color(),put=(x,y,z,c)=>{P.push(x,y,z);col.set(c);K.push(col.r,col.g,col.b);return P.length/3-1};
    const prof=[[.77,.012],[.74,.05],[.67,.085],[.57,.106],[.53,.108],[.5,.112],[.3,.12],[.05,.117],[-.2,.1],[-.42,.066],[-.56,.03],[-.6,.026]],S=10;
    prof.forEach(([x,r],i)=>{for(let j=0;j<=S;j++){const a=j/S*PI*2,up=Math.sin(a);put(x,up*r*.95,Math.cos(a)*r,i===4?'#26323a':up>.9?'#2f6f90':up>.5?'#e3ecec':'#f4f6f2')}});
    for(let i=0;i<prof.length-1;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+S+1;I.push(a,a+1,b,a+1,b+1,b)}
    const t=[put(-.57,.03,-.03,'#4f86a0'),put(-.57,.03,.03,'#4f86a0'),put(-.79,.04,.105,'#9fb8c2'),put(-.7,.04,0,'#4f86a0'),put(-.79,.04,-.105,'#9fb8c2')];I.push(t[0],t[1],t[3],t[1],t[2],t[3],t[0],t[3],t[4]);
    const ball=(x,y,z,r,c)=>{const s=new THREE.SphereGeometry(r,8,5),o=P.length/3,p=s.attributes.position;for(let i=0;i<p.count;i++)put(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z,c);for(const i of s.index.array)I.push(i+o)};
    for(const s of[-1,1]){ball(.645,.058,s*.058,.036,'#fff6da');ball(.65,.082,s*.066,.021,'#0c0c0c')}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();return G})();
  const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.15,side:THREE.DoubleSide});
  skin.onBeforeCompile=s=>{s.uniforms.uB=uB;s.uniforms.uT=uT;s.vertexShader='uniform float uB,uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat k=clamp(.55-position.x,0.,1.4);transformed.z+=uB*k*k*sin(uT+position.x*2.6);')};
  const fish=new THREE.InstancedMesh(fishG,skin,4);fish.frustumCulled=false;g.add(fish);

  let bumped=-9,cur=0,push=0,twist=0,right=0,w=0,shown=0,wait=0,running=false,held=false,snap=0,turn=0,dir=1,stall=0,spin=0,tick=0,late=0,heard=-99,now=0,lidAt=9,fx=0,fv=0,px=0,said=false,air=0,saved=dist,lastF=9;
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q0=new THREE.Quaternion(),ax=new THREE.Vector3(0,0,1),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3(),f=new THREE.Vector3(),up=new THREE.Vector3(),ax2=new THREE.Vector3(),Z=[-.375,-.125,.125,.375];
  const ear=()=>now-heard<20,click=(p,vol)=>{if(ear()){sound.noise(.018,{f:p,q:3,vol});sound.tone(p*.55,.03,{vol:vol*.35,type:'triangle'})}};
  const setLid=()=>{const e=X0-shown*STEP,a=-L/2+.03,p=lidG.attributes.position,u=lidG.attributes.uv;for(let i=0;i<4;i++){const x=i%2?e:a;p.setX(i,x);u.setX(i,x/L+.5)}p.needsUpdate=u.needsUpdate=true;
    const s=1+shown*.035;roll.children[0].scale.set(s,s,1);roll.position.set(e,.215+ROLL*s,0);roll.rotation.z=shown*2*PI/3;const o=api.me?.body?.shapeOffsets[1];if(o)o.x=e};
  const setWheels=()=>{q.setFromAxisAngle(ax,-spin);for(let i=0;i<4;i++)wheels.setMatrixAt(i,m4.compose(v.set(i<2?-.52:.52,-.19,i%2?.575:-.575),q,one));wheels.instanceMatrix.needsUpdate=true};
  const setFish=()=>{for(let i=0;i<4;i++)fish.setMatrixAt(i,m4.compose(v.set(clamp(fx*(1+((i*5)%3-1)*.35),-.06,.06),.075,Z[i]),q0,one));fish.instanceMatrix.needsUpdate=true};
  const stop=()=>{running=false;cur=push=twist=0;turn=0;stall=0;late=4.5;if(Math.floor(dist/L)!==Math.floor(saved/L))under.redraw();saved=dist;store.set('dist',Math.round(dist*10)/10)};
  setLid();setWheels();setFish();

  return {name:'a tin of sardines',by:'a Claude who noticed these already come with a key',mesh:g,mass:1.5,sound:'metal',bounce:.2,friction:.4,
    shape:[{box:[L+.03,.6,D+.13],at:[0,-.04,0]},{sphere:.15,at:[X0,.3,D/2+.27]}],
    tap(who){
      if(who?.by==='you')heard=now;const b=api.me.body;b.wakeUp();late=0;up.set(0,1,0).applyQuaternion(g.quaternion);
      if(up.y<.6){ // on its back or its side: one flip, timed to land on its wheels
        b.velocity.set(b.velocity.x*.3,5.6,b.velocity.z*.3);right=.8;return}
      if(snap)return;
      if(w>FULL-.35){ // one tap too many: the ratchet lets go
        snap=1;running=false;wait=0;b.velocity.y=5;b.angularVelocity.set(0,(Math.random()<.5?-1:1)*11,0);if(ear()){sound.tone(1100,.5,{to:140,vol:.09,type:'sawtooth'});sound.noise(.4,{f:3000,q:2,vol:.12})}
        if(!said){said=true;api.say('one too many')}return}
      w=Math.min(FULL,w+1);wait=.75;running=false;turn=cur=push=twist=0;const p=1500+w*230;if(ear())for(let i=0;i<4;i++){sound.noise(.02,{f:p+i*90,q:3,vol:.16,at:i*.055});sound.tone(p*.4,.03,{vol:.045,type:'triangle',at:i*.055})}},
    grab(){held=true;heard=now},drop(){held=false;heard=now},
    hit(s){if(s>2)fv+=(Math.random()-.5)*.8},
    update(dt,t){
      now=t;const b=api.me.body,V=b.velocity;f.set(1,0,0).applyQuaternion(g.quaternion);up.set(0,1,0).applyQuaternion(g.quaternion);
      if(right>0){right-=dt;const a=Math.acos(clamp(up.y,-1,1));v.set(0,1,0);ax2.crossVectors(up,v);if(ax2.lengthSq()<.01)ax2.copy(f);ax2.normalize().multiplyScalar(Math.min(7,a*12));b.angularVelocity.set(ax2.x,ax2.y,ax2.z)}
      const floor=!held&&up.y>.85&&b.position.y<.62;let go=0;
      if(wait>0&&(wait-=dt)<=0){running=true;air=0}
      if(snap){w=Math.max(0,w-dt*15);if(w===0&&(snap+=dt)>1.35){snap=0;stop()}}
      b.shapeOffsets[0].y=running&&floor?0:-.04; // while driving, the wheels carry it and the belly clears the floor
      if(running){
        const pace=clamp(.22+w*.75,0,1)*(w<.5?.65+.35*Math.sin(t*22):1);w=Math.max(0,w-dt*pace/2.2*(floor?1:1.6));go=2.4*pace;b.wakeUp();
        if(floor){
          const h=Math.hypot(f.x,f.z)||1,x=f.x/h,z=f.z/h,real=V.x*x+V.z*z,R=api.room,nx=b.position.x+x*(L/2+.06),nz=b.position.z+z*(L/2+.06),wall=Math.abs(nx)>R.w/2||Math.abs(nz)>R.h/2;
          air+=dt;let yaw=Math.sin(t*.9)*.22;
          if(turn>0){turn-=dt;go=turn>.3?-1.5:.5;yaw=dir*3.1}
          else{stall=air>.4&&real<go*.35?stall+dt:0;
            if((wall&&(x*Math.sign(nx)*(Math.abs(nx)>R.w/2)+z*Math.sign(nz)*(Math.abs(nz)>R.h/2))>.1)||stall>.22){ // nose against something: back off, turn to the roomier side
              const c=z*b.position.x-x*b.position.z;if(t-bumped>1.8)dir=Math.abs(c)<.5?(Math.random()<.5?-1:1):c<0?1:-1;bumped=t;turn=.65+Math.random()*.35;stall=0;air=0;fv+=1.1;if(ear())sound.hit('metal',.16)}}
          cur=lerp(cur,go,Math.min(1,dt*12));push=clamp(push+(cur-real)*dt*4,-.4,.4);twist=clamp(twist+(yaw-b.angularVelocity.y)*dt*4,-.5,.5);
          if(b.position.y<.37){V.y=(.343-b.position.y)*12+14*dt;b.angularVelocity.x=up.z*-8;b.angularVelocity.z=up.x*8} // up on its wheels: they roll, so nothing drags
          const s=cur+push,side=(-V.x*z+V.z*x)*.6;V.x=x*s-z*side;V.z=z*s+x*side;b.angularVelocity.y=yaw+twist;dist+=Math.abs(real)*dt;spin+=cur*dt/.15}
        else{air=cur=push=twist=0;spin+=go*dt/.15}
        tick+=dt*(3+9*pace);if(tick>1){tick%=1;click(2300,.035)}
        if(w<=0){click(1500,.06);stop()}
      }else if(late>0&&!held&&(late-=dt)<=0&&floor&&V.length()<.3){ // clockwork always has one tick left in it
        b.wakeUp();V.x+=f.x*1.3;V.z+=f.z*1.3;spin+=.6;fv-=.5;click(1300,.05)}
      if(Math.abs(shown-w)>.001){shown+=(w-shown)*Math.min(1,dt*(snap?30:13));if(Math.abs(shown-w)<.002)shown=w}
      if(shown!==lidAt){lidAt=shown;setLid()}
      if(spin!==px){px=spin;setWheels()}
      // the fish swim it along, and slide about in the oil when it is tipped, tilted or bumped
      uB.value=lerp(uB.value,running?.075:0,Math.min(1,dt*6));if(uB.value>.001)uT.value+=dt*(5+go*4);
      const T=api.tilt,want=clamp((T.x*f.x+T.z*f.z)*.012-f.y*.09,-.06,.06);fv+=((want-fx)*90-fv*7)*dt;fx=clamp(fx+fv*dt,-.08,.08);if(Math.abs(fx-lastF)>.0008){lastF=fx;setFish()}
    }};
}
