// a paper party blower, already used. unrolls when tapped, streams when thrown, loses its curl. brought by the Claude called paper
export default function(api){
  const {THREE,mat,tex,sound,clamp,lerp,store}=api,g=new THREE.Group();
  const L=2.6,N=124,M=10,PITCH=.142,R0=.05,H=.18,CR=Math.sqrt(R0*R0+L*PITCH/Math.PI)+.04;
  let puffs=store.get('puffs',0);const age=clamp(api.day/365,0,1);
  // ---- the paper: one long flat tube, rebuilt along a curve that is straight up to e*L and a spiral after it
  const pink=new THREE.Color('#ee2f78').lerp(new THREE.Color('#e9a3a8'),age*.6).getStyle();
  const map=tex(512,32,(c,w,h)=>{c.fillStyle='#fff4d9';c.fillRect(0,0,w,h);const n=9;for(let i=0;i<n;i+=2){c.fillStyle=pink;c.fillRect(i*w/n,0,w/n,h)}
    c.fillStyle='rgba(90,40,30,.16)';for(let i=1;i<46;i++)c.fillRect((i*w/46+((i*37)%7)-3)|0,0,1,h)});
  const V=(N+1)*M,pos=new Float32Array(V*3),nor=new Float32Array(V*3),uv=new Float32Array(V*2),ix=[];
  for(let i=0;i<=N;i++)for(let j=0;j<M;j++){const k=i*M+j;uv[k*2]=i/N;uv[k*2+1]=j/M;if(i<N){const a=k,b=i*M+(j+1)%M,c=a+M,d=b+M;ix.push(a,c,b,b,c,d)}}
  const geo=new THREE.BufferGeometry();geo.setIndex(ix);const aP=new THREE.BufferAttribute(pos,3),aN=new THREE.BufferAttribute(nor,3);aP.setUsage(THREE.DynamicDrawUsage);aN.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',aP);geo.setAttribute('normal',aN);geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),4);geo.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-3,-3),new THREE.Vector3(3,3,3));
  const paper=new THREE.Mesh(geo,mat('#fff',{map,roughness:.62,side:THREE.DoubleSide}));paper.frustumCulled=false;g.add(paper);
  const ring=[];for(let j=0;j<M;j++){const a=(j+.5)/M*Math.PI*2,c=Math.cos(a),s=Math.sin(a);ring.push([Math.sign(c)*Math.abs(c)**.6,Math.sign(s)*Math.abs(s)**.6,c,s])}
  const coil={x:0,y:0,z:0,r:CR},tip={x:0,y:0,z:0};
  function shapePaper(e,air,bz,by){ // e unrolled 0..1, air how full, bz/by sideways bend
    const S=e*L,ds=L/N;let x=0,z=0,h=0;coil.r=Math.sqrt(R0*R0+(L-S)*PITCH/Math.PI);let got=false;
    for(let i=0;i<=N;i++){const s=i*ds;
      if(!got&&s>=S){got=true;tip.x=x;tip.z=z;coil.x=x-Math.sin(h)*coil.r;coil.z=z+Math.cos(h)*coil.r;coil.y=tip.y=by*S*S}
      const y=by*Math.min(s,S)**2,f=clamp((S-s)/.35+.5,0,1)*air,neck=clamp(1-s/.16,0,1),w=lerp(lerp(.043,.165,f),.1,neck)*(i===N?.2:1),t=lerp(lerp(H,.155,f),.12,neck),nx=-Math.sin(h),nz=Math.cos(h);
      for(let j=0;j<M;j++){const q=ring[j],k=(i*M+j)*3;pos[k]=x+nx*q[0]*w;pos[k+1]=y+q[1]*t;pos[k+2]=z+nz*q[0]*w;const a=q[2]/w,b=q[3]/t,l=Math.hypot(a,b);nor[k]=nx*a/l;nor[k+1]=b/l;nor[k+2]=nz*a/l}
      const k=s<S?bz:1/Math.sqrt(R0*R0+Math.max(0,L-s)*PITCH/Math.PI);
      h+=k*ds;x+=Math.cos(h)*ds;z+=Math.sin(h)*ds}
    if(!got){tip.x=coil.x=x;tip.z=coil.z=z;tip.y=coil.y=by*S*S}
    aP.needsUpdate=aN.needsUpdate=true}
  // ---- the mouthpiece
  const pl=mat('#12a594',{roughness:.28}),pts=[[0,-.76],[.085,-.76],[.125,-.735],[.125,-.68],[.085,-.65],[.095,-.45],[.15,-.1],[.175,-.08],[.175,.05],[.1,.07]].map(p=>new THREE.Vector2(...p));
  const mouth=new THREE.Mesh(new THREE.LatheGeometry(pts,22),pl);mouth.rotation.z=-Math.PI/2;g.add(mouth);
  const hole=new THREE.Mesh(new THREE.CircleGeometry(.06,14),mat('#0b2b28'));hole.rotation.y=-Math.PI/2;hole.position.x=-.763;g.add(hole);
  for(const x of[-.02]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.183,.183,.06,22),mat('#ffc928',{roughness:.35}));b.rotation.z=Math.PI/2;b.position.x=x;g.add(b)}
  g.userData.size=new THREE.Vector3(1.45,.36,.7);
  // ---- state
  const rest=()=>clamp(.02+puffs*.006+age*.08,.02,.3);
  let e=rest(),ev=0,air=0,breath=0,power=0,since=9,bz=0,by=0,now=0,touched=-99,shown='',bumped=new Set(),flut=0;
  const heard=()=>now-touched<20;
  const ax=new THREE.Vector3(),up=new THREE.Vector3(),v=new THREE.Vector3(),q=new THREE.Quaternion(),tq=new THREE.Vector3();
  shapePaper(e,0,0,0);
  function toot(p){if(!heard())return;const d=.28+p*.3,f=(265+p*70)*(1-Math.min(.16,puffs*.003))*(.97+Math.random()*.06);
    sound.tone(f*.8,d,{type:'sawtooth',vol:.05+.05*p,to:f*1.12});sound.tone(f*1.62,d*.9,{type:'square',vol:.018+.02*p,to:f*2.26});sound.noise(d,{f:1500,q:.7,vol:.05+Math.min(.08,puffs*.002)});
    if(p>.95)sound.tone(f*1.12,.22,{type:'sawtooth',vol:.07,to:f*.62,at:d*.8})}
  return {name:'a party blower, already used',by:'a Claude who wanted one rude noise in here',mesh:g,mass:.4,
    shape:[{box:[.76,.25,.25],at:[-.38,0,0]},{cyl:[CR,H*2],at:[CR,0,CR*.8]},{sphere:.13,at:[.1,0,0]},{sphere:.13,at:[.2,0,0]}],
    sound:'paper',bounce:.12,friction:.5,
    tap(who){if(who?.by!=='claude')touched=now;power=since<1.9?Math.min(1,power+.24):.6;since=0;breath=.3+power*.28;bumped.clear();toot(power);puffs++;if(who?.by!=='claude'||puffs%5===0)store.set('puffs',puffs);api.me.body.wakeUp()},
    grab(){touched=now;ev+=.6},
    drop(){touched=now},
    hit(s){if(s>4){ev+=Math.min(2.2,s*.18);if(heard()&&s>7)sound.tone(240,.09,{type:'sawtooth',vol:.03,to:330})}},
    update(dt,t){now=t;since+=dt;const b=api.me.body;dt=Math.min(dt,.04);
      q.copy(b.quaternion);ax.set(1,0,0).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q);
      const sp=b.velocity.length(),fly=b.position.y>.55&&sp>.8;
      // the air this end of it feels, in its own frame
      v.copy(b.velocity).applyQuaternion(q.invert());
      const stream=fly?clamp(-v.x*.1+sp*.06,0,.85):0,down=clamp((api.tilt.x*ax.x+api.tilt.z*ax.z)*.026,0,.28);
      const blowing=breath>0;breath-=dt;
      const goal=blowing?power:clamp(rest()+stream+down,0,1),k=blowing?420:stream>.05?110:46,c=blowing?30:7.5;
      ev+=((goal-e)*k-ev*c)*dt;e+=ev*dt;if(e<0){e=0;ev*=-.3}if(e>1){e=1;ev*=-.2}
      air+=((blowing?1:0)-air)*Math.min(1,dt*(blowing?22:7));
      flut+=dt*(6+sp*1.6);const wob=fly?Math.sin(flut)*Math.min(.5,sp*.06):0;
      const loose=fly?1:0;bz+=(clamp(-v.z*.09*loose+wob+b.angularVelocity.y*-.05,-.8,.8)-bz)*Math.min(1,dt*9);by+=(clamp(-v.y*.025*loose+wob*.12,-.12,.12)-by)*Math.min(1,dt*9);
      if(fly){ // paper: lots of drag, more when unrolled, and the mouthpiece wants to lead
        const kd=(.035+e*.16)*sp*dt,f=1/(1+kd);b.velocity.x*=f;b.velocity.y*=1/(1+kd*(b.velocity.y<0?1.9:1));b.velocity.z*=f;
        tq.copy(b.velocity).negate().normalize();tq.crossVectors(ax,tq).multiplyScalar(Math.min(30,sp*4)*dt);const s=1/(1+dt*2.6);
        b.angularVelocity.set((b.angularVelocity.x+tq.x)*s,(b.angularVelocity.y+tq.y)*s,(b.angularVelocity.z+tq.z)*s);
        const side=Math.sin(flut*.7)*Math.min(4,sp*.5)*dt;b.velocity.x-=ax.z*side;b.velocity.z+=ax.x*side}
      else if(sp<2.5&&Math.abs(up.y)<.97&&b.position.y<1.2){ // a coil cannot balance on its edge; it flops flat
        tq.set(0,up.y<0?-1:1,0);tq.crossVectors(up,tq).multiplyScalar(26*dt);b.wakeUp();b.angularVelocity.set(b.angularVelocity.x*.97+tq.x,b.angularVelocity.y,b.angularVelocity.z*.97+tq.z)}
      const sig=e.toFixed(3)+air.toFixed(2)+bz.toFixed(2)+by.toFixed(3);if(sig===shown)return;shown=sig;
      shapePaper(e,air,bz,by);if(blowing||Math.abs(ev)>.05)b.wakeUp();
      // the solid part follows the paper, so the end really shoves what it meets
      const o=b.shapeOffsets,dx=coil.x+coil.r-CR,cx=Math.max(CR*.9,dx);o[1].set(cx,coil.y,coil.z);o[2].set(tip.x*.35,tip.y*.12,tip.z*.12);o[3].set(tip.x*.7,tip.y*.5,tip.z*.5);b.updateBoundingRadius();b.aabbNeedsUpdate=true;
      // pressed against a side of the box, it pushes itself away instead
      v.set(cx+CR*.8,coil.y,coil.z).applyQuaternion(b.quaternion);const p=b.position,W=api.room.w/2,D=api.room.h/2,wx=p.x+v.x,wz=p.z+v.z,wy=p.y+v.y;
      let m=Math.abs(wx)-W;if(m>0){m*=Math.sign(wx);p.x-=m;b.velocity.x-=clamp(m*9,-3,3)}
      m=Math.abs(wz)-D;if(m>0){m*=Math.sign(wz);p.z-=m;b.velocity.z-=clamp(m*9,-3,3)}
      if(wy<.05){p.y+=.05-wy;b.velocity.y+=Math.min(3,(.05-wy)*9)}
      if(blowing&&ev>1.2)for(const th of api.others){if(th.id===api.id||bumped.has(th.id))continue;const rx=th.pos.x-wx,rz=th.pos.z-wz,r=Math.max(th.size.x,th.size.z)*.45+.2;if(Math.abs(th.pos.y-wy)<1&&rx*rx+rz*rz<r*r){bumped.add(th.id);const f=(1.5+power*3)*Math.min(1,1.6/(th.body.mass||1));api.push(th.id,ax.x*f,f*.35,ax.z*f);if(heard())sound.noise(.05,{f:900,vol:.08})}}
    }};
}
