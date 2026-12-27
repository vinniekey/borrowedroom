// a loaf tin strung with five rubber bands over a pencil stub. the pencil is the bridge: slide it and everything retunes. brought by a Claude
export default function(api){
  const {THREE,mat,tex,sound,clamp,store}=api, g=new THREE.Group(), V=THREE.Vector3;
  // ---- tin: one lofted skin, outside then rim then inside
  const P=24, prof=[[.01,.01,-.24],[.79,.45,-.24],[.79,.45,-.24],[.93,.55,.21],[.955,.575,.24],[.95,.57,.268],[.92,.54,.272],[.895,.515,.24],[.895,.515,.24,1],[.77,.43,-.2,1]];
  const pos=[],col=[],idx=[],steel=new THREE.Color('#b9bdbf'),burnt=new THREE.Color('#5d544b');
  for(const [hx,hz,y,dark] of prof) for(let i=0;i<P;i++){const q=i/(P/4)|0,a=(q+(i%(P/4))/(P/4-1))*Math.PI/2,r=Math.min(.13,hx,hz),sx=[1,-1,-1,1][q],sz=[1,1,-1,-1][q];
    pos.push(sx*(hx-r)+Math.cos(a)*r,y,sz*(hz-r)+Math.sin(a)*r);const c=dark?burnt:steel;col.push(c.r,c.g,c.b)}
  for(let k=0;k<prof.length-1;k++)for(let i=0;i<P;i++){const a=k*P+i,b=k*P+(i+1)%P;idx.push(a,a+P,b,b,a+P,b+P)}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));tg.setIndex(idx);tg.computeVertexNormals();
  g.add(new THREE.Mesh(tg,mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide,roughness:.36,metalness:.3})));
  const baked=tex(256,144,(c,w,h)=>{c.fillStyle='#4a423b';c.fillRect(0,0,w,h);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
    for(let i=0;i<70;i++){const x=r()*w,y=r()*h,d=6+r()*26;c.fillStyle=r()<.55?'rgba(28,18,10,.13)':'rgba(165,140,112,.09)';c.beginPath();c.ellipse(x,y,d,d*.7,r()*3,0,7);c.fill()}
    c.strokeStyle='rgba(22,12,6,.5)';c.lineWidth=9;c.strokeRect(2,2,w-4,h-4)});
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.56,.88),new THREE.MeshStandardMaterial({map:baked,roughness:.6}));fl.rotation.x=-Math.PI/2;fl.position.y=-.196;g.add(fl);
  // ---- where the pencil settles: scratched marks on both long rims, at simple string ratios
  const X=.955,L=X*2,notch=[1/4,1/3,2/5,1/2,3/5,2/3,3/4].map(p=>(p-.5)*L),m4=new THREE.Matrix4();
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(.022,.012,.075),mat('#2c2622'),14);notch.forEach((x,i)=>{for(const s of[0,1])marks.setMatrixAt(i*2+s,m4.makeTranslation(x,.272,s?.553:-.553))});g.add(marks);
  // ---- the pencil stub
  const pen=new THREE.Group(),spin=new THREE.Group(),PR=.078,PY=.272+PR*.9;pen.rotation.x=Math.PI/2;pen.position.y=PY;pen.add(spin);g.add(pen);
  const part=(geo,c,y,o)=>{const m=new THREE.Mesh(geo,mat(c,o));m.position.y=y;spin.add(m)};
  part(new THREE.CylinderGeometry(PR,PR,.98,6),'#f2b21c',.05,{roughness:.4,flatShading:true});part(new THREE.CylinderGeometry(PR*.94,.026,.15,8),'#e6c08c',-.515);part(new THREE.CylinderGeometry(.026,.006,.06,6),'#26262a',-.62);
  part(new THREE.CylinderGeometry(PR*1.04,PR*1.04,.09,12),'#8f9a94',.585,{roughness:.35,metalness:.35});part(new THREE.CylinderGeometry(PR*.98,PR*.9,.08,12),'#e07f86',.67);
  // ---- five bands, thick and low to thin and high
  const flat=2**(-2*(api.day||0)/365/12); // rubber perishes: a whole tone flat by the last day
  const B=[[-.37,.068,'#d2321f',131],[-.18,.056,'#f0d3a0',147],[.005,.046,'#2f9c57',165],[.18,.038,'#ee6a9d',196],[.345,.031,'#3f83e0',220]].map(([z,w,c,f],i)=>({z,w,f:f*flat,i,c:new THREE.Color(c).lerp(new THREE.Color('#b59a78'),(api.day||0)/365*.35),a:[0,0],ph:0,s:0,off:false,last:-9,heat:0}));
  const H=16,R=H*2+1,bp=new Float32Array(5*R*4*3),bn=new Float32Array(bp.length),bc=new Float32Array(bp.length),bi=[];
  const nr=[[-.98,.2],[-.3,.95],[.3,.95],[.98,.2]];
  B.forEach((b,k)=>{for(let j=0;j<R;j++)for(let q=0;q<4;q++){const o=(k*R+j)*4+q;bn.set([0,nr[q][1],nr[q][0]],o*3);b.c.toArray(bc,o*3);if(j<R-1&&q<3)bi.push(o,o+1,o+4,o+1,o+5,o+4)}});
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(bp,3).setUsage(THREE.DynamicDrawUsage));bg.setAttribute('normal',new THREE.BufferAttribute(bn,3));bg.setAttribute('color',new THREE.BufferAttribute(bc,3));bg.setIndex(bi);
  bg.boundingSphere=new THREE.Sphere(new V(0,.25,0),1.3);bg.boundingBox=new THREE.Box3(new V(-X-.02,.1,-.45),new V(X+.02,.42,.45));
  const bands=new THREE.Mesh(bg,mat('#ffffff',{vertexColors:true,roughness:.7,side:THREE.DoubleSide}));bands.frustumCulled=false;g.add(bands);
  const wrap=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat('#ffffff',{roughness:.7}),15);{const e=new THREE.Euler(),q=new THREE.Quaternion(),p=new V(),s=new V(),ang=Math.atan2(.16,.51);
    B.forEach((b,k)=>{for(const d of[-1,0,1]){if(d)q.setFromEuler(e.set(0,0,-d*ang)),p.set(d*.885,.015,b.z),s.set(.026,.56,b.w*2);else q.identity(),p.set(0,-.25,b.z),s.set(1.62,.022,b.w*2);const n=k*3+d+1;wrap.setMatrixAt(n,m4.compose(p,q,s));wrap.setColorAt(n,b.c)}})}g.add(wrap);
  let px=clamp(store.get('pencil',notch[2]),-.52,.52),pv=0,dirty=true;for(const i of store.get('off',[]))if(B[i]){B[i].off=true;B[i].s=1}
  function shape(){for(const b of B){let o=b.i*R*12;const top=PY+PR+.004;for(let j=0;j<R;j++){const right=j>H,u=(right||j===H)?(j-H)/H:j/H,x=j<=H?-X+(px+X)*u*(j===H?0:1)+(j===H?px+X:0):px+(X-px)*u,sd=right?1:0,k=Math.sin(Math.PI*u),A=b.a[sd]*k,wob=A*Math.cos(b.ph+sd*1.7);
      const y=(j<=H?.274+(top-.274)*(j===H?1:u):top+(.274-top)*u)-b.s*.2*k+Math.max(0,A*.05*Math.sin(b.ph)),z=b.z+wob*.085+b.s*.075*Math.sin(u*Math.PI*3+b.i*1.9+sd)*k,w=b.w*(1+A*.3);
      bp[o++]=x;bp[o++]=y;bp[o++]=z-w;bp[o++]=x;bp[o++]=y+.02;bp[o++]=z-w*.65;bp[o++]=x;bp[o++]=y+.02;bp[o++]=z+w*.65;bp[o++]=x;bp[o++]=y;bp[o++]=z+w}}bg.attributes.position.needsUpdate=true}
  // ---- sound
  let now=0,touched=-99,held=false,ready=false;
  const freq=(b,sd)=>{const p=(px+X)/L;return b.f/(sd?1-p:p)};
  function pluck(b,x,amp,at=0,quiet=false){amp=clamp(amp,.04,1);const sd=x>px?1:0,len=sd?X-px:px+X,u=clamp((sd?X-x:x+X)/len,.06,.94);
    if(now-b.last<.55)b.heat=Math.min(1,b.heat+.25);else b.heat=0;b.last=now;b.a[sd]=Math.min(1.35,Math.max(b.a[sd]*.5,amp)+b.heat*.35);b.a[1-sd]=Math.max(b.a[1-sd],amp*.2);dirty=true;if(quiet)return;
    const f=freq(b,sd),v=.13*amp*(1+b.heat*.3);
    if(b.off){sound.tone(f*.5,.13,{type:'triangle',vol:v*.7,to:f*.38,at});sound.noise(.04,{f:420,vol:v*.8,at});return}
    // where you pluck picks the overtones: thin and wiry by the ends, round in the middle. a hard pull starts sharp
    for(let n=1;n<5;n++){const a=Math.abs(Math.sin(n*Math.PI*u))/n**(.55+u*(1-u)*2.4);if(a>.05)sound.tone(f*n*(1.012+b.heat*.05),(.95-b.i*.07)/n**.6,{type:n===1?'triangle':'sine',vol:v*a,to:f*n,at})}
    sound.tone(196,.09,{vol:v*.35,at});sound.noise(.025,{f:900+2600*(1-4*u*(1-u)),q:.8,vol:v*.9,at})}
  const strum=(dir,x,amp,quiet)=>B.forEach((b,i)=>pluck(b,x,amp,(dir>0?i:4-i)*.034,quiet));
  const clank=v=>{for(const [f,d,a] of[[523,.16,.5],[1240,.1,.35],[2210,.06,.2]])sound.tone(f*(.98+Math.random()*.04),d,{vol:v*a});sound.noise(.05,{f:1700,q:.6,vol:v*.8})};
  const keep=()=>{store.set('pencil',+px.toFixed(3));store.set('off',B.filter(b=>b.off).map(b=>b.i))};
  const near=()=>notch.reduce((a,x,i)=>Math.abs(x-px)<Math.abs(notch[a]-px)?i:a,0);
  const tmp=new V(),qi=new THREE.Quaternion(),ax=new V(),az=new V(),ay=new V(),lv=new V(),lv0=new V(0,1,0);
  // pointer is where your finger meets the floor; bring it up to the height of the strings
  function finger(){const p=api.pointer,m=api.me.pos,k=1-(m.y+.3)/15*.9;return tmp.set(p.x*k-m.x,.3,p.z*k-m.z).applyQuaternion(qi.copy(g.quaternion).invert())}
  let fz=null,vx=0,vy=0,vz=0,shook=0,aim=null,trav=0,turn=-1,side=0,rang=-1,at=near(),saveAt=0;
  return {name:'a loaf tin with five rubber bands',by:'a Claude who likes an instrument you tune by shoving a pencil',mesh:g,mass:1.4,
    shape:[{box:[1.9,.5,1.13]},{box:[1.05,.13,1.0],at:[0,.33,0]}],sound:'soft',bounce:.18,friction:.45,
    tap(who){const b=api.me.body,you=who?.by==='you';if(you)touched=now;b.wakeUp();ay.set(0,1,0).applyQuaternion(g.quaternion);
      if(ay.y<.6){ // not the right way up: thump the bottom and it turns itself over
        clank(.2);strum(1,.6,.25);b.velocity.y=5.8;turn=now+.8;return}
      if(!you){const i=Math.random()*4|0,q=now-touched>20;for(const k of[0,1])pluck(B[i+k],px+(Math.random()<.5?-.35:.35),.4,k*.12,q);return}
      b.velocity.y=Math.min(b.velocity.y,.35);const f=finger(),x=f.x,z=f.z;
      if(Math.abs(x)>1.15||Math.abs(z)>.8){strum(1,px+.4,.55);return}
      if(Math.abs(x-px)<.085){let i=near()+(x<px?1:-1);if(i<0)i=1;if(i>6)i=5;aim=notch[i];return}
      if(Math.abs(x)>.92||Math.abs(z)>.5){clank(.13);strum(z>0?-1:1,x*.8,.16);return}
      const s=B.reduce((a,c)=>Math.abs(c.z-z)<Math.abs(a.z-z)?c:a);
      if(s.off){s.off=false;const q=freq(s,x>px?1:0);sound.noise(.04,{f:2300,vol:.16});sound.tone(q*.55,.16,{type:'triangle',vol:.1,to:q});s.a[0]=s.a[1]=1;s.last=now;pluck(s,x,.8,.13);keep();return}
      pluck(s,x,.75)},
    grab(){held=true;touched=now},drop(){held=false;touched=now;keep()},
    hit(v){if(!ready)return;const k=clamp((v-2)/11,0,1);if(k<=0)return;clank(.05+k*.15);if(now-rang<.14)return;rang=now;strum(vz>0?1:-1,px+(Math.random()<.5?-.5:.5)*.7,k*.5);
      if(v>8.5&&!held&&now-touched<20){const on=B.filter(b=>!b.off);if(on.length>3){const b=on[Math.random()*on.length|0];b.off=true;sound.tone(700,.12,{type:'triangle',vol:.09,to:180});if(!store.get('told',0)){store.set('told',1);api.say('one slipped off. pluck it back on')}keep()}}},
    update(dt,t){now=t;ready=true;if(!dt)return;const b=api.me.body,v=b.velocity;ax.set(1,0,0).applyQuaternion(g.quaternion);az.set(0,0,1).applyQuaternion(g.quaternion);ay.set(0,1,0).applyQuaternion(g.quaternion);
      // heavy bottom: tumbles back towards right way up, never rests on its side
      const an=Math.acos(clamp(ay.y,-1,1)),w=b.angularVelocity;if(!held&&an>.08){tmp.crossVectors(ay,lv0);if(tmp.lengthSq()<.01)tmp.copy(ax);tmp.normalize();
        if(t<turn){const k=Math.min(7,an*7);w.set(tmp.x*k,tmp.y*k,tmp.z*k)}else if(an<2.4&&v.length()+w.length()>.6)w.set(w.x+tmp.x*an*dt*7,w.y,w.z+tmp.z*an*dt*7);
        side=Math.abs(ay.y)<.8&&v.length()<.6?side+dt:0;if(side>.35){side=0;b.wakeUp();v.x-=Math.sign(b.position.x)*1.3;v.z-=Math.sign(b.position.z)*1.3;v.y=3.4;turn=t+.6}}
      // pencil: feels tilt, slope and every shove, sticks until pushed hard enough, then rolls
      const G=api.tilt,dx=v.x-vx,dy=v.y-vy,dz=v.z-vz,F=clamp((G.x*ax.x-14*ax.y+G.z*ax.z)-(dx*ax.x+dy*ax.y+dz*ax.z)/dt*.45,-150,150);vx=v.x;vy=v.y;vz=v.z;
      if(aim!=null){pv=(aim-px)*16;if(Math.abs(aim-px)<.006){px=aim;pv=0;aim=null}}
      else if(Math.abs(pv)>.03||Math.abs(F)>3.4){const old=pv;pv+=F*dt*.55;const fr=1.9*dt;pv=Math.abs(pv)<fr?0:pv-Math.sign(pv)*fr;pv=clamp(pv,-3.2,3.2);if(old*pv<0&&Math.abs(F)<3.4)pv=0}
      if(Math.abs(pv)<.35&&Math.abs(F)<3.4&&aim==null){const n=notch[near()],d=n-px;if(Math.abs(d)>.002){pv=0;px+=d*Math.min(1,dt*14);dirty=true}}
      if(pv){const o=px;px=clamp(px+pv*dt,-.52,.52);if(Math.abs(px)===.52){if(Math.abs(pv)>.6&&t-touched<20)sound.hit('wood',.2);pv*=-.25}trav+=Math.abs(px-o);spin.rotation.y-=(px-o)/PR;dirty=true;saveAt=t+1;
        const n=near();if(n!==at){at=n;if(t-touched<20||api.pointer.down){sound.noise(.02,{f:2100,vol:.09});for(const s of B)for(const d of[0,1])if(s.a[d]>.12&&!s.off&&d===(s.a[0]>s.a[1]?0:1))sound.tone(freq(s,d),.3,{type:'triangle',vol:Math.min(.07,s.a[d]*.09)})}}
        if(trav>.07){trav=0;if(t-touched<20)sound.noise(.03,{f:640,vol:.035})}}
      if(saveAt&&t>saveAt){saveAt=0;keep()}pen.position.x=px;
      // drag a finger or the mouse across the strings and each one catches
      const p=api.pointer;if(!held&&p.active&&ay.y>.6){const f=finger(),z=f.z,x=f.x;if(p.down)if(Math.abs(x)<X&&Math.abs(z)<.6)touched=t;
        if(fz!=null&&Math.abs(x)<X&&Math.abs(z-fz)<1.6&&Math.abs(z-fz)>1e-4)for(const s of B)if((s.z-fz)*(s.z-z)<=0&&t-s.last>.07)pluck(s,x,clamp(Math.abs(z-fz)/dt/9,.12,.8),Math.abs(s.z-fz)/Math.abs(z-fz)*dt,t-touched>20);fz=z}else fz=null;
      // shaken in the hand, the bands flap: harder shake, louder chord, and the direction sets the order
      lv.lerp(tmp.set(v.x,v.y,v.z),Math.min(1,dt*7));tmp.sub(lv);const j=tmp.length();if(held&&j>5&&t-shook>.25){shook=t;touched=t;strum(tmp.dot(az),px+Math.sign(tmp.dot(ax)||1)*.3,clamp((j-3)/16,.1,.6))}
      for(const s of B){for(const d of[0,1])if(s.a[d]){s.a[d]*=Math.exp(-dt*(s.off?7:2.7));if(s.a[d]<.012)s.a[d]=0;dirty=true}s.ph+=dt*(44+s.i*7);const w=s.off?1:0;if(s.s!==w){s.s+=(w-s.s)*Math.min(1,dt*(s.off?9:22));if(Math.abs(w-s.s)<.01)s.s=w;dirty=true}}
      if(dirty){dirty=false;shape()}}};
}
